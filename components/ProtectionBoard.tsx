"use client";

import { useMemo, useState } from "react";
import { formatContractTerm, formatPlayerSalary } from "@/lib/formatters";
import {
  defaultProtectedIdsForTeam,
  toggleProtection,
  validateTeamProtections,
} from "@/lib/protectionLogic";
import type { ExistingTeam, ExpansionRules, ExpansionTeam, Player } from "@/types";

interface ProtectionBoardProps {
  players: Player[];
  teams: ExistingTeam[];
  rules: ExpansionRules;
  expansionTeam: ExpansionTeam;
  protectedByTeam: Record<string, string[]>;
  onChange: (next: Record<string, string[]>) => void;
  onBack: () => void;
  onBegin: () => void;
}

export function ProtectionBoard({
  players,
  teams,
  rules,
  expansionTeam,
  protectedByTeam,
  onChange,
  onBack,
  onBegin,
}: ProtectionBoardProps) {
  const [activeTeamCode, setActiveTeamCode] = useState(teams[0].code);
  const [notice, setNotice] = useState<string | null>(null);
  const [teamSearch, setTeamSearch] = useState("");

  const playersByTeam = useMemo(
    () =>
      players.reduce<Record<string, Player[]>>((map, player) => {
        (map[player.teamCode] ??= []).push(player);
        return map;
      }, {}),
    [players],
  );
  const activeTeam = teams.find((team) => team.code === activeTeamCode) ?? teams[0];
  const activePlayers = (playersByTeam[activeTeam.code] ?? [])
    .filter((player) => player.expansionEligible)
    .sort((a, b) => {
      const protectedIds = new Set(protectedByTeam[activeTeam.code] ?? []);
      return Number(protectedIds.has(b.id)) - Number(protectedIds.has(a.id)) || a.name.localeCompare(b.name);
    });
  const filteredTeams = teams.filter((team) =>
    `${team.name} ${team.code}`.toLowerCase().includes(teamSearch.toLowerCase()),
  );
  const invalidTeams = teams.filter((team) =>
    !validateTeamProtections(
      playersByTeam[team.code] ?? [],
      protectedByTeam[team.code] ?? [],
      rules,
    ).valid,
  );
  const availableCount = players.filter(
    (player) =>
      player.expansionEligible && !(protectedByTeam[player.teamCode] ?? []).includes(player.id),
  ).length;

  const toggle = (playerId: string) => {
    const result = toggleProtection(
      playersByTeam[activeTeam.code] ?? [],
      protectedByTeam[activeTeam.code] ?? [],
      playerId,
      rules,
    );
    if (result.error) {
      setNotice(result.error);
      return;
    }
    setNotice(null);
    onChange({ ...protectedByTeam, [activeTeam.code]: result.protectedPlayerIds });
  };

  const autoSetTeam = (teamCode: string) => {
    onChange({
      ...protectedByTeam,
      [teamCode]: defaultProtectedIdsForTeam(playersByTeam[teamCode] ?? [], rules),
    });
    setNotice(`${teamCode} reset to the default protection scenario.`);
  };

  const autoSetAll = () => {
    const next = Object.fromEntries(
      teams.map((team) => [
        team.code,
        defaultProtectedIdsForTeam(playersByTeam[team.code] ?? [], rules),
      ]),
    );
    onChange(next);
    setNotice("All 30 teams were set to the default protection scenario.");
  };

  return (
    <main className="protection-shell">
      <header className="draft-header protection-header">
        <div className="draft-brand"><span>{expansionTeam.abbreviation}</span><div><small>EXPANSION FILE</small><strong>{expansionTeam.city.toUpperCase()}</strong></div></div>
        <div className="draft-title"><span>02 / 02 · SETUP</span><h1>PROTECTION BOARD</h1></div>
        <div className="header-actions"><button className="button button-dark" onClick={onBack}>← SETUP</button><button className="button button-primary" disabled={invalidTeams.length > 0} onClick={onBegin}>ENTER DRAFT ROOM →</button></div>
      </header>

      <section className="protection-summary">
        <div><span>RULE SET</span><strong>Historical 2004</strong></div>
        <div><span>PROTECTED / TEAM</span><strong>{rules.protectedPlayersPerTeam}</strong></div>
        <div><span>AVAILABLE POOL</span><strong>{availableCount}</strong></div>
        <div><span>TEAMS NEEDING ATTENTION</span><strong className={invalidTeams.length ? "warning-text" : "success-text"}>{invalidTeams.length}</strong></div>
        <button className="button button-outline" onClick={autoSetAll}>AUTO SET ALL TEAMS</button>
      </section>

      {notice && <div className="notice-bar" role="status">{notice}</div>}

      <div className="protection-layout">
        <aside className="team-rail">
          <label className="compact-search"><span>⌕</span><input value={teamSearch} onChange={(event) => setTeamSearch(event.target.value)} placeholder="Find team" /></label>
          <div className="team-list">
            {filteredTeams.map((team) => {
              const validation = validateTeamProtections(
                playersByTeam[team.code] ?? [],
                protectedByTeam[team.code] ?? [],
                rules,
              );
              return (
                <button className={team.code === activeTeam.code ? "active" : ""} key={team.code} onClick={() => { setActiveTeamCode(team.code); setNotice(null); }}>
                  <span className="team-code">{team.code}</span>
                  <span><strong>{team.name}</strong><small>{validation.protectedCount} protected · {validation.exposedCount} available</small></span>
                  <i className={validation.valid ? "status-ok" : "status-warning"}>{validation.valid ? "✓" : "!"}</i>
                </button>
              );
            })}
          </div>
        </aside>

        <section className="team-protection-panel">
          <div className="team-protection-heading">
            <div><span className="large-team-code">{activeTeam.code}</span><div><p>INCUMBENT TEAM</p><h2>{activeTeam.name}</h2><span>{protectedByTeam[activeTeam.code]?.length ?? 0} OF {rules.protectedPlayersPerTeam} PROTECTED</span></div></div>
            <div className="team-panel-actions"><button className="button button-dark" onClick={() => onChange({ ...protectedByTeam, [activeTeam.code]: [] })}>RESET TEAM</button><button className="button button-outline" onClick={() => autoSetTeam(activeTeam.code)}>AUTO SET THIS TEAM</button></div>
          </div>
          <div className="protection-progress"><span style={{ width: `${Math.min(100, ((protectedByTeam[activeTeam.code]?.length ?? 0) / rules.protectedPlayersPerTeam) * 100)}%` }} /></div>
          <div className="protection-table-wrap">
            <table className="protection-table">
              <thead><tr><th>PLAYER</th><th>POS</th><th>AGE</th><th>2026–27 SALARY</th><th>CONTRACT</th><th>STATUS</th></tr></thead>
              <tbody>
                {activePlayers.map((player) => {
                  const isProtected = (protectedByTeam[activeTeam.code] ?? []).includes(player.id);
                  return (
                    <tr key={player.id} onClick={() => toggle(player.id)}>
                      <td><strong>{player.name}</strong><small>{player.depthRole.toLowerCase()}</small></td>
                      <td>{player.position}</td>
                      <td>{player.age}</td>
                      <td>{formatPlayerSalary(player)}</td>
                      <td>{formatContractTerm(player)}</td>
                      <td><button className={isProtected ? "protection-toggle protected" : "protection-toggle available"} onClick={(event) => { event.stopPropagation(); toggle(player.id); }}>{isProtected ? "▣ PROTECTED" : "+ AVAILABLE"}</button></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="source-footnote">Pre-draft scenario. Restricted free agents are eligible; incoming 2026 rookies, unrestricted free agents, two-way players, and other players without a verified 2026–27 standard contract are excluded.</p>
        </section>
      </div>
    </main>
  );
}
