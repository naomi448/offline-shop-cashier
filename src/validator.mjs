// Deterministic validator. Raw model output is never trusted: every number
// is re-checked here before anything is clicked on the POS.
// Handles USD notes (dollars/cents) and Indonesian rupiah notes (rb/k).
import { matchCatalog, normalizeName } from "./catalog.mjs";

/** Parse money: 0.35, "$0.35", "35c", 24000, "24.000", "Rp24.000", "28rb", "1,5rb". */
export function parseMoney(v) {
  if (v === null || v === undefined) return null;
  if (typeof v === "number") return Number.isFinite(v) ? v : null;
  let s = String(v).trim().toLowerCase().replace(/^\$\s*/, "").replace(/^rp\.?\s*/, "");
  let m = s.match(/^([\d.,]+)\s*(rb|ribu|k)$/);
  if (m) {
    const n = parseFloat(m[1].replace(/\./g, "").replace(",", "."));
    return Number.isFinite(n) ? Math.round(n * 1000) : null;
  }
  m = s.match(/^([\d.]+)c$/);
  if (m) { const n = parseFloat(m[1]); return Number.isFinite(n) ? n / 100 : null; }
  if (/^\d{1,3}(\.\d{3})+$/.test(s)) return parseInt(s.replace(/\./g, ""), 10); // 24.000
  const n = Number(s.replace(/,/g, ""));
  return Number.isFinite(n) ? n : null;
}

