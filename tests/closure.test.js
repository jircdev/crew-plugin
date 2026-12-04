const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { spawnSync } = require('node:child_process');
const { estimationTable } = require('../hooks/lib/estimation');
const { itemState, state } = require('../hooks/lib/work-state');
const { statusKind, validationRecorded } = require('../hooks/lib/work-status');
const { closureReport, pendingLine } = require('../hooks/lib/closure');
const root = path.resolve(__dirname, '..');

const HEAD = '| Milestone | Est. hours | Est. AI hours | Started | Finished | Actual hours | Actual AI hours | Notes |\n|---|---|---|---|---|---|---|---|\n';
const OPTIONS = '\nOpciones fuera del total:\n\n| Opción | Est. hours | Est. AI hours | Quién la propuso | Qué agrega |\n|---|---|---|---|---|\n| Exportar | 4 | 1 | UX | Un CSV |\n';
const item = (status, rows, extra = '') => `# 008 — x\n\n- **Status:** ${status}\n\n## Estimation\n\n${HEAD}${rows}${extra}\n## Changes\n\n- 2026-12-01: created.\n`;

function repo(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'crew-close-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const git = (...a) => spawnSync('git', ['-C', dir, ...a], { encoding: 'utf8' });
  git('init', '-q'); git('config', 'user.email', 't@t'); git('config', 'user.name', 't');
  return { dir, git, put: (rel, text) => { const f = path.join(dir, rel); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, text); return f; } };
}

test('milestone reader: a second table in Estimation is never read as milestones', () => {
  const t = estimationTable(item('In progress', '| M1 | 2 | 1 | 2026-12-01 10:00 -0300 | 2026-12-01 11:00 -0300 | 1 | 0.5 | |\n', OPTIONS));
  assert.deepEqual(t.rows.map((r) => r.milestone), ['M1']);
  assert.deepEqual(itemState(item('In progress', '', OPTIONS)).open, []);
});

test('milestone reader: columns by header name, never by position', () => {
  const t = estimationTable('## Estimation\n\n| Opción | Est. hours | Est. AI hours | Quién la propuso | Qué agrega |\n|---|---|---|---|---|\n| A | 1 | 1 | UX | algo |\n');
  assert.equal(t.rows[0].started, undefined);
  assert.equal(t.rows[0].finished, undefined);
  const moved = estimationTable('## Estimation\n\n| Hito | Inicio | Est. horas | Fin |\n|---|---|---|---|\n| A | x | 2 | |\n');
  assert.deepEqual([moved.rows[0].milestone, moved.rows[0].started, moved.rows[0].est, moved.rows[0].finished], ['A', 'x', '2', '']);
});

test('milestone reader: a Total row with Started and no Finished is reported', () => {
  const open = itemState(item('In progress', '| M1 | 2 | 1 | s | f | 1 | 0.5 | |\n| **Total** | 2 | 1 | 2026-12-01 | | | | |\n')).open;
  assert.equal(open.length, 1);
  assert.equal(open[0].total, true);
});

test('status vocabulary: delivered spellings, the canonical set, and validation in Changes', () => {
  for (const s of ['Delivered', 'Delivered — human review pending', 'Delivered (review pending)', 'Entregado', 'Entregada', 'Entregado en dev (2026-12-03)']) {
    assert.equal(statusKind(s), 'delivered', s);
  }
  assert.deepEqual(['Draft', 'Ready', 'In progress', 'Closed', 'Cerrado el 2026-11-26 por Julio'].map(statusKind), ['draft', 'ready', 'in-progress', 'closed', 'closed']);
  assert.equal(itemState(item('Entregada — falta revisión humana', '')).awaiting, true);
  const validated = item('Delivered', '').replace('- 2026-12-01: created.', '- 2026-12-02: Julio validó la entrega en el navegador.');
  assert.equal(validationRecorded(validated), true);
  assert.equal(itemState(validated).awaiting, false);
  assert.equal(validationRecorded(item('Delivered', '').replace('created.', 'Julio aprobó el plan.')), false, 'approving the plan is not a validation');
});

test('work state: the session-start notice counts every delivered spelling', (t) => {
  const r = repo(t);
  r.put('docs/requirements/p/001-a.md', item('Entregado en dev', ''));
  r.put('docs/requirements/p/002-b.md', item('Delivered — human review pending', ''));
  r.put('docs/requirements/p/003-c.md', item('In progress', '', OPTIONS));
  const s = state(r.dir);
  assert.equal(s.awaiting.length, 2);
  assert.equal(s.open.length, 0);
});

