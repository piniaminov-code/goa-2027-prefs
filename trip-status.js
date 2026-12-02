/* Goa 2027: where are we in the trip? Shared date logic for the home status card, the daily itinerary,
   trip mode and the preflight checklist. Pure functions over trip-data.js, no storage, no network.
   "Today" is the device's local date. For previews and tests a page can be opened with ?today=2027-04-15. */
(function (root) {
'use strict';
var DAY = 86400000;
var START = '2027-04-12', END = '2027-04-28', SOON_DAYS = 30;

// dates are handled as local noon, so a daylight-saving change never moves a day
function parse(iso) { var p = String(iso).split('-').map(Number); return new Date(p[0], p[1] - 1, p[2], 12); }
function iso(d) { function z(n) { return (n < 10 ? '0' : '') + n; } return d.getFullYear() + '-' + z(d.getMonth() + 1) + '-' + z(d.getDate()); }
function diffDays(a, b) { return Math.round((parse(b) - parse(a)) / DAY); }

// ?today=YYYY-MM-DD (only a real calendar date is accepted), otherwise the device date
function today(search) {
  var m = /[?&]today=(\d{4}-\d{2}-\d{2})(?:&|$)/.exec(search == null ? (root.location ? root.location.search : '') : search);
  if (m && iso(parse(m[1])) === m[1]) return m[1];
  return iso(new Date());
}

// plan: more than 30 days to go · soon: the last 30 days · trip: 12-28.4.2027 · after
function phase(t) {
  if (t > END) return 'after';
  if (t >= START) return 'trip';
  return diffDays(t, START) <= SOON_DAYS ? 'soon' : 'plan';
}

function trip() { return root.GOA_TRIP; }
// the trip day (from trip-data.js DAYS) for a date, or null outside 12-28.4.2027
function dayOf(t) {
  if (phase(t) !== 'trip') return null;
  var d = +t.slice(8, 10), days = trip().DAYS;
  for (var i = 0; i < days.length; i++) if (days[i].d === d) return days[i];
  return null;
}
// upcoming deadlines from the site, nearest first (today counts as upcoming)
function upcoming(t, n) {
  return trip().DEADLINES.filter(function (x) { return x.date >= t; })
    .sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; })
    .slice(0, n || 3);
}

function status(t) {
  t = t || today();
  var ph = phase(t);
  return {
    today: t, phase: ph,
    daysToGo: ph === 'plan' || ph === 'soon' ? diffDays(t, START) : 0,
    tripDay: ph === 'trip' ? diffDays(START, t) + 1 : 0,   // 1..17
    tripDays: diffDays(START, END) + 1,
    day: dayOf(t),
    next: upcoming(t, 3)
  };
}

root.GOA_STATUS = { START: START, END: END, SOON_DAYS: SOON_DAYS, today: today, phase: phase, dayOf: dayOf, upcoming: upcoming, status: status, diffDays: diffDays, parse: parse, iso: iso };
})(typeof window !== 'undefined' ? window : globalThis);
