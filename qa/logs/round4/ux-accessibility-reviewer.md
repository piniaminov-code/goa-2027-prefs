# ux-accessibility-reviewer: report on the round 3 changes (verbatim)

Brief: review the user-facing effect of round3-site.diff (home status card, trip mode "tomorrow", pack deadlines). Read-only.
Manager's triage at the end.

## Summary
No change in round 3 blocks use or breaks accessibility. The map link is hidden in a safe way: the home tile row still links to the full map, so nobody hits a dead end. I found three things a person on a phone could misread. (1) pack.html now follows `?today=` but never says a preview date is active. (2) The "tomorrow" box for 28.4 shows a 01:50 start time, but the flight that lands at 01:50 is no longer listed, and the AI139 line shows no departure time. (3) The new checklist subtitle is long, says "חודשיים" twice in a row, and all of it becomes part of the link's screen reader name.

## Issues
| Severity (blocker/major/minor) | Where (path:line) | Problem | Suggested fix |
|---|---|---|---|
| major | pack.js:10 (no notice anywhere in pack.html:53-58) | The deadline countdowns now use the `?today=` date. The home card's links pass that parameter on (`keep()`, home-status.js:9 and :61 to `pack.html#deadlines`). So someone who opens a shared preview link sees made-up "בעוד N ימים" / "עבר" / "היום" values on pack.html with no warning. home-status.js:79 and trip.js:66 both show a preview line, but pack.html shows none. The preflight "עכשיו" phase (preflight.js:36) has the same gap. | When `?today=` is set, add a visible line to pack.html, e.g. `<p class="sub">תצוגה מקדימה לתאריך D.M.YYYY</p>` under #dlsub, using the same wording as home-status.js:79. |
| minor | pack.js:16 | Fix (4) says the pack page now matches the home card, but the wording still differs. The home card says "מחר" when the deadline is 1 day away (home-status.js:62); pack says "בעוד 1 ימים", which is also bad Hebrew. Someone moving between the two pages sees different text for the same deadline. | Use the same ternary as the home card: `diff === 1 ? 'מחר' : 'בעוד ' + diff + ' ימים'`. |
| minor | trip.js:33-36 | On 27.4 the "tomorrow" box for 28.4 shows "⏰ מתחילים: 01:50 · …": that is the AI2510 landing, which happens tonight. The new filter (line 36) correctly drops AI2510 from this box, but now nothing explains the 01:50. The only flight line is "✈️ AI139 · קונקשן של 2:35 שעות, בלי מלון", which has no time, so the 04:25 departure is missing. Someone on a phone could think tomorrow's day starts at 01:50 with no flight before it. AI2510 does appear in the "today" box (D.render), but not next to this time. | Since this line now lists departures only, add the departure time: `'✈️ ' + f.code + ' · ' + f.dep + ' · ' + f.note`. You could also add a note to day 28 in the tomorrow box, e.g. "הלילה: נחיתה בדלהי ב־01:50 בטיסת AI2510". |
| minor | home-status.js:65 | The new subtitle is long (about 75 characters). "עד חודשיים לפני, חודשיים עד שבוע לפני" puts "חודשיים" twice in a row, separated only by a comma, so it is easy to misread at small size (13px, home.css:16) and when read aloud. The `<small>` sits inside the `<a class="ts-go">` (lines 47-50), so all of this text is part of the link's accessible name. On 390px it wraps to several lines (UNVERIFIED). It also ignores the phase: in the "soon" phase the first two periods have already passed, but they are still listed. | Shorten it, e.g. 'ארבעה שלבים, מחודשיים לפני ועד יום הטיסה', or name only the current phase. If the full list stays, separate the phases with ' · ' instead of commas so the boundaries are clearer. |
| minor | home-status.js:55 | On 12, 25 and 28.4 the "היום" list now has one item. That state is clear: the h3 "היום" plus one link, a valid one-item list, and the general map tile at index.html:219 is still there. The only gap: that tile and the other static tiles at index.html:218-221 don't pass `?today=` on, so a preview loses its date at that point. That predates this round and matters only during testing. | Optional: put the static tiles' hrefs through `keep()` too, for consistent previews. No change needed for real users. |

## Unverified
- How many lines the new subtitle (home-status.js:65) wraps to at 390px, and whether the long link still scans well next to the 52px-tall `.ts-go` rows (home.css:11). Needs a phone.
- How VoiceOver and TalkBack read the checklist link now that its name includes the full subtitle, and whether the commas give enough of a pause between "עד חודשיים לפני" and "חודשיים עד שבוע לפני".
- How the tomorrow box for 28.4 looks in big-text mode (trip.js:15), and whether "✈️ AI139 · …" puts the Latin flight code in the right place within the RTL line. Needs a real browser.
- Whether a phone with the old `goa-shell-v5` cache picks up home-status.js?v=2, trip.js?v=2 and pack.js?v=2 on its next visit. Needs a device.

## Manager's triage (round 4)
- major, pack preview notice: CONFIRMED, fixed (pack.js), test `pack.html says a preview date is active` fails on 0f2b268.
- minor, "בעוד 1 ימים": CONFIRMED, fixed (pack.js), countdown tests fail on 0f2b268 for 2027-04-05 and 2027-04-11.
- minor, tomorrow 01:50 unexplained / AI139 without time: CONFIRMED (a side effect of round 3), fixed (trip.js), "tomorrow" test fails on 0f2b268.
- minor, long subtitle: not a defect (it now names the checklist's own phases exactly); wording is an owner choice. Not changed.
- minor, static tiles drop ?today=: preview-only, predates round 3. Not changed.
