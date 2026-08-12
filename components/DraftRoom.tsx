"use client";

import { useMemo, useState } from "react";
import { PlayerDetail } from "@/components/PlayerDetail";
import { RosterSidebar } from "@/components/RosterSidebar";
import {
  selectPlayer,
  undoLastPick,
  validateSelection,
  type DraftCoreState,
} from "@/lib/draftValidation";
import {
  contractStatusLabel,
  formatContractTerm,
  formatCurrency,
  formatNumber,
  formatPlayerSalary,
  formatPct,
} from "@/lib/formatters";
import { calculateRosterSalary } from "@/lib/salaryCalculations";
import type { ExistingTeam, ExpansionRules, ExpansionTeam, Player } from "@/types";

type RateMode = "traditional" | "per36" | "per100";
type ViewMode = "players" | "teams" | "history";
type SortKey = "name" | "team" | "position" | "age" | "salary" | "mpg" | "pts" | "reb" | "ast" | "ts" | "three" | "usg" | "net" | "years";

interface DraftRoomProps {
  players: Player[];
  teams: ExistingTeam[];
  rules: ExpansionRules;
  expansionTeam: ExpansionTeam;
  core: DraftCoreState;
  onCoreChange: (state: DraftCoreState) => void;
  onEditProtections: () => void;
  onSave: () => void;
  onShare: () => void;
  onFinish: () => void;
  saveNotice: string | null;
}

const positionOptions = ["PG", "SG", "SF", "PF", "C"];

function sortValue(player: Player, key: SortKey, rateMode: RateMode): string | number {
  const rate = rateMode === "per36" ? player.per36Stats : rateMode === "per100" ? player.per100Stats : null;
  switch (key) {
    case "name": return player.name;
    case "team": return player.teamCode;
    case "position": return player.position;
    case "age": return player.age;
    case "salary": return player.contract.currentSalary;
    case "mpg": return player.traditionalStats?.mpg ?? -1;
    case "pts": return rate?.pts ?? player.traditionalStats?.ppg ?? -1;
    case "reb": return rate?.reb ?? player.traditionalStats?.rpg ?? -1;
    case "ast": return rate?.ast ?? player.traditionalStats?.apg ?? -1;
    case "ts": return player.advancedStats?.tsPct ?? -1;
    case "three": return player.traditionalStats?.threePct ?? -1;
    case "usg": return player.advancedStats?.usgPct ?? -1;
    case "net": return player.advancedStats?.netRating ?? -999;
    case "years": return player.contract.yearsRemaining;
  }
}

