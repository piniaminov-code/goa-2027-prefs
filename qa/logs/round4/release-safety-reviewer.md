# release-safety-reviewer: whole branch (verbatim)

Brief: release risk of branch claude/peaceful-gauss-x2udvp (not to be published, merged or PR'd in this task). Read-only.
Manager's triage at the end.

## Verdict
SAFE TO REVIEW. The files in scope add no secrets, no backend or analytics calls, no real family data and no stored health data. The findings below are minor.

## Findings
| Severity (stop/major/minor) | Where (path:line) | Risk | Required action |
|---|---|---|---|
| minor | day.html:21-23, trip.html:21-23, map.html:21-23, vote.html:21-23, pack.html:21-23, route.html:21-23 | Each plan page loads the Rubik font stylesheet from Google Fonts: a third-party request that sends the visitor's IP address to Google, and kids may use the site. It looks like the existing site pattern, but I could not confirm that the main page already did this. | Owner decides whether to keep it or host the font on the site. Nothing has to change before review. |
| minor | preflight.js:78 | New outside links to gov.il (Ministry of Health vaccination page) and the CDC India page. They open only when tapped, in a new tab with rel=noopener (plan.js:8). | None if outside links are acceptable. Note it if pages that kids see must have no outside links. |
| minor | sw.js:40,47 | The network-first path saves every query variant of a handled page (e.g. index.html?today=..., map.html?d=..). Not personal data, but the cache can grow slightly. Cache name bumped; old caches deleted on activate (sw.js:30). | Optional: cache under the path without the query. |
| minor | vote.html and sw.js:12 | The vote demo is not linked from index.html, but it is precached and anyone who knows the URL can open it. No noindex meta tag. | Optional: add `<meta name="robots" content="noindex">` if it should stay unlisted. |

Checked with no issue: secrets (none; grep hits for "token"/"secret" are policy text); vote demo uses only the three placeholder families ending in (דוגמה) (vote.js:9-13), no free-text inputs, no network; vaccines list is fixed, no inputs, nothing stored (preflight.js:68-80), clinic appointment plain text (preflight.js:75); calendar file uses only site deadlines (pack.js:94-97); localStorage keys written: goa27pack (+ temp goa27pack_t), goa27_preflight, goa27_vote_mock (+ temp goa27_vote_mock_t), goa27_bigtext, all ticks or choices from fixed lists; no new fetch, sendBeacon, analytics, iframe, map tiles, weather or location; Google Maps links open only when tapped; service worker handles only same-origin GET for listed shell files; logs and tests contain no machine paths, emails or names, and block Supabase and outside sites; .claude files grant no new permissions (only implementer has Edit/Write/Bash, only research-analyst has WebFetch).

Not verified: could not run git, so reviewed the given scope list rather than a real `git diff main`; index.html:616 and personal-questions.js:77 hold a Supabase publishable (client-side) key and project URL, which predate this branch per the brief; could not confirm the whole branch leaves those lines unchanged.

## Escalate to owner
- Whether the plan pages should keep loading Google Fonts, and whether pages kids may use should have the outside health links (gov.il, CDC). Privacy and child-safety decisions, not blockers.
- Whether vote.html should get a noindex tag or wait until a real vote is decided (a real shared vote would need a server).
- Nothing on this branch touches a production database or storage, issues family codes, stores health or photo data, or publishes anything.

## Manager's triage (round 4)
- Verified myself: `git diff main...HEAD -- index.html personal-questions.js` (see the round 4 report) for the Supabase lines.
- All four findings are owner decisions or optional hardening, not confirmed defects. Not changed.
