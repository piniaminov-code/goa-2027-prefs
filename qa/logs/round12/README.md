# Round 12 evidence: planning status (idea / date fixed / flight schedule / hotel not settled), never "booked"

- `status.log`: qa/tests/status.test.js on the final code (36 passed, 0 failed).
- `status-on-8839411.log`: the same test on the first version of this round, before the UX review fixes (13 failed).
- `status-on-67f8382.log`: the same test on the code before this round (24 failed).
- Other `*.log`: every other check on the final code.

## ux-accessibility-reviewer on the first version (8839411): summary and triage
No blocker. Text carries the meaning, not colour; chip contrast about 12:1.

| Finding (severity) | Triage | Fix | Check that fails on 8839411 |
|---|---|---|---|
| "קבוע בתוכנית" on the Seder overstates it: registration has not opened (major) | confirmed | chip says "📅 תאריך קבוע"; home line says only the date is fixed and quotes the stop note | chip labels; home Seder line |
| home "מה כבר קבוע" lists flights under "settled", note last and collapsed (major) | confirmed | heading "מה כבר קבוע בתוכנית"; the not-booked note is first and names flights, hotels, registration | home note first |
| Delhi chip "פתוח: טרם נבחר" contradicts "(טרם הוזמן)" (major) | confirmed | label "🏨 מלון טרם נסגר" | Delhi chip |
| chip + "רשות" read as one run by screen readers (minor) | confirmed | sr-only ", מצב:" prefix, emoji aria-hidden, ", " before רשות | screen reader |
| chips stay 11.5 px in big-text mode (minor) | confirmed | 14 px in big text | big-text |
| hotel chip repeats "(המלון טרם נבחר)" in the name (minor) | not a defect; base names are data shared by every page | not changed | - |
| "פתוח" means both "free day" and "not chosen" (minor) | confirmed | no chip label uses "פתוח" | chip labels |
| legend does not explain the "קבוע" day tag or "רשות" (minor) | confirmed | two legend lines | legend |
| 💡 and 📌 also used for notes and the map button (minor) | confirmed | 💭 and 📅 | icons |
| flight line bidi: code then date can reorder (minor) | confirmed | "AI140 · לפי לוח הטיסות: המראה 12.4 ב־11:40" | Hebrew word between |
| order: fixed list above the actionable open list (minor) | confirmed | open, then fixed; 📅 on the dates line | order |
| legend title vague; legend between heading and card in trip mode (minor) | confirmed | clearer title; after the card in trip mode | trip legend after card |
| physical padding (minor) | confirmed | padding-inline-start | (style only, no behaviour) |
| versions and no guard for an old cached trip-data.js (minor) | versions were already bumped (reviewer could not run git); guard confirmed | bumped again; guards in day-view.js and home-status.js | old cached trip-data.js |
