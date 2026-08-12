import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const workspaceRoot = path.resolve(projectRoot, "..");
const currentSeason = "2026-27";
const statsSeason = "2025-26";

const sourcePaths = {
  rosters: path.join(workspaceRoot, "pacers-strategy-board/lib/data/league-teams.json"),
  totals: path.join(
    workspaceRoot,
    "nba_playoff_portability/data/raw/nba_api/player_stats_totals/2025-26_regular_season_5c4f16d8d388.json",
  ),
  advanced: path.join(
    workspaceRoot,
    "nba_playoff_portability/data/raw/nba_api/broad_player_stats_advanced/2025-26_regular_season_b39bff346d6a.json",
  ),
  per100: path.join(
    workspaceRoot,
    "nba_playoff_portability/data/raw/nba_api/player_stats_per100/2025-26_regular_season_22499563cd06.json",
  ),
  referenceStats: path.join(
    workspaceRoot,
    "nba-contract-value-analyzer/public/data/players.json",
  ),
  incomingRookies: path.join(projectRoot, "data/incoming-rookies-2026.json"),
  currentFreeAgents: path.join(
    workspaceRoot,
    "pacers-strategy-board/lib/data/current-free-agents.json",
  ),
};

const [
  rosters,
  totalsRaw,
  advancedRaw,
  per100Raw,
  referenceStats,
  incomingRookieReference,
  currentFreeAgentReference,
] = await Promise.all(
  Object.values(sourcePaths).map(async (sourcePath) =>
    JSON.parse(await readFile(sourcePath, "utf8")),
  ),
);

function rowsFromNbaPayload(payload) {
  const result = payload.resultSets[0];
  return result.rowSet.map((row) =>
    Object.fromEntries(result.headers.map((header, index) => [header, row[index]])),
  );
}

function normalizeName(name) {
  return name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\b(jr|sr|ii|iii|iv)\b/g, "")
    .replace(/[^a-z0-9]/g, "");
}

const incomingRookieNames = new Set(
  incomingRookieReference.players.map((player) => normalizeName(player.name)),
);
const incomingRookiePickByName = new Map(
  incomingRookieReference.players.map((player) => [normalizeName(player.name), player.pick]),
);

function round(value, digits = 1) {
  if (value === null || value === undefined || !Number.isFinite(Number(value))) return 0;
  const factor = 10 ** digits;
  return Math.round(Number(value) * factor) / factor;
}

function rowMap(rows) {
  return new Map(rows.map((row) => [Number(row.PLAYER_ID), row]));
}

const totalsRows = rowsFromNbaPayload(totalsRaw);
const advancedRows = rowsFromNbaPayload(advancedRaw);
const per100Rows = rowsFromNbaPayload(per100Raw);
const advancedById = rowMap(advancedRows);
const per100ById = rowMap(per100Rows);
const referenceById = new Map(referenceStats.map((player) => [Number(player.id), player]));

const statsByNormalizedName = new Map();
for (const row of totalsRows) {
  const key = normalizeName(row.PLAYER_NAME);
  const matches = statsByNormalizedName.get(key) ?? [];
  matches.push(row);
  statsByNormalizedName.set(key, matches);
}

function matchStats(rosterPlayer) {
  const candidates = statsByNormalizedName.get(normalizeName(rosterPlayer.name)) ?? [];
  if (candidates.length !== 1) return null;
  const candidate = candidates[0];
  if (Math.abs(Number(candidate.AGE) - Number(rosterPlayer.age)) > 2) return null;
  return candidate;
}

function eligiblePositions(position) {
  const explicit = position
    .split(/[-/]/)
    .map((value) => value.trim())
    .filter(Boolean);
  if (explicit.length > 1) return explicit;
  if (position === "G") return ["PG", "SG"];
  if (position === "F") return ["SF", "PF"];
  if (position === "C") return ["C"];
  return explicit.length ? explicit : ["F"];
}

