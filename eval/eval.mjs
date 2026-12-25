// Eval harness: extraction vs ground truth over eval/notes-id and eval/notes-en.
//   node eval/eval.mjs          validator self-check on ground truth (no model)
//   node eval/eval.mjs --model  real VisionPsy2 extraction (needs npm install;
//                               first run downloads ~578 MB model)
// Writes eval/results-eval.md. Recorded laptop results live in RESULTS.md.
import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { extractJson, normalizeExtraction, validate } from "../src/validator.mjs";
import { normalizeName } from "../src/catalog.mjs";

const useModel = process.argv.includes("--model");
const sets = [
  { dir: "eval/notes-id", label: "Indonesian rupiah notes" },
  { dir: "eval/notes-en", label: "English dollar notes" },
];

function score(data, gt) {
  let ok = 0;
  for (const g of gt.items) {
    const h = data?.items?.find((it) => normalizeName(it.name) === normalizeName(g.name));
    const priceOk = h && Math.abs(h.unit_price - g.unit_price) < 0.005;
    if (h && h.qty === g.qty && priceOk) ok++;
  }
  return { items: `${ok}/${gt.items.length}`,
           totalOk: data?.total != null && Math.abs(data.total - gt.total) < 0.005 };
}

const rows = [];
for (const { dir, label } of sets) {
  const gtAll = JSON.parse(readFileSync(join(dir, "ground-truth.json"), "utf8"));
  for (const file of readdirSync(dir).filter((f) => f.endsWith(".png")).sort()) {
    const gt = gtAll[file];
    if (useModel) {
      const { extractNote } = await import("../src/model.mjs");
      const t0 = Date.now();
      const raw = extractJson(await extractNote(join(dir, file)));
      const { data } = normalizeExtraction(raw);
      const v = validate(data);
      const s = score(data, gt);
      rows.push(`| ${label} | ${file} | ${s.items} | ${s.totalOk ? "yes" : "no"} | ${v.status} (expected ${gt.expected_status}) | ${((Date.now() - t0) / 1000).toFixed(1)}s | ${v.reasons.join("; ") || "-"} |`);
    } else {
      // Ground truth through the validator must give the expected status.
      const gtData = { ...gt, currency: gt.total >= 1000 ? "IDR" : "USD",
        items: gt.items.map((i) => ({ ...i, subtotal: i.subtotal ?? i.qty * i.unit_price, uncertain: false })),
        total: file.includes("wrong") || file.includes("salah") ? gt.total : gt.total,
        cash: gt.cash ?? null, change: gt.change ?? null, uncertain: false };
      // Trap notes: written total differs from items sum by design.
      if (file === "note-04-wrong-total.png") gtData.total = 2.45;
      if (file === "nota-04-total-salah.png") gtData.total = 32000;
      const v = validate(gtData);
      rows.push(`| ${label} | ${file} | ground truth | - | ${v.status} (expected ${gt.expected_status}) | validator self-check |`);
    }
  }
}
const md = `# Eval run (${useModel ? "VisionPsy2 model" : "validator self-check, no model"})\n\n` +
  `| Set | Note | Items qty+price correct | Total correct | Validator | Time | Reasons |\n|---|---|---|---|---|---|---|\n` +
  rows.join("\n") + "\n";
writeFileSync("eval/results-eval.md", md);
console.log(md);
