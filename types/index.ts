export type RuleStatus = "historical" | "confirmed" | "custom";
export type TwoWayPlayerTreatment = "excluded" | "included" | "unconfirmed";
export type DraftSalaryCapTreatment = "informational" | "hard-limit" | "none";
export type NbaDraftTiming = "before-nba-draft" | "after-nba-draft" | "unconfirmed";

export interface ExpansionRules {
  id: string;
  name: string;
  protectedPlayersPerTeam: number;
  minimumExposedPlayersPerTeam: number;
  maxPlayersLostPerExistingTeam: number;
  expansionTeamsCount: number;
  minimumSelectionsPerExpansionTeam: number | null;
  maximumSelectionsPerExpansionTeam: number | null;
  allowRestrictedFreeAgents: boolean;
  allowUnrestrictedFreeAgents: boolean;
  restrictedFreeAgentSelectionOutcome: "becomes-unrestricted" | "rights-transfer" | "unconfirmed";
  twoWayPlayerTreatment: TwoWayPlayerTreatment;
  nbaDraftTiming: NbaDraftTiming;
  yearOneExpansionCapPct: number | null;
  yearTwoExpansionCapPct: number | null;
  draftSalaryCapTreatment: DraftSalaryCapTreatment;
  lossLimitSharedAcrossExpansionTeams: boolean;
  ruleSource: string;
  ruleStatus: RuleStatus;
  historicalReferenceSeason: string;
  disclaimer: string;
}

export type GuaranteeStatus = "FULL" | "PARTIAL" | "NON_GUARANTEED" | "UNKNOWN";
export type OptionType = "NONE" | "TEAM" | "PLAYER" | "MUTUAL" | "QUALIFYING_OFFER";

export interface ContractYear {
  season: string;
  salary: number;
  guaranteed: number;
  guaranteeStatus: GuaranteeStatus;
  option: OptionType;
  optionStatus?: string | null;
  notes?: string | null;
}

export interface PlayerContract {
  currentSeason: string;
  currentSalary: number;
  yearsRemaining: number;
  status:
    | "guaranteed"
    | "partially-guaranteed"
    | "non-guaranteed"
    | "team-option"
    | "player-option"
    | "restricted-free-agent"
    | "unrestricted-free-agent"
    | "two-way"
    | "unknown";
  type: string;
  freeAgencyYear: string;
  schedule: ContractYear[];
}

export interface TraditionalStats {
  season: string;
  gp: number;
  gs: number | null;
  mpg: number;
  ppg: number;
  rpg: number;
  apg: number;
  spg: number;
  bpg: number;
  tov: number;
  fga: number;
  threePa: number;
  fta: number;
  fgPct: number;
  threePct: number;
  ftPct: number;
}

export interface AdvancedStats {
  tsPct: number;
  efgPct: number;
  usgPct: number;
  astPct: number;
  astTo: number;
  rebPct: number;
  orebPct: number;
  drebPct: number;
  tovPct: number;
  offRating: number;
  defRating: number;
  netRating: number;
  pie: number;
  pace: number;
}

export interface RateStats {
  pts: number;
  reb: number;
  ast: number;
  stl: number;
  blk: number;
  tov: number;
}

export interface Player {
  id: string;
  nbaPlayerId: number | null;
  spotracId: string;
  idSource: "nba" | "spotrac";
  name: string;
  teamCode: string;
  teamName: string;
  position: string;
  eligiblePositions: string[];
  age: number;
  height: string | null;
  rosterStatus: "STANDARD" | "TWO_WAY";
  depthRole: "STARTER" | "ROTATION" | "RESERVE" | "DEVELOPMENTAL";
  contract: PlayerContract;
  traditionalStats: TraditionalStats | null;
  advancedStats: AdvancedStats | null;
  per36Stats: RateStats | null;
  per100Stats: RateStats | null;
  incomingRookie: boolean;
  expansionEligible: boolean;
  eligibilityNote: string;
  statsSourceTeam: string | null;
  dataQualityNotes: string[];
}

export interface ExistingTeam {
  code: string;
  name: string;
  nickname: string;
  asOf: string;
  playerIds: string[];
  eligiblePlayerIds: string[];
}

export interface ExpansionTeam {
  city: string;
  abbreviation: string;
}

export interface DraftPick {
  pick: number;
  playerId: string;
  selectedAt: string;
}

export interface DraftState {
  expansionTeam: ExpansionTeam;
  expansionRules: ExpansionRules;
  protectedPlayerIds: string[];
  selectedPlayerIds: string[];
  existingTeamsWithPlayerLost: string[];
  draftHistory: DraftPick[];
  rosterSalary: number;
}
