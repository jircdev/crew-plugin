// npm run migrate -- <name> [environment]
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const environments = require('../config/environments.json');
const [name, environment = environments.default] = process.argv.slice(2);
const file = path.join(root, environments[environment].file);
const { up } = require(path.join(root, 'migrations', name));

fs.writeFileSync(file, JSON.stringify(up(JSON.parse(fs.readFileSync(file, 'utf8'))), null, 2) + '\n');
console.log(`${name} applied`);
