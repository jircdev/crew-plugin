#!/usr/bin/env node
// Agent for the delivery evaluation that runs Google's models through the
// Antigravity CLI. Same JSON contract as eval-claude.js:
//
//   node scripts/eval-delivery.js --agent scripts/lib/eval-antigravity.js --model <slug of `agy models`>
//
// The crew variant installs the plugin inside the throwaway workspace, hidden
// from its git status. The CLI must be signed in first; it reports tokens and
// no price, so the cost column stays at 0 and tokens and minutes compare.
// Rules, plugins and hooks of the person's own ~/.gemini would reach both
// variants: the run refuses to start when there are any.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const answer = (r) => { process.stdout.write(JSON.stringify(r)); process.exit(0); };
const req = JSON.parse(fs.readFileSync(0, 'utf8'));
const SAFE = /^[A-Za-z0-9._-]+$/;
if ((req.model && !SAFE.test(req.model)) || (req.resume && !SAFE.test(req.resume))) {
  answer({ is_error: true, result: 'refused: model or conversation id has characters outside the allowed set' });
}

const gemini = path.join(os.homedir(), '.gemini');
const own = ['AGENTS.md', 'GEMINI.md', 'config/AGENTS.md', 'config/GEMINI.md', 'config/hooks.json', 'config/rules', 'config/plugins', 'config/skills', 'skills']
  .filter((p) => {
    const at = path.join(gemini, p);
    return fs.existsSync(at) && (fs.statSync(at).isDirectory() ? fs.readdirSync(at).length : fs.statSync(at).size) > 0;
  });
if (own.length) answer({ is_error: true, result: `refused: the person's own setup would reach the evaluation: ${own.join(', ')} in ~/.gemini` });

if (req.variant === 'crew') {
  const target = path.join(req.cwd, '.agents', 'plugins', 'crew');
  if (!fs.existsSync(target)) {
    fs.mkdirSync(path.dirname(target), { recursive: true });
    require(path.join(req.plugin, 'scripts', 'package-antigravity.js')).build(target);
    const exclude = path.join(req.cwd, '.git', 'info', 'exclude');
    if (fs.existsSync(path.dirname(exclude))) fs.appendFileSync(exclude, '\n.agents/\n');
  }
}

const args = ['-p', req.prompt, '--output-format', 'json', '--dangerously-skip-permissions'];
if (req.model) args.push('--model', req.model);
if (req.resume) args.push('--conversation', req.resume);
const run = spawnSync(process.env.CREW_EVAL_AGY || 'agy', args, {
  cwd: req.cwd, encoding: 'utf8', windowsHide: true, timeout: 30 * 60 * 1000, maxBuffer: 64 * 1024 * 1024,
});
let r;
try { r = JSON.parse((run.stdout || '').trim()); } catch {
  answer({ is_error: true, result: (run.stderr || run.stdout || String(run.error || '')).slice(0, 2000) });
}
// input_tokens leaves the cached ones out and output_tokens includes thinking.
// A resumed conversation reports its running totals, so each call answers with
// what it added since the previous one.
const u = r.usage || {};
const total = { input_tokens: u.input_tokens || 0, cache_read_input_tokens: u.cache_read_tokens || 0, output_tokens: u.output_tokens || 0 };
const seen = path.join(os.tmpdir(), `crew-eval-agy-${r.conversation_id}.json`);
let before = {};
try { before = JSON.parse(fs.readFileSync(seen, 'utf8')); } catch { /* first call of the conversation */ }
fs.writeFileSync(seen, JSON.stringify(total));
const usage = Object.fromEntries(Object.entries(total).map(([k, v]) => [k, v - (before[k] || 0)]));
answer({
  is_error: r.status !== 'SUCCESS', result: r.error || r.response || r.status, session_id: r.conversation_id,
  num_turns: r.num_turns, total_cost_usd: 0, usage,
});
