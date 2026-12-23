const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { scan } = require('../scripts/check-supply-chain');
const root = path.resolve(__dirname, '..');
const read = rel => fs.readFileSync(path.join(root, rel), 'utf8').replace(/\r\n/g, '\n');
const list = rel => fs.readdirSync(path.join(root, rel));

function frontmatter(text) {
  const m = text.match(/^---\n([\s\S]*?)\n---/);
  if (!m) return null;
  const fields = {};
  for (const line of m[1].split('\n')) {
    const kv = line.match(/^([A-Za-z-]+):\s*(.*)$/);
    if (kv) fields[kv[1]] = kv[2];
  }
  return fields;
}
// YAML plain scalars cannot contain ": " — the 0.25 regression that made the
// hosted validator reject eight agents. Quoted values are fine.
function unsafeScalar(value) {
  return value && !/^["']/.test(value) && /:\s/.test(value);
}

const roles = list('agents').map(f => f.replace(/\.md$/, ''));
const commands = list('commands').filter(f => f.endsWith('.md'));
const active = commands;

test('registration completeness: every role has a command, an alias row, EN/ES catalog entries and a Codex skill', () => {
  const agentsTable = read('templates/AGENTS.md');
  const en = read('docs/en/roles.md');
  const es = read('docs/es/roles.md');
  for (const role of roles) {
    const command = active.find(f => read(`commands/${f}`).includes(role));
    assert.ok(command, `${role}: no active command spawns it`);
    const alias = command.replace(/\.md$/, '');
    assert.match(agentsTable, new RegExp(`\\| \`[A-Z]+\` \\| ${role} \\|`), `${role}: no alias row in templates/AGENTS.md`);
    assert.ok(en.includes(role), `${role}: missing from docs/en/roles.md`);
    assert.ok(es.includes(role), `${role}: missing from docs/es/roles.md`);
    assert.ok(read(`skills/${alias}/SKILL.md`).includes(`agents/${role}.md`), `${role}: Codex skill does not link it`);
  }
});

const RETIRED = { ca: 'CREW', comm: 'writing', dx: 'API', infra: 'OPS', inst: 'CREW', lea: 'RES', mod: 'SYS', perf: 'OPS', rel: 'OPS', sc: 'QA', vis: 'UX', web: 'COM' };

test('retired aliases are gone, and the roles guide names the successor of each one', () => {
  const guides = ['docs/en/roles.md', 'docs/es/roles.md'].map(read);
  for (const [alias, successor] of Object.entries(RETIRED)) {
    assert.ok(!commands.includes(`${alias}.md`), `${alias}: command still present`);
    assert.ok(!fs.existsSync(path.join(root, 'skills', alias)), `${alias}: skill still present`);
    for (const g of guides) assert.match(g, new RegExp(`\\| \`${alias.toUpperCase()}\` \\|[^\\n]*${successor}`), `${alias}: no successor in the guide`);
  }
});

test('roles stay light: nothing repeated across them, a total ceiling, their own sections', () => {
  const seen = {};
  let total = 0;
  for (const role of roles) {
    const text = read(`agents/${role}.md`);
    total += text.length;
    for (const s of ['## Purpose', role === 'researcher' ? '## Response format' : '## Deliverable format']) assert.ok(text.includes(s), `${role}: no ${s}`);
    assert.match(text, /authority/i, `${role}: no authority`);
    for (const p of new Set(text.split(/\n\n+/).map(x => x.trim()).filter(x => x.length > 60))) (seen[p] ??= []).push(role);
  }
  assert.deepEqual(Object.entries(seen).filter(([, who]) => who.length >= 3), [], 'write it once in standards/role-context.md');
  assert.ok(total <= 135000, `the roles add up to ${total} characters`);
});

test('what every session loads stays small, and only skills are offered to the model', () => {
  const { weigh } = require('../scripts/lib/eval-weight');
  const w = weigh();
  assert.equal(w.descriptions.commands, 0, 'a command lacks disable-model-invocation');
  const loaded = w.sessionStart + w.descriptions.agents + w.descriptions.skills;
  assert.ok(loaded <= 8000, `every session loads ${loaded} characters`);
});

test('frontmatter: agents, commands and skills carry valid, YAML-safe metadata', () => {
  for (const role of roles) {
    const fm = frontmatter(read(`agents/${role}.md`));
    assert.ok(fm, `${role}: no frontmatter`);
    assert.equal(fm.name, role, `${role}: name does not match the file`);
    assert.equal(fm.model, undefined, `${role}: a role runs on the session's model`);
    for (const [k, v] of Object.entries(fm)) assert.ok(!unsafeScalar(v), `${role}: unquoted ${k} contains ": "`);
  }
  for (const f of commands) {
    const fm = frontmatter(read(`commands/${f}`));
    assert.ok(fm && fm.description, `${f}: missing description`);
    assert.ok(!unsafeScalar(fm.description), `${f}: unquoted description contains ": "`);
  }
  for (const dir of list('skills')) {
    const fm = frontmatter(read(`skills/${dir}/SKILL.md`));
    assert.ok(fm, `skills/${dir}: no frontmatter`);
    assert.equal(fm.name, dir, `skills/${dir}: name does not match the directory`);
    assert.ok(fm.description && !unsafeScalar(fm.description), `skills/${dir}: missing or unsafe description`);
  }
});

test('every manifest carries the same version, and the changelog documents it', () => {
  const version = JSON.parse(read('.claude-plugin/plugin.json')).version;
  assert.equal(JSON.parse(read('.claude-plugin/marketplace.json')).plugins[0].version, version);
  assert.equal(JSON.parse(read('.codex-plugin/plugin.json')).version, version);
  assert.match(read('CHANGELOG.md'), new RegExp(`^## \\[${version.replace(/\./g, '\\.')}\\]`, 'm'));
  const migrations = JSON.parse(read('migrations.json')).migrations.map(m => m.version);
  assert.deepEqual([...migrations].sort((a, b) => a.localeCompare(b, undefined, { numeric: true })), migrations, 'migrations.json out of order');
});

test('shipped files carry no hidden characters and no personal paths', () => {
  assert.deepEqual(scan(), []);
});

test('the hygiene scan catches bidi controls and personal paths, and spares documented placeholders', t => {
  const os = require('node:os');
  const file = path.join(os.tmpdir(), `crew-scan-${process.pid}.md`);
  t.after(() => fs.rmSync(file, { force: true }));
  const sep = path.win32.sep;
  fs.writeFileSync(file, [`ok ${String.fromCodePoint(0x202e)} reversed`,
    ['see C:', 'Users', 'maintainer', 'repo'].join(sep), ['see C:', 'Users', '<you>', 'repo'].join(sep), ''].join('\n'));
  const findings = scan([file]);
  assert.equal(findings.length, 2);
  assert.match(findings[0], /U\+202E/);
  assert.match(findings[1], /personal path/);
});

// Stack knowledge belongs to each project (crew.json `stack`); the plugin ships
// method only. Two checks keep it that way: the set of crafts is closed and
// written in the CREW role, and the files that shape every project carry no
// framework, library or tool names.
const STACK_TERMS = /\b(react|vue|angular|svelte|solid\.?js|next\.?js|nuxt|django|flask|fastapi|laravel|nestjs|tailwind|bootstrap|prisma|sequelize|typeorm|drizzle|zod|redux|zustand|mobx|playwright|cypress|jest|vitest|mocha|storybook|postgres(ql)?|mysql|mongodb|redis|kubernetes|terraform|docker)\b/i;

function stackScope() {
  const files = [...roles.map(r => `agents/${r}.md`), 'standards/session-context.md', 'standards/role-context.md'];
  const crafts = list('skills').filter(s => !commands.includes(`${s}.md`));
  files.push(...crafts.map(c => `skills/${c}/SKILL.md`));
  const walk = rel => fs.statSync(path.join(root, rel)).isDirectory()
    ? list(rel).flatMap(f => walk(`${rel}/${f}`)) : [rel];
  files.push(...walk('templates').filter(f => f.endsWith('.md')));
  return files;
}

test('crafts: every skill that is not a role alias is a craft named in the CREW role', () => {
  const rule = read('agents/crew.md').match(/Today the crafts are exactly ([^.]+)\./);
  assert.ok(rule, 'agents/crew.md must name the crafts');
  const named = [...rule[1].matchAll(/`([a-z-]+)`/g)].map(m => m[1]).sort();
  const actual = list('skills').filter(s => !commands.includes(`${s}.md`)).sort();
  assert.deepEqual(actual, named);
});

test('stack knowledge: roles, crafts, the baseline and the templates name no framework', () => {
  const hits = [];
  for (const file of stackScope()) {
    read(file).split('\n').forEach((line, i) => {
      const m = line.match(STACK_TERMS);
      if (m) hits.push(`${file}:${i + 1} ${m[0]}`);
    });
  }
  assert.deepEqual(hits, [], 'declare stack knowledge in the project (crew.json stack), not in the plugin');
});
