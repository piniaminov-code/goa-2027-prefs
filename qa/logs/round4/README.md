# Round 4 evidence: specialists and skills invoked on real work

Raw test outputs sit next to this file. `*-on-<sha>.log` is the CURRENT test file run against that older commit
(checked out in a temporary worktree), to show which checks fail on the old code.

| Who | Invoked on | Verdict | Full report |
|---|---|---|---|
| goa-2027-prefs-manager (project skill) | planning this round | routing used as written; its project facts were stale | (skill text) |
| ux-accessibility-reviewer (project agent) | round 3 diff, `round3-site.diff` | no blocker; 1 major, 4 minor | `ux-accessibility-reviewer.md` |
| research-analyst (project agent, codebase only, no web) | trip-data.js vs index.html, route.html, preflight.js, home-status.js | no contradiction in flights, weekdays, deadlines or travel times; 1 gap (north hotel missing from the home "still open" list) | `research-analyst.md` |
| qa-verifier (project agent) | round 3 acceptance criteria, with these logs | INCOMPLETE: criteria 1-7 PASS; 8 UNVERIFIED (7 offline tap checks expected an empty string) | `qa-verifier.md` |
| release-safety-reviewer (project agent) | whole branch | SAFE TO REVIEW; 4 minor, owner decisions only | `release-safety-reviewer.md` |
| code-review (shared skill, low effort) | `9d1a06d..7b03008` | no findings | - |
