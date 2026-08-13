import { describe, expect, it } from "vitest";
import { players as currentPlayers } from "@/data";
import { HISTORICAL_EXPANSION_RULES } from "@/lib/expansionRules";
import {
  createDraftCoreState,
  resetDraft,
  selectPlayer,
  undoLastPick,
} from "@/lib/draftValidation";
import {
  buildDefaultProtectionMap,
  defaultProtectedIdsForTeam,
  toggleProtection,
  validateTeamProtections,
} from "@/lib/protectionLogic";
import { getPlayerEligibility } from "@/lib/playerEligibility";
import { calculateRosterSalary } from "@/lib/salaryCalculations";
import type { Player } from "@/types";

function player(overrides: Partial<Player> = {}): Player {
  const id = overrides.id ?? "nba:1";
  return {
    id,
    nbaPlayerId: Number(id.split(":")[1]) || null,
    spotracId: id,
    idSource: "nba",
    name: `Player ${id}`,
    teamCode: "ATL",
    teamName: "Atlanta Hawks",
    position: "G",
    eligiblePositions: ["PG", "SG"],
    age: 25,
    height: null,
    rosterStatus: "STANDARD",
    depthRole: "ROTATION",
    contract: {
      currentSeason: "2026-27",
      currentSalary: 10_000_000,
      yearsRemaining: 2,
      status: "guaranteed",
      type: "Standard Contract",
      freeAgencyYear: "2028-29",
      schedule: [],
    },
    traditionalStats: {
      season: "2025-26",
      gp: 70,
      gs: 20,
      mpg: 24,
      ppg: 10,
      rpg: 4,
      apg: 3,
      spg: 1,
      bpg: 0.4,
      tov: 1.2,
      fga: 8,
      threePa: 3,
      fta: 2,
      fgPct: 0.48,
      threePct: 0.36,
      ftPct: 0.8,
    },
    advancedStats: null,
    per36Stats: null,
    per100Stats: null,
    incomingRookie: false,
    expansionEligible: true,
    eligibilityNote: "Under contract.",
    statsSourceTeam: "ATL",
    dataQualityNotes: [],
    ...overrides,
  };
}

