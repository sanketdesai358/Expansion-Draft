import type { DraftState } from "@/types";

export const DRAFT_STORAGE_KEY = "expansion-draft:v1";

export function serializeDraft(state: DraftState) {
  return JSON.stringify({ version: 1, state });
}

export function parseDraft(raw: string | null): DraftState | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as { version?: number; state?: DraftState };
    if (parsed.version !== 1 || !parsed.state?.expansionTeam?.abbreviation) return null;
    if (!Array.isArray(parsed.state.selectedPlayerIds)) return null;
    if (!Array.isArray(parsed.state.protectedPlayerIds)) return null;
    return parsed.state;
  } catch {
    return null;
  }
}
