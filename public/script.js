const playerName = document.getElementById("name");
const score = document.getElementById("score");
const table = document.getElementById("ranking");
const statsTable = document.getElementById("stats");

const searchBox = document.getElementById("searchBox");
searchBox.addEventListener("keydown", searchForPlayer);

const submitButton = document.getElementById("updateButton");
submitButton.addEventListener("click", async (event) => {
  await addToTable(event); // wait for table update
});

const radios = document.getElementsByName("filter");
Array.from(radios).forEach((radio) => {
  radio.addEventListener("click", () => {
    if (radio.value === "asc") {
      filterTableAsc();
    } else if (radio.value === "desc") {
      filterTableDesc();
    } else if (radio.value === "asIns") {
      fetch("/data")
        .then((res) => res.json())
        .then((data) => populateTable(data.athletes));
    }
  });
});

const updateButton = document.getElementById("updateButton");
updateButton.addEventListener("click", scrapeData);

async function addToTable(event) {
  event.preventDefault();

  const nameValue = playerName.value.trim();
  const disciplineValue = discipline.value.trim();
  const markValue = parseFloat(mark.value.trim());
  const competitionValue = competition.value.trim();
  const dateValue = date.value.trim();
  const dateBirthValue = dateBirth.value.trim();
  const windValue = wind.value.trim() ? parseFloat(wind.value.trim()) : null;

  const athleteData = {
    name: nameValue,
    discipline: disciplineValue,
    mark: markValue,
    competition: competitionValue,
    date: dateValue,
    dateBirth: dateBirthValue,
    wind: windValue,
  };

  try {
    const res = await fetch("/data", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(athleteData),
    });

    const data = await res.json();

    if (!data.success) {
      throw new Error(data.error || "Failed to save athlete");
    }

    // ✅ Add new row to the table
    const row = table.insertRow();
    const cellName = row.insertCell(0);
    const cellDiscipline = row.insertCell(1);
    const cellMark = row.insertCell(2);
    const cellCompetition = row.insertCell(3);
    const cellDate = row.insertCell(4);
    const cellBirth = row.insertCell(5);
    const cellWind = row.insertCell(6);
    const cellCheckbox = row.insertCell(7);

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.dataset.id = data.player._id;
    cellCheckbox.appendChild(checkbox);

    cellName.innerText = nameValue;
    cellDiscipline.innerText = disciplineValue;
    cellMark.innerText = markValue;
    cellCompetition.innerText = competitionValue;
    cellDate.innerText = dateValue;
    cellBirth.innerText = dateBirthValue;
    cellWind.innerText = windValue ?? "—";

    // ✅ Clear input fields
    playerName.value = "";
    discipline.value = "";
    mark.value = "";
    competition.value = "";
    date.value = "";
    dateBirth.value = "";
    wind.value = "";
  } catch (err) {
    console.error("❌ Error adding athlete:", err);
    alert("Error saving athlete: " + err.message);
  }
}


// Load existing players from DB on page load
window.addEventListener("DOMContentLoaded", () => {
  fetch("/data")
    .then((res) => res.json())
    .then((data) => {
      populateTable(data.athletes);
    });
});

// Delete selected rows
function deleteFromTable() {
  const checkedBoxes = document.querySelectorAll(
    "input[type='checkbox']:checked"
  );

  const idsToDelete = [];
  checkedBoxes.forEach((checkbox) => {
    idsToDelete.push(checkbox.dataset.id);
    const row = checkbox.closest("tr");
    row.remove();
  });

  if (idsToDelete.length === 0) return;

  fetch("/delete", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ids: idsToDelete }),
  })
    .then((res) => res.json())
    .then((data) => {
      if (data.success) console.log("Deleted successfully!");
    });
}

// Filtering
function filterTableAsc() {
  fetch("/filter?sort=asc&by=mark")
    .then((res) => res.json())
    .then((data) => populateTable(data.athletes));
}

function filterTableDesc() {
  fetch("/filter?sort=desc&by=mark")
    .then((res) => res.json())
    .then((data) => populateTable(data.athletes));
}

// Rebuild table
function populateTable(athletes) {
  const table = document.getElementById("ranking");
  table.innerHTML = ""; // clear previous rows

  // Build header row
  const header = table.insertRow();
  const headers = ["Place", "Mark", "Wind", "Name", "Birth Date", "Competition", "Date", "Delete"];
  headers.forEach((text) => {
    const th = document.createElement("th");
    th.innerText = text;
    header.appendChild(th);
  });

  // Add rows for each athlete
  athletes.forEach((athlete, index) => {
    const row = table.insertRow();
    row.dataset.id = athlete._id;

    // Place column (leftmost)
    const placeCell = row.insertCell();
    placeCell.innerText = index + 1; // 1-based index

    // Other columns in order
    const markCell = row.insertCell();
    markCell.innerText = athlete.mark || "";

    const windCell = row.insertCell();
    windCell.innerText = athlete.wind || "";

    const nameCell = row.insertCell();
    nameCell.innerText = athlete.name || "";

    const birthDateCell = row.insertCell();
    birthDateCell.innerText = athlete.birthDate || "";

    const competitionCell = row.insertCell();
    competitionCell.innerText = athlete.competition || "";

    const dateCell = row.insertCell();
    dateCell.innerText = athlete.date || "";

    // Delete column (rightmost) — keep as it was
    const deleteCell = row.insertCell();
    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.dataset.id = athlete._id;
    deleteCell.appendChild(checkbox);
  });
}


function searchForPlayer(event) {
  if (event && event.type === "keydown" && event.key !== "Enter") {
    return; // αγνόησε όλα τα πλήκτρα εκτός από Enter
  }

  const userSearch = searchBox.value.trim();

  if (!userSearch) {
    // Αν είναι κενό → δείξε όλο τον πίνακα
    fetch("/data")
      .then((res) => res.json())
      .then((data) => populateTable(data.athletes));
    return;
  }

  fetch(`/search?name=${encodeURIComponent(userSearch)}`)
    .then((res) => res.json())
    .then((data) => populateTable(data.athletes));
}

async function scrapeData() {
  
  fetch("/scrape", { method: "POST" })
    .then((res) => res.json())
    .then((data) => {

    });
}