export function DraftRoom({
  players,
  teams,
  rules,
  expansionTeam,
  core,
  onCoreChange,
  onEditProtections,
  onSave,
  onShare,
  onFinish,
  saveNotice,
}: DraftRoomProps) {
  const [search, setSearch] = useState("");
  const [positions, setPositions] = useState<string[]>([]);
  const [teamFilter, setTeamFilter] = useState("ALL");
  const [maxAge, setMaxAge] = useState(45);
  const [maxSalary, setMaxSalary] = useState(70);
  const [minimumMpg, setMinimumMpg] = useState(0);
  const [minimumGp, setMinimumGp] = useState(0);
  const [contractLength, setContractLength] = useState("ALL");
  const [contractType, setContractType] = useState("ALL");
  const [rateMode, setRateMode] = useState<RateMode>("traditional");
  const [viewMode, setViewMode] = useState<ViewMode>("players");
  const [sortKey, setSortKey] = useState<SortKey>("mpg");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("desc");
  const [selectedPlayer, setSelectedPlayer] = useState<Player | null>(null);
  const [confirmingPlayer, setConfirmingPlayer] = useState<Player | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [mobileTab, setMobileTab] = useState<"players" | "player" | "team">("players");
  const [showFilters, setShowFilters] = useState(false);

  const playerMap = useMemo(() => new Map(players.map((player) => [player.id, player])), [players]);
  const protectedSet = useMemo(() => new Set(core.protectedPlayerIds), [core.protectedPlayerIds]);
  const selectedSet = useMemo(() => new Set(core.selectedPlayerIds), [core.selectedPlayerIds]);
  const selectedPlayers = core.selectedPlayerIds.map((id) => playerMap.get(id)).filter((player): player is Player => Boolean(player));
  const payroll = calculateRosterSalary(selectedPlayers);
  const historicalCapReference = 164_961_000 * (rules.yearOneExpansionCapPct ?? 1);

  const availablePlayers = useMemo(() => {
    const filtered = players.filter((player) => {
      if (!player.expansionEligible || protectedSet.has(player.id) || selectedSet.has(player.id)) return false;
      if ((core.teamLossCounts[player.teamCode] ?? 0) >= rules.maxPlayersLostPerExistingTeam) return false;
      if (search && !player.name.toLowerCase().includes(search.toLowerCase())) return false;
      if (positions.length && !positions.some((position) => player.eligiblePositions.includes(position))) return false;
      if (teamFilter !== "ALL" && player.teamCode !== teamFilter) return false;
      if (player.age > maxAge) return false;
      if (player.contract.currentSalary > maxSalary * 1_000_000) return false;
      if ((player.traditionalStats?.mpg ?? 0) < minimumMpg) return false;
      if ((player.traditionalStats?.gp ?? 0) < minimumGp) return false;
      if (contractLength !== "ALL") {
        const years = player.contract.yearsRemaining;
        if (contractLength === "1" && years !== 1) return false;
        if (contractLength === "2" && years !== 2) return false;
        if (contractLength === "3" && years !== 3) return false;
        if (contractLength === "4" && years < 4) return false;
      }
      if (contractType !== "ALL" && player.contract.status !== contractType) return false;
      return true;
    });
    return filtered.sort((a, b) => {
      const aValue = sortValue(a, sortKey, rateMode);
      const bValue = sortValue(b, sortKey, rateMode);
      const result = typeof aValue === "string" && typeof bValue === "string"
        ? aValue.localeCompare(bValue)
        : Number(aValue) - Number(bValue);
      return sortDirection === "asc" ? result : -result;
    });
  }, [players, protectedSet, selectedSet, core.teamLossCounts, rules.maxPlayersLostPerExistingTeam, search, positions, teamFilter, maxAge, maxSalary, minimumMpg, minimumGp, contractLength, contractType, sortKey, sortDirection, rateMode]);

  const setSort = (key: SortKey) => {
    if (key === sortKey) setSortDirection((direction) => direction === "asc" ? "desc" : "asc");
    else { setSortKey(key); setSortDirection(key === "name" || key === "team" || key === "position" ? "asc" : "desc"); }
  };

  const openPlayer = (player: Player) => {
    setSelectedPlayer(player);
    setMobileTab("player");
  };

  const requestSelection = (player: Player) => {
    const reason = validateSelection(core, player, rules);
    if (reason) { setNotice(reason); return; }
    setConfirmingPlayer(player);
  };

  const confirmSelection = () => {
    if (!confirmingPlayer) return;
    const result = selectPlayer(core, confirmingPlayer, rules);
    if (!result.ok) { setNotice(result.message); setConfirmingPlayer(null); return; }
    onCoreChange(result.state);
    setNotice(`${expansionTeam.city} selected ${confirmingPlayer.name}. ${confirmingPlayer.teamName} has reached its loss limit.`);
    setConfirmingPlayer(null);
    setSelectedPlayer(null);
    setMobileTab("players");
  };

  const undo = () => {
    const lastPlayer = playerMap.get(core.history.at(-1)?.playerId ?? "");
    onCoreChange(undoLastPick(core, playerMap));
    setNotice(lastPlayer ? `${lastPlayer.name} was returned to the player pool.` : null);
  };

  const resetFilters = () => {
    setSearch(""); setPositions([]); setTeamFilter("ALL"); setMaxAge(45); setMaxSalary(70);
    setMinimumMpg(0); setMinimumGp(0); setContractLength("ALL"); setContractType("ALL");
  };

  return (
    <main className="draft-shell">
      <header className="draft-header">
        <div className="draft-brand"><span>{expansionTeam.abbreviation}</span><div><small>EXPANSION FRANCHISE</small><strong>{expansionTeam.city.toUpperCase()}</strong></div></div>
        <div className="draft-title"><span>HISTORICAL RULES · LIVE</span><h1>EXPANSION DRAFT</h1></div>
        <div className="draft-totals"><div><small>PLAYERS</small><strong>{selectedPlayers.length} <i>/ 14 MIN</i></strong></div><div><small>PAYROLL</small><strong>{formatCurrency(payroll)}</strong></div><div title="Historical NBA expansion teams have operated under modified salary-cap rules. Future expansion rules have not yet been finalized."><small>HISTORICAL CAP REF. ⓘ</small><strong>{formatCurrency(historicalCapReference)}</strong></div></div>
        <div className="header-actions"><button className="button button-dark" onClick={onEditProtections}>PROTECTIONS</button><button className="button button-dark" onClick={onSave}>SAVE</button><button className="button button-primary" onClick={onShare}>SHARE</button></div>
      </header>

      {(notice || saveNotice) && <div className="notice-bar draft-notice" role="status">{saveNotice ?? notice}<button onClick={() => setNotice(null)} aria-label="Dismiss">×</button></div>}

      <nav className="mobile-tabs"><button className={mobileTab === "players" ? "active" : ""} onClick={() => setMobileTab("players")}>PLAYERS</button><button className={mobileTab === "player" ? "active" : ""} onClick={() => setMobileTab("player")}>PLAYER</button><button className={mobileTab === "team" ? "active" : ""} onClick={() => setMobileTab("team")}>MY TEAM <span>{selectedPlayers.length}</span></button></nav>

      <div className="draft-layout">
        <aside className={`filter-sidebar ${showFilters ? "open" : ""}`}>
          <div className="filter-heading"><h2>FILTERS</h2><button onClick={resetFilters}>RESET</button></div>
          <FilterSection label="POSITION"><div className="position-filter">{positionOptions.map((position) => <button className={positions.includes(position) ? "active" : ""} key={position} onClick={() => setPositions((current) => current.includes(position) ? current.filter((value) => value !== position) : [...current, position])}>{position}</button>)}</div></FilterSection>
          <FilterSection label="FORMER TEAM"><select value={teamFilter} onChange={(event) => setTeamFilter(event.target.value)}><option value="ALL">All 30 teams</option>{teams.map((team) => <option key={team.code} value={team.code}>{team.code} · {team.nickname}</option>)}</select></FilterSection>
          <FilterSection label={`MAX AGE · ${maxAge}`}><input type="range" min="19" max="45" value={maxAge} onChange={(event) => setMaxAge(Number(event.target.value))} /><div className="range-labels"><span>19</span><span>45</span></div></FilterSection>
          <FilterSection label={`MAX SALARY · $${maxSalary}M`}><input type="range" min="1" max="70" value={maxSalary} onChange={(event) => setMaxSalary(Number(event.target.value))} /><div className="range-labels"><span>$1M</span><span>$70M</span></div></FilterSection>
          <FilterSection label="CONTRACT LENGTH"><select value={contractLength} onChange={(event) => setContractLength(event.target.value)}><option value="ALL">Any length</option><option value="1">Expiring</option><option value="2">2 years</option><option value="3">3 years</option><option value="4">4+ years</option></select></FilterSection>
          <FilterSection label="CONTRACT TYPE"><select value={contractType} onChange={(event) => setContractType(event.target.value)}><option value="ALL">Any type</option><option value="guaranteed">Guaranteed</option><option value="partially-guaranteed">Partially guaranteed</option><option value="non-guaranteed">Non-guaranteed</option><option value="team-option">Team option</option><option value="player-option">Player option</option><option value="restricted-free-agent">Restricted free agent</option></select></FilterSection>
          <FilterSection label={`MINIMUM MPG · ${minimumMpg}`}><input type="range" min="0" max="36" value={minimumMpg} onChange={(event) => setMinimumMpg(Number(event.target.value))} /></FilterSection>
          <FilterSection label={`MINIMUM GP · ${minimumGp}`}><input type="range" min="0" max="82" value={minimumGp} onChange={(event) => setMinimumGp(Number(event.target.value))} /></FilterSection>
          <button className="button button-primary mobile-apply" onClick={() => setShowFilters(false)}>VIEW {availablePlayers.length} PLAYERS</button>
        </aside>

        <section className={`player-pool ${mobileTab === "players" ? "mobile-active" : ""}`}>
          <div className="pool-toolbar">
            <div className="pool-views"><button className={viewMode === "players" ? "active" : ""} onClick={() => setViewMode("players")}>AVAILABLE PLAYERS</button><button className={viewMode === "teams" ? "active" : ""} onClick={() => setViewMode("teams")}>BY NBA TEAM</button><button className={viewMode === "history" ? "active" : ""} onClick={() => setViewMode("history")}>DRAFT HISTORY</button></div>
            <div className="rate-toggle"><button className={rateMode === "traditional" ? "active" : ""} onClick={() => setRateMode("traditional")}>TRADITIONAL</button><button className={rateMode === "per36" ? "active" : ""} onClick={() => setRateMode("per36")}>PER 36</button><button className={rateMode === "per100" ? "active" : ""} onClick={() => setRateMode("per100")}>PER 100</button></div>
          </div>
          <div className="pool-search"><label><span>⌕</span><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search players..." /></label><button className="button button-dark mobile-filter-button" onClick={() => setShowFilters(true)}>FILTERS</button><span><strong>{availablePlayers.length}</strong> AVAILABLE</span></div>

          {viewMode === "players" && <PlayerTable players={availablePlayers} rateMode={rateMode} sortKey={sortKey} sortDirection={sortDirection} onSort={setSort} onOpen={openPlayer} />}
          {viewMode === "teams" && <TeamAvailability teams={teams} players={availablePlayers} lostTeams={core.teamsWithPlayerLost} onTeam={(teamCode) => { setTeamFilter(teamCode); setViewMode("players"); }} />}
          {viewMode === "history" && <DraftHistory core={core} playerMap={playerMap} onOpen={openPlayer} onUndo={undo} />}
          <div className="table-footer"><span>Statistics: 2025–26 NBA Regular Season · Contracts: 2026–27, as of Aug. 9, 2026</span><span>Pre-draft pool · RFAs included · Incoming 2026 rookies excluded</span></div>
        </section>

        <section className={`detail-column ${mobileTab === "player" ? "mobile-active" : ""}`}><PlayerDetail player={selectedPlayer} disabledReason={selectedPlayer ? validateSelection(core, selectedPlayer, rules) : null} onSelect={requestSelection} onClose={() => { setSelectedPlayer(null); setMobileTab("players"); }} /></section>
        <section className={`roster-column ${mobileTab === "team" ? "mobile-active" : ""}`}><RosterSidebar team={expansionTeam} players={selectedPlayers} onOpenPlayer={openPlayer} onUndo={undo} onFinish={onFinish} /></section>
      </div>

      {confirmingPlayer && (
        <div
          className="modal-backdrop"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setConfirmingPlayer(null);
          }}
        >
          <section className="selection-modal" role="dialog" aria-modal="true" aria-label="Confirm player selection">
            <div className="modal-stripe" />
            <p>{expansionTeam.city.toUpperCase()} SELECTS</p>
            <span className="modal-pick">PICK {core.history.length + 1}</span>
            <h2>{confirmingPlayer.name}</h2>
            <div className="modal-player-facts"><span><small>FORMER TEAM</small><strong>{confirmingPlayer.teamCode}</strong></span><span><small>POSITION</small><strong>{confirmingPlayer.position}</strong></span><span><small>AGE</small><strong>{confirmingPlayer.age}</strong></span><span><small>SALARY</small><strong>{formatPlayerSalary(confirmingPlayer)}</strong></span></div>
            <p className="modal-rule">{confirmingPlayer.contract.status === "restricted-free-agent" ? "Under the historical rule, selecting this RFA makes him unrestricted. " : ""}Selecting this player will close {confirmingPlayer.teamName}&apos;s player pool under the one-loss historical rule.</p>
            <div className="modal-actions"><button className="button button-dark" onClick={() => setConfirmingPlayer(null)}>CANCEL</button><button className="button button-primary" onClick={confirmSelection}>CONFIRM SELECTION →</button></div>
          </section>
        </div>
      )}
    </main>
  );
}

