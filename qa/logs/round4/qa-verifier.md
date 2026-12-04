# qa-verifier: round 3 acceptance (verbatim)

Brief: 8 acceptance criteria for round 3, checked against the diff, the tests and the raw logs in this folder. Read-only.
Manager's triage at the end.

## Verdict
INCOMPLETE: criteria 1-7 pass on evidence I checked myself, but I can't confirm criterion 8 without the earlier version of offline.test.js, and seven of its tap checks test less than their labels say.

## Criteria
| Criterion | Result | Evidence |
|---|---|---|
| 1. Home "map of the day" link only on days with a P[key].ll place, same rule as trip.js and day-view.js | PASS | home-status.js:55 `if (st.day.stops.some(function (s) { return G.P[s[0]].ll; })) item(...'map.html?d=' + st.day.d)`. Same predicate in trip.js:46 and day-view.js:84-85. consistency.log:10 PASS. consistency-on-9d1a06d.log:10 FAILs with the link shown on days 12, 25 and 28. |
| 2. Trip mode "tomorrow" lists only flights departing tomorrow | PASS | trip.js:36 filter on departure day. consistency.log:13 PASS. On 9d1a06d, line 13 FAILs: `[[27,"AI2510","shown"]]`. |
| 3. Home checklist subtitle names exactly the four PHASES titles | PASS | round3-site.diff:19 matches the four `t:` values at preflight.js:13, 18, 23, 31, in order. Note: the test only checks `includes` for each title (consistency.test.js:114), so "exactly" rests on the diff, not on the test. |
| 4. pack.js uses GOA_STATUS.today(), and pack.html loads trip-status.js before pack.js | PASS | round3-site.diff:60; trip-status.js:15-18 reads `?today=`; pack.html:28 trip-status.js?v=1, then :29 pack.js?v=2, both `defer`. consistency.log:17-29 PASS. |
| 5. Each changed script has a new ?v= in its HTML page and in sw.js PRECACHE, and CACHE changed | PASS | index.html:11, pack.html:29, trip.html:30; sw.js:13-15; sw.js:10 `goa-shell-v6`. offline.log:9-10 shows only goa-shell-v6. |
| 6. Each fix has a check that fails on 9d1a06d and passes on current code | PASS | lines 10, 13, 20/24/28/32, 21/25/29 (and 22/26/30) FAIL to PASS. Totals "26 passed, 12 failed" vs "38 passed, 0 failed". Took on trust that the old log came from 9d1a06d. |
| 7. Offline tap tour covers home, trip, day, map and pack and back, vote opened directly, all pass, no vote link on home | PASS | offline.test.js:117-131; offline.log:33-48 all PASS, "48 passed, 0 failed". No "vote" in index.html or home-status.js. |
| 8. No test skipped, disabled or weakened to get green | UNVERIFIED | No skip, `.only` or commented-out check. However, seven tap checks expect an empty string (lines 120, 122, 124, 125, 126, 128, 129), and `got.includes('')` is always true even if the selector is missing (line 107), so those checks only confirm that a navigation happened, not that the destination page rendered. |

## Needed to finish
- Compare offline.test.js between 9d1a06d and now; give each of those seven taps a non-empty expected text from its destination page.
- Optional: confirm consistency-on-9d1a06d.log came from a checkout of 9d1a06d.

## Manager's triage (round 4)
- Criterion 8: the seven taps were NEW in round 3 (offline.test.js had no tap tour before), so nothing was loosened, but they were too weak. Fixed: every tap now expects date-independent text from its destination (`#dayPos` "מתוך 17", `#todayH` ".4", `#trip-status h2` "איפה אנחנו עומדים"). offline.log: 48 passed, 0 failed.
- The old-code logs come from `git worktree add --detach <sha>` with the current test copied in (see README.md).
