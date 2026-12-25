// Offline Shop Cashier local server. No cloud, no account, no network calls
// except the one-time model download by the QVAC SDK on first model run.
import { createServer } from "node:http";
import { readFile, writeFile, mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, extname, normalize } from "node:path";
import { extractJson } from "./src/validator.mjs";
import { runPipeline } from "./src/pipeline.mjs";
import { DEMO_SAMPLES } from "./src/demo-samples.mjs";

const PORT = process.env.PORT || 4173;
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript",
  ".css": "text/css", ".png": "image/png", ".json": "application/json", ".md": "text/plain" };

async function serveFile(res, path) {
  try {
    const body = await readFile(path);
    res.writeHead(200, { "content-type": TYPES[extname(path)] || "application/octet-stream" });
    res.end(body);
  } catch { res.writeHead(404); res.end("not found"); }
}
const json = (res, code, obj) => {
  res.writeHead(code, { "content-type": "application/json" });
  res.end(JSON.stringify(obj));
};

createServer(async (req, res) => {
  const url = new URL(req.url, "http://localhost");
  if (url.pathname === "/") return serveFile(res, "public/index.html");
  if (url.pathname.startsWith("/public/") || url.pathname.startsWith("/src/") ||
      url.pathname.startsWith("/eval/")) {
    const path = normalize(url.pathname.slice(1));
    if (path.startsWith("..")) { res.writeHead(403); return res.end(); }
    return serveFile(res, path);
  }
  if (url.pathname === "/api/demo" && req.method === "GET")
    return json(res, 200, DEMO_SAMPLES.map(({ id, label, image }) => ({ id, label, image })));
  if (url.pathname === "/api/demo/run" && req.method === "POST") {
    let body = ""; for await (const c of req) body += c;
    const sample = DEMO_SAMPLES.find((s) => s.id === JSON.parse(body || "{}").id);
    if (!sample) return json(res, 404, { error: "unknown demo sample" });
    return json(res, 200, { mode: "demo", label: sample.label,
      raw: sample.extraction, pipeline: runPipeline(sample.extraction) });
  }
  if (url.pathname === "/api/extract" && req.method === "POST") {
    // Body: raw image bytes. Saved to a temp file for the SDK media path.
    const chunks = []; for await (const c of req) chunks.push(c);
    const dir = await mkdtemp(join(tmpdir(), "osc-"));
    const path = join(dir, "note.png");
    await writeFile(path, Buffer.concat(chunks));
    try {
      const { extractNote } = await import("./src/model.mjs");
      const t0 = Date.now();
      const text = await extractNote(path);
      const raw = extractJson(text);
      return json(res, 200, { mode: "model", seconds: (Date.now() - t0) / 1000,
        rawText: text, raw, pipeline: raw ? runPipeline(raw) : null });
    } catch (e) {
      return json(res, 500, { error: `model run failed: ${e.message}. ` +
        "Is @qvac/sdk installed (npm install)? Demo mode works without it." });
    }
  }
  res.writeHead(404); res.end("not found");
}).listen(PORT, () => console.log(`Offline Shop Cashier at http://localhost:${PORT}`));
