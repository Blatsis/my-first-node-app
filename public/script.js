const playerName = document.getElementById("name");
const score = document.getElementById("score");
const table = document.getElementById("ranking");
const statsTable = document.getElementById("stats");

const searchBox = document.getElementById("searchBox");
searchBox.addEventListener("keydown", searchForPlayer);

const submitButton = document.getElementById("submitButton");
submitButton.addEventListener("click", async (event) => {
  await addToTable(event); // wait for table update
  await loadStatsTable(); // recalc stats after table is updated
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

async function addToTable(event) {
  event.preventDefault();
  const nameValue = playerName.value.trim();
  const scoreValue = score.value.trim();

  if (!nameValue || !scoreValue) {
    alert("Please fill in both Name and Score!");
    return;
  }

  if (isNaN(scoreValue)) {
    alert("Score must be a number!");
    return;
  }

  fetch("/data", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name: nameValue, score: scoreValue }),
  })
    .then((res) => res.json())
    .then((data) => {
      const row = table.insertRow();
      const cell1 = row.insertCell(0);
      const cell2 = row.insertCell(1);
      const cell3 = row.insertCell(2);

      // save MongoDB _id in checkbox
      const checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      checkbox.dataset.id = data.player._id;
      cell3.appendChild(checkbox);

      cell1.innerText = nameValue;
      cell2.innerText = scoreValue;

      playerName.value = "";
      score.value = "";
    });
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
  fetch("/filter?sort=asc")
    .then((res) => res.json())
    .then((data) => populateTable(data.athletes));
}

function filterTableDesc() {
  fetch("/filter?sort=desc")
    .then((res) => res.json())
    .then((data) => populateTable(data.athletes));
}

// Rebuild table
function populateTable(athletes) {
  const table = document.getElementById("ranking");
  table.innerHTML = ""; // clear previous rows

  // Build header row
  const header = table.insertRow();
  const headerCell1 = header.insertCell(0);
  const headerCell2 = header.insertCell(1);
  const headerCell3 = header.insertCell(2);

  headerCell1.innerText = "Name";
  headerCell2.innerText = "Score";

  const deleteButton = document.createElement("button");
  deleteButton.id = "delete";
  deleteButton.innerText = "Delete";
  deleteButton.addEventListener("click", async () => {
    await deleteFromTable(); // remove selected players
    await loadStatsTable(); // update stats after deletion
  });
  headerCell3.appendChild(deleteButton);

  // Add rows for each athlete
  athletes.forEach((athlete) => {
    const row = table.insertRow();
    row.dataset.id = athlete._id;

    const cell1 = row.insertCell(0);
    const cell2 = row.insertCell(1);
    const cell3 = row.insertCell(2);

    cell1.innerText = athlete.name;
    cell2.innerText = athlete.score;

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.dataset.id = athlete._id;
    cell3.appendChild(checkbox);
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

async function loadStatsTable() {
  const statsTable = document.getElementById("stats");
  const res = await fetch("/stats");
  const data = await res.json();

  statsTable.innerHTML = `
    <tr><th colspan="4">Stats</th></tr>
    <tr>
      <th>Total Points</th>
      <th>Avg Scoring</th>
      <th>Highest</th>
      <th>Lowest</th>
    </tr>
  `;

  const newRow = statsTable.insertRow();
  newRow.insertCell(0).innerText = data.totalScore;
  newRow.insertCell(1).innerText = data.avgScore;
  newRow.insertCell(2).innerText = data.highest;
  newRow.insertCell(3).innerText = data.lowest;
}
