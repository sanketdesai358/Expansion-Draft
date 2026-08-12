import { getPlayerEligibility } from "@/lib/playerEligibility";
import type { DraftPick, ExpansionRules, Player } from "@/types";

export interface DraftCoreState {
  protectedPlayerIds: string[];
  selectedPlayerIds: string[];
  teamsWithPlayerLost: string[];
  teamLossCounts: Record<string, number>;
  history: DraftPick[];
}

export type DraftResult =
  | { ok: true; state: DraftCoreState }
  | { ok: false; state: DraftCoreState; message: string };

export function createDraftCoreState(
  protectedPlayerIds: string[] = [],
): DraftCoreState {
  return {
    protectedPlayerIds: [...protectedPlayerIds],
    selectedPlayerIds: [],
    teamsWithPlayerLost: [],
    teamLossCounts: {},
    history: [],
  };
}

export function validateSelection(
  state: DraftCoreState,
  player: Player,
  rules: ExpansionRules,
): string | null {
  if (!getPlayerEligibility(player, rules).eligible) {
    return "This player is not eligible in the current rule scenario.";
  }
  if (state.protectedPlayerIds.includes(player.id)) {
    return "Protected players cannot be selected.";
  }
  if (state.selectedPlayerIds.includes(player.id)) {
    return "This player has already been selected.";
  }
  const teamLosses = state.teamLossCounts[player.teamCode] ?? 0;
  if (teamLosses >= rules.maxPlayersLostPerExistingTeam) {
    return `${player.teamName} has reached its player-loss limit.`;
  }
  if (
    rules.maximumSelectionsPerExpansionTeam !== null &&
    state.selectedPlayerIds.length >= rules.maximumSelectionsPerExpansionTeam
  ) {
    return "The expansion roster has reached its maximum size.";
  }
  return null;
}

export function selectPlayer(
  state: DraftCoreState,
  player: Player,
  rules: ExpansionRules,
  selectedAt = new Date().toISOString(),
): DraftResult {
  const message = validateSelection(state, player, rules);
  if (message) return { ok: false, state, message };

  return {
    ok: true,
    state: {
      ...state,
      selectedPlayerIds: [...state.selectedPlayerIds, player.id],
      teamsWithPlayerLost: [...new Set([...state.teamsWithPlayerLost, player.teamCode])],
      teamLossCounts: {
        ...state.teamLossCounts,
        [player.teamCode]: (state.teamLossCounts[player.teamCode] ?? 0) + 1,
      },
      history: [
        ...state.history,
        { pick: state.history.length + 1, playerId: player.id, selectedAt },
      ],
    },
  };
}

export function undoLastPick(
  state: DraftCoreState,
  playersById: ReadonlyMap<string, Player>,
): DraftCoreState {
  const last = state.history.at(-1);
  if (!last) return state;
  const player = playersById.get(last.playerId);
  const history = state.history.slice(0, -1);
  const selectedPlayerIds = state.selectedPlayerIds.filter((id) => id !== last.playerId);
  const remainingTeams = new Set(
    history
      .map((pick) => playersById.get(pick.playerId)?.teamCode)
      .filter((teamCode): teamCode is string => Boolean(teamCode)),
  );
  const teamLossCounts = history.reduce<Record<string, number>>((counts, pick) => {
    const teamCode = playersById.get(pick.playerId)?.teamCode;
    if (teamCode) counts[teamCode] = (counts[teamCode] ?? 0) + 1;
    return counts;
  }, {});

  return {
    ...state,
    history,
    selectedPlayerIds,
    teamLossCounts,
    teamsWithPlayerLost: player
      ? [...remainingTeams]
      : state.teamsWithPlayerLost,
  };
}

export function resetDraft(state: DraftCoreState): DraftCoreState {
  return createDraftCoreState(state.protectedPlayerIds);
}