function contractStatus(player, currentYear) {
  if (player.rosterStatus === "TWO_WAY") return "two-way";
  if (!currentYear) return "unknown";
  if (currentYear.option === "TEAM") return "team-option";
  if (currentYear.option === "PLAYER") return "player-option";
  if (currentYear.guaranteeStatus === "FULL") return "guaranteed";
  if (currentYear.guaranteeStatus === "PARTIAL") return "partially-guaranteed";
  if (currentYear.guaranteeStatus === "NON_GUARANTEED") return "non-guaranteed";
  return "unknown";
}

function traditionalStats(total, reference) {
  if (!total) return null;
  const gp = Number(total.GP) || 0;
  const divisor = gp || 1;
  return {
    season: statsSeason,
    gp,
    gs: reference?.stats?.gs ?? null,
    mpg: round(Number(total.MIN) / divisor),
    ppg: round(Number(total.PTS) / divisor),
    rpg: round(Number(total.REB) / divisor),
    apg: round(Number(total.AST) / divisor),
    spg: round(Number(total.STL) / divisor),
    bpg: round(Number(total.BLK) / divisor),
    tov: round(Number(total.TOV) / divisor),
    fga: round(Number(total.FGA) / divisor),
    threePa: round(Number(total.FG3A) / divisor),
    fta: round(Number(total.FTA) / divisor),
    fgPct: round(Number(total.FG_PCT), 3),
    threePct: round(Number(total.FG3_PCT), 3),
    ftPct: round(Number(total.FT_PCT), 3),
  };
}

function advancedStats(row) {
  if (!row) return null;
  return {
    tsPct: round(Number(row.TS_PCT), 3),
    efgPct: round(Number(row.EFG_PCT), 3),
    usgPct: round(Number(row.USG_PCT), 3),
    astPct: round(Number(row.AST_PCT), 3),
    astTo: round(Number(row.AST_TO), 2),
    rebPct: round(Number(row.REB_PCT), 3),
    orebPct: round(Number(row.OREB_PCT), 3),
    drebPct: round(Number(row.DREB_PCT), 3),
    tovPct: round(Number(row.E_TOV_PCT) / 100, 3),
    offRating: round(Number(row.OFF_RATING)),
    defRating: round(Number(row.DEF_RATING)),
    netRating: round(Number(row.NET_RATING)),
    pie: round(Number(row.PIE), 3),
    pace: round(Number(row.PACE)),
  };
}

function per36Stats(total) {
  if (!total || Number(total.MIN) <= 0) return null;
  const factor = 36 / Number(total.MIN);
  return {
    pts: round(Number(total.PTS) * factor),
    reb: round(Number(total.REB) * factor),
    ast: round(Number(total.AST) * factor),
    stl: round(Number(total.STL) * factor),
    blk: round(Number(total.BLK) * factor),
    tov: round(Number(total.TOV) * factor),
  };
}

function per100Stats(row) {
  if (!row) return null;
  return {
    pts: round(Number(row.PTS)),
    reb: round(Number(row.REB)),
    ast: round(Number(row.AST)),
    stl: round(Number(row.STL)),
    blk: round(Number(row.BLK)),
    tov: round(Number(row.TOV)),
  };
}

function inferredDepthRole(total, reference) {
  const games = Number(total?.GP) || 0;
  const minutesPerGame = games > 0 ? Number(total.MIN) / games : 0;
  const gamesStarted = Number(reference?.stats?.gs) || 0;
  if ((games > 0 && gamesStarted >= games / 2) || minutesPerGame >= 28) return "STARTER";
  if (minutesPerGame >= 15) return "ROTATION";
  return "RESERVE";
}