export function extractJson(text) {
  if (!text) return null;
  const clean = String(text).replace(/```(?:json)?/gi, "");
  const a = clean.indexOf("{"), b = clean.lastIndexOf("}");
  if (a === -1 || b <= a) return null;
  try { return JSON.parse(clean.slice(a, b + 1)); } catch { return null; }
}

const minor = (n, cur) => Math.round(n * (cur === "USD" ? 100 : 1));

/**
 * Normalize a raw extraction (copy + audit notes; raw output untouched):
 * strip qty prefixes, parse money strings, repair dropped rb/k scale
 * (all money 1-999, exact arithmetic -> x1000 rupiah) and dropped cents
 * scale (all whole numbers >=10, exact arithmetic -> /100 dollars).
 * Scale is only repaired when arithmetic is exactly consistent;
 * otherwise the validator flags REVIEW. No guessing.
 */
export function normalizeExtraction(raw) {
  const notes = [];
  if (!raw || typeof raw !== "object" || !Array.isArray(raw.items)) return { data: raw, notes };
  const d = JSON.parse(JSON.stringify(raw));
  for (const it of d.items) {
    const clean = normalizeName(it?.name);
    if (clean && clean !== String(it.name).trim().toLowerCase()) {
      notes.push(`name cleaned: "${it.name}" -> "${clean}"`); it.name = clean;
    }
    it.unit_price = parseMoney(it.unit_price);
    it.subtotal = parseMoney(it.subtotal);
  }
  d.total = parseMoney(d.total);
  if (d.cash != null) d.cash = parseMoney(d.cash);
  if (d.change != null) d.change = parseMoney(d.change);

  const core = [];
  for (const it of d.items) core.push(it.unit_price, it.subtotal);
  core.push(d.total);
  const other = [d.cash, d.change].filter((n) => n != null);
  const consistent = (scale) =>
    d.items.every((it) => minor(it.qty * it.unit_price, scale) === minor(it.subtotal, scale)) &&
    minor(d.items.reduce((a, it) => a + (it.subtotal ?? 0), 0), scale) === minor(d.total ?? -1, scale);

  // Rupiah rb scale: prices like 5/12/4/1, total 28 (change may be 0).
  if (core.every((n) => n != null && n >= 1 && n <= 999) &&
      other.every((n) => n >= 0 && n <= 999) &&
      d.items.some((it) => it.unit_price < 10) && consistent("IDR") &&
      d.total <= 999 && d.items.every((it) => Number.isInteger(it.unit_price))) {
    // Only treat as rupiah when values cannot be plausible dollars:
    // a dollar note total is small too, so require a sub-$1 unit price
    // written as a whole number >= 1 with integer total >= 10.
    if (d.total >= 10) {
      for (const it of d.items) { it.unit_price *= 1000; it.subtotal *= 1000; }
      d.total *= 1000;
      if (d.cash != null) d.cash *= 1000;
      if (d.change != null) d.change *= 1000;
      notes.push("rb scale detected: all money values x1000 (rupiah)");
      d.currency = "IDR";
      return { data: d, notes };
    }
  }
  // Cents scale: 35/70/205 whole numbers -> dollars.
  if (core.every((n) => n != null && Number.isInteger(n) && n >= 10) &&
      other.every((n) => Number.isInteger(n) && n >= 0) && consistent("USD")) {
    for (const it of d.items) { it.unit_price /= 100; it.subtotal /= 100; }
    d.total /= 100;
    if (d.cash != null) d.cash /= 100;
    if (d.change != null) d.change /= 100;
    notes.push("cents scale detected: all money values /100 (dollars)");
    d.currency = "USD";
    return { data: d, notes };
  }
  if (!d.currency) d.currency = (d.total != null && d.total >= 1000) ? "IDR" : "USD";
  return { data: d, notes };
}

/** Validate a normalized extraction. Returns OK only when everything checks. */
export function validate(d) {
  const reasons = [];
  if (!d || typeof d !== "object" || !Array.isArray(d.items) || d.items.length === 0)
    return { status: "REVIEW", reasons: ["no items read"], itemsSum: null, currency: d?.currency ?? "USD" };
  const cur = d.currency ?? "USD";
  let itemsSum = 0;
  d.items.forEach((it, i) => {
    const label = `item ${i + 1} (${it?.name ?? "?"})`;
    const qty = Number(it?.qty);
    if (!Number.isInteger(qty) || qty <= 0 || qty > 99) reasons.push(`${label}: unreasonable qty (${it?.qty})`);
    if (it.unit_price == null || it.unit_price <= 0) reasons.push(`${label}: unit price unreadable`);
    else if (cur === "USD" && it.unit_price > 20) reasons.push(`${label}: unit price $${it.unit_price} above $20, suspect cents scale`);
    else if (cur === "USD" && it.unit_price < 0.05) reasons.push(`${label}: unit price $${it.unit_price} implausibly low`);
    else if (cur === "IDR" && it.unit_price < 500) reasons.push(`${label}: unit price ${it.unit_price} below Rp500, suspect rb scale`);
    if (it.subtotal == null) reasons.push(`${label}: subtotal unreadable`);
    if (Number.isInteger(qty) && it.unit_price != null && it.subtotal != null &&
        minor(qty * it.unit_price, cur) !== minor(it.subtotal, cur))
      reasons.push(`${label}: qty x price != subtotal`);
    if (it.subtotal != null) itemsSum += it.subtotal;
    if (it.uncertain === true) reasons.push(`${label}: model marked uncertain`);
    const m = matchCatalog(it?.name);
    if (m.ambiguous) reasons.push(`${label}: ambiguous name, could be ${m.ambiguous.map((e) => e.name).join(" / ")}`);
    else if (!m.entry) reasons.push(`${label}: not in catalog`);
    else if (it.unit_price != null) {
      // Catalog price cross-check: a misread price that still adds up
      // internally must not pass as OK (false-OK guard, eval 24 Dec).
      const expected = cur === "IDR" ? m.entry.priceIdr : m.entry.price;
      if (expected != null && minor(it.unit_price, cur) !== minor(expected, cur))
        reasons.push(`${label}: unit price ${it.unit_price} != catalog price ${expected} for ${m.entry.name}`);
    }
  });
  if (d.total == null) reasons.push("total unreadable");
  else if (minor(itemsSum, cur) !== minor(d.total, cur))
    reasons.push(`written total ${d.total}, items sum ${cur === "USD" ? itemsSum.toFixed(2) : itemsSum}`);
  if (d.cash != null && d.change != null && d.total != null &&
      minor(d.cash - d.total, cur) !== minor(d.change, cur))
    reasons.push("cash - total != change");
  if (d.uncertain === true) reasons.push("model marked the whole note uncertain");
  return { status: reasons.length === 0 ? "OK" : "REVIEW", reasons, itemsSum, currency: cur };
}
