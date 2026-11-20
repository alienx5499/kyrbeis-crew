// One `<ledger>.results.json` file per ledger holding the newest 48 results (C5.2, C5.3). The
// suffix keeps the store away from every other file in the folder (Crew keeps the app settings in
// the same data/config.json). Writes go through a temp file and a rename, so a crash never leaves
// half a file; a corrupt results file is set aside, not trusted.
import fs from "node:fs";
import path from "node:path";
import { validLedger } from "./validate.mjs";

export const KEEP = 48;
const SUFFIX = ".results.json";

const isEntry = (d) =>
  d !== null &&
  typeof d === "object" &&
  Array.isArray(d.results) &&
  (d.last_notified_hash === null || typeof d.last_notified_hash === "string");

export class Store {
  constructor(dir) {
    this.dir = dir;
    this.ledgers = new Map();
    fs.mkdirSync(dir, { recursive: true });
    for (const name of fs.readdirSync(dir).sort()) {
      const stem = name.endsWith(SUFFIX) ? name.slice(0, -SUFFIX.length) : null;
      if (stem !== null && validLedger(stem)) this.#load(stem);
    }
  }

  #load(stem) {
    const file = path.join(this.dir, `${stem}${SUFFIX}`);
    try {
      const data = JSON.parse(fs.readFileSync(file, "utf8"));
      if (!isEntry(data)) throw new Error("not a ledger file");
      if (data.results.length > 0) this.ledgers.set(stem, data);
    } catch {
      fs.renameSync(file, `${file}.bad-${process.hrtime.bigint()}`);
    }
  }

  #write(name, data) {
    const target = path.join(this.dir, `${name}${SUFFIX}`);
    const temp = `${target}.tmp`;
    fs.writeFileSync(temp, JSON.stringify(data));
    fs.renameSync(temp, target);
  }

  /** The hash of the last finding set an alert went out for, or null. */
  lastNotified(name) {
    return this.ledgers.get(name)?.last_notified_hash ?? null;
  }

  /** Store a validated result and return it as stored. */
  post(result) {
    const name = result.ledger;
    const entry = this.ledgers.get(name) ?? { results: [], last_notified_hash: null };
    const updated = {
      results: [...entry.results, result].slice(-KEEP),
      last_notified_hash: result.notified ? result.finding_hash : entry.last_notified_hash,
    };
    this.#write(name, updated);
    this.ledgers.set(name, updated);
    return result;
  }

  status() {
    const ledgers = {};
    for (const [name, entry] of this.ledgers) {
      const latest = entry.results.at(-1);
      ledgers[name] = {
        latest,
        results: [...entry.results],
        latest_note: latest.incident_note ?? null,
        last_notified_hash: entry.last_notified_hash,
      };
    }
    return { ledgers };
  }
}
