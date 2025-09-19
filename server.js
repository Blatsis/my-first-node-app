require("dotenv").config(); // <-- πάντα πρώτα

const express = require("express");
const connectDB = require("./db"); // τώρα βλέπει την MONGO_URI
const Athlete = require("./Athlete");
const app = express();

app.use(express.json());
app.use(express.static("public"));

connectDB(); // ανοίγει η σύνδεση στη MongoDB

app.post("/data", async (req, res) => {
  const { name, score } = req.body;

  const newAthlete = new Athlete({ name, score });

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
    const stats = result[0] || { totalScore: 0, avgScore: 0, highest: 0, lowest: 0 };
    res.json(stats); 
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.listen(3000, () => console.log("Server running"));
