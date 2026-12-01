// The status backend Crew runs and proxies at /apps/kyrbeis-crew/api/{path}: GET /health,
// GET /status, POST /result, on 127.0.0.1 only. Node built-ins only; no build, no dependencies.
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { decide, findingHash } from "./logic.mjs";
import { Store } from "./store.mjs";
import { MAX_BODY, parseResult, Rejected, validLedger } from "./validate.mjs";

const HOST = "127.0.0.1";

function send(res, code, body) {
  const data = JSON.stringify(body);
  res.writeHead(code, {
    "content-type": "application/json",
    "content-length": Buffer.byteLength(data),
  });
  res.end(data);
}

/** The ledgers listed in the Crew app settings (`data/config.json`), valid names only. */
function configuredLedgers(dataDir) {
  try {
    const { ledgers } = JSON.parse(fs.readFileSync(path.join(dataDir, "config.json"), "utf8"));
    return Array.isArray(ledgers) ? ledgers.filter(validLedger) : [];
  } catch {
    return [];
  }
}

/** An http.Server for a store in `dataDir` (the Crew app data folder); call .listen(port, HOST). */
export function makeServer(dataDir) {
  const store = new Store(dataDir);
  return http.createServer((req, res) => {
    // The gateway forwards /apps/kyrbeis-crew/api/{path} as /api/{path}; its health check uses /health.
    const url = (req.url ?? "").replace(/^\/api(?=\/)/, "");
    if (req.method === "GET" && url === "/health") return send(res, 200, { ok: true });
    if (req.method === "GET" && url === "/status") return send(res, 200, store.status());
    if (req.method === "GET" && url === "/ledgers")
      return send(res, 200, { ledgers: configuredLedgers(dataDir) });
    if (req.method !== "POST" || url !== "/result") return send(res, 404, { error: "not found" });
    // A web page can reach loopback too: browsers always send Origin, and a JSON type forces a preflight.
    if (req.headers.origin !== undefined)
      return send(res, 403, { error: "browser requests refused" });
    if (!/^application\/json\b/i.test(req.headers["content-type"] ?? "")) {
      return send(res, 415, { error: "content-type must be application/json" });
    }
    const declared = Number(req.headers["content-length"] ?? "0");
    if (!Number.isInteger(declared) || declared < 0)
      return send(res, 400, { error: "bad Content-Length" });
    if (declared > MAX_BODY) {
      req.resume();
      return send(res, 413, { error: "body too large" });
    }
    const chunks = [];
    let size = 0;
    req.on("data", (c) => {
      size += c.length;
      if (size <= MAX_BODY) chunks.push(c);
    });
    req.on("end", () => {
      try {
        if (size > MAX_BODY) throw new Rejected(413, "body too large");
        // The hash and the alert decision are code, not the bot: one alert per new finding set.
        const body = parseResult(Buffer.concat(chunks));
        const result = { ...body, finding_hash: findingHash(body.summary) };
        const notify = decide(result, store.lastNotified(result.ledger)) === "notify";
        send(res, 200, { ...store.post({ ...result, notified: notify }), notify });
      } catch (err) {
        if (err instanceof Rejected) send(res, err.status, { error: err.reason });
        else send(res, 500, { error: "internal" });
      }
    });
  });
}

export { HOST };

// Crew starts the backend in the app folder and passes its port (9100-9199) in PORT. The port is
// written to data/backend.json so the auditor bot can reach the backend on loopback.
if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const port = Number(process.env.PORT ?? process.argv[2] ?? 8765);
  const dataDir = process.env.KYRBEIS_CREW_DATA ?? "data";
  const server = makeServer(dataDir);
  server.listen(port, HOST, () => {
    fs.writeFileSync(
      path.join(dataDir, "backend.json"),
      JSON.stringify({ port: server.address().port }),
    );
  });
}