describe("protection rules", () => {
  const roster = Array.from({ length: 10 }, (_, index) =>
    player({ id: `nba:${index + 1}`, name: `Player ${index + 1}` }),
  );

  it("never auto-protects more than eight players", () => {
    expect(defaultProtectedIdsForTeam(roster, HISTORICAL_EXPANSION_RULES)).toHaveLength(8);
  });

  it("uses the curated defaults for all manually set teams", () => {
    const protections = buildDefaultProtectionMap(
      currentPlayers,
      HISTORICAL_EXPANSION_RULES,
    );
    const playersById = new Map(currentPlayers.map((currentPlayer) => [
      currentPlayer.id,
      currentPlayer,
    ]));
    const expectedNames = {
      ATL: [
        "Aaron Wiggins",
        "Asa Newell",
        "C.J. McCollum",
        "Dyson Daniels",
        "Jalen Johnson",
        "Luguentz Dort",
        "Nickeil Alexander-Walker",
        "Onyeka Okongwu",
      ],
      BOS: [
        "Baylor Scheierman",
        "Derrick White",
        "Hugo Gonzalez",
        "Jayson Tatum",
        "Mitchell Robinson",
        "Neemias Queta",
        "Payton Pritchard",
        "Sam Hauser",
      ],
      BKN: [
        "Danny Wolf",
        "Day'Ron Sharpe",
        "Egor Demin",
        "Julius Randle",
        "Keon Ellis",
        "Michael Porter Jr.",
        "Nolan Traore",
        "Terance Mann",
      ],
      CHA: [
        "Brandon Miller",
        "Coby White",
        "Grayson Allen",
        "Kon Knueppel",
        "Liam McNeeley",
        "Moussa Diabate",
        "Naz Reid",
        "Tidjane Salaun",
      ],
      CHI: [
        "Isaac Okoro",
        "Josh Giddey",
        "Leonard Miller",
        "Matas Buzelis",
        "Nicolas Claxton",
        "Noa Essengue",
        "Norman Powell",
        "Rob Dillingham",
      ],
      CLE: [
        "Dennis Schröder",
        "Donovan Mitchell",
        "Evan Mobley",
        "Jarrett Allen",
        "Jaylon Tyson",
        "Max Strus",
        "Sam Merrill",
        "Tyrese Proctor",
      ],
      DAL: [
        "Cooper Flagg",
        "Daniel Gafford",
        "Dereck Lively II",
        "Kyrie Irving",
        "Max Christie",
        "Naji Marshall",
        "PJ Washington",
        "Santi Aldama",
      ],
      DET: [
        "Ausar Thompson",
        "Cade Cunningham",
        "Daniss Jenkins",
        "Duncan Robinson",
        "Isaiah Joe",
        "Jalen Duren",
        "John Collins",
        "Paul Reed",
      ],
      GSW: [
        "Brandin Podziemski",
        "Draymond Green",
        "Gui Santos",
        "Jimmy Butler",
        "Kristaps Porzingis",
        "Moses Moody",
        "Stephen Curry",
        "Will Richard",
      ],
      HOU: [
        "Alperen Sengun",
        "Amen Thompson",
        "Fred VanVleet",
        "Jabari Smith Jr.",
        "Kevin Durant",
        "Reed Sheppard",
        "Steven Adams",
        "Tari Eason",
      ],
      IND: [
        "Aaron Nesmith",
        "Andrew Nembhard",
        "Ivica Zubac",
        "Jarace Walker",
        "Kelly Oubre Jr.",
        "Pascal Siakam",
        "T.J. McConnell",
        "Tyrese Haliburton",
      ],
      MEM: [
        "Cam Spencer",
        "Cedric Coward",
        "Isaiah Stewart",
        "Jaylen Wells",
        "Taylor Hendricks",
        "Ty Jerome",
        "Walter Clayton Jr.",
        "Zach Edey",
      ],
      MIL: [
        "Bogoljub Marković",
        "Caris LeVert",
        "Jaime Jaquez Jr.",
        "Kel'el Ware",
        "Myles Turner",
        "Ousmane Dieng",
        "Ryan Rollins",
        "Tyler Herro",
      ],
      MIN: [
        "Anthony Edwards",
        "Ayo Dosunmu",
        "Donte DiVincenzo",
        "Jaden McDaniels",
        "Jaylen Clark",
        "LaMelo Ball",
        "Rudy Gobert",
        "Terrence Shannon Jr.",
      ],
      OKC: [
        "Ajay Mitchell",
        "Alex Caruso",
        "Cason Wallace",
        "Chet Holmgren",
        "Isaiah Hartenstein",
        "Jalen Williams",
        "Jared McCain",
        "Shai Gilgeous-Alexander",
      ],
      ORL: [
        "Anthony Black",
        "Desmond Bane",
        "Franz Wagner",
        "Jalen Suggs",
        "Jase Richardson",
        "Paolo Banchero",
        "Tristan Da Silva",
        "Wendell Carter Jr.",
      ],
      PHX: [
        "Collin Gillespie",
        "Devin Booker",
        "Dillon Brooks",
        "Jalen Green",
        "Khaman Maluach",
        "Luke Kennard",
        "Mark Williams",
        "Miles Bridges",
      ],
      POR: [
        "Damian Lillard",
        "Deni Avdija",
        "Donovan Clingan",
        "Jrue Holiday",
        "Robert Williams III",
        "Scoot Henderson",
        "Shaedon Sharpe",
        "Toumani Camara",
      ],
      SAC: [
        "Daeqwon Plowden",
        "De'Andre Hunter",
        "Domantas Sabonis",
        "Keegan Murray",
        "Malik Monk",
        "Maxime Raynaud",
        "Nique Clifford",
        "Precious Achiuwa",
      ],
      SAS: [
        "Carter Bryant",
        "De'Aaron Fox",
        "Devin Vassell",
        "Dylan Harper",
        "Keldon Johnson",
        "Stephon Castle",
        "Tobias Harris",
        "Victor Wembanyama",
      ],
      UTA: [
        "Ace Bailey",
        "Jaren Jackson Jr.",
        "John Konchar",
        "Josh Okogie",
        "Jusuf Nurkic",
        "Keyonte George",
        "Kyle Filipowski",
        "Lauri Markkanen",
      ],
      WAS: [
        "Alex Sarr",
        "Anthony Davis",
        "Bilal Coulibaly",
        "Bub Carrington",
        "Khris Middleton",
        "Trae Young",
        "Tre Johnson",
        "Will Riley",
      ],
    };

    for (const [teamCode, names] of Object.entries(expectedNames)) {
      expect(protections[teamCode].map((id) => playersById.get(id)?.name)).toEqual(names);
    }
  });

  it("rejects a ninth protected player", () => {
    const protectedIds = roster.slice(0, 8).map(({ id }) => id);
    const result = toggleProtection(
      roster,
      protectedIds,
      roster[8].id,
      HISTORICAL_EXPANSION_RULES,
    );
    expect(result.error).toMatch(/Maximum of 8/);
    expect(result.protectedPlayerIds).toEqual(protectedIds);
  });

  it("requires at least one exposed player even on a short roster", () => {
    const shortRoster = roster.slice(0, 4);
    const validation = validateTeamProtections(
      shortRoster,
      shortRoster.map(({ id }) => id),
      HISTORICAL_EXPANSION_RULES,
    );
    expect(validation.valid).toBe(false);
    expect(validation.message).toMatch(/remain available/);
  });

  it("excludes the incoming draft class in the pre-draft scenario", () => {
    const rookie = player({ incomingRookie: true, expansionEligible: false });
    const result = getPlayerEligibility(rookie, HISTORICAL_EXPANSION_RULES);
    expect(result.eligible).toBe(false);
    expect(result.reason).toMatch(/before the NBA Draft/);
  });

  it("includes the current restricted free agents", () => {
    const restrictedFreeAgents = currentPlayers.filter(
      (currentPlayer) => currentPlayer.contract.status === "restricted-free-agent",
    );

    expect(restrictedFreeAgents.map(({ name }) => name).sort()).toEqual([
      "Bennedict Mathurin",
      "Jalen Duren",
      "Peyton Watson",
    ]);
    expect(
      restrictedFreeAgents.every(
        (currentPlayer) =>
          currentPlayer.expansionEligible &&
          getPlayerEligibility(currentPlayer, HISTORICAL_EXPANSION_RULES).eligible,
      ),
    ).toBe(true);
  });
});