const players = [];
for (const team of rosters) {
  for (const rosterPlayer of team.players) {
    const total = matchStats(rosterPlayer);
    const nbaPlayerId = total ? Number(total.PLAYER_ID) : null;
    const advanced = nbaPlayerId ? advancedById.get(nbaPlayerId) : null;
    const per100 = nbaPlayerId ? per100ById.get(nbaPlayerId) : null;
    const reference = nbaPlayerId ? referenceById.get(nbaPlayerId) : null;
    const schedule = rosterPlayer.contractYears.map((year) => ({
      season: year.season,
      salary: Number(year.salary) || 0,
      guaranteed: Number(year.guaranteed) || 0,
      guaranteeStatus: year.guaranteeStatus ?? "UNKNOWN",
      option: year.option ?? "NONE",
      optionStatus: year.optionStatus ?? null,
      notes: year.notes ?? null,
    }));
    const currentYear = schedule.find((year) => year.season === currentSeason);
    const incomingRookie = incomingRookieNames.has(normalizeName(rosterPlayer.name));
    const expansionEligible =
      rosterPlayer.rosterStatus === "STANDARD" && Boolean(currentYear?.salary) && !incomingRookie;
    const dataQualityNotes = [];
    if (!nbaPlayerId) dataQualityNotes.push("NBA player ID and prior-season statistics unmatched.");
    if (!currentYear?.salary) dataQualityNotes.push("No verified 2026-27 salary in the contract import.");
    if (incomingRookie) dataQualityNotes.push("Member of the incoming 2026 NBA Draft class; excluded from the pre-draft scenario.");

    players.push({
      id: nbaPlayerId ? `nba:${nbaPlayerId}` : `spotrac:${rosterPlayer.spotracId}`,
      nbaPlayerId,
      spotracId: rosterPlayer.spotracId,
      idSource: nbaPlayerId ? "nba" : "spotrac",
      name: rosterPlayer.name,
      teamCode: team.code,
      teamName: team.name,
      position: rosterPlayer.position,
      eligiblePositions: eligiblePositions(rosterPlayer.position),
      age: Number(rosterPlayer.age),
      height: null,
      rosterStatus: rosterPlayer.rosterStatus,
      depthRole: rosterPlayer.depthRole,
      contract: {
        currentSeason,
        currentSalary: Number(currentYear?.salary) || 0,
        yearsRemaining: schedule.filter((year) => year.salary > 0).length,
        status: contractStatus(rosterPlayer, currentYear),
        type: rosterPlayer.contractType,
        freeAgencyYear: rosterPlayer.freeAgencyYear,
        schedule,
      },
      traditionalStats: traditionalStats(total, reference),
      advancedStats: advancedStats(advanced),
      per36Stats: per36Stats(total),
      per100Stats: per100Stats(per100),
      incomingRookie,
      expansionEligible,
      eligibilityNote: expansionEligible
        ? "Under a verified standard contract for 2026-27."
        : incomingRookie
          ? "Incoming 2026 draftee; excluded because this scenario occurs before the NBA Draft."
          : rosterPlayer.rosterStatus === "TWO_WAY"
          ? "Two-way players are excluded in historical mode."
          : "No verified 2026-27 contract is available.",
      statsSourceTeam: total?.TEAM_ABBREVIATION ?? null,
      dataQualityNotes,
    });
  }
}

const restrictedFreeAgents = currentFreeAgentReference.players.filter(
  (player) => player.type === "RFA",
);
for (const freeAgent of restrictedFreeAgents) {
  const total = matchStats(freeAgent);
  const nbaPlayerId = total ? Number(total.PLAYER_ID) : null;
  const advanced = nbaPlayerId ? advancedById.get(nbaPlayerId) : null;
  const per100 = nbaPlayerId ? per100ById.get(nbaPlayerId) : null;
  const reference = nbaPlayerId ? referenceById.get(nbaPlayerId) : null;
  const team = rosters.find((rosterTeam) => rosterTeam.code === freeAgent.previousTeam);
  const dataQualityNotes = [
    "Restricted free agent with no assigned 2026-27 salary. Under the historical rule, a selected RFA becomes unrestricted.",
  ];
  if (!nbaPlayerId) dataQualityNotes.push("NBA player ID and prior-season statistics unmatched.");

  players.push({
    id: nbaPlayerId ? `nba:${nbaPlayerId}` : `spotrac:${freeAgent.spotracId}`,
    nbaPlayerId,
    spotracId: freeAgent.spotracId,
    idSource: nbaPlayerId ? "nba" : "spotrac",
    name: freeAgent.name,
    teamCode: freeAgent.previousTeam,
    teamName: team?.name ?? freeAgent.previousTeam,
    position: freeAgent.position,
    eligiblePositions: eligiblePositions(freeAgent.position),
    age: Math.floor(Number(freeAgent.age)),
    height: null,
    rosterStatus: "STANDARD",
    depthRole: inferredDepthRole(total, reference),
    contract: {
      currentSeason,
      currentSalary: 0,
      yearsRemaining: 0,
      status: "restricted-free-agent",
      type: `Restricted Free Agent · ${freeAgent.rights} rights`,
      freeAgencyYear: currentSeason,
      schedule: [],
    },
    traditionalStats: traditionalStats(total, reference),
    advancedStats: advancedStats(advanced),
    per36Stats: per36Stats(total),
    per100Stats: per100Stats(per100),
    incomingRookie: false,
    expansionEligible: true,
    eligibilityNote: "Restricted free agent eligible under the historical expansion rule set.",
    statsSourceTeam: total?.TEAM_ABBREVIATION ?? null,
    dataQualityNotes,
  });
}

