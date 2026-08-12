import type { ExpansionRules } from "@/types";

export const HISTORICAL_EXPANSION_RULES: ExpansionRules = Object.freeze({
  id: "historical-2004",
  name: "Historical expansion rules",
  protectedPlayersPerTeam: 8,
  minimumExposedPlayersPerTeam: 1,
  maxPlayersLostPerExistingTeam: 1,
  expansionTeamsCount: 1,
  minimumSelectionsPerExpansionTeam: 14,
  maximumSelectionsPerExpansionTeam: null,
  allowRestrictedFreeAgents: true,
  allowUnrestrictedFreeAgents: false,
  restrictedFreeAgentSelectionOutcome: "becomes-unrestricted",
  twoWayPlayerTreatment: "excluded",
  nbaDraftTiming: "before-nba-draft",
  yearOneExpansionCapPct: 0.66,
  yearTwoExpansionCapPct: 0.75,
  draftSalaryCapTreatment: "informational",
  lossLimitSharedAcrossExpansionTeams: true,
  ruleSource:
    "https://www.nba.com/hornets/news/draft_central_expansion_rules_summary.html",
  ruleStatus: "historical",
  historicalReferenceSeason: "2004-05 Charlotte Bobcats",
  disclaimer:
    "Rules are based on prior NBA expansion drafts and may differ from rules adopted for future NBA expansion.",
});

export const RULE_UNCERTAINTIES = [
  "The NBA has not announced final player-protection rules for a future Seattle or Las Vegas expansion.",
  "How a one-player loss limit would be shared across two simultaneous expansion teams is unconfirmed.",
  "Two-way contracts did not exist in 2004, so historical mode excludes them instead of inventing a rule.",
  "The future expansion salary-cap percentage and enforcement mechanism are unconfirmed.",
  "Future treatment of restricted free agents, options, and non-guaranteed salary may differ from 2004.",
] as const;
