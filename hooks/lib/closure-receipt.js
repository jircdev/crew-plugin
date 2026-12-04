// The receipt of a closure check for one session: when it ran, whether it
// found anything open, and the person's decision when it did. The archive
// guard lets a session be archived only with a fresh receipt that is clean or
// carries a decision. Kept in ~/.crew/closure/<session>.json (CREW_CLOSURE_DIR
// overrides it); it holds file names and the decision text, never content.
const { readFileSync, writeFileSync, mkdirSync } = require("node:fs");
const { join } = require("node:path");
const { homedir } = require("node:os");

const FRESH_MS = 12 * 3600 * 1000;

const dir = () => process.env.CREW_CLOSURE_DIR || join(homedir(), ".crew", "closure");
const fileOf = (session) => join(dir(), String(session).replace(/[^\w.-]/g, "_") + ".json");

function writeReceipt(session, receipt) {
  mkdirSync(dir(), { recursive: true });
  writeFileSync(fileOf(session), JSON.stringify({ session, at: new Date().toISOString(), ...receipt }, null, 2));
}

function readReceipt(session) {
  try { return JSON.parse(readFileSync(fileOf(session), "utf8")); } catch { return null; }
}

// True when the session may be archived: the last check is under twelve hours
// old and found nothing open, or the person decided on what it found.
function archivable(session, now = Date.now()) {
  const r = readReceipt(session);
  if (!r || !r.at || now - Date.parse(r.at) > FRESH_MS) return false;
  return r.clean === true || !!(r.decided && String(r.decided).trim());
}

module.exports = { writeReceipt, readReceipt, archivable, FRESH_MS };
