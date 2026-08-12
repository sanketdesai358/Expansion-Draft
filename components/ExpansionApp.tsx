"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { DraftRoom } from "@/components/DraftRoom";
import { FinalRoster } from "@/components/FinalRoster";
import { ProtectionBoard } from "@/components/ProtectionBoard";
import { HISTORICAL_EXPANSION_RULES, RULE_UNCERTAINTIES } from "@/lib/expansionRules";
import { createDraftCoreState, type DraftCoreState } from "@/lib/draftValidation";
import { DRAFT_STORAGE_KEY, parseDraft, serializeDraft } from "@/lib/persistence";
import { buildDefaultProtectionMap } from "@/lib/protectionLogic";
import { calculateRosterSalary } from "@/lib/salaryCalculations";
import type { DraftState, ExistingTeam, ExpansionTeam, Player } from "@/types";

type Phase = "landing" | "franchise" | "setup" | "protections" | "draft" | "final";

interface ExpansionAppProps {
  players: Player[];
  teams: ExistingTeam[];
}

const presetTeams: ExpansionTeam[] = [
  { city: "Seattle", abbreviation: "SEA" },
  { city: "Las Vegas", abbreviation: "LVG" },
];

function emptyProtectionMap(teams: ExistingTeam[]) {
  return Object.fromEntries(teams.map((team) => [team.code, [] as string[]]));
}

function protectionMapFromIds(
  teams: ExistingTeam[],
  playersById: Map<string, Player>,
  ids: string[],
) {
  const map = emptyProtectionMap(teams);
  for (const id of ids) {
    const teamCode = playersById.get(id)?.teamCode;
    if (teamCode && map[teamCode]) map[teamCode].push(id);
  }
  return map;
}

function decodeHashDraft() {
  const encoded = window.location.hash.startsWith("#draft=")
    ? window.location.hash.slice(7)
    : null;
  if (!encoded) return null;
  try {
    const binary = atob(encoded.replace(/-/g, "+").replace(/_/g, "/"));
    const bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0));
    return parseDraft(new TextDecoder().decode(bytes));
  } catch {
    return null;
  }
}

