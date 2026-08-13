import { getPlayerEligibility } from "@/lib/playerEligibility";
import type { ExpansionRules, Player } from "@/types";

const roleOrder: Record<Player["depthRole"], number> = {
  STARTER: 0,
  ROTATION: 1,
  RESERVE: 2,
  DEVELOPMENTAL: 3,
};

export const DEFAULT_PROTECTION_OVERRIDES: Readonly<
  Record<string, readonly string[]>
> = {
  ATL: [
    "nba:1630598", // Aaron Wiggins
    "nba:1642854", // Asa Newell
    "nba:203468", // C.J. McCollum
    "nba:1630700", // Dyson Daniels
    "nba:1630552", // Jalen Johnson
    "nba:1629652", // Luguentz Dort
    "nba:1629638", // Nickeil Alexander-Walker
    "nba:1630168", // Onyeka Okongwu
  ],
  BOS: [
    "nba:1631248", // Baylor Scheierman
    "nba:1628401", // Derrick White
    "nba:1642864", // Hugo Gonzalez
    "nba:1628369", // Jayson Tatum
    "nba:1629011", // Mitchell Robinson
    "nba:1629674", // Neemias Queta
    "nba:1630202", // Payton Pritchard
    "nba:1630573", // Sam Hauser
  ],
  BKN: [
    "nba:1642874", // Danny Wolf
    "nba:1630549", // Day'Ron Sharpe
    "nba:1642856", // Egor Demin
    "nba:203944", // Julius Randle
    "nba:1631165", // Keon Ellis
    "nba:1629008", // Michael Porter Jr.
    "nba:1642849", // Nolan Traore
    "nba:1629611", // Terance Mann
  ],
  CHA: [
    "nba:1641706", // Brandon Miller
    "nba:1629632", // Coby White
    "nba:1628960", // Grayson Allen
    "nba:1642851", // Kon Knueppel
    "nba:1642862", // Liam McNeeley
    "nba:1631217", // Moussa Diabate
    "nba:1629675", // Naz Reid
    "nba:1642275", // Tidjane Salaun
  ],
  CHI: [
    "nba:1630171", // Isaac Okoro
    "nba:1630581", // Josh Giddey
    "nba:1631159", // Leonard Miller
    "nba:1641824", // Matas Buzelis
    "spotrac:31590", // Nicolas Claxton
    "nba:1642855", // Noa Essengue
    "nba:1626181", // Norman Powell
    "nba:1642265", // Rob Dillingham
  ],
  CLE: [
    "nba:203471", // Dennis Schröder
    "nba:1628378", // Donovan Mitchell
    "nba:1630596", // Evan Mobley
    "nba:1628386", // Jarrett Allen
    "nba:1642281", // Jaylon Tyson
    "nba:1629622", // Max Strus
    "nba:1630241", // Sam Merrill
    "nba:1642878", // Tyrese Proctor
  ],
  DAL: [
    "nba:1642843", // Cooper Flagg
    "nba:1629655", // Daniel Gafford
    "nba:1641726", // Dereck Lively II
    "spotrac:8051", // Kyrie Irving
    "nba:1631108", // Max Christie
    "nba:1630230", // Naji Marshall
    "nba:1629023", // PJ Washington
    "nba:1630583", // Santi Aldama
  ],
  DET: [
    "nba:1641709", // Ausar Thompson
    "nba:1630595", // Cade Cunningham
    "nba:1642450", // Daniss Jenkins
    "nba:1629130", // Duncan Robinson
    "nba:1630198", // Isaiah Joe
    "nba:1631105", // Jalen Duren
    "nba:1628381", // John Collins
    "nba:1630194", // Paul Reed
  ],
  GSW: [
    "nba:1641764", // Brandin Podziemski
    "nba:203110", // Draymond Green
    "nba:1630611", // Gui Santos
    "nba:202710", // Jimmy Butler
    "nba:204001", // Kristaps Porzingis
    "nba:1630541", // Moses Moody
    "nba:201939", // Stephen Curry
    "nba:1642954", // Will Richard
  ],
  HOU: [
    "nba:1630578", // Alperen Sengun
    "nba:1641708", // Amen Thompson
    "spotrac:20778", // Fred VanVleet
    "nba:1631095", // Jabari Smith Jr.
    "nba:201142", // Kevin Durant
    "nba:1642263", // Reed Sheppard
    "nba:203500", // Steven Adams
    "nba:1631106", // Tari Eason
  ],
  IND: [
    "nba:1630174", // Aaron Nesmith
    "nba:1629614", // Andrew Nembhard
    "nba:1627826", // Ivica Zubac
    "nba:1641716", // Jarace Walker
    "nba:1626162", // Kelly Oubre Jr.
    "nba:1627783", // Pascal Siakam
    "nba:204456", // T.J. McConnell
    "spotrac:70654", // Tyrese Haliburton
  ],
  MEM: [
    "nba:1642285", // Cam Spencer
    "nba:1642907", // Cedric Coward
    "nba:1630191", // Isaiah Stewart
    "nba:1642377", // Jaylen Wells
    "nba:1641707", // Taylor Hendricks
    "nba:1629660", // Ty Jerome
    "nba:1642383", // Walter Clayton Jr.
    "nba:1641744", // Zach Edey
  ],
  MIL: [
    "spotrac:99260", // Bogoljub Marković
    "nba:1627747", // Caris LeVert
    "nba:1631170", // Jaime Jaquez Jr.
    "nba:1642276", // Kel'el Ware
    "nba:1626167", // Myles Turner
    "nba:1631172", // Ousmane Dieng
    "nba:1631157", // Ryan Rollins
    "nba:1629639", // Tyler Herro
  ],
  MIN: [
    "nba:1630162", // Anthony Edwards
    "nba:1630245", // Ayo Dosunmu
    "nba:1628978", // Donte DiVincenzo
    "nba:1630183", // Jaden McDaniels
    "nba:1641740", // Jaylen Clark
    "nba:1630163", // LaMelo Ball
    "nba:203497", // Rudy Gobert
    "nba:1630545", // Terrence Shannon Jr.
  ],
  OKC: [
    "nba:1642349", // Ajay Mitchell
    "nba:1627936", // Alex Caruso
    "nba:1641717", // Cason Wallace
    "nba:1631096", // Chet Holmgren
    "nba:1628392", // Isaiah Hartenstein
    "nba:1631114", // Jalen Williams
    "nba:1642272", // Jared McCain
    "nba:1628983", // Shai Gilgeous-Alexander
  ],
  ORL: [
    "nba:1641710", // Anthony Black
    "nba:1630217", // Desmond Bane
    "nba:1630532", // Franz Wagner
    "nba:1630591", // Jalen Suggs
    "nba:1642859", // Jase Richardson
    "nba:1631094", // Paolo Banchero
    "nba:1641783", // Tristan Da Silva
    "nba:1628976", // Wendell Carter Jr.
  ],
  PHX: [
    "nba:1631221", // Collin Gillespie
    "nba:1626164", // Devin Booker
    "nba:1628415", // Dillon Brooks
    "nba:1630224", // Jalen Green
    "nba:1642863", // Khaman Maluach
    "nba:1628379", // Luke Kennard
    "nba:1631109", // Mark Williams
    "nba:1628970", // Miles Bridges
  ],
  POR: [
    "spotrac:10814", // Damian Lillard
    "nba:1630166", // Deni Avdija
    "nba:1642270", // Donovan Clingan
    "nba:201950", // Jrue Holiday
    "nba:1629057", // Robert Williams III
    "nba:1630703", // Scoot Henderson
    "nba:1631101", // Shaedon Sharpe
    "nba:1641739", // Toumani Camara
  ],
  SAC: [
    "nba:1631342", // Daeqwon Plowden
    "nba:1629631", // De'Andre Hunter
    "nba:1627734", // Domantas Sabonis
    "nba:1631099", // Keegan Murray
    "nba:1628370", // Malik Monk
    "nba:1642875", // Maxime Raynaud
    "nba:1642363", // Nique Clifford
    "nba:1630173", // Precious Achiuwa
  ],
  SAS: [
    "nba:1642868", // Carter Bryant
    "nba:1628368", // De'Aaron Fox
    "nba:1630170", // Devin Vassell
    "nba:1642844", // Dylan Harper
    "nba:1629640", // Keldon Johnson
    "nba:1642264", // Stephon Castle
    "nba:202699", // Tobias Harris
    "nba:1641705", // Victor Wembanyama
  ],
  UTA: [
    "nba:1642846", // Ace Bailey
    "nba:1628991", // Jaren Jackson Jr.
    "nba:1629723", // John Konchar
    "nba:1629006", // Josh Okogie
    "nba:203994", // Jusuf Nurkic
    "nba:1641718", // Keyonte George
    "nba:1642271", // Kyle Filipowski
    "nba:1628374", // Lauri Markkanen
  ],
  WAS: [
    "nba:1642259", // Alex Sarr
    "nba:203076", // Anthony Davis
    "nba:1641731", // Bilal Coulibaly
    "nba:1642267", // Bub Carrington
    "nba:203114", // Khris Middleton
    "nba:1629027", // Trae Young
    "nba:1642848", // Tre Johnson
    "nba:1642860", // Will Riley
  ],
};

