// Test helpers: a real server on an ephemeral loopback port over a temp data folder.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { HOST, makeServer } from "./server.mjs";

export function sampleResult(over = {}) {
  const clean = over.clean ?? true;
  return {
    ledger: "acme",
    checked_at: "2026-10-31T02:00:00Z",
    clean,
    finding_hash: "0".repeat(64),
    summary: clean === true ? [] : [{ kind: "revision_hash_mismatch", seq: 42 }],
    ...over,
  };
}

/** Every file name and its bytes, so a test can show a rejected request changed nothing. */
export const snapshot = (dir) =>
  fs
    .readdirSync(dir)
    .sort()
    .map((n) => [n, fs.readFileSync(path.join(dir, n), "utf8")]);

export async function withServer(fn) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "kyrbeis-crew-"));
  const server = makeServer(dir);
  await new Promise((r) => server.listen(0, HOST, r));
  const base = `http://${HOST}:${server.address().port}`;
  const request = async (method, url, body, headers = { "content-type": "application/json" }) => {
    const init = { method, headers };
    if (body !== undefined) init.body = typeof body === "string" ? body : JSON.stringify(body);
    const res = await fetch(base + url, init);
    return [res.status, await res.json()];
  };
  try {
    return await fn({ server, request, dir });
  } finally {
    await new Promise((r) => server.close(r));
    fs.rmSync(dir, { recursive: true, force: true });
  }
}
