import playersData from "./players.generated.json";
import teamsData from "./teams.generated.json";
import type { ExistingTeam, Player } from "@/types";

export const players = playersData as Player[];
export const teams = teamsData as ExistingTeam[];
export const playersById = new Map(players.map((player) => [player.id, player]));