export interface ProtectionValidation {
  valid: boolean;
  protectedCount: number;
  exposedCount: number;
  message: string | null;
}

export function compareForDefaultProtection(a: Player, b: Player) {
  const roleDifference = roleOrder[a.depthRole] - roleOrder[b.depthRole];
  if (roleDifference !== 0) return roleDifference;

  const minutesDifference =
    (b.traditionalStats?.mpg ?? -1) - (a.traditionalStats?.mpg ?? -1);
  if (minutesDifference !== 0) return minutesDifference;

  const yearsDifference = b.contract.yearsRemaining - a.contract.yearsRemaining;
  if (yearsDifference !== 0) return yearsDifference;

  const ageDifference = a.age - b.age;
  if (ageDifference !== 0) return ageDifference;

  return a.name.localeCompare(b.name);
}

export function defaultProtectedIdsForTeam(
  teamPlayers: Player[],
  rules: ExpansionRules,
): string[] {
  const eligible = teamPlayers
    .filter((player) => getPlayerEligibility(player, rules).eligible)
    .sort(compareForDefaultProtection);
  const maximumAllowed = Math.min(
    rules.protectedPlayersPerTeam,
    Math.max(0, eligible.length - rules.minimumExposedPlayersPerTeam),
  );

  const teamCode = eligible[0]?.teamCode ?? teamPlayers[0]?.teamCode;
  const override = teamCode ? DEFAULT_PROTECTION_OVERRIDES[teamCode] : undefined;
  if (override) {
    const eligibleIds = new Set(eligible.map((player) => player.id));
    const resolvedOverride = override.filter((playerId) => eligibleIds.has(playerId));
    if (
      resolvedOverride.length === override.length &&
      resolvedOverride.length <= maximumAllowed
    ) {
      return [...resolvedOverride];
    }
  }

  return eligible.slice(0, maximumAllowed).map((player) => player.id);
}

