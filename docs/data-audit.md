# Existing data audit

## Reused factual datasets

- `nba_playoff_portability/data/raw/nba_api`: NBA Stats exports for 2025-26 traditional, advanced, and per-100 player statistics. NBA player IDs are the primary stable keys when a verified match exists.
- `pacers-strategy-board/lib/data/league-teams.json`: current roster and contract schedules derived from Spotrac, dated 2026-08-09.
- `nba-contract-value-analyzer/public/data/players.json`: used only to supplement games-started values by exact NBA player ID.

## Explicit exclusions

No player value, impact score, surplus value, ranking, model label, protection score, recommendation, grade, or forecast is imported. The protection scenario uses only declared roster role, minutes, contract years, age, and a stable name tiebreaker.

## Join and quality policy

NBA IDs are persisted whenever the roster player has one unique normalized-name candidate and a plausible age match in the NBA Stats export. Unmatched players are retained under a namespaced Spotrac ID and surfaced in `data/validation-report.json`; they are never silently dropped. Contract and statistics seasons are stored separately so the app does not imply that 2025-26 statistics and 2026-27 salaries describe the same season.
