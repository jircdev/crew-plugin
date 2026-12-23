// The fixed weight of the plugin: what a session loads before any work starts,
// and what each role adds when it is consulted. Counted in characters from the
// files, so two versions compare without spending a single agent run.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const ROOT = path.resolve(__dirname, '..', '..');
const read = (...p) => fs.readFileSync(path.join(ROOT, ...p), 'utf8').replace(/\r\n/g, '\n');
const files = (dir) => fs.readdirSync(path.join(ROOT, dir)).filter((f) => f.endsWith('.md')).sort();

// What the harness lists for each entry: its name and its description. An
// entry only the person can call (disable-model-invocation) is not listed.
function listed(name, text) {
  const front = (text.match(/^---\n([\s\S]*?)\n---/) || [])[1] || '';
  if (/^disable-model-invocation:\s*true/m.test(front)) return 0;
  const description = (front.match(/^description:[ \t]*(.*)$/m) || [])[1] || '';
  return name.length + description.replace(/^["']|["']$/g, '').length;
}

// The text the session-start hook injects, run in an empty folder so no
// project adds its own lines.
function sessionStart() {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'crew-eval-weight-'));
  try {
    const run = spawnSync(process.execPath, [path.join(ROOT, 'hooks', 'session-start.js')], {
      cwd, input: JSON.stringify({ hook_event_name: 'SessionStart', source: 'startup', cwd }), encoding: 'utf8', windowsHide: true,
      env: { ...process.env, CLAUDE_PROJECT_DIR: cwd, HOME: cwd, USERPROFILE: cwd },
    });
    if (run.status !== 0 || !run.stdout) throw new Error(`session-start hook gave no text: ${run.stderr}`);
    return run.stdout.length;
  } finally {
    fs.rmSync(cwd, { recursive: true, force: true });
  }
}

function weigh() {
  const sum = (xs) => xs.reduce((a, b) => a + b, 0);
  const roles = Object.fromEntries(files('agents').map((f) => [f.replace(/\.md$/, ''), read('agents', f).length]));
  const skills = fs.readdirSync(path.join(ROOT, 'skills')).filter((d) => fs.existsSync(path.join(ROOT, 'skills', d, 'SKILL.md')));
  const descriptions = {
    agents: sum(files('agents').map((f) => listed(f, read('agents', f)))),
    commands: sum(files('commands').map((f) => listed(f, read('commands', f)))),
    skills: sum(skills.map((d) => listed(d, read('skills', d, 'SKILL.md')))),
  };
  return { sessionStart: sessionStart(), descriptions, roles, rolesTotal: sum(Object.values(roles)) };
}

module.exports = { weigh };
