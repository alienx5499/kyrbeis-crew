// Check_Result validation (C5.5 to C5.7): fixed limits, a fixed ledger name pattern, no secrets.
export const MAX_BODY = 16384;
export const MAX_NOTE = 4000;
const LEDGER_RE = /^[a-z0-9][a-z0-9_-]{0,63}$/;
const STRINGS = ["ledger", "checked_at"];

/** Carries the HTTP status to answer (400 or 413). */
export class Rejected extends Error {
  constructor(status, reason) {
    super(reason);
    this.status = status;
    this.reason = reason;
  }
}

export const validLedger = (name) => typeof name === "string" && LEDGER_RE.test(name);

/** The validated Check_Result from request bytes, or throws Rejected. */
export function parseResult(raw) {
  if (raw.length > MAX_BODY) throw new Rejected(413, "body too large");
  let body;
  try {
    body = JSON.parse(raw.toString("utf8"));
  } catch {
    throw new Rejected(400, "body is not JSON");
  }
  if (body === null || typeof body !== "object" || Array.isArray(body)) {
    throw new Rejected(400, "body must be an object");
  }
  for (const field of STRINGS) {
    if (typeof body[field] !== "string") throw new Rejected(400, `${field} must be a string`);
  }
  if ("finding_hash" in body && typeof body.finding_hash !== "string") {
    throw new Rejected(400, "finding_hash must be a string");
  }
  if (typeof body.clean !== "boolean") throw new Rejected(400, "clean must be a boolean");
  if (!Array.isArray(body.summary)) throw new Rejected(400, "summary must be a list");
  if ("notified" in body && typeof body.notified !== "boolean") {
    throw new Rejected(400, "notified must be a boolean");
  }
  if (!validLedger(body.ledger)) throw new Rejected(400, "bad ledger name");
  if ("incident_note" in body) {
    if (typeof body.incident_note !== "string") {
      throw new Rejected(400, "incident_note must be a string");
    }
    if (body.incident_note.length > MAX_NOTE) throw new Rejected(413, "incident_note too long");
  }
  return body;
}
