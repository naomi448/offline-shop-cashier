import test from "node:test";
import assert from "node:assert/strict";
import { parseMoney, normalizeExtraction, validate } from "../src/validator.mjs";
import { runPipeline, verifyTotals } from "../src/pipeline.mjs";
import { DEMO_SAMPLES } from "../src/demo-samples.mjs";

test("parseMoney dollars, cents, rupiah, rb", () => {
  assert.equal(parseMoney("$0.35"), 0.35);
  assert.equal(parseMoney("35c"), 0.35);
  assert.equal(parseMoney("24.000"), 24000);
  assert.equal(parseMoney("28rb"), 28000);
  assert.equal(parseMoney("1,5rb"), 1500);
  assert.equal(parseMoney("junk"), null);
});

test("rb scale repaired only with exact arithmetic (change 0 allowed)", () => {
  const raw = { items: [
    { name: "2x esteh", qty: 2, unit_price: 5, subtotal: 10, uncertain: false },
    { name: "1x nasi ayam", qty: 1, unit_price: 12, subtotal: 12, uncertain: false },
    { name: "1x kopi hitam", qty: 1, unit_price: 4, subtotal: 4, uncertain: false },
    { name: "2x gorengan", qty: 2, unit_price: 1, subtotal: 2, uncertain: false }],
    total: 28, cash: 28, change: 0, uncertain: false };
  const p = runPipeline(raw);
  assert.equal(p.data.total, 28000);
  assert.equal(p.data.currency, "IDR");
  assert.equal(p.status, "OK");
  assert.deepEqual(p.plan.clicks, [8, 8, 5, 10, 12, 12]);
});

test("cents scale repaired, not mistaken for rb", () => {
  const raw = { items: [
    { name: "iced tea", qty: 2, unit_price: 35, subtotal: 70, uncertain: false },
    { name: "chicken rice", qty: 1, unit_price: 85, subtotal: 85, uncertain: false }],
    total: 155, cash: 200, change: 45, uncertain: false };
  const p = runPipeline(raw);
  assert.equal(p.data.total, 1.55);
  assert.equal(p.status, "OK");
});

test("no false OK: small rupiah prices without repair are REVIEW", () => {
  const d = { currency: "IDR", items: [
    { name: "es teh", qty: 2, unit_price: 5, subtotal: 10, uncertain: false }],
    total: 999, cash: null, change: null, uncertain: false };
  assert.equal(validate(d).status, "REVIEW");
});

test("wrong-total trap is REVIEW", () => {
  const s = DEMO_SAMPLES.find((x) => x.id === "en-trap");
  assert.equal(runPipeline(s.extraction).status, "REVIEW");
});

test("shortened ambiguous name Noodles is REVIEW", () => {
  const s = DEMO_SAMPLES.find((x) => x.id === "en-neat");
  const p = runPipeline(s.extraction);
  assert.equal(p.status, "REVIEW");
  assert.ok(p.validation.reasons.some((r) => r.includes("ambiguous")));
});

test("correction uncertain is REVIEW", () => {
  const s = DEMO_SAMPLES.find((x) => x.id === "en-correction");
  assert.equal(runPipeline(s.extraction).status, "REVIEW");
});

test("tilted and cents demos are OK with correct click plans", () => {
  for (const id of ["en-cents", "en-tilted", "id-rb"]) {
    const s = DEMO_SAMPLES.find((x) => x.id === id);
    const p = runPipeline(s.extraction);
    assert.equal(p.status, "OK", id);
    assert.ok(p.plan.clicks.length > 0, id);
  }
});

test("executor verification: POS total vs expected and note total", () => {
  const s = DEMO_SAMPLES.find((x) => x.id === "en-tilted");
  const p = runPipeline(s.extraction);
  assert.equal(verifyTotals({ pipeline: p, posTotal: 3.00 }).ok, true);
  assert.equal(verifyTotals({ pipeline: p, posTotal: 2.55 }).ok, false);
});

test("raw extraction is never mutated by normalization", () => {
  const raw = { items: [{ name: "2x esteh", qty: 2, unit_price: 5, subtotal: 10, uncertain: false }],
    total: 10, cash: null, change: null, uncertain: false };
  normalizeExtraction(raw);
  assert.equal(raw.items[0].name, "2x esteh");
  assert.equal(raw.total, 10);
});

test("catalog price cross-check blocks internally-consistent false OK", () => {
  // Eval 24 Dec 2026: nota-01 misread prices still added up and passed OK.
  const v = validate({ currency: "IDR", total: 20000, cash: null, change: null, uncertain: false,
    items: [{ name: "Indomie Soto", qty: 2, unit_price: 5000, subtotal: 10000, uncertain: false },
            { name: "Es Teh", qty: 2, unit_price: 5000, subtotal: 10000, uncertain: false }] });
  assert.equal(v.status, "REVIEW");
  assert.ok(v.reasons.some((r) => r.includes("catalog price")));
});
