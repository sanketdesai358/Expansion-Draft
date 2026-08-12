import type { ExpansionRules, Player } from "@/types";

export interface EligibilityResult {
  eligible: boolean;
  reason: string;
}

export function getPlayerEligibility(
  player: Player,
  rules: ExpansionRules,
): EligibilityResult {
  if (player.incomingRookie && rules.nbaDraftTiming === "before-nba-draft") {
    return {
      eligible: false,
      reason: "Incoming rookies are excluded because this scenario occurs before the NBA Draft.",
    };
  }

  if (player.rosterStatus === "TWO_WAY") {
    if (rules.twoWayPlayerTreatment !== "included") {
      return {
        eligible: false,
        reason: "Two-way players are excluded in this historical scenario.",
      };
    }
  }

  if (player.contract.status === "unrestricted-free-agent") {
    return rules.allowUnrestrictedFreeAgents
      ? { eligible: true, reason: "Unrestricted free agents are enabled by this rule set." }
      : { eligible: false, reason: "Unrestricted free agents were ineligible in 2004." };
  }

  if (player.contract.status === "restricted-free-agent") {
    return rules.allowRestrictedFreeAgents
      ? { eligible: true, reason: "Restricted free agents are enabled by this rule set." }
      : { eligible: false, reason: "Restricted free agents are disabled by this rule set." };
  }

  if (player.contract.currentSalary <= 0 || player.contract.yearsRemaining <= 0) {
    return {
      eligible: false,
      reason: "No verified contract for the expansion season is available.",
    };
  }

  return { eligible: true, reason: "Under contract for the expansion season." };
}

export function eligiblePlayers(players: Player[], rules: ExpansionRules) {
  return players.filter((player) => getPlayerEligibility(player, rules).eligible);
}
