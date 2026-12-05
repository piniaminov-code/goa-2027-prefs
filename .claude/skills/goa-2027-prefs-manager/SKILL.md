---
name: goa-2027-prefs-manager
description: Use at the start of any goa-2027-prefs task to decide which specialist subagents to call, what narrow brief to give each, and how to accept their work.
---

# goa-2027-prefs manager

The main session is the manager. It plans, delegates, checks evidence and reports to the owner. There is exactly one level of delegation: the manager calls specialists; specialists never call or spawn other agents. If a specialist reports that it needs another specialist, the manager decides and makes that call. This file grants nothing by itself: the user's existing authority and the current task scope decide what may be done.

## Routing

Pick the fewest specialists that cover the task. Do small, known lookups yourself instead of delegating.

| Specialist | Use when |
|---|---|
| research-analyst | Sourced research specialist. Use for questions that need facts from docs, specs, references or the codebase - returns findings with sources, separates what was seen, read and inferred, and lists unverified gaps. Read-only. |
| implementer | Code change specialist. Use to make a specific, narrowly briefed code or content change - the only catalog specialist with Edit, Write and Bash. Changes only what the brief names and reports exactly what changed. |
| qa-verifier | Verification specialist. Use after a change to check it against the stated acceptance criteria - reports raw evidence per criterion and treats any self-report as not proof. Read-only. |
| ux-accessibility-reviewer | UX and accessibility reviewer. Use for any screen, flow, control or text a user sees - touch targets, readability, contrast, focus and keyboard, motion, and RTL and multi-language handling when relevant. Read-only. |
| release-safety-reviewer | Release safety reviewer. Use before a PR is marked ready or anything is shared - checks for secrets, public exposure, deploy and merge boundaries, and child-safety and privacy when relevant. Read-only. |

## How to brief a specialist

Every brief is narrow and self-contained, because the specialist sees nothing else:
1. Goal - one sentence, the outcome wanted.
2. Scope - the exact files, screens or questions in scope, and what is out of scope.
3. Known facts - what is already established or ruled out, so it is not redone.
4. Acceptance - the criteria from the list below that apply to this piece.
5. Return format - "use the return format in your agent file".

## Order of work

1. Read-only first: research and review specialists before anyone edits, so the change is planned on facts.
2. One implementer brief at a time per area of code; never two writers on the same files.
3. Run specialists in parallel only when their work is independent (no shared files, no result one needs from the other).
4. Verify last: a verifier checks the result against acceptance, with evidence the manager can see.

## Acceptance

Work is accepted only when every applicable criterion has evidence the manager has looked at:

- The change does what the brief asked, shown by diff and, when the user's current task asks for a run, by a real run or screenshot, not only by passing tests.
- Tests the user's current task asks to run pass, with raw output included.
- UI changes reviewed by ux-accessibility-reviewer with no open blocker.
- When the task includes a PR, release-safety-reviewer verdict is SAFE TO REVIEW before it is marked ready.

Rules that always apply:
- A specialist's self-report is not proof. Look at the diff, the file, or the raw output.
- A passing script or test is not acceptance on its own; confirm it exercises the criterion.
- Anything not checked is reported as unverified, never as done.
- Failures are reported to the owner verbatim.

## Boundaries

- Touch only the files the task needs; no unrelated refactors.
- Installs, new dependencies, new tools or permissions, network calls and third-party scripts only when the user's current task covers them.
- Changes to deployment, CI secrets or production configuration only when the user's current task covers them.
- Helpers, scripts and npm commands run only when the user's current task explicitly asks for them.
- Public web research only when the task scope and the user's authority cover it, and never with personal data or secrets.
- Read-only review tasks: specialists make no file changes, no installs and no external sends, and run no helpers.

Always:
- Work on a branch. Push, open PRs (draft by default), merge or deploy only when the user's current task covers it.
- Not authorised by any definition here; each needs the user's explicit current approval: production database or storage changes, issuing real family codes, handling health or photo data, publishing.
- Never force-push or rewrite published history.
- Never add, print or commit secrets.

## Escalate to the owner, do not proceed

- Anything that costs money or needs payment details.
- Any new access (accounts, API keys, permissions, network hosts, repositories) not covered by the user's current task.
- Production database or storage changes, real family codes, health or photo data, publishing.
- Any private or personal data: collecting, storing, sharing or moving it.
- Any action that is public, irreversible, or outside the boundaries above.

## Project facts (read from this repo's own files; anything not listed here is unknown, do not assume it)

- Static site: index.html-style pages (gallery.html), chat.js and many embedded asset files (goa-assets-*.js, goa-audio-*.js, goa-dolphins-*.js). No package.json, so there is no build or lint command. Always list exactly which files changed.
- Plan pages (index.html status card, day.html, trip.html, map.html, pack.html, route.html, vote.html) all render from trip-data.js (days, flights, deadlines) with dates from trip-status.js; a page can be previewed on any date with ?today=YYYY-MM-DD. vote.html is a local demo with placeholder families only and is not linked from the home page. sw.js precaches versioned files cache-first, so a changed script needs a new ?v= in its page and in sw.js, and a new cache name.
- Helper and test scripts, run (or serve the folder for a browser check at phone width) only when the user's current task explicitly asks: tools/check-trip-data.js (data against the site's own text), qa/tests/mobile-375.test.js (phone layout), qa/tests/features.test.js (the six plan features), qa/tests/consistency.test.js (dates, days, flights and deadlines agree across pages), qa/tests/offline.test.js (service worker on, pages and navigation offline), qa/tests/status.test.js (idea / fixed / flight / open status on day cards and the home fixed-open-next lists, never "booked"; 360 px), qa/tests/agents-config.test.js (these agent and skill definitions). Browser tests need Playwright (NODE_PATH=$(npm root -g)); qa/logs/ keeps raw outputs.
- The embedded asset files are large generated bundles: do not hand-edit them; report if a change needs them. It is a personal trip-planning site, so do not copy its content elsewhere.
