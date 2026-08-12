"use client";

import { useMemo, useState } from "react";
import {
  broadPosition,
  formatCurrency,
  formatNumber,
  formatPlayerSalary,
  formatPct,
} from "@/lib/formatters";
import { calculateAverageAge, calculateRosterSalary } from "@/lib/salaryCalculations";
import type { ExpansionTeam, Player } from "@/types";

interface RosterSidebarProps {
  team: ExpansionTeam;
  players: Player[];
  onOpenPlayer: (player: Player) => void;
  onUndo: () => void;
  onFinish: () => void;
}

export function RosterSidebar({ team, players, onOpenPlayer, onUndo, onFinish }: RosterSidebarProps) {
  const [view, setView] = useState<"list" | "depth">("list");
  const groups = useMemo(() => {
    const next: Record<"Guards" | "Wings" | "Bigs", Player[]> = { Guards: [], Wings: [], Bigs: [] };
    for (const player of players) next[broadPosition(player)].push(player);
    return next;
  }, [players]);
  const salary = calculateRosterSalary(players);
  const avgAge = calculateAverageAge(players);
  const avgPts = players.length
    ? players.reduce((total, player) => total + (player.traditionalStats?.ppg ?? 0), 0) / players.length
    : 0;
  const tsPlayers = players.filter((player) => player.advancedStats);
  const avgTs = tsPlayers.length
    ? tsPlayers.reduce((total, player) => total + (player.advancedStats?.tsPct ?? 0), 0) / tsPlayers.length
    : 0;

  return (
    <aside className="roster-sidebar">
      <div className="roster-title"><div><span>{team.abbreviation}</span><div><small>YOUR EXPANSION TEAM</small><strong>{team.city.toUpperCase()}</strong></div></div><b>{players.length}</b></div>
      <div className="roster-tabs"><button className={view === "list" ? "active" : ""} onClick={() => setView("list")}>LIST</button><button className={view === "depth" ? "active" : ""} onClick={() => setView("depth")}>DEPTH CHART</button></div>
      <div className="roster-scroll">
        {players.length === 0 ? (
          <div className="empty-roster"><span>01</span><h3>YOUR FIRST PICK</h3><p>Select any available player. Their former team will then reach its historical loss limit.</p></div>
        ) : view === "list" ? (
          (Object.entries(groups) as [keyof typeof groups, Player[]][]).map(([group, groupPlayers]) => groupPlayers.length > 0 && (
            <section className="roster-group" key={group}><h3>{group.toUpperCase()} <span>{groupPlayers.length}</span></h3>{groupPlayers.map((player) => <button key={player.id} onClick={() => onOpenPlayer(player)}><span className="roster-slot">{player.position}</span><span><strong>{player.name}</strong><small>{player.teamCode} · {formatPlayerSalary(player)}</small></span><i>›</i></button>)}</section>
          ))
        ) : (
          <div className="depth-chart">
            {["PG", "SG", "SF", "PF", "C"].map((position) => {
              const positionPlayers = players.filter((player) => player.eligiblePositions.includes(position));
              return <section key={position}><h3>{position}</h3>{positionPlayers.length ? positionPlayers.map((player) => <button key={player.id} onClick={() => onOpenPlayer(player)}>{player.name}<small>{player.teamCode}</small></button>) : <span className="empty-slot">OPEN</span>}</section>;
            })}
          </div>
        )}
      </div>
      <div className="roster-facts"><span><small>PAYROLL</small><strong>{formatCurrency(salary)}</strong></span><span><small>AVG AGE</small><strong>{players.length ? formatNumber(avgAge) : "—"}</strong></span><span><small>AVG PPG</small><strong>{players.length ? formatNumber(avgPts) : "—"}</strong></span><span><small>AVG TS%</small><strong>{tsPlayers.length ? formatPct(avgTs) : "—"}</strong></span></div>
      <div className="roster-actions"><button className="button button-dark" disabled={!players.length} onClick={onUndo}>↶ UNDO LAST</button><button className="button button-primary" disabled={players.length < 14} onClick={onFinish}>FINALIZE ROSTER</button></div>
      {players.length < 14 && <p className="finish-note">{14 - players.length} more selection{14 - players.length === 1 ? "" : "s"} required to finalize.</p>}
    </aside>
  );
}
