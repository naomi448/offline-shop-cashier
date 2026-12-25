// Extraction -> validation -> click plan -> verification.
// The model never guesses pixel coordinates: POS buttons carry numbered
// Set-of-Marks badges, the plan is a list of badge numbers, and a
// deterministic executor clicks them.
import { matchCatalog } from "./catalog.mjs";
import { normalizeExtraction, validate } from "./validator.mjs";

/** Build a badge click plan from a normalized extraction. */
export function buildClickPlan(d) {
  const clicks = [], problems = [];
  let expectedPosTotal = 0;
  for (const it of d?.items ?? []) {
    const m = matchCatalog(it.name);
    if (!m.entry) { problems.push(`no POS button for "${it.name}"`); continue; }
    for (let i = 0; i < Number(it.qty || 0); i++) clicks.push(m.entry.badge);
    expectedPosTotal += m.entry.price * Number(it.qty || 0);
  }
  return { clicks, problems, expectedPosTotal: Math.round(expectedPosTotal * 100) / 100 };
}

/** Full deterministic pipeline over a raw model extraction. */
export function runPipeline(raw) {
  const { data, notes } = normalizeExtraction(raw);
  const validation = validate(data);
  const plan = buildClickPlan(data);
  const status = validation.status === "OK" && plan.problems.length === 0 ? "OK" : "REVIEW";
  return { data, notes, validation, plan, status };
}

/**
 * Three-way verification after the executor clicked the plan:
 * note arithmetic (validator), POS total vs catalog-expected total, and
 * for USD notes POS total vs the note's written total.
 */
export function verifyTotals({ pipeline, posTotal }) {
  const checks = [];
  checks.push({ label: "Note arithmetic validated", ok: pipeline.validation.status === "OK" });
  checks.push({
    label: "POS total matches catalog-expected total",
    ok: Math.round(posTotal * 100) === Math.round(pipeline.plan.expectedPosTotal * 100),
  });
  if (pipeline.data?.currency === "USD") {
    checks.push({
      label: "POS total matches note total",
      ok: pipeline.data.total != null &&
        Math.round(posTotal * 100) === Math.round(pipeline.data.total * 100),
    });
  }
  return { checks, ok: checks.every((c) => c.ok) };
}
