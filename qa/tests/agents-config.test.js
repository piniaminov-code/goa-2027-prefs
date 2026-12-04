#!/usr/bin/env node
// Checks the project's own Claude Code specialist definitions (.claude/agents/*.md) and the manager skill
// (.claude/skills/goa-2027-prefs-manager/SKILL.md) stay well-formed and in step with the repo:
// - each agent has name (= file name), description and tools; read-only agents cannot edit or run anything;
// - the manager's routing table lists exactly these agents, with their own descriptions;
// - every check script in the repo (tools/*.js, qa/tests/*.test.js) is named in the manager's project facts,
//   and every repo path the facts name exists.
// No dependencies, no browser, no network. Run from the repo root:  node qa/tests/agents-config.test.js
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..');
let fails = 0, passes = 0;
function check(name, ok, detail) {
  if (ok) passes++; else fails++;
  console.log((ok ? 'PASS ' : 'FAIL ') + name + (detail !== undefined && !ok ? '  ' + JSON.stringify(detail) : ''));
}
function front(file) {
  const m = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/.exec(fs.readFileSync(file, 'utf8'));
  if (!m) return null;
  const f = {}; m[1].split('\n').forEach(l => { const i = l.indexOf(':'); if (i > 0) f[l.slice(0, i).trim()] = l.slice(i + 1).trim(); });
  return { f, body: m[2] };
}

const AG = path.join(ROOT, '.claude', 'agents');
const agents = fs.readdirSync(AG).filter(n => n.endsWith('.md')).sort();
check('there are project specialist definitions', agents.length > 0, agents);
const desc = {};
for (const n of agents) {
  const d = front(path.join(AG, n)), id = n.replace(/\.md$/, '');
  check(`${n}: has a front matter block`, !!d);
  if (!d) continue;
  desc[id] = d.f.description;
  check(`${n}: name matches the file name`, d.f.name === id, d.f.name);
  check(`${n}: has a description and a tools list`, !!d.f.description && !!d.f.tools, d.f);
  check(`${n}: body says it never calls or spawns other agents (one level of delegation)`, /never[^.]*(call|spawn)[^.]*other agents/i.test(d.body));
  check(`${n}: body defines a return format`, /Return exactly this format/.test(d.body));
  const tools = (d.f.tools || '').split(',').map(s => s.trim());
  if (/Read-only/.test(d.f.description)) check(`${n}: read-only agent has no Edit, Write or Bash`, !tools.some(t => /^(Edit|Write|Bash|NotebookEdit|Agent)$/.test(t)), tools);
}

const SK = path.join(ROOT, '.claude', 'skills', 'goa-2027-prefs-manager', 'SKILL.md');
const sk = front(SK);
check('manager skill: front matter with name and description', sk && sk.f.name === 'goa-2027-prefs-manager' && !!sk.f.description);
const rows = [...sk.body.matchAll(/^\| ([a-z-]+) \| (.+) \|$/gm)].filter(m => m[1] !== 'Specialist');
check('manager skill: routing table lists exactly the project agents', rows.map(r => r[1]).sort().join() === Object.keys(desc).sort().join(), rows.map(r => r[1]));
for (const r of rows) check(`manager skill: routing row for ${r[1]} uses the agent's own description`, desc[r[1]] === r[2]);

const facts = (sk.body.split('## Project facts')[1] || '');
const scripts = [
  ...fs.readdirSync(path.join(ROOT, 'tools')).filter(n => n.endsWith('.js')).map(n => 'tools/' + n),
  ...fs.readdirSync(path.join(ROOT, 'qa', 'tests')).filter(n => n.endsWith('.test.js')).map(n => 'qa/tests/' + n)
];
const missing = scripts.filter(s => !facts.includes(s));
check('manager skill: project facts name every check script in the repo', missing.length === 0, missing);
const named = [...new Set([...facts.matchAll(/\b((?:tools|qa\/tests)\/[\w.-]+\.js|[\w-]+\.(?:html|js))\b/g)].map(m => m[1]))]
  .filter(p => !/\*/.test(p));
const gone = named.filter(p => !fs.existsSync(path.join(ROOT, p)));
check('manager skill: every file the project facts name exists', gone.length === 0, gone);

console.log(`\n${passes} passed, ${fails} failed`);
process.exit(fails ? 1 : 0);