describe("draft selection rules", () => {
  const first = player({ id: "nba:11", teamCode: "ATL" });
  const teammate = player({ id: "nba:12", teamCode: "ATL" });
  const other = player({ id: "nba:13", teamCode: "BOS", teamName: "Boston Celtics" });

  it("cannot draft a protected player", () => {
    const state = createDraftCoreState([first.id]);
    expect(selectPlayer(state, first, HISTORICAL_EXPANSION_RULES).ok).toBe(false);
  });

  it("enforces one loss per existing team", () => {
    const firstPick = selectPlayer(
      createDraftCoreState(),
      first,
      HISTORICAL_EXPANSION_RULES,
      "2026-08-11T00:00:00.000Z",
    );
    expect(firstPick.ok).toBe(true);
    if (!firstPick.ok) return;
    const secondPick = selectPlayer(firstPick.state, teammate, HISTORICAL_EXPANSION_RULES);
    expect(secondPick.ok).toBe(false);
  });

  it("undo restores the former team's availability", () => {
    const picked = selectPlayer(createDraftCoreState(), first, HISTORICAL_EXPANSION_RULES);
    expect(picked.ok).toBe(true);
    if (!picked.ok) return;
    const undone = undoLastPick(picked.state, new Map([[first.id, first]]));
    expect(undone.selectedPlayerIds).toEqual([]);
    expect(undone.teamsWithPlayerLost).toEqual([]);
  });

  it("reset preserves protections and clears picks", () => {
    const picked = selectPlayer(
      createDraftCoreState([other.id]),
      first,
      HISTORICAL_EXPANSION_RULES,
    );
    expect(picked.ok).toBe(true);
    if (!picked.ok) return;
    expect(resetDraft(picked.state)).toEqual(createDraftCoreState([other.id]));
  });

  it("recalculates salary from selected players", () => {
    expect(calculateRosterSalary([first, { ...other, contract: { ...other.contract, currentSalary: 7_500_000 } }])).toBe(17_500_000);
  });
});
