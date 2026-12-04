# research-analyst: itinerary content check (verbatim)

Brief: codebase only, no web. Compare trip-data.js with index.html, route.html/route.js, preflight.js and home-status.js for flights, weekdays, deadlines, open items and travel times. Read-only.
Manager's triage at the end.

## Answer
None of the facts you listed contradict each other. The flights, weekday claims, deadline dates, passport validity, Seder and festival status, and travel times all agree between trip-data.js, index.html, route.html/route.js, preflight.js and home-status.js. The one mismatch I found is about lodging, and it is a gap rather than a direct contradiction. The 'מה עוד פתוח' list in home-status.js says only the Palolem and south hotels are not chosen. But route.html, index.html and trip-data.js's own marking treat every hotel as not chosen, including the north base. So the home card suggests the north hotel is settled when it is not.

## Findings
- [READ] (a) Flights agree everywhere. trip-data.js:70-73 (FLIGHTS) and DAYS stops at trip-data.js:87, 91, 147, 151 match index.html:336-339. They also match the Delhi lodging card (index.html:270: "20:20 … 11:50 … 01:50 … 04:25") and the stage 4 header and hint (index.html:301-302: 23:10). The 09:30 and 20:00 airport arrival times match index.html:337 and 339, and the 2:35 connection matches index.html:339. preflight.js:26 (20:20) and preflight.js:34 (11:40, AI140) match too.
- [INFERRED] The 2:35 connection is right (01:50 to 04:25). Every UTC value in trip-data.js:70-73 matches the local times, using Israel UTC+3 and India UTC+5:30.
- [INFERRED] Weekdays in April 2027, counting from Thursday 1.4.2027: 12.4 is a Monday, 14.4 a Wednesday, 17.4 a Saturday and 21.4 a Wednesday.
- [READ] (b) The weekday claims agree with that calendar and with each other. trip-data.js:94 has "יום רביעי = שוק אנג'ונה" and index.html:240/241 says the Anjuna market is on Wednesdays. trip-data.js:97 and 109 put the Arpora market on motzei Shabbat, falling on 17.4, a "יום שבת", and index.html:240/241 also says (מוצ"ש). trip-data.js:122 has 21.4 as ליל הסדר. index.html:325 says "רביעי בערב, 21.4.2027" and index.html:376 says "ד׳ בערב, 21.4.2027".
- [READ] (c) Deadlines agree: e-Visa mid-March (trip-data.js:189, index.html:357 and 367, preflight.js:19); official e-Visa deadline 8.4 (trip-data.js:193, index.html:357 and 367, preflight.js:24); free cancellation dates trip-data.js:191, 192, 194, 195 match index.html:298 (20.3.27), 289 (6.4.27), 276 (11.4.2027) and 274 (12.4.2027 at 18:00) and preflight.js:22 "(20.3, 6.4, 11.4, 12.4)"; Seder registration not yet open (trip-data.js:197, index.html:330 and 376, preflight.js:16); passport valid until 12.10.2027 (trip-data.js:204, index.html:357, preflight.js:14); travel clinic about a month before (trip-data.js:190, index.html:358 and 368, preflight.js:75).
- [READ] (d) Three of the four 'מה עוד פתוח' items agree: Delhi hotel not booked yet (home-status.js:74 vs trip-data.js:49 and index.html:267, 271); Seder registration not open (home-status.js:74 vs index.html:330); Spirit of Goa 2027 dates not published (home-status.js:74 vs index.html:356 and trip-data.js:137).
- [READ] (d) The lodging gap. home-status.js:74 says "המלונות בפאלולם ובסיום בדרום טרם נבחרו" and does not mention the north. Other places say all hotels are still open: route.html:38 "המלונות עוד לא נבחרו"; index.html:286-291 lists four north options with none chosen and index.html:267 says "זה עדיין מחקר לבחירה, לא רכישה"; trip-data.js:25 gives the north base (candolim) `base:1`, which trip-data.js:10 defines as "a lodging stage whose hotel is not chosen yet"; route.js:25 and 169 show "המלון טרם נבחר" for any base.
- [INFERRED] Part of the cause is the place names. trip-data.js:27 and 40 put "(המלון טרם נבחר)" in the Palolem and south names, but the candolim name at trip-data.js:25 has no such tag.
- [READ] (e) No travel time contradicts. KNOWN at trip-data.js:57-63 matches index.html:259-260; KNOWN delhiHotel>del at trip-data.js:64 matches index.html:271-272. Times in DAYS text (trip-data.js:96, 100, 103, 104, 107) match the same figures.

## Gaps
- Hotel names, prices and coordinates outside lodging dates were beyond the brief.
- index.html:34 is an embedded data blob; not decoded.
- Pages were not rendered; checks are on source text.
- index.html:355 says "כ־30°C בממוצע" and index.html:373 says "33 מעלות ביום" (index.html only, outside the brief; trip-data.js follows 33/25).

## Manager's triage (round 4)
- North hotel missing from "מה עוד פתוח": CONFIRMED, fixed (home-status.js), test fails on 0f2b268 with ["candolim"].
- The candolim place name lacking "(המלון טרם נבחר)": not changed; the day cards already say "בסיס", and renaming a shared place touches every page and the data check. Owner may decide.
- 30°C vs 33°C in index.html: "average" vs "daytime", not a contradiction. Not changed.