function FilterSection({ label, children }: { label: string; children: React.ReactNode }) {
  return <section className="filter-section"><h3>{label}</h3>{children}</section>;
}

function PlayerTable({ players, rateMode, sortKey, sortDirection, onSort, onOpen }: { players: Player[]; rateMode: RateMode; sortKey: SortKey; sortDirection: "asc" | "desc"; onSort: (key: SortKey) => void; onOpen: (player: Player) => void }) {
  const header = (label: string, key: SortKey, title?: string) => <button title={title} onClick={() => onSort(key)}>{label}{sortKey === key ? (sortDirection === "asc" ? " ↑" : " ↓") : ""}</button>;
  return (
    <div className="player-table-wrap"><table className="player-table"><thead><tr><th>{header("PLAYER", "name")}</th><th>{header("TEAM", "team")}</th><th>{header("POS", "position")}</th><th>{header("AGE", "age")}</th><th>{header("SALARY", "salary")}</th><th>{header("MPG", "mpg")}</th><th>{header(rateMode === "traditional" ? "PTS" : rateMode === "per36" ? "PTS/36" : "PTS/100", "pts")}</th><th>{header("REB", "reb")}</th><th>{header("AST", "ast")}</th><th>{header("TS%", "ts", "True Shooting Percentage accounts for two-point field goals, three-point field goals, and free throws.")}</th><th>{header("3P%", "three")}</th><th>{header("USG%", "usg", "Estimated percentage of team possessions used while on the floor.")}</th><th>{header("NET", "net", "Team points per 100 possessions scored minus allowed while the player was on the floor.")}</th><th>{header("YRS", "years")}</th></tr></thead><tbody>
      {players.map((player) => {
        const rate = rateMode === "per36" ? player.per36Stats : rateMode === "per100" ? player.per100Stats : null;
        return <tr role="button" aria-label={`Open ${player.name}`} key={player.id} onClick={() => onOpen(player)} tabIndex={0} onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") onOpen(player); }}><td><strong>{player.name}</strong><small>{contractStatusLabel[player.contract.status]}</small></td><td><span className="table-team">{player.teamCode}</span></td><td>{player.position}</td><td>{player.age}</td><td className="salary-cell">{formatPlayerSalary(player)}</td><td>{formatNumber(player.traditionalStats?.mpg)}</td><td>{formatNumber(rate?.pts ?? player.traditionalStats?.ppg)}</td><td>{formatNumber(rate?.reb ?? player.traditionalStats?.rpg)}</td><td>{formatNumber(rate?.ast ?? player.traditionalStats?.apg)}</td><td>{formatPct(player.advancedStats?.tsPct)}</td><td>{formatPct(player.traditionalStats?.threePct)}</td><td>{formatPct(player.advancedStats?.usgPct)}</td><td className={(player.advancedStats?.netRating ?? 0) >= 0 ? "positive" : "negative"}>{player.advancedStats ? `${player.advancedStats.netRating > 0 ? "+" : ""}${formatNumber(player.advancedStats.netRating)}` : "—"}</td><td>{formatContractTerm(player)}</td></tr>;
      })}
    </tbody></table>{players.length === 0 && <div className="empty-table"><h3>NO PLAYERS MATCH</h3><p>Adjust the current filters to widen the available pool.</p></div>}</div>
  );
}