export function buildDefaultProtectionMap(
  players: Player[],
  rules: ExpansionRules,
): Record<string, string[]> {
  const byTeam = players.reduce<Record<string, Player[]>>((teams, player) => {
    (teams[player.teamCode] ??= []).push(player);
    return teams;
  }, {});

  return Object.fromEntries(
    Object.entries(byTeam).map(([teamCode, teamPlayers]) => [
      teamCode,
      defaultProtectedIdsForTeam(teamPlayers, rules),
    ]),
  );
}

export function validateTeamProtections(
  teamPlayers: Player[],
  protectedPlayerIds: Iterable<string>,
  rules: ExpansionRules,
): ProtectionValidation {
  const eligibleIds = new Set(
    teamPlayers
      .filter((player) => getPlayerEligibility(player, rules).eligible)
      .map((player) => player.id),
  );
  const protectedIds = new Set(protectedPlayerIds);
  const protectedCount = [...protectedIds].filter((id) => eligibleIds.has(id)).length;
  const exposedCount = eligibleIds.size - protectedCount;

  if (protectedCount > rules.protectedPlayersPerTeam) {
    return {
      valid: false,
      protectedCount,
      exposedCount,
      message: `Maximum of ${rules.protectedPlayersPerTeam} protected players reached.`,
    };
  }
  if (exposedCount < rules.minimumExposedPlayersPerTeam) {
    return {
      valid: false,
      protectedCount,
      exposedCount,
      message: `At least ${rules.minimumExposedPlayersPerTeam} eligible player must remain available.`,
    };
  }
  return { valid: true, protectedCount, exposedCount, message: null };
}

export function toggleProtection(
  teamPlayers: Player[],
  protectedPlayerIds: string[],
  playerId: string,
  rules: ExpansionRules,
): { protectedPlayerIds: string[]; error: string | null } {
  const next = new Set(protectedPlayerIds);
  if (next.has(playerId)) next.delete(playerId);
  else next.add(playerId);

  const validation = validateTeamProtections(teamPlayers, next, rules);
  return validation.valid
    ? { protectedPlayerIds: [...next], error: null }
    : { protectedPlayerIds, error: validation.message };
}