function encodeHashDraft(state: DraftState) {
  const bytes = new TextEncoder().encode(serializeDraft(state));
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function sanitizeRestoredDraft(draft: DraftState, playersById: Map<string, Player>): DraftState {
  const eligibleIds = new Set(
    [...playersById.values()]
      .filter((player) => player.expansionEligible)
      .map((player) => player.id),
  );
  const selectedPlayerIds = draft.selectedPlayerIds.filter((id) => eligibleIds.has(id));
  const selectedIds = new Set(selectedPlayerIds);
  const draftHistory = (draft.draftHistory.length
    ? draft.draftHistory.filter((pick) => selectedIds.has(pick.playerId))
    : selectedPlayerIds.map((playerId, index) => ({
        pick: index + 1,
        playerId,
        selectedAt: "restored",
      })))
    .map((pick, index) => ({ ...pick, pick: index + 1 }));

  return {
    ...draft,
    expansionTeam: {
      city: draft.expansionTeam.city,
      abbreviation: draft.expansionTeam.abbreviation,
    },
    protectedPlayerIds: draft.protectedPlayerIds.filter((id) => eligibleIds.has(id)),
    selectedPlayerIds,
    draftHistory,
  };
}

export function ExpansionApp({ players, teams }: ExpansionAppProps) {
  const [phase, setPhase] = useState<Phase>("landing");
  const [expansionTeam, setExpansionTeam] = useState<ExpansionTeam | null>(null);
  const [protectedByTeam, setProtectedByTeam] = useState<Record<string, string[]>>(() =>
    emptyProtectionMap(teams),
  );
  const [core, setCore] = useState<DraftCoreState>(() => createDraftCoreState());
  const [savedDraft, setSavedDraft] = useState<DraftState | null>(null);
  const [showCustom, setShowCustom] = useState(false);
  const [customCity, setCustomCity] = useState("");
  const [customAbbreviation, setCustomAbbreviation] = useState("");
  const [saveNotice, setSaveNotice] = useState<string | null>(null);

  const playerMap = useMemo(
    () => new Map(players.map((player) => [player.id, player])),
    [players],
  );
  const defaultProtections = useMemo(
    () => buildDefaultProtectionMap(players, HISTORICAL_EXPANSION_RULES),
    [players],
  );
  const eligiblePlayerCount = useMemo(
    () => players.filter((player) => player.expansionEligible).length,
    [players],
  );
  const selectedPlayers = useMemo(
    () =>
      core.selectedPlayerIds
        .map((id) => playerMap.get(id))
        .filter((player): player is Player => Boolean(player)),
    [core.selectedPlayerIds, playerMap],
  );
  const rosterSalary = useMemo(
    () => calculateRosterSalary(selectedPlayers),
    [selectedPlayers],
  );

  const currentDraftState = useMemo<DraftState | null>(() => {
    if (!expansionTeam) return null;
    return {
      expansionTeam,
      expansionRules: HISTORICAL_EXPANSION_RULES,
      protectedPlayerIds: core.protectedPlayerIds,
      selectedPlayerIds: core.selectedPlayerIds,
      existingTeamsWithPlayerLost: core.teamsWithPlayerLost,
      draftHistory: core.history,
      rosterSalary,
    };
  }, [core, expansionTeam, rosterSalary]);

  useEffect(() => {
    const restored = decodeHashDraft() ?? parseDraft(localStorage.getItem(DRAFT_STORAGE_KEY));
    if (!restored) return;
    const currentDraft = sanitizeRestoredDraft(restored, playerMap);
    const restoreTimer = window.setTimeout(() => setSavedDraft(currentDraft), 0);
    return () => window.clearTimeout(restoreTimer);
  }, [playerMap]);

  useEffect(() => {
    if (!currentDraftState || (phase !== "draft" && phase !== "final")) return;
    localStorage.setItem(DRAFT_STORAGE_KEY, serializeDraft(currentDraftState));
  }, [currentDraftState, phase]);

  const hydrateDraft = useCallback(
    (draft: DraftState) => {
      const currentDraft = sanitizeRestoredDraft(draft, playerMap);
      const history = currentDraft.draftHistory;
      const teamLossCounts = history.reduce<Record<string, number>>((counts, pick) => {
        const teamCode = playerMap.get(pick.playerId)?.teamCode;
        if (teamCode) counts[teamCode] = (counts[teamCode] ?? 0) + 1;
        return counts;
      }, {});
      setExpansionTeam(currentDraft.expansionTeam);
      setProtectedByTeam(
        protectionMapFromIds(teams, playerMap, currentDraft.protectedPlayerIds),
      );
      setCore({
        protectedPlayerIds: [...currentDraft.protectedPlayerIds],
        selectedPlayerIds: [...currentDraft.selectedPlayerIds],
        teamsWithPlayerLost: Object.keys(teamLossCounts),
        teamLossCounts,
        history,
      });
      setPhase("draft");
    },
    [playerMap, teams],
  );

  const chooseTeam = (team: ExpansionTeam) => {
    setExpansionTeam(team);
    setPhase("setup");
  };

  const submitCustomTeam = (event: React.FormEvent) => {
    event.preventDefault();
    const abbreviation = customAbbreviation.trim().toUpperCase().slice(0, 3);
    if (!customCity.trim() || abbreviation.length !== 3) return;
    chooseTeam({
      city: customCity.trim(),
      abbreviation,
    });
  };

  const enterDraft = (map: Record<string, string[]>) => {
    const protectedPlayerIds = Object.values(map).flat();
    setProtectedByTeam(map);
    setCore(createDraftCoreState(protectedPlayerIds));
    setPhase("draft");
  };

  const saveDraftNow = useCallback(() => {
    if (!currentDraftState) return;
    localStorage.setItem(DRAFT_STORAGE_KEY, serializeDraft(currentDraftState));
    setSaveNotice("Draft saved on this device.");
    window.setTimeout(() => setSaveNotice(null), 2200);
  }, [currentDraftState]);

  const shareDraft = useCallback(async () => {
    if (!currentDraftState) return;
    const shareUrl = `${window.location.origin}${window.location.pathname}#draft=${encodeHashDraft(currentDraftState)}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setSaveNotice("Shareable draft link copied.");
    } catch {
      window.prompt("Copy this draft link", shareUrl);
    }
    window.setTimeout(() => setSaveNotice(null), 2200);
  }, [currentDraftState]);

  const startOver = () => {
    localStorage.removeItem(DRAFT_STORAGE_KEY);
    window.history.replaceState(null, "", window.location.pathname);
    setExpansionTeam(null);
    setProtectedByTeam(emptyProtectionMap(teams));
    setCore(createDraftCoreState());
    setSavedDraft(null);
    setPhase("landing");
  };

  const keepProtectionsAndRedraft = () => {
    setCore(createDraftCoreState(core.protectedPlayerIds));
    setPhase("draft");
  };

  if (phase === "landing") {
    return (
      <main className="landing-shell">
        <div className="landing-court" aria-hidden="true" />
        <nav className="landing-nav">
          <button className="wordmark" onClick={() => setPhase("landing")}>
            <span className="wordmark-mark">ED</span>
            <span>EXPANSION DRAFT ROOM</span>
          </button>
          <span className="season-chip">2025–26 STATS</span>
        </nav>

        <section className="hero">
          <div className="hero-copy">
            <p className="eyebrow"><span /> DATA, NOT OPINIONS.</p>
            <h1>BUILD THE NBA&apos;S<br /><em>NEXT TEAM</em></h1>
            <p className="hero-subtitle">
              Create an expansion franchise and draft your roster from the NBA&apos;s available players.
            </p>
            <div className="hero-actions">
              <button className="button button-primary button-large" onClick={() => setPhase("franchise")}>START DRAFT <span>→</span></button>
              <span className="hero-facts">30 TEAMS · {eligiblePlayerCount} PRE-DRAFT ELIGIBLE · YOU&apos;RE THE GM</span>
            </div>
            {savedDraft && (
              <div className="continue-strip">
                <div>
                  <span>Draft on this device</span>
                  <strong>{savedDraft.expansionTeam.city}</strong>
                  <small>{savedDraft.selectedPlayerIds.length} players selected</small>
                </div>
                <button className="button button-light" onClick={() => hydrateDraft(savedDraft)}>CONTINUE DRAFT</button>
              </div>
            )}
          </div>
          <div className="hero-board" aria-label="Product facts">
            <div className="board-top"><span>EXPANSION FILE</span><span>SCENARIO 01</span></div>
            <div className="board-team"><span className="board-abbr">SEA</span><div><small>YOUR FRANCHISE</small><strong>SEATTLE</strong></div></div>
            <div className="board-rule"><span>PROTECTED / TEAM</span><strong>08</strong></div>
            <div className="board-rule"><span>MAX LOSS / TEAM</span><strong>01</strong></div>
            <div className="board-rule"><span>MIN. SELECTIONS</span><strong>14</strong></div>
            <div className="board-footer">PRE-DRAFT POOL · INCOMING ROOKIES EXCLUDED</div>
          </div>
        </section>

        <section className="three-steps" aria-label="How it works">
          {[
            ["01", "CHOOSE YOUR MARKET", "Seattle, Las Vegas, or enter your own city."],
            ["02", "SEE WHO'S AVAILABLE", "Explore the players left unprotected around the NBA."],
            ["03", "DRAFT YOUR TEAM", "Use statistics and contracts. Make every decision yourself."],
          ].map(([number, title, description]) => (
            <article key={number}>
              <span>{number}</span><div><h2>{title}</h2><p>{description}</p></div>
            </article>
          ))}
        </section>
      </main>
    );
  }

  if (phase === "franchise") {
    return (
      <main className="setup-shell">
        <SetupHeader step="01 / 03" title="CHOOSE YOUR MARKET" onBack={() => setPhase("landing")} />
        <section className="setup-content franchise-content">
          <div className="section-heading"><p className="eyebrow"><span /> EXPANSION MARKET</p><h1>Where are you setting up shop?</h1><p>Choose a launch city. The badge is fictional and uses only your abbreviation.</p></div>
          <div className="franchise-grid">
            {presetTeams.map((team, index) => (
              <button className="franchise-tile" key={team.abbreviation} onClick={() => chooseTeam(team)}>
                <span className={`identity-badge identity-${index}`}>{team.abbreviation}</span>
                <span className="tile-kicker">PRESET MARKET</span>
                <strong>{team.city}</strong>
                <span className="tile-action">SELECT CITY →</span>
              </button>
            ))}
            <button className="franchise-tile franchise-custom" onClick={() => setShowCustom((value) => !value)}>
              <span className="identity-badge identity-custom">+</span>
              <span className="tile-kicker">CUSTOM MARKET</span>
              <strong>Create my own</strong>
              <small>City and 3-letter abbreviation</small>
              <span className="tile-action">SET MARKET →</span>
            </button>
          </div>
          {showCustom && (
            <form className="custom-team-form" onSubmit={submitCustomTeam}>
              <label>CITY<input value={customCity} onChange={(event) => setCustomCity(event.target.value)} placeholder="Vancouver" required /></label>
              <label>3-LETTER ABBREVIATION<input value={customAbbreviation} onChange={(event) => setCustomAbbreviation(event.target.value.toUpperCase().replace(/[^A-Z]/g, "").slice(0, 3))} placeholder="VAN" minLength={3} maxLength={3} required /></label>
              <div className="custom-preview"><span>{customAbbreviation || "---"}</span><small>MARKET PREVIEW</small></div>
              <button className="button button-primary" type="submit">USE THIS MARKET →</button>
            </form>
          )}
        </section>
      </main>
    );
  }

  if (phase === "setup" && expansionTeam) {
    return (
      <main className="setup-shell">
        <SetupHeader step="02 / 03" title="CHOOSE YOUR SCENARIO" onBack={() => setPhase("franchise")} team={expansionTeam} />
        <section className="setup-content scenario-content">
          <div className="section-heading"><p className="eyebrow"><span /> PLAYER PROTECTION</p><h1>How do you want to build the pool?</h1><p>Use a transparent default scenario or control every team&apos;s protected list yourself.</p></div>
          <div className="scenario-grid">
            <article className="scenario-card scenario-featured">
              <div className="scenario-label">QUICK START · RECOMMENDED</div>
              <h2>Generate protected lists</h2>
              <p>We&apos;ve created a default protection scenario so you can start drafting immediately. It uses declared roster role, minutes, age, and contract years—no grades or player values.</p>
              <ul><li>Eight protected players per team</li><li>At least one eligible player exposed</li><li>Incoming 2026 rookies excluded</li><li>Every protection can be changed</li></ul>
              <button className="button button-primary button-wide" onClick={() => enterDraft(defaultProtections)}>START WITH DEFAULT PROTECTIONS →</button>
              <button className="text-button" onClick={() => { setProtectedByTeam(defaultProtections); setPhase("protections"); }}>REVIEW &amp; EDIT FIRST</button>
            </article>
            <article className="scenario-card">
              <div className="scenario-label">POWER USER</div>
              <h2>Choose every team&apos;s protections</h2>
              <p>Start with a blank league board and determine which players every existing franchise makes available.</p>
              <ul><li>All 30 teams in one board</li><li>Automatic rule enforcement</li><li>Auto-set individual teams anytime</li></ul>
              <button className="button button-outline button-wide" onClick={() => { setProtectedByTeam(emptyProtectionMap(teams)); setPhase("protections"); }}>OPEN PROTECTION BOARD →</button>
            </article>
          </div>
          <aside className="rules-note"><span>HISTORICAL MODE · PRE-DRAFT</span><p>{HISTORICAL_EXPANSION_RULES.disclaimer} This scenario occurs before the 2026 NBA Draft, so its incoming class is not part of the player pool.</p><details><summary>What is not confirmed?</summary><ul>{RULE_UNCERTAINTIES.map((item) => <li key={item}>{item}</li>)}</ul></details></aside>
        </section>
      </main>
    );
  }

  if (phase === "protections" && expansionTeam) {
    return (
      <ProtectionBoard
        players={players}
        teams={teams}
        rules={HISTORICAL_EXPANSION_RULES}
        expansionTeam={expansionTeam}
        protectedByTeam={protectedByTeam}
        onChange={setProtectedByTeam}
        onBack={() => setPhase("setup")}
        onBegin={() => enterDraft(protectedByTeam)}
      />
    );
  }

  if (phase === "draft" && expansionTeam) {
    return (
      <DraftRoom
        players={players}
        teams={teams}
        rules={HISTORICAL_EXPANSION_RULES}
        expansionTeam={expansionTeam}
        core={core}
        onCoreChange={setCore}
        onEditProtections={() => setPhase("protections")}
        onSave={saveDraftNow}
        onShare={shareDraft}
        onFinish={() => setPhase("final")}
        saveNotice={saveNotice}
      />
    );
  }

  if (phase === "final" && expansionTeam) {
    return (
      <FinalRoster
        team={expansionTeam}
        selectedPlayers={selectedPlayers}
        history={core.history}
        onBack={() => setPhase("draft")}
        onShare={shareDraft}
        onRedraft={keepProtectionsAndRedraft}
        onStartOver={startOver}
        saveNotice={saveNotice}
      />
    );
  }

  return null;
}

function SetupHeader({
  step,
  title,
  onBack,
  team,
}: {
  step: string;
  title: string;
  onBack: () => void;
  team?: ExpansionTeam;
}) {
  return (
    <header className="setup-header">
      <button className="back-button" onClick={onBack}>← BACK</button>
      <div><span>{step}</span><strong>{title}</strong></div>
      {team ? <div className="mini-team"><span>{team.abbreviation}</span><div><small>EXPANSION TEAM</small><strong>{team.city}</strong></div></div> : <div className="header-rule">HISTORICAL RULES</div>}
    </header>
  );
}
