"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { DraftRoom } from "@/components/DraftRoom";
import { FinalRoster } from "@/components/FinalRoster";
import { ProtectionBoard } from "@/components/ProtectionBoard";
import { HISTORICAL_EXPANSION_RULES } from "@/lib/expansionRules";
import { createDraftCoreState, type DraftCoreState } from "@/lib/draftValidation";
import { DRAFT_STORAGE_KEY, parseDraft, serializeDraft } from "@/lib/persistence";
import { buildDefaultProtectionMap } from "@/lib/protectionLogic";
import { calculateRosterSalary } from "@/lib/salaryCalculations";
import type { DraftState, ExistingTeam, ExpansionTeam, Player } from "@/types";

type Phase = "landing" | "setup" | "protections" | "draft" | "final";

interface ExpansionAppProps {
  players: Player[];
  teams: ExistingTeam[];
}

const DEFAULT_EXPANSION_TEAM: ExpansionTeam = {
  city: "Seattle",
  abbreviation: "SEA",
};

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
  const [phase, setPhase] = useState<Phase>("setup");
  const [expansionTeam, setExpansionTeam] = useState<ExpansionTeam>(DEFAULT_EXPANSION_TEAM);
  const [protectedByTeam, setProtectedByTeam] = useState<Record<string, string[]>>(() =>
    emptyProtectionMap(teams),
  );
  const [core, setCore] = useState<DraftCoreState>(() => createDraftCoreState());
  const [savedDraft, setSavedDraft] = useState<DraftState | null>(null);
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

  const currentDraftState = useMemo<DraftState>(() => {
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

  const beginNewDraft = () => {
    setExpansionTeam(DEFAULT_EXPANSION_TEAM);
    setProtectedByTeam(emptyProtectionMap(teams));
    setCore(createDraftCoreState());
    setPhase("setup");
  };

  const enterDraft = (map: Record<string, string[]>) => {
    const protectedPlayerIds = Object.values(map).flat();
    setProtectedByTeam(map);
    setCore(createDraftCoreState(protectedPlayerIds));
    setPhase("draft");
  };

  const saveDraftNow = useCallback(() => {
    localStorage.setItem(DRAFT_STORAGE_KEY, serializeDraft(currentDraftState));
    setSaveNotice("Draft saved on this device.");
    window.setTimeout(() => setSaveNotice(null), 2200);
  }, [currentDraftState]);

  const shareDraft = useCallback(async () => {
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
    setExpansionTeam(DEFAULT_EXPANSION_TEAM);
    setProtectedByTeam(emptyProtectionMap(teams));
    setCore(createDraftCoreState());
    setSavedDraft(null);
    setPhase("setup");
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
              <button className="button button-primary button-large" onClick={beginNewDraft}>START DRAFT <span>→</span></button>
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
            <div className="board-footer">PRE-DRAFT POOL · RFAS INCLUDED · INCOMING ROOKIES EXCLUDED</div>
          </div>
        </section>

        <section className="draft-steps" aria-label="How it works">
          {[
            ["01", "SET PROTECTIONS", "Use the default scenario or control every protected list."],
            ["02", "DRAFT YOUR TEAM", "Explore the available pool and make every decision yourself."],
          ].map(([number, title, description]) => (
            <article key={number}>
              <span>{number}</span><div><h2>{title}</h2><p>{description}</p></div>
            </article>
          ))}
        </section>
      </main>
    );
  }

  if (phase === "setup") {
    return (
      <main className="setup-shell">
        <SetupHeader step="01 / 02" title="CHOOSE YOUR SCENARIO" onBack={() => setPhase("landing")} team={expansionTeam} />
        <section className="setup-content scenario-content">
          <div className="section-heading"><p className="eyebrow"><span /> PLAYER PROTECTION</p><h1>How do you want to build the pool?</h1><p>Use a transparent default scenario or control every team&apos;s protected list yourself.</p></div>
          <div className="scenario-grid">
            <article className="scenario-card scenario-featured">
              <div className="scenario-label">QUICK START · RECOMMENDED</div>
              <h2>Generate protected lists</h2>
              <button className="button button-primary button-wide" onClick={() => enterDraft(defaultProtections)}>START WITH DEFAULT PROTECTIONS →</button>
              <button className="text-button" onClick={() => { setProtectedByTeam(defaultProtections); setPhase("protections"); }}>REVIEW &amp; EDIT FIRST</button>
            </article>
            <article className="scenario-card">
              <div className="scenario-label">POWER USER</div>
              <h2>Choose every team&apos;s protections</h2>
              <button className="button button-outline button-wide" onClick={() => { setProtectedByTeam(emptyProtectionMap(teams)); setPhase("protections"); }}>OPEN PROTECTION BOARD →</button>
            </article>
          </div>
          <section className="rules-overview" aria-labelledby="rules-overview-title">
            <div className="rules-overview-heading">
              <p className="eyebrow"><span /> THE BASICS</p>
              <h2 id="rules-overview-title">How the expansion draft works</h2>
              <p>This simulator uses the NBA&apos;s 2004 Charlotte expansion framework as its historical model.</p>
            </div>
            <ol className="rules-overview-grid">
              <li><span>01</span><div><strong>Teams protect eight</strong><p>Each existing team shields eight eligible players and must leave at least one available.</p></div></li>
              <li><span>02</span><div><strong>Build the player pool</strong><p>Every eligible player who is not protected becomes available to the expansion team.</p></div></li>
              <li><span>03</span><div><strong>One player per team</strong><p>Once you select a player, that player&apos;s former team cannot lose anyone else.</p></div></li>
              <li><span>04</span><div><strong>Draft at least 14</strong><p>Your expansion roster must contain a minimum of 14 selected players.</p></div></li>
              <li><span>05</span><div><strong>RFAs are eligible</strong><p>Restricted free agents are in the pool; if selected, they become unrestricted free agents.</p></div></li>
              <li><span>06</span><div><strong>This happens pre-draft</strong><p>Incoming 2026 rookies, unrestricted free agents, and two-way players are excluded.</p></div></li>
            </ol>
          </section>
        </section>
      </main>
    );
  }

  if (phase === "protections") {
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

  if (phase === "draft") {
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

  if (phase === "final") {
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
