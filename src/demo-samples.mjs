// DEMO MODE sample extractions. These are preloaded, clearly labeled sample
// model outputs (mirroring the verified 24 Dec 2026 laptop smoke results)
// so the full flow can be shown without running VisionPsy2. They are NOT
// live model results.
export const DEMO_SAMPLES = [
  {
    id: "en-neat", label: "Demo: neat note (shortened names -> REVIEW)",
    image: "/eval/notes-en/note-01-neat.png",
    extraction: { items: [
      { name: "Noodles", qty: 2, unit_price: 0.25, subtotal: 0.50, uncertain: false },
      { name: "Noodles", qty: 1, unit_price: 0.30, subtotal: 0.30, uncertain: false },
      { name: "Iced Tea", qty: 2, unit_price: 0.35, subtotal: 0.70, uncertain: false },
      { name: "Fried Snacks", qty: 3, unit_price: 0.10, subtotal: 0.30, uncertain: false }],
      total: 1.80, cash: 2.00, change: 0.20, uncertain: false },
  },
  {
    id: "en-cents", label: "Demo: cents abbreviations (35c -> $0.35, OK)",
    image: "/eval/notes-en/note-02-abbrev.png",
    extraction: { items: [
      { name: "iced tea", qty: 2, unit_price: 0.35, subtotal: 0.70, uncertain: false },
      { name: "chicken rice", qty: 1, unit_price: 0.85, subtotal: 0.85, uncertain: false },
      { name: "black coffee", qty: 1, unit_price: 0.30, subtotal: 0.30, uncertain: false },
      { name: "fried snacks", qty: 2, unit_price: 0.10, subtotal: 0.20, uncertain: false }],
      total: 2.05, cash: 3.00, change: 0.95, uncertain: false },
  },
  {
    id: "en-tilted", label: "Demo: tilted note (OK)",
    image: "/eval/notes-en/note-03-tilted.png",
    extraction: { items: [
      { name: "Chicken Noodles", qty: 1, unit_price: 0.85, subtotal: 0.85, uncertain: false },
      { name: "Meatball Soup", qty: 1, unit_price: 0.90, subtotal: 0.90, uncertain: false },
      { name: "Orange Ice", qty: 2, unit_price: 0.40, subtotal: 0.80, uncertain: false },
      { name: "Milk Coffee", qty: 1, unit_price: 0.45, subtotal: 0.45, uncertain: false }],
      total: 3.00, cash: 5.00, change: 2.00, uncertain: false },
  },
  {
    id: "en-trap", label: "Demo: wrong-total trap (validator REVIEW)",
    image: "/eval/notes-en/note-04-wrong-total.png",
    extraction: { items: [
      { name: "Chicken Noodles", qty: 2, unit_price: 0.85, subtotal: 1.70, uncertain: false },
      { name: "Meatball Soup", qty: 1, unit_price: 0.90, subtotal: 0.90, uncertain: false },
      { name: "Iced Tea", qty: 1, unit_price: 0.35, subtotal: 0.35, uncertain: false }],
      total: 2.45, cash: 5.00, change: 2.55, uncertain: false },
  },
  {
    id: "en-correction", label: "Demo: correction scribble (uncertain -> REVIEW)",
    image: "/eval/notes-en/note-05-correction.png",
    extraction: { items: [
      { name: "Fried Rice", qty: 1, unit_price: 0.90, subtotal: 0.90, uncertain: false },
      { name: "Milk Coffee", qty: 1, unit_price: 0.45, subtotal: 0.45, uncertain: true },
      { name: "Fried Snacks", qty: 2, unit_price: 0.10, subtotal: 0.20, uncertain: false }],
      total: 2.00, cash: 2.00, change: 0.00, uncertain: true },
  },
  {
    id: "id-rb", label: "Demo: Indonesian rb note (5rb -> 5000, OK)",
    image: "/eval/notes-id/nota-02-singkatan.png",
    extraction: { items: [
      { name: "2x esteh", qty: 2, unit_price: 5, subtotal: 10, uncertain: false },
      { name: "1x nasi ayam", qty: 1, unit_price: 12, subtotal: 12, uncertain: false },
      { name: "1x kopi hitam", qty: 1, unit_price: 4, subtotal: 4, uncertain: false },
      { name: "2x gorengan", qty: 2, unit_price: 1, subtotal: 2, uncertain: false }],
      total: 28, cash: 28, change: 0, uncertain: false },
  },
];