test('closure report: open milestone, uncommitted file, unanswered question; then clean', (t) => {
  const r = repo(t);
  const req = r.put('docs/requirements/p/001-a.md', item('In progress', '| M1 | 2 | 1 | 2026-12-01 10:00 | | | | |\n'));
  r.put('docs/work/log.md', 'x');
  const transcript = r.put('t.jsonl', [
    { type: 'user', message: { content: 'go' } },
    { type: 'assistant', message: { content: [{ type: 'tool_use', name: 'Write', input: { file_path: req } }, { type: 'tool_use', name: 'Write', input: { file_path: path.join(r.dir, 'docs/work/log.md') } }] } },
    { type: 'assistant', message: { content: [{ type: 'text', text: 'Hecho.\n¿Corro el paso de producción?' }] } },
  ].map((e) => JSON.stringify(e)).join('\n'));
  const report = closureReport({ root: r.dir, transcript });
  assert.equal(report.items[0].open[0].milestone, 'M1');
  assert.deepEqual(report.uncommitted.sort(), ['docs/requirements/p/001-a.md', 'docs/work/log.md']);
  assert.equal(report.question, '¿Corro el paso de producción?');
  assert.match(pendingLine(report, 'es'), /^Pendiente: hito abierto .*M1.*sin commit.*pregunta sin responder/);
  fs.writeFileSync(req, item('Closed', '| M1 | 2 | 1 | s | f | 1 | 0 | |\n'));
  r.git('add', '-A'); r.git('commit', '-qm', 'x');
  fs.appendFileSync(transcript, '\n' + JSON.stringify({ type: 'user', message: { content: 'no, dejalo' } }));
  assert.equal(pendingLine(closureReport({ root: r.dir, transcript }), 'es'), 'Pendiente: ninguno');
});

function archive(t, input, env) {
  const out = spawnSync(process.execPath, [path.join(root, 'hooks', 'guard-archive.js')], {
    input: JSON.stringify(input), encoding: 'utf8', windowsHide: true, env: { ...process.env, ...env },
  });
  assert.equal(out.status, 0, out.stderr);
  return out.stdout.trim() ? JSON.parse(out.stdout).hookSpecificOutput : null;
}

test('archive guard: blocks without a check, lets a decided or clean one through', (t) => {
  const r = repo(t);
  const env = { CREW_CLOSURE_DIR: path.join(r.dir, '.receipts') };
  r.put('docs/requirements/p/001-a.md', item('Delivered', ''));
  const call = { tool_name: 'mcp__ccd_session_mgmt__archive_session', tool_input: { session_id: 'local_abc' }, cwd: r.dir };
  assert.match(archive(t, call, env).permissionDecisionReason, /no closure check.*idle/s);
  const check = (...a) => spawnSync(process.execPath, [path.join(root, 'scripts', 'closure-check.js'), '--root', r.dir, '--session', 'local_abc', '--lang', 'es', ...a], { encoding: 'utf8', env: { ...process.env, ...env } });
  const first = check();
  assert.equal(first.status, 1);
  assert.match(first.stdout, /Pendiente: .*entregado, falta la validación/);
  assert.match(archive(t, call, env).permissionDecisionReason, /no closure check/);
  assert.equal(check('--decided', 'Julio: archivala, la valido mañana').status, 0);
  assert.equal(archive(t, call, env), null);
  assert.equal(archive(t, { tool_name: 'Bash', tool_input: {}, cwd: r.dir }, env), null, 'other tools pass');
});

test('archive guard: "self" runs the check over its own transcript', (t) => {
  const r = repo(t);
  const env = { CREW_CLOSURE_DIR: path.join(r.dir, '.receipts') };
  r.put('README.md', 'x'); r.put('.gitignore', '.receipts/\nt.jsonl\n'); r.git('add', '-A'); r.git('commit', '-qm', 'x');
  const transcript = r.put('t.jsonl', JSON.stringify({ type: 'assistant', message: { content: [{ type: 'text', text: '¿Lo subo?' }] } }));
  const call = { tool_name: 'mcp__ccd_session_mgmt__archive_session', tool_input: { session_id: 'self' }, session_id: 's1', transcript_path: transcript, cwd: r.dir };
  assert.match(archive(t, call, env).permissionDecisionReason, /unanswered question: «¿Lo subo\?»/);
  fs.appendFileSync(transcript, '\n' + JSON.stringify({ type: 'user', message: { content: 'no' } }));
  assert.equal(archive(t, call, env), null);
});

test('a work item "Cerrado el …" is closed for the immutability guard too', (t) => {
  const r = repo(t);
  const file = r.put('docs/requirements/p/001-a.md', item('Cerrado el 2026-11-26 por Julio', ''));
  const out = spawnSync(process.execPath, [path.join(root, 'hooks', 'guard-immutable.js')], {
    input: JSON.stringify({ tool_name: 'Edit', tool_input: { file_path: file, old_string: 'x', new_string: 'y' }, cwd: r.dir }),
    encoding: 'utf8', windowsHide: true,
  });
  assert.match(out.stdout, /"permissionDecision":"deny"/);
});
