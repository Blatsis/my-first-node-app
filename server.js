require("dotenv").config(); // <-- πάντα πρώτα

const express = require("express");
const connectDB = require("./db"); // τώρα βλέπει την MONGO_URI
const Athlete = require("./Athlete");
const app = express();

app.use(express.json());
app.use(express.static("public"));

connectDB(); // ανοίγει η σύνδεση στη MongoDB

app.post("/data", async (req, res) => {
  const { name, discipline, mark, competition, date, dateBirth, wind } = req.body;

  const newAthlete = new Athlete({
    name,
    discipline,
    mark,
    competition,
    date,
    dateBirth,
    wind
  });

  try {
    const savedAthlete = await newAthlete.save();
    res.json({ success: true, player: savedAthlete });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

//gia na blepesi ti kaneis ston browser
app.get("/data", async (req, res) => {
  try {
    const athletes = await Athlete.find(); // τραβάει όλα τα δεδομένα από MongoDB
    res.json({ athletes }); // επιστρέφει ως JSON
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post("/delete", async (req, res) => {
  const { ids } = req.body;

  try {
    await Athlete.deleteMany({ _id: { $in: ids } }); // <--- χωρίς callback
    console.log("Deleted all selected");
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

app.get("/filter", async (req, res) => {
  try {
    const sortOrder = req.query.sort === "desc" ? -1 : 1;
    const athletes = await Athlete.find().sort({ score: sortOrder });
    res.json({ athletes }); // send sorted data to frontend
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get("/search", async (req, res) => {
  try {
    const playerName = req.query.name;
    console.log("Searching for:", JSON.stringify(playerName));
    const athleteFound = await Athlete.find({
      name: { $regex: `^${playerName}$`, $options: "i" },
    });
    res.json({ athletes: athleteFound });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get("/stats", async (req, res) => {
  try {
    const athletes = await Athlete.find();
    const result = await Athlete.aggregate([
      {
        $group: {
          _id: null, // group everything together
          totalScore: { $sum: "$score" },
          avgScore: { $avg: "$score" },
          highest: { $max: "$score" },
          lowest: { $min: "$score" },
        },
      },
    ]);
    const stats = result[0] || {
      totalScore: 0,
      avgScore: 0,
      highest: 0,
      lowest: 0,
    };
    res.json(stats);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post("/scrape", async (req, res) => {
  try {
    console.log("➡️ /scrape endpoint called");

    const url = "https://graphql-prod-4823.edge.aws.worldathletics.org/graphql";

    const payload = {
      operationName: "getCalendarCompetitionResults",
      variables: {
        competitionId: 7221422,
        day: null,
        eventId: null,
      },
      query: `query getCalendarCompetitionResults($competitionId: Int, $day: Int, $eventId: Int) {
        getCalendarCompetitionResults(competitionId: $competitionId, day: $day, eventId: $eventId) {
          competition {
            name
            startDate
            venue
          }
          eventTitles {
            events {
              event
              gender
              races {
                race
                results {
                  competitor {
                    name
                    birthDate
                  }
                  mark
                  wind
                  place
                  nationality
                }
              }
            }
          }
        }
      }`,
    };

    console.log("➡️ Sending fetch to WA GraphQL…");

    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": "da2-zevedjpaajhyzpriayx2vqgwvm",
        Origin: "https://worldathletics.org",
        Referer: "https://worldathletics.org/",
        "User-Agent": "Mozilla/5.0",
      },
      body: JSON.stringify(payload),
    });

    console.log("➡️ Got response, status:", response.status);

    const text = await response.text();
    console.log("➡️ Raw response text (first 300 chars):", text.slice(0, 300));

    let data;
    try {
      data = JSON.parse(text);
    } catch (e) {
      console.error("❌ Could not parse JSON:", e);
      return res.status(500).send(text); // return raw html if parse error
    }

    // ✅ Correct GraphQL path
    const calendarResults = data?.data?.getCalendarCompetitionResults;

    if (!calendarResults) {
      console.error("❌ No competition data found");
      return res.status(404).json({ error: "No competition data" });
    }

    console.log("✅ Competition:", calendarResults.competition?.name);
    console.log("✅ Venue:", calendarResults.competition?.venue);

    const results = [];

    // ✅ Traverse all events safely
    calendarResults.eventTitles?.forEach((title) => {
      title?.events?.forEach((event) => {
        const eventName = event.event?.toLowerCase()?.replace(/\s+/g, " ").trim();
        console.log("🟡 Event found:", event.event);

        // Filter example: only men's 100m (optional)
        if (
          event.gender === "M" &&
          eventName.includes("100") &&
          eventName.includes("metre")
        ) {
          console.log("✅ Matched Men’s 100m Event");

          event?.races?.forEach((race) => {
            race?.results?.forEach((result) => {
              const nationality = result?.nationality?.trim();
              // You can change this to "BUL" or "GRE"
              if (nationality === "GRE") {
                const c = result?.competitor;
                results.push({
                  name: c?.name,
                  birthDate: c?.birthDate,
                  mark: result?.mark,
                  wind: result?.wind,
                  place: result?.place,
                  race: race?.race,
                  nationality,
                });
              }
            });
          });
        }
      });
    });

    console.log("✅ Extracted results:", results);

    // ✅ Respond with the scraped results
    return res.json({
      message: "Scrape successful",
      competition: calendarResults.competition,
      results,
    });

  } catch (err) {
    console.error("❌ Extraction error:", err);
    res.status(500).json({ error: "Extraction error", details: err.message });
  }
});


app.listen(3000, () => console.log("Server running"));
