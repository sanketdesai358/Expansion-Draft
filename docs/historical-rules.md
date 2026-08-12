# Historical expansion rules implemented

The default scenario translates the NBA's official 2004 Charlotte Bobcats expansion-draft summary into configurable variables. It is a historical scenario, not a claim about rules for a future Seattle or Las Vegas team.

## Implemented defaults

| Rule | Historical basis | Application behavior |
| --- | --- | --- |
| Protected players | Each incumbent team could protect at most eight eligible players. | `protectedPlayersPerTeam = 8` |
| Minimum exposure | Every team had to expose at least one eligible player. | Protection changes that leave zero eligible players exposed are rejected. |
| Team loss limit | Charlotte could select no more than one player from any team. | After a selection, the rest of that team's available players are disabled. |
| Selection count | Charlotte had to select at least 14 players. | A roster can be finalized at 14 selections. |
| Unrestricted free agents | UFAs could not be protected or selected. | UFAs are ineligible by default. |
| Restricted free agents | RFAs could be exposed; a selected RFA became unrestricted. | RFA eligibility and outcome are centralized configuration fields. |
| Salary cap | Charlotte could draft without regard to the cap; its first two operating caps were 66% and 75% of the league cap. | The draft room reports the historical cap reference but does not reject picks on payroll. |
| Two-way contracts | Two-way contracts did not exist in 2004. | Historical mode excludes them and labels this future treatment unconfirmed. |
| NBA Draft timing | This scenario is intentionally staged before the 2026 NBA Draft. | All players in the official incoming 2026 draft class are excluded; players who already appeared in 2025-26 remain in the incumbent-player universe. |

## Sources reviewed

- [NBA / Charlotte Hornets: official 2004 expansion-draft rule summary](https://www.nba.com/hornets/news/draft_central_expansion_rules_summary.html)
- [NBA / Charlotte Hornets: retrospective on the 2004 draft](https://www.nba.com/hornets/news/starting-from-scratch)
- [ESPN: Seattle and Las Vegas expansion framework discussion](https://www.espn.com/nba/story/_/id/48223005/nba-expansion-seattle-las-vegas-draft-format-more-big-questions-teams-2028)
- [Spotrac: NBA Expansion Series — Expansion Draft Rules](https://www.spotrac.com/news/_/id/2086/nba-expansion-series-expansion-draft-rules)
- [NBA CBA 101 (2024-25)](https://cms.nba.com/wp-content/uploads/sites/4/2024/11/2024-25-CBA-101.pdf)
- [NBA G League: current standard-roster and two-way roster limits](https://gleague.nba.com/about)
- [NBA: official 2026 Draft results, picks 1-60](https://www.nba.com/news/2026-nba-draft-order)

## Unconfirmed for a future expansion

The NBA has not published final future expansion-draft rules. The number of protected players, the allocation of team losses across two expansion clubs, free-agent treatment, two-way treatment, roster minimums, and expansion salary-cap percentages all remain configurable and explicitly unconfirmed.
