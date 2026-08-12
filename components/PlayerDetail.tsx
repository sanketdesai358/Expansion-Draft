"use client";

import { contractStatusLabel, formatCurrency, formatNumber, formatPct } from "@/lib/formatters";
import type { Player } from "@/types";

interface PlayerDetailProps {
  player: Player | null;
  disabledReason?: string | null;
  onSelect: (player: Player) => void;
  onClose?: () => void;
}

const definitions = {
  "TS%": "True Shooting Percentage accounts for two-point field goals, three-point field goals, and free throws.",
  "USG%": "Estimated percentage of team possessions used by a player while on the floor.",
  "Net": "Team points per 100 possessions scored minus allowed while the player was on the floor.",
};

export function PlayerDetail({ player, disabledReason, onSelect, onClose }: PlayerDetailProps) {
  if (!player) {
    return (
      <aside className="player-detail empty-detail">
        <div className="empty-detail-mark">+</div>
        <h2>SELECT A PLAYER</h2>
        <p>Choose any row to open full statistics and contract details.</p>
      </aside>
    );
  }

  const stats = player.traditionalStats;
  const advanced = player.advancedStats;
  return (
    <aside className="player-detail">
      <div className="detail-topline"><span>PLAYER FILE</span>{onClose && <button onClick={onClose} aria-label="Close player details">×</button>}</div>
      <div className="player-identity">
        <span className="player-monogram">{player.name.split(" ").map((part) => part[0]).slice(0, 2).join("")}</span>
        <div><small>{player.teamCode} · FORMER TEAM</small><h2>{player.name}</h2><p>{player.position} · AGE {player.age}{player.height ? ` · ${player.height}` : ""}</p></div>
      </div>

      <section className="detail-section">
        <header><span>LAST SEASON</span><small>2025–26 REGULAR SEASON</small></header>
        {stats ? (
          <>
            <div className="headline-stats"><div><strong>{formatNumber(stats.ppg)}</strong><span>PTS</span></div><div><strong>{formatNumber(stats.rpg)}</strong><span>REB</span></div><div><strong>{formatNumber(stats.apg)}</strong><span>AST</span></div></div>
            <div className="mini-stat-grid">
              <span><small>GP</small><strong>{stats.gp}</strong></span>
              <span><small>GS</small><strong>{stats.gs ?? "—"}</strong></span>
              <span><small>MPG</small><strong>{formatNumber(stats.mpg)}</strong></span>
              <span><small>FG%</small><strong>{formatPct(stats.fgPct)}</strong></span>
              <span><small>3P%</small><strong>{formatPct(stats.threePct)}</strong></span>
              <span><small>FT%</small><strong>{formatPct(stats.ftPct)}</strong></span>
              <span><small>STL</small><strong>{formatNumber(stats.spg)}</strong></span>
              <span><small>BLK</small><strong>{formatNumber(stats.bpg)}</strong></span>
              <span><small>TOV</small><strong>{formatNumber(stats.tov)}</strong></span>
            </div>
          </>
        ) : <p className="data-unavailable">No 2025–26 NBA stat line matched to this current roster record.</p>}
      </section>

      <section className="detail-section">
        <header><span>ADVANCED</span><small>DESCRIPTIVE METRICS</small></header>
        {advanced ? (
          <div className="advanced-grid">
            <span title={definitions["TS%"]}><small>TS% ⓘ</small><strong>{formatPct(advanced.tsPct)}</strong></span>
            <span><small>eFG%</small><strong>{formatPct(advanced.efgPct)}</strong></span>
            <span title={definitions["USG%"]}><small>USG% ⓘ</small><strong>{formatPct(advanced.usgPct)}</strong></span>
            <span><small>AST%</small><strong>{formatPct(advanced.astPct)}</strong></span>
            <span><small>REB%</small><strong>{formatPct(advanced.rebPct)}</strong></span>
            <span><small>AST/TO</small><strong>{formatNumber(advanced.astTo, 2)}</strong></span>
            <span><small>OFF RTG</small><strong>{formatNumber(advanced.offRating)}</strong></span>
            <span><small>DEF RTG</small><strong>{formatNumber(advanced.defRating)}</strong></span>
            <span title={definitions.Net}><small>NET ⓘ</small><strong>{advanced.netRating > 0 ? "+" : ""}{formatNumber(advanced.netRating)}</strong></span>
          </div>
        ) : <p className="data-unavailable">Advanced metrics are unavailable for this player-season.</p>}
      </section>

      <section className="detail-section contract-section">
        <header><span>CONTRACT</span><small>{contractStatusLabel[player.contract.status]}</small></header>
        <div className="contract-summary"><strong>{formatCurrency(player.contract.currentSalary)}</strong><span>{player.contract.yearsRemaining} YEAR{player.contract.yearsRemaining === 1 ? "" : "S"} REMAINING</span></div>
        <div className="contract-schedule">
          {player.contract.schedule.filter((year) => year.salary > 0).map((year) => (
            <div key={year.season}><span>{year.season}{year.option !== "NONE" ? ` · ${year.option} OPTION` : ""}</span><strong>{formatCurrency(year.salary)}</strong></div>
          ))}
        </div>
      </section>

      {player.dataQualityNotes.length > 0 && <p className="quality-note">DATA NOTE · {player.dataQualityNotes.join(" ")}</p>}
      <button className="button button-primary select-player-button" disabled={Boolean(disabledReason)} onClick={() => onSelect(player)}>{disabledReason ? "UNAVAILABLE" : "SELECT PLAYER →"}</button>
      {disabledReason && <p className="disabled-reason">{disabledReason}</p>}
    </aside>
  );
}
