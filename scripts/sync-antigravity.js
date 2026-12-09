#!/usr/bin/env node
// Generates the Antigravity native plugin manifest from the canonical Claude manifest.
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');

function outputs() {
  const files = new Map();
  const manifest = JSON.parse(fs.readFileSync(path.join(root, '.claude-plugin/plugin.json'), 'utf8'));
  const agy = {
    name: manifest.name,
    displayName: 'Crew',
    version: manifest.version,
    description: 'Shared Crew roles, crafts, guards and Factory capture for Claude Code, Codex and Antigravity.',
    author: manifest.author,
    homepage: manifest.homepage,
    repository: manifest.repository,
  };
  files.set('.antigravity-plugin/plugin.json', JSON.stringify(agy, null, 2) + '\n');
  return files;
}

function sync(check = false) {
  const files = outputs();
  for (const [relative, content] of files) {
    const target = path.join(root, relative);
    if (check) {
      if (!fs.existsSync(target) || fs.readFileSync(target, 'utf8') !== content) {
        throw new Error(`Out of date: ${relative}`);
      }
    } else {
      fs.mkdirSync(path.dirname(target), { recursive: true });
      fs.writeFileSync(target, content);
    }
  }
  return files;
}

if (require.main === module) {
  sync(process.argv.includes('--check'));
  console.log('Antigravity manifest is synchronized.');
}

module.exports = { outputs, sync };
