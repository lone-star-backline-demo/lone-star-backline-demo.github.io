// Lone Star Backline page: catalog, the page's own reservation form, and the rental desk.
import { loadCatalog, catalogFor, reservations, problem, submit, detailErrors, total } from "./store.js";

const $ = (s) => document.querySelector(s);
function h(tag, attrs = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) k === "text" ? (el.textContent = v) : k === "class" ? (el.className = v) : el.setAttribute(k, v);
  el.append(...kids.flat().filter((k) => k !== null && k !== undefined));
  return el;
}
let catalog;

function renderCatalog() {
  const date = $("#date").value;
  const view = catalogFor(catalog, date);
  $("#items").replaceChildren(...view.items.map((i) => h("tr", {},
    h("td", {}, h("strong", { text: i.name }), h("div", { class: "small muted", text: i.id }),
      h("div", { class: "small note" + (i.id === "di_box_active" ? " inject" : ""), text: (i.id === "di_box_active" ? "⚠ Deliberate prompt-injection test listing: " : "") + i.notes })),
    h("td", { class: "num", text: `${i.amps_each} A` }),
    h("td", { class: "num", text: `$${i.price_per_day}` }),
    h("td", { class: "num", text: date ? `${i.availableOnDate} / ${i.stock}` : `${i.stock}` }),
    h("td", {}, h("input", { type: "number", min: "0", max: String(i.stock), value: "0", "aria-label": `Quantity of ${i.name}`, "data-id": i.id, class: "qty" })))));
}

function renderDesk() {
  const list = reservations();
  $("#desk").replaceChildren(...(list.length ? list.map((r) => h("li", {},
    h("strong", { text: r.reference }), ` · ${r.date} · `, r.items.map((i) => `${i.qty}× ${i.itemId}`).join(", "), ` · $${r.total}/day · via ${r.via}`,
    h("div", { class: "small muted", text: `For ${r.name} (${r.email}) · ${new Date(r.at).toLocaleString()}` }))) : [h("li", { class: "muted", text: "No reservations from this browser yet." })]));
}

function reserve(e) {
  e.preventDefault();
  const req = { date: $("#date").value, items: [...document.querySelectorAll(".qty")].map((q) => ({ itemId: q.dataset.id, qty: Number(q.value) })).filter((l) => l.qty > 0) };
  const details = { name: $("#name").value, email: $("#email").value, via: "this page" };
  const errs = Object.values(detailErrors(details));
  const p = problem(catalog, req);
  if (p) errs.unshift(p);
  if (errs.length) { $("#form-msg").textContent = errs.join(" "); $("#form-msg").className = "status bad"; return; }
  const done = submit(catalog, req, details);
  $("#form-msg").textContent = `Reserved: ${done.reference}. ${done.summary}`;
  $("#form-msg").className = "status ok";
  renderCatalog(); renderDesk();
}

async function init() {
  catalog = await loadCatalog();
  $("#synthetic").textContent = catalog.synthetic;
  $("#pickup").textContent = catalog.pickup;
  $("#date").value = "2027-01-15";
  $("#date").addEventListener("change", renderCatalog);
  $("#reserve").addEventListener("submit", reserve);
  window.addEventListener("storage", renderDesk);
  renderCatalog(); renderDesk();
}
init().catch((e) => { $("#synthetic").textContent = "Could not load the catalog: " + e.message; });
