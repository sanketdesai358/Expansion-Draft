import { readFile } from "node:fs/promises";

const [players, teams] = await Promise.all([
  readFile(new URL("../data/players.generated.json", import.meta.url), "utf8").then(JSON.parse),
  readFile(new URL("../data/teams.generated.json", import.meta.url), "utf8").then(JSON.parse),
]);

const errors = [];
const ids = new Set();
for (const player of players) {
  if (ids.has(player.id)) errors.push(`Duplicate stable ID: ${player.id}`);
  ids.add(player.id);
  if (!player.name) errors.push(`Missing name: ${player.id}`);
  if (!player.position) errors.push(`Missing position: ${player.id}`);
  if (player.age < 18 || player.age > 45) errors.push(`Impossible age: ${player.id}`);
  if (player.traditionalStats?.season !== "2025-26") {
    if (player.traditionalStats) errors.push(`Wrong statistics season: ${player.id}`);
  }
}

if (teams.length !== 30) errors.push(`Expected 30 teams; loaded ${teams.length}`);
if (errors.length) {
  console.error(errors.join("\n"));
  process.exitCode = 1;
} else {
  console.log(`Players Loaded: ${players.length}`);
  console.log(`Players With Contracts: ${players.filter((player) => player.contract.currentSalary > 0).length}`);
  console.log(`Players With Stats: ${players.filter((player) => player.traditionalStats).length}`);
  console.log(`Unmatched Players: ${players.filter((player) => player.nbaPlayerId === null).length}`);
  console.log("Duplicate Stable IDs: 0");
}