function TeamAvailability({ teams, players, lostTeams, onTeam }: { teams: ExistingTeam[]; players: Player[]; lostTeams: string[]; onTeam: (teamCode: string) => void }) {
  return <div className="availability-grid">{teams.map((team) => { const count = players.filter((player) => player.teamCode === team.code).length; const closed = lostTeams.includes(team.code); return <button key={team.code} className={closed ? "closed" : ""} disabled={closed || count === 0} onClick={() => onTeam(team.code)}><span>{team.code}</span><strong>{team.nickname}</strong><small>{closed ? "PLAYER SELECTED" : `${count} AVAILABLE`}</small></button>; })}</div>;
}

function DraftHistory({ core, playerMap, onOpen, onUndo }: { core: DraftCoreState; playerMap: Map<string, Player>; onOpen: (player: Player) => void; onUndo: () => void }) {
  return <div className="history-view"><div className="history-heading"><div><span>DRAFT LOG</span><h2>{core.history.length} SELECTION{core.history.length === 1 ? "" : "S"}</h2></div><button className="button button-dark" disabled={!core.history.length} onClick={onUndo}>↶ UNDO LAST PICK</button></div>{core.history.length === 0 ? <div className="empty-table"><h3>NO PICKS YET</h3><p>Your confirmed selections will appear here.</p></div> : <table className="history-table"><thead><tr><th>PICK</th><th>PLAYER</th><th>FORMER TEAM</th><th>POS</th><th>AGE</th><th>SALARY</th></tr></thead><tbody>{core.history.map((pick) => { const player = playerMap.get(pick.playerId); if (!player) return null; return <tr key={pick.pick} onClick={() => onOpen(player)}><td>{String(pick.pick).padStart(2, "0")}</td><td><strong>{player.name}</strong></td><td>{player.teamCode}</td><td>{player.position}</td><td>{player.age}</td><td>{formatPlayerSalary(player)}</td></tr>; })}</tbody></table>}</div>;
}
