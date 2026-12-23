// The hard tasks of the delivery evaluation measure something only if a
// correct solution passes and the obvious one does not. Each task keeps both:
// reference/ and naive/, laid over the project before running its hidden tests.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { promisify } = require('node:util');
const execFile = promisify(require('node:child_process').execFile);
const ws = require('../scripts/lib/eval-workspace');

// Grading blocks its process, so each one runs in its own and they overlap.
const GRADE = `
  const fs = require('node:fs'), path = require('node:path'), ws = require(process.argv[1]);
  const task = ws.loadTasks([process.argv[2]])[0], solution = process.argv[3];
  const cwd = ws.prepareWorkspace(task);
  try {
    if (solution) fs.cpSync(path.join(task.dir, solution), cwd, { recursive: true });
    console.log(JSON.stringify({ green: ws.regression(cwd), ...ws.acceptance(task, cwd) }));
  } finally { ws.remove(cwd); }`;

async function grade(task, solution = '') {
  const lib = require.resolve('../scripts/lib/eval-workspace');
  const { stdout } = await execFile(process.execPath, ['-e', GRADE, lib, task.id, solution], { windowsHide: true });
  return JSON.parse(stdout);
}

test('naming no task runs only the base suite', () => {
  assert.ok(ws.loadTasks([]).every((t) => !t.suite));
  assert.ok(ws.loadTasks([], 'hard').length >= 6);
});

test('each hard task tells a correct solution from the obvious one', { concurrency: 3 }, async (t) => {
  await Promise.all(ws.loadTasks([], 'hard').map((task) => t.test(task.id, async () => {
    const [good, obvious, untouched] = await Promise.all([grade(task, 'reference'), grade(task, 'naive'), grade(task)]);
    assert.deepEqual([good.green, good.passed, good.failed], [true, good.total, []]);
    assert.ok(obvious.passed < obvious.total, 'the obvious solution passes everything');
    assert.equal(untouched.green, true);
    assert.ok(untouched.passed < untouched.total, 'the project passes without any work');
  })));
});
