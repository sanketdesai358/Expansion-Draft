# Existing data audit

## Reused factual datasets

- `nba_playoff_portability/data/raw/nba_api`: NBA Stats exports for 2025-26 traditional, advanced, and per-100 player statistics. NBA player IDs are the primary stable keys when a verified match exists.
- `pacers-strategy-board/lib/data/league-teams.json`: current roster and contract schedules derived from Spotrac, dated 2026-08-09.
- `nba-contract-value-analyzer/public/data/players.json`: used only to supplement games-started values by exact NBA player ID.
- `data/incoming-rookies-2026.json`: the NBA.com 2026 Draft results, stored as a pick/name reference so the incoming class can be removed from the pre-draft pool.

## Explicit exclusions

No player value, impact score, surplus value, ranking, model label, protection score, recommendation, grade, or forecast is imported. The protection scenario uses only declared roster role, minutes, contract years, age, and a stable name tiebreaker.

The simulator is staged before the 2026 NBA Draft. Players in the official 2026 draft class are retained in the audit dataset with `incomingRookie = true`, but they are marked ineligible and never enter protection lists or the available draft pool. Players who completed their rookie season in 2025-26 remain eligible under the same rules as other returning players.

## Join and quality policy

NBA IDs are persisted whenever the roster player has one unique normalized-name candidate and a plausible age match in the NBA Stats export. Unmatched players are retained under a namespaced Spotrac ID and surfaced in `data/validation-report.json`; they are never silently dropped. Contract and statistics seasons are stored separately so the app does not imply that 2025-26 statistics and 2026-27 salaries describe the same season.

Incoming-rookie names are normalized only for exact class membership matching. The source reference is the [official NBA 2026 Draft results](https://www.nba.com/news/2026-nba-draft-order).
