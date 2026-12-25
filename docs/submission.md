# Offline Shop Cashier — submission package

Prepared 25 Dec 2026. BUIDL text approved by Yan and public repo pushed 25 Dec 2026; video and DoraHacks submission still pending.
Submissions open 11 Jan 2027 19:00 WIB; deadline 17 Jan 2027 23:00 WIB.

---

## 1. BUIDL draft (English, ready to paste — needs Yan's exact-text approval)

### Title

Offline Shop Cashier — VisionPsy2 reads the order note, clicks the POS, stops when unsure

### Description

Small shops and food stalls still run on handwritten order notes. Someone
reads the note, keys every item into the till by hand, and mistakes slip in:
a misread quantity, a wrong price, a total that does not add up.

Offline Shop Cashier is a 100% on-device agent that does this job end to end.
It reads a photo of the order note with **VisionPsy2-850M running locally via
the QVAC SDK (pinned 0.27.0)** — no cloud, no API key, no internet needed
after the one-time model download (~578 MB). The model extracts items,
quantities, and prices as structured JSON.

The model's output is never trusted directly. A deterministic validator
checks it before anything is clicked:

- arithmetic: qty × unit price = subtotal, subtotals sum to the written
  total, cash − total = change;
- catalog: every item must match the shop menu (exact name or known alias;
  shortened ambiguous names like "Noodles" are refused, not guessed);
- catalog price cross-check: the unit price on the note must equal the menu
  price;
- money-scale repair: local shorthand is normalized deterministically
  ("35c" → $0.35, "5rb" → 5000) only when the arithmetic is exactly
  consistent at that scale;
- the model's own uncertainty flags.

Only when everything checks does the agent act. POS menu buttons carry
numbered Set-of-Marks badges; the validator produces a click plan of badge
numbers and a deterministic executor clicks the real POS buttons one by one.
The model never guesses pixel coordinates. After clicking, the POS total is
verified three ways: note arithmetic, POS total vs catalog-expected total,
and POS total vs the note total.

When anything is doubtful — a wrong-total trap note, an ambiguous item name,
a correction scribble the model is unsure about — the agent stops, clicks
nothing, and shows a REVIEW panel with the exact reasons for a human. A human
override button exists, but the default is to stop.

Every run writes an audit log, and the cart exports to CSV.

### Test results (honest numbers)

Measured on a laptop CPU, 10 synthetic notes (5 English dollar notes,
5 Indonesian rupiah notes), full product pipeline (`npm run eval:model`):

- **27/36 items correct** (English 17/18, Indonesian 10/18)
- average 18.6 s/note including first model load (~13–18 s/note after)
- both wrong-total trap notes caught as REVIEW
- the first eval run exposed one false OK: misread prices at the wrong
  money scale that still added up internally. The catalog price cross-check
  was added because of it, and re-running the eval confirmed that note now
  stops at REVIEW with the mismatches listed.
- remaining failures are safe failures: a cash/change misread and a
  correction-scribble quantity the model itself marked uncertain — both
  routed to REVIEW, nothing clicked.

Caveat: these are synthetic notes, not proof of accuracy on real
handwritten notes. The design assumption is that extraction will sometimes
be wrong, which is exactly why the validator and the REVIEW stop exist.

### Reproduce

```bash
npm install          # @qvac/sdk 0.27.0, pinned
npm test             # 11 unit tests: validator, click plan, verification
npm run eval         # validator self-check over the 10 eval notes
npm run eval:model   # real VisionPsy2 extraction vs ground truth
npm start            # POS at http://localhost:4173 (demo mode needs no model)
```

Demo mode (clearly labeled preloaded sample extractions) shows the full
OK-click and REVIEW-stop flows without running the model; the green
"Read note with VisionPsy2 (on-device)" button runs the real model.

---

## 2. Video script (silent, English captions, ≤2 minutes)

Petunjuk rekam untuk Yan (Bahasa Indonesia): rekam layar laptop saja, tanpa
suara, tanpa wajah. Jalankan `npm start`, buka `http://localhost:4173`,
zoom browser sampai POS dan panel kanan terbaca. Rekam per adegan, caption
Inggris di bawah ditempel persis. Total target 1:40–1:55.

| # | Adegan (yang dilakukan) | Caption Inggris persis | Durasi |
|---|---|---|---|
| 1 | Tampilkan POS utuh: menu bernomor, cart kosong | "Offline Shop Cashier: an on-device agent for small shops" | 0:00–0:08 |
| 2 | Tampilkan foto nota miring (note-03-tilted) di panel nota | "It reads a handwritten-style order note — no cloud, no API key" | 0:08–0:18 |
| 3 | Klik tombol hijau "Read note with VisionPsy2 (on-device)", tunggu hasil | "VisionPsy2-850M runs locally via the QVAC SDK" | 0:18–0:40 |
| 4 | Sorot "Validator OK" dan item hasil ekstraksi | "A deterministic validator checks arithmetic, catalog, and prices" | 0:40–0:52 |
| 5 | Executor mengklik badge [3,4,9,9,11], cart terisi, total $3.00 | "Only then does it click the POS itself, by numbered badges" | 0:52–1:08 |
| 6 | Sorot tiga centang verifikasi + change $2.00 | "POS total verified three ways. Change: $2.00" | 1:08–1:20 |
| 7 | Jalankan demo jebakan total salah -> REVIEW, cart tetap kosong | "Wrong total on the note? It stops. Nothing is clicked." | 1:20–1:38 |
| 8 | Sorot alasan REVIEW + audit log | "Every doubt is explained for a human, and logged" | 1:38–1:50 |
| 9 | Kartu penutup: judul + repo + "27/36 items, traps caught, safe failures" | "Offline Shop Cashier — built with VisionPsy2" | 1:50–1:58 |

Catatan: adegan 3 model asli ±15 detik, boleh dipercepat 2x dengan caption
tetap. Jangan tampilkan tab lain, notifikasi, atau data pribadi.

---

## 3. Submission checklist

- [x] Yan approves the exact BUIDL text above (25 Dec 2026)
- [x] Public repo pushed: https://github.com/naomi448/offline-shop-cashier (25 Dec 2026)
- [ ] Demo video recorded (silent + English captions, ≤2 min), uploaded
- [ ] BUIDL created on DoraHacks with repo + video + RESULTS.md linked
- [ ] Submit after submissions open: 11 Jan 2027 19:00 WIB
- [ ] Hard deadline: 17 Jan 2027 23:00 WIB
- [ ] Optional X sharing: skipped unless Yan decides otherwise
