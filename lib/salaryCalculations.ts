import type { Player } from "@/types";

export function calculateRosterSalary(players: Player[]) {
  return players.reduce((total, player) => total + player.contract.currentSalary, 0);
}

export function calculateAverageAge(players: Player[]) {
  if (!players.length) return 0;
  return players.reduce((total, player) => total + player.age, 0) / players.length;
}
