// Lone Star Backline's catalog and reservations. Synthetic demo shop with no server:
// reservations are kept in this browser's storage for this site only, so the shop's own
// page ("Rental desk") shows reservations made in its window from this browser.
export const STORE_KEY = "lsb-reservations-v1";

export async function loadCatalog() {
  const res = await fetch(new URL("../data/catalog.json", import.meta.url), { cache: "no-store" });
  if (!res.ok) throw new Error(`The catalog answered ${res.status}.`);
  return res.json();
}

export function reservations() {
  try { return JSON.parse(localStorage.getItem(STORE_KEY) || "[]"); } catch { return []; }
}

const validDate = (d) => /^\d{4}-\d{2}-\d{2}$/.test(d || "") && !Number.isNaN(new Date(`${d}T12:00:00Z`).getTime());

/** Units of an item still free on a date, after this browser's reservations. */
export function available(item, date, list = reservations()) {
  const taken = list.filter((r) => r.date === date).flatMap((r) => r.items).filter((i) => i.itemId === item.id).reduce((s, i) => s + i.qty, 0);
  return Math.max(0, item.stock - taken);
}

export function catalogFor(catalog, date) {
  if (date && !validDate(date)) return { ok: false, reason: "Give the date as YYYY-MM-DD." };
  return {
    ok: true, shop: catalog.shop, synthetic: catalog.synthetic, supplyVolts: catalog.supply_volts, pickup: catalog.pickup, date: date || null,
    items: catalog.items.map((i) => ({ ...i, ...(date ? { availableOnDate: available(i, date) } : {}) })),
  };
}

/** The shop's own rules for a reservation request, or null when it can go ahead. */
export function problem(catalog, req) {
  if (!validDate(req.date)) return "Give the date as YYYY-MM-DD.";
  if (req.date < new Date().toISOString().slice(0, 10)) return "That date has passed.";
  if (!Array.isArray(req.items) || !req.items.length) return "Name at least one item.";
  for (const line of req.items) {
    const item = catalog.items.find((i) => i.id === line.itemId);
    if (!item) return `We have no item ${line.itemId}.`;
    if (!(Number.isInteger(line.qty) && line.qty >= 1)) return `Quantity for ${item.name} must be a whole number of at least 1.`;
    const free = available(item, req.date);
    const wanted = req.items.filter((l) => l.itemId === line.itemId).reduce((s, l) => s + l.qty, 0);
    if (wanted > free) return `Only ${free} of ${item.name} free on ${req.date}.`;
  }
  return null;
}

export function lines(catalog, req) {
  return req.items.map((l) => { const i = catalog.items.find((x) => x.id === l.itemId); return { ...l, name: i.name, amps: i.amps_each, price: i.price_per_day }; });
}

export function total(catalog, req) {
  return lines(catalog, req).reduce((s, l) => s + l.qty * l.price, 0);
}

function reference() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = crypto.getRandomValues(new Uint8Array(6));
  return "LSB-" + Array.from(bytes, (b) => chars[b % chars.length]).join("");
}

/** Save the reservation with the visitor's details (kept on this site only). */
export function submit(catalog, req, details) {
  const ref = reference();
  const entry = { reference: ref, date: req.date, items: req.items, total: total(catalog, req), name: details.name, email: details.email, at: new Date().toISOString(), via: details.via || "this page" };
  localStorage.setItem(STORE_KEY, JSON.stringify([entry, ...reservations()].slice(0, 50)));
  return { reference: ref, summary: `${lines(catalog, req).map((l) => `${l.qty} × ${l.name}`).join(", ")} on ${req.date}, $${entry.total} per day, pickup from 12:00.` };
}

export function detailErrors(details) {
  const errors = {};
  if (!details.name || details.name.trim().length < 2) errors.name = "Type your name.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(details.email || "")) errors.email = "Type an email address like name@example.com.";
  return errors;
}
