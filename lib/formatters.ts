import type { Player } from "@/types";

export function formatCurrency(value: number, digits = 1) {
  if (!Number.isFinite(value)) return "—";
  if (Math.abs(value) >= 1_000_000) {
    return `$${(value / 1_000_000).toFixed(digits)}M`;
  }
  if (Math.abs(value) >= 1_000) {
    return `$${(value / 1_000).toFixed(0)}K`;
  }
  return `$${value.toFixed(0)}`;
}

export function formatPct(value: number | null | undefined, digits = 1) {
  if (value === null || value === undefined || !Number.isFinite(value)) return "—";
  return `${(value * 100).toFixed(digits)}%`;
}

export function formatNumber(value: number | null | undefined, digits = 1) {
  if (value === null || value === undefined || !Number.isFinite(value)) return "—";
  return value.toFixed(digits);
}

export const contractStatusLabel: Record<Player["contract"]["status"], string> = {
  guaranteed: "Guaranteed",
  "partially-guaranteed": "Partially guaranteed",
  "non-guaranteed": "Non-guaranteed",
  "team-option": "Team option",
  "player-option": "Player option",
  "restricted-free-agent": "Restricted free agent",
  "unrestricted-free-agent": "Unrestricted free agent",
  "two-way": "Two-way",
  unknown: "Status unverified",
};

export function formatPlayerSalary(player: Player) {
  if (
    player.contract.status === "restricted-free-agent" ||
    player.contract.status === "unrestricted-free-agent"
  ) {
    return "—";
  }
  return formatCurrency(player.contract.currentSalary);
}

export function formatContractTerm(player: Player) {
  if (player.contract.status === "restricted-free-agent") return "RFA";
  if (player.contract.status === "unrestricted-free-agent") return "UFA";
  return `${player.contract.yearsRemaining} yr${player.contract.yearsRemaining === 1 ? "" : "s"}`;
}

export function broadPosition(player: Player): "Guards" | "Wings" | "Bigs" {
  const positions = player.eligiblePositions;
  if (
    positions.some((position) => position === "PG" || position === "SG") &&
    !positions.some((position) => position === "SF" || position === "PF" || position === "C")
  ) {
    return "Guards";
  }
  if (positions.includes("C") || (positions.includes("PF") && !positions.includes("SF"))) {
    return "Bigs";
  }
  return "Wings";
}
