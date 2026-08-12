"use client";

import { useMemo } from "react";
import {
  broadPosition,
  formatCurrency,
  formatNumber,
  formatPct,
} from "@/lib/formatters";
import { calculateAverageAge, calculateRosterSalary } from "@/lib/salaryCalculations";
import type { DraftPick, ExpansionTeam, Player } from "@/types";

interface FinalRosterProps {
  team: ExpansionTeam;
  selectedPlayers: Player[];
  history: DraftPick[];
  onBack: () => void;
  onShare: () => void;
  onRedraft: () => void;
  onStartOver: () => void;
  saveNotice: string | null;
}

const slots = ["PG", "SG", "SF", "PF", "C"];

export function FinalRoster({
  team,
  selectedPlayers,
  history,
  onBack,
  onShare,
  onRedraft,
  onStartOver,
  saveNotice,
}: FinalRosterProps) {
  const starters = useMemo(() => {
    const used = new Set<string>();
    return slots.map((slot) => {
      const player = selectedPlayers.find(
        (candidate) => !used.has(candidate.id) && candidate.eligiblePositions.includes(slot),
      );
      if (player) used.add(player.id);
      return { slot, player: player ?? null };
    });
  }, [selectedPlayers]);
  const starterIds = new Set(starters.map(({ player }) => player?.id).filter(Boolean));
  const bench = selectedPlayers.filter((player) => !starterIds.has(player.id));
  const salary = calculateRosterSalary(selectedPlayers);
  const age = calculateAverageAge(selectedPlayers);
  const totalMpg = selectedPlayers.reduce(
    (total, player) => total + (player.traditionalStats?.mpg ?? 0),
    0,
  );
  const groups = selectedPlayers.reduce<Record<string, number>>(
    (counts, player) => {
      const group = broadPosition(player);
      counts[group] = (counts[group] ?? 0) + 1;
      return counts;
    },
    {},
  );

  return (
    <main className="final-shell">
      <header className="final-header">
        <button className="back-button" onClick={onBack}>← DRAFT ROOM</button>
        <div className="final-wordmark"><span>{team.abbreviation}</span><div><small>EXPANSION DRAFT · FINAL ROSTER</small><strong>{team.city.toUpperCase()}</strong></div></div>
        <button className="button button-primary" onClick={onShare}>COPY SHARE LINK</button>
      </header>
      {saveNotice && <div className="notice-bar">{saveNotice}</div>}

      <section className="final-hero">
        <p className="eyebrow"><span /> YOUR EXPANSION ROSTER</p>
        <h1><em>{team.city.toUpperCase()}</em></h1>
        <p>{selectedPlayers.length} players selected under the historical expansion-rule scenario.</p>
      </section>

      <section className="final-summary">
        <span><small>PLAYERS SELECTED</small><strong>{selectedPlayers.length}</strong></span>
        <span><small>TOTAL PAYROLL</small><strong>{formatCurrency(salary)}</strong></span>
        <span><small>AVERAGE AGE</small><strong>{formatNumber(age)}</strong></span>
        <span><small>LAST-YEAR MPG</small><strong>{formatNumber(totalMpg)}</strong></span>
        <span><small>POSITION MIX</small><strong>{groups.Guards ?? 0}G · {groups.Wings ?? 0}W · {groups.Bigs ?? 0}B</strong></span>
      </section>

      <section className="final-lineup">
        <div className="lineup-heading"><span>DEPTH BOARD</span><h2>STARTERS</h2><p>Players are placed in the first eligible open slot for organization only.</p></div>
        <div className="starter-grid">
          {starters.map(({ slot, player }) => (
            <article key={slot}><span className="starter-slot">{slot}</span>{player ? <><div className="starter-monogram">{player.name.split(" ").map((part) => part[0]).slice(0, 2).join("")}</div><h3>{player.name}</h3><p>{player.teamCode} · AGE {player.age}</p><strong>{formatCurrency(player.contract.currentSalary)}</strong><div><span>{formatNumber(player.traditionalStats?.ppg)} PTS</span><span>{formatNumber(player.traditionalStats?.rpg)} REB</span><span>{formatNumber(player.traditionalStats?.apg)} AST</span></div></> : <div className="open-starter">OPEN</div>}</article>
          ))}
        </div>
      </section>

      <section className="final-roster-table-section">
        <div className="lineup-heading"><span>FULL ROSTER</span><h2>BENCH &amp; ADDITIONAL PLAYERS</h2></div>
        <div className="final-table-wrap"><table className="final-table"><thead><tr><th>PICK</th><th>PLAYER</th><th>FROM</th><th>POS</th><th>AGE</th><th>SALARY</th><th>YRS</th><th>MPG</th><th>PTS</th><th>REB</th><th>AST</th><th>TS%</th></tr></thead><tbody>{bench.map((player) => <tr key={player.id}><td>{history.find((pick) => pick.playerId === player.id)?.pick ?? "—"}</td><td><strong>{player.name}</strong></td><td>{player.teamCode}</td><td>{player.position}</td><td>{player.age}</td><td>{formatCurrency(player.contract.currentSalary)}</td><td>{player.contract.yearsRemaining}</td><td>{formatNumber(player.traditionalStats?.mpg)}</td><td>{formatNumber(player.traditionalStats?.ppg)}</td><td>{formatNumber(player.traditionalStats?.rpg)}</td><td>{formatNumber(player.traditionalStats?.apg)}</td><td>{formatPct(player.advancedStats?.tsPct)}</td></tr>)}</tbody></table></div>
      </section>

      <section className="run-it-back"><p className="eyebrow"><span /> NEW SCENARIO</p><h2>RUN IT BACK</h2><p>Draft a different roster from the same player pool, or start from a new franchise and protection scenario.</p><div><button className="button button-primary button-large" onClick={onRedraft}>KEEP PROTECTIONS, REDRAFT →</button><button className="button button-light button-large" onClick={onStartOver}>NEW EXPANSION DRAFT</button></div></section>
      <footer className="final-disclaimer">Statistics: 2025–26 NBA Regular Season · Contracts: 2026–27 · Incoming 2026 rookies excluded in this pre-draft scenario · No grades, rankings, recommendations, or projections are generated.</footer>
    </main>
  );
}
