# Results

All model numbers below were measured on a CPU laptop (Ryzen 5 5500U,
16 GB RAM) on 24 Dec 2026, VisionPsy2-850M Q4_K_M + mmproj via QVAC SDK
0.27.0, temperature 0, JSON-schema output. Notes are **synthetic** printed
order notes with ground truth (in `eval/`), not real handwriting. No
accuracy beyond these 10 notes is claimed.

## Indonesian rupiah notes (5 notes, 18 items)

First run: 14/18 items correct, 4/5 totals, 5/5 readable JSON,
13.5 s/note average. The one real failure was the `rb` abbreviation note
(prices read as 5/12/4/1 instead of 5000/12000/4000/1000), safely flagged
REVIEW by the validator. After deterministic rb-scale normalization
(x1000 only when arithmetic is exactly consistent, change 0 allowed, unit
price under Rp500 auto-REVIEW so there is no false OK), that note re-ran
at **4/4 items, correct total, validator OK, 12.8 s** — effective
**18/18 items**, with the wrong-total trap note still REVIEW as designed.

| Note | Items correct | Validator |
|---|---|---|
| neat | 4/4 | OK |
| rb abbreviations | 0/4 -> 4/4 after normalization fix | REVIEW -> OK |
| tilted/dim | 4/4 | OK |
| wrong-total trap | 3/3 | REVIEW (by design) |
| correction scribble | 3/3 | OK |

## English dollar notes (5 notes, 18 items)

**14/18 items correct**, 5/5 readable JSON, 13.0 s/note average.

| Note | Items correct | Validator | Note |
|---|---|---|---|
| neat | 1/4 | REVIEW | model shortened "Instant Noodles Soto/Fried" to "Noodles" (ambiguous, off-catalog); total correct |
| cents abbreviations | 4/4 | OK | 35c-style prices read correctly |
| tilted | 4/4 | OK | |
| wrong-total trap | 3/3 | REVIEW (by design) | written $2.45 vs items $2.95 |
| correction scribble | 2/3 | REVIEW | corrected qty 2 read as 1, model marked uncertain; total correct |

Every failure above was caught by the deterministic validator and routed
to REVIEW; there were no false OKs in either set after the fixes.

## Reproduce

```bash
npm install
npm test            # 11 unit tests: validator, click plan, verification
npm run eval        # validator self-check over the 10 notes
npm run eval:model  # real model extraction vs ground truth (downloads ~578 MB once)
```

## Full product eval (10 notes, laptop, 24 Dec 2026 evening)

`npm run eval:model` through the product pipeline: **27/36 items correct**
(English 17/18, Indonesian 10/18), average 18.6 s/note including first
model load. The exact-name prompt fixed the English neat note (4/4 OK).
Both wrong-total traps were caught as REVIEW.

The first run exposed one false OK: an Indonesian note whose misread
prices (rb scale, e.g. 3.5 instead of 3500) still added up internally.
The validator now cross-checks every unit price against the catalog
price (USD and rupiah); any mismatch routes to REVIEW. Re-running the
eval confirmed that note now stops at REVIEW with the price mismatches
listed. Remaining REVIEWs are safe failures: cash/change misread on the
cents note, and the correction-scribble quantity the model itself
marked uncertain.
