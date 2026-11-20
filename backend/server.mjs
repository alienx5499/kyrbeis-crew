// The status backend Crew runs and proxies at /apps/kyrbeis-crew/api/{path}: GET /health,
// GET /status, POST /result, on 127.0.0.1 only. Node built-ins only; no build, no dependencies.
import http from "node:http";
import { pathToFileURL } from "node:url";
import { Store } from "./store.mjs";
import { MAX_BODY, parseResult, Rejected } from "./validate.mjs";

const HOST = "127.0.0.1";

function send(res, code, body) {
  const data = JSON.stringify(body);
  res.writeHead(code, { "content-type": "application/json", "content-length": Buffer.byteLength(data) });
  res.end(data);
}

/** An http.Server for a store in `dataDir`; call .listen(port, HOST). */
export function makeServer(dataDir) {
  const store = new Store(dataDir);
  return http.createServer((req, res) => {
    if (req.method === "GET" && req.url === "/health") return send(res, 200, { ok: true });
    if (req.method === "GET" && req.url === "/status") return send(res, 200, store.status());
    if (req.method !== "POST" || req.url !== "/result") return send(res, 404, { error: "not found" });
    const declared = Number(req.headers["content-length"] ?? "0");
    if (!Number.isInteger(declared) || declared < 0) return send(res, 400, { error: "bad Content-Length" });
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
        send(res, 200, store.post(parseResult(Buffer.concat(chunks))));
      } catch (err) {
        if (err instanceof Rejected) send(res, err.status, { error: err.reason });
        else send(res, 500, { error: "internal" });
      }
    });
  });
}

export { HOST };

// verify at first install: Crew's docs do not name the port variable for "port": "auto"; PORT is
// the usual convention, 8765 the local fallback.
if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const port = Number(process.env.PORT ?? process.argv[2] ?? 8765);
  makeServer(process.env.KYRBEIS_CREW_DATA ?? "data").listen(port, HOST);
}
