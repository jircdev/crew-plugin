// The status vocabulary of a work item's header, and the reading of a
// validation in its change history. One place, so the session-start notice,
// the closure check and the archive guard agree on what "delivered" means.
//
// The canonical vocabulary, in English: Draft, Ready, In progress, Delivered
// (awaiting the person's validation), Closed. Older and Spanish spellings
// still read as their state: "Delivered — human review pending",
// "Delivered (…)", "Entregado", "Entregada", "Entregado en dev (…)",
// "Cerrado el …", "En curso", "Borrador". The branch, dates and notes belong
// in ## Changes; a status line that carries them is still understood.
const KINDS = [
  ["closed", /^(closed|cerrad[oa])\b/i],
  ["validated", /^(validated|validad[oa])\b/i],
  ["delivered", /^(delivered|entregad[oa])\b/i],
  ["in-progress", /^(in progress|en curso|en progreso)\b/i],
  ["ready", /^(ready|listo|lista)\b/i],
  ["draft", /^(draft|borrador|propuest[oa]|proposed)\b/i],
];

function statusOf(text) {
  return ((String(text || "").match(/\*\*(?:Status|Estado):\*\*\s*([^\n|]+)/i) || [])[1] || "").trim();
}

// "closed" | "validated" (a story the analyst validated) | "delivered" |
// "in-progress" | "ready" | "draft" | "other".
function statusKind(status) {
  const s = String(status || "").trim();
  const hit = KINDS.find(([, re]) => re.test(s));
  return hit ? hit[0] : "other";
}

// Lines of the ## Changes (or ## Cambios) section, or [] without one.
function changeLines(text) {
  const body = String(text || "").replace(/\r\n/g, "\n").split(/^##\s+(?:Changes|Cambios|Change log|Historial)\s*$/im)[1];
  if (body === undefined) return [];
  return body.split(/^##\s/m)[0].split("\n").map((l) => l.trim()).filter(Boolean);
}

// A validation is a line of ## Changes that says the delivery was validated:
// the word validate in any form ("validated", "validó", "validación"), or an
// approval or acceptance of the delivery, the merge or the closing. Approving
// the plan is not a validation of what was delivered.
//
// The review of the estimate is another line of the same section ("estimate
// reviewed by <person>: 42 h → 36 h"): it is about the plan, so it never
// counts as a validation of the delivery.
const REVIEWED = /\b(review\w*|revis\w*|valid\w*)/i;
const ESTIMATE = /^[-*\s]*(\d{4}-\d\d-\d\d\s*:?\s*)?((the|la)\s+)?(estimat|estimaci)/i;
const isEstimateReview = (l) => ESTIMATE.test(l) && REVIEWED.test(l);

const VALIDATED = /\bvalid(at|[óo]|ad[oa]|aci[óo]n)/i;
const APPROVED = /\b(approv\w*|aprob\w*|accept\w*|acept\w*)\b/i;
const OF_DELIVERY = /\b(deliver\w*|entreg\w*|merge\w*|integr\w*|clos\w*|cierre|cerr\w*)\b/i;

function validationRecorded(text) {
  return changeLines(text).some((l) => !isEstimateReview(l) && (VALIDATED.test(l) || (APPROVED.test(l) && OF_DELIVERY.test(l))));
}

function estimateReviewRecorded(text) {
  return changeLines(text).some(isEstimateReview);
}

module.exports = { statusOf, statusKind, changeLines, validationRecorded, estimateReviewRecorded };
