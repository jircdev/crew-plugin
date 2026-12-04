// Tells a turn the person typed from one the harness opened on its own: a
// prompt made only of notice blocks (a background task reporting back, a
// side session ending its turn, a CI monitor event, a system reminder). The
// text is tested in memory and never kept.
//
// noticeKind(text):
//   "wait"   — only notices, and one of them reports work this session
//              launched and was waiting on (a background command or
//              subagent, a side session, a CI run): agent time, the wait
//              before it included.
//   "notice" — only notices, none of them a wait (a bare system reminder):
//              agent time, with nothing counted before it.
//   null     — anything the person wrote.
const NOTICE_BLOCK = /<(task-notification|side-sessions-event|ci-monitor-event|system-reminder)>[\s\S]*?<\/\1>/g;
const WAIT_TAGS = new Set(["task-notification", "side-sessions-event", "ci-monitor-event"]);

function noticeKind(text) {
  if (typeof text !== "string" || !text.trim()) return null;
  const tags = [];
  const rest = text.replace(NOTICE_BLOCK, (_, tag) => { tags.push(tag); return ""; });
  if (!tags.length || rest.trim()) return null;
  return tags.some((tag) => WAIT_TAGS.has(tag)) ? "wait" : "notice";
}

module.exports = { noticeKind };
