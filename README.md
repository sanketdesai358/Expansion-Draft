# NBA Expansion Draft Room

An interactive, factual NBA expansion-draft simulator. Users control protection lists, explore current contracts and 2025-26 statistics, and make every roster decision themselves. The default scenario occurs before the 2026 NBA Draft, so the incoming rookie class is excluded.

Built with Next.js and ready for native deployment on Vercel.

The default protection scenario uses curated lists for Atlanta, Boston, Brooklyn, Charlotte, Chicago, Cleveland, Dallas, Detroit, Golden State, Houston, Indiana, Memphis, Milwaukee, Minnesota, Oklahoma City, Orlando, Phoenix, Portland, Sacramento, San Antonio, Utah, and Washington. The remaining teams use the transparent roster-role, minutes, contract-years, and age heuristic.

## Local development

```bash
pnpm install
pnpm data:validate
pnpm test
pnpm dev
```

## Product data

- Traditional and advanced statistics: 2025-26 NBA regular season, sourced from local NBA Stats / `nba_api` exports.
- Rosters and contracts: 2026-27 Spotrac-derived local export, roster date August 9, 2026.
- Stable identifiers: NBA player IDs where verified; unmatched records retain a namespaced Spotrac ID and remain in the validation report.
- Restricted free agents: current RFAs are included under the historical rule set with no assigned 2026-27 salary; selecting one makes the player unrestricted.
- No valuation fields, grades, rankings, player recommendations, or team projections are imported or generated.

Run `pnpm data:build` to refresh generated app data from the neighboring NBA projects and `pnpm data:validate` to audit the result.

## Historical rules

The default scenario implements the NBA's official 2004 Charlotte expansion framework as configurable rules. See [`docs/historical-rules.md`](docs/historical-rules.md) for sources, implementation choices, and future-expansion uncertainties.

## Verification

```bash
pnpm test
pnpm lint
pnpm build
```

## Deployment

Import this repository into Vercel and use the default Next.js settings. Pushes to `main` deploy to production after the Git integration is connected.
