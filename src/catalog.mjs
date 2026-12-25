// Menu catalog. Public names and prices are English + USD only.
// Indonesian aliases are hidden matching keys so Indonesian order notes
// still map onto the English POS buttons; they are never displayed.
export const CATALOG = [
  { badge: 1,  name: "Instant Noodles Soto",  price: 0.25, priceIdr: 3500, aliases: ["indomie soto"] },
  { badge: 2,  name: "Instant Noodles Fried", price: 0.30, priceIdr: 4000, aliases: ["indomie goreng"] },
  { badge: 3,  name: "Chicken Noodles",       price: 0.85, priceIdr: 10000, aliases: ["mie ayam"] },
  { badge: 4,  name: "Meatball Soup",         price: 0.90, priceIdr: 12000, aliases: ["bakso"] },
  { badge: 5,  name: "Chicken Rice",          price: 0.85, priceIdr: 12000, aliases: ["nasi ayam"] },
  { badge: 6,  name: "Fried Rice",            price: 0.90, priceIdr: 15000, aliases: ["nasi goreng", "nasgor"] },
  { badge: 7,  name: "Smashed Chicken",       price: 0.85, priceIdr: 13000, aliases: ["ayam geprek"] },
  { badge: 8,  name: "Iced Tea",              price: 0.35, priceIdr: 5000, aliases: ["es teh", "esteh"] },
  { badge: 9,  name: "Orange Ice",            price: 0.40, priceIdr: 6000, aliases: ["es jeruk", "esjer"] },
  { badge: 10, name: "Black Coffee",          price: 0.30, priceIdr: 4000, aliases: ["kopi hitam"] },
  { badge: 11, name: "Milk Coffee",           price: 0.45, priceIdr: 6000, aliases: ["kopi susu"] },
  { badge: 12, name: "Fried Snacks",          price: 0.10, priceIdr: 1000, aliases: ["gorengan"] },
  { badge: 13, name: "Crackers",              price: 0.15, priceIdr: 2000, aliases: ["kerupuk"] },
  { badge: 14, name: "Toasted Bread",         price: 0.50, priceIdr: 8000, aliases: ["roti bakar"] },
];

export function normalizeName(name) {
  // The model sometimes writes "2x Iced Tea": quantity is not part of the name.
  return String(name ?? "").trim().toLowerCase()
    .replace(/^\d+\s*x\s+/, "")
    .replace(/\s+/g, " ");
}

/** Exact name/alias match only. Returns {entry} or {ambiguous:[...]} or {}. */
export function matchCatalog(rawName) {
  const n = normalizeName(rawName);
  if (!n) return {};
  for (const e of CATALOG) {
    if (e.name.toLowerCase() === n || e.aliases.includes(n)) return { entry: e };
  }
  // Partial names the model shortened (e.g. "Noodles") are ambiguous when
  // they fit more than one menu item: never guess, send to REVIEW.
  const partial = CATALOG.filter((e) =>
    e.name.toLowerCase().includes(n) || e.aliases.some((a) => a.includes(n)));
  if (partial.length > 1) return { ambiguous: partial };
  if (partial.length === 1) return { entry: partial[0], partial: true };
  return {};
}