players.sort((a, b) => a.teamCode.localeCompare(b.teamCode) || a.name.localeCompare(b.name));

const teams = rosters.map((team) => ({
  code: team.code,
  name: team.name,
  nickname: team.nickname,
  asOf: team.asOf,
  playerIds: players.filter((player) => player.teamCode === team.code).map((player) => player.id),
  eligiblePlayerIds: players
    .filter((player) => player.teamCode === team.code && player.expansionEligible)
    .map((player) => player.id),
}));

const idCounts = new Map();
for (const player of players) idCounts.set(player.id, (idCounts.get(player.id) ?? 0) + 1);
const validation = {
  generatedAt: new Date().toISOString(),
  rosterAsOf: teams[0]?.asOf ?? null,
  statisticsSeason: statsSeason,
  contractSeason: currentSeason,
  sources: {
    rostersAndContracts: "Spotrac-derived local export",
    traditionalAndAdvancedStatistics: "NBA Stats via nba_api local export",
    gamesStartedSupplement: "Basketball-Reference-derived local export matched by NBA ID",
    incomingRookieClassification: incomingRookieReference.source,
    restrictedFreeAgents: currentFreeAgentReference.sourceUrl,
  },
  counts: {
    teamsLoaded: teams.length,
    playersLoaded: players.length,
    expansionEligiblePlayers: players.filter((player) => player.expansionEligible).length,
    incomingRookiesExcluded: players.filter((player) => player.incomingRookie).length,
    restrictedFreeAgentsIncluded: players.filter(
      (player) => player.contract.status === "restricted-free-agent",
    ).length,
    playersWithNbaIds: players.filter((player) => player.nbaPlayerId !== null).length,
    playersWithStats: players.filter((player) => player.traditionalStats !== null).length,
    playersWithContracts: players.filter((player) => player.contract.currentSalary > 0).length,
    unmatchedPlayers: players.filter((player) => player.nbaPlayerId === null).length,
    duplicateStableIds: [...idCounts.values()].filter((count) => count > 1).length,
    missingPositions: players.filter((player) => !player.position).length,
    impossibleAges: players.filter((player) => player.age < 18 || player.age > 45).length,
  },
  unmatchedPlayers: players
    .filter((player) => player.nbaPlayerId === null)
    .map((player) => ({ id: player.id, name: player.name, team: player.teamCode })),
  excludedIncomingRookies: players
    .filter((player) => player.incomingRookie)
    .map((player) => ({
      pick: incomingRookiePickByName.get(normalizeName(player.name)) ?? null,
      id: player.id,
      name: player.name,
      team: player.teamCode,
    }))
    .sort((a, b) => (a.pick ?? 999) - (b.pick ?? 999)),
};

await mkdir(path.join(projectRoot, "data"), { recursive: true });
await Promise.all([
  writeFile(path.join(projectRoot, "data/players.generated.json"), `${JSON.stringify(players, null, 2)}\n`),
  writeFile(path.join(projectRoot, "data/teams.generated.json"), `${JSON.stringify(teams, null, 2)}\n`),
  writeFile(
    path.join(projectRoot, "data/validation-report.json"),
    `${JSON.stringify(validation, null, 2)}\n`,
  ),
]);

console.log(JSON.stringify(validation.counts, null, 2));
