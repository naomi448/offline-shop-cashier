# Offline Shop Cashier

An on-device cashier agent for a small shop / food stall. **VisionPsy2-850M**
(running locally through the **QVAC SDK**) reads a photo of a handwritten
order note, a deterministic validator re-checks every number, and the agent
then clicks a local point-of-sale (POS) itself — using numbered
**Set-of-Marks** badges on the menu buttons, never guessed pixel
coordinates. Totals are verified three ways (note arithmetic, POS total vs
catalog-expected total, POS total vs note total). Anything doubtful stops
in a **REVIEW** panel for a human; nothing is clicked on a guess.

Everything runs offline on one laptop. No account, no cloud, no API key.

## How it works

```
note photo
  -> VisionPsy2-850M Q4_K_M + mmproj (QVAC SDK 0.27.0, on-device, JSON schema)
  -> deterministic normalization (qty-prefix stripping, cents 35c -> $0.35,
     rupiah rb scale 5 -> 5000, only when arithmetic is exactly consistent)
  -> deterministic validator (arithmetic, catalog/alias match, ambiguous
     names, uncertain flags, price plausibility; no false OK)
  -> click plan (Set-of-Marks badge numbers)
  -> executor clicks the POS buttons, cart and total update live
  -> three-way verification -> OK, or REVIEW stop for a human
  -> audit log + CSV export
```

The POS menu is English with USD prices. Indonesian item names on a note
still match the English buttons through hidden catalog aliases, and
Indonesian rupiah notes (including `rb`/`k` abbreviations) are validated in
rupiah; the POS total is then checked against the catalog-expected total
rather than an invented exchange rate.

## Run it

Requires Node.js >= 22.17 (Windows Node works; run from PowerShell or WSL).

```bash
npm install   # installs @qvac/sdk 0.27.0 (pinned exactly)
npm start     # http://localhost:4173
```

- **Demo mode** works immediately, no model needed: pick a sample note and
  press "Run demo sample". Demo samples are preloaded, clearly labeled
  sample extractions mirroring the verified smoke-test behavior — they are
  not live model results.
- **Model mode**: choose a note photo and press "Read note with VisionPsy2".
  The first run downloads the model (~578 MB) once; after that it is fully
  offline. Expect roughly 13 seconds per note on a CPU laptop.

## Tests and eval

```bash
npm test          # validator + click-plan + verification unit tests
npm run eval      # validator self-check over the 10 eval notes (no model)
npm run eval:model  # real VisionPsy2 extraction vs ground truth
```

Eval notes (5 Indonesian rupiah + 5 English dollar, synthetic, with ground
truth) live in `eval/notes-id/` and `eval/notes-en/`. Measured results and
their caveats are in [RESULTS.md](RESULTS.md).

## Honest limitations

- Results so far are on 10 **synthetic** notes, not real handwriting;
  accuracy on real notes is not claimed.
- The model sometimes shortens long item names ("Instant Noodles Soto" ->
  "Noodles") and can miss a corrected quantity. Both are caught by the
  validator and routed to REVIEW instead of being clicked.
- Indonesian is not an officially supported VisionPsy2 language; the
  Indonesian-note results are our own small synthetic test only.
- ~13 s/note on CPU is fine for a small shop queue, not real-time.
