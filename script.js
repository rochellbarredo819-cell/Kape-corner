/* Kape Corner Online Ordering – plain JavaScript + LocalStorage */
"use strict";

const DELIVERY_FEE = 40, MAX_QTY = 20;
const KEY_CART = "kapeCornerCart", KEY_ORDERS = "kapeCornerOrders";
const NEXT_STATUS = { Pending: ["Preparing"], Preparing: ["Ready"], Ready: ["Completed"], Completed: [], Cancelled: [] };

/* Pictures are images/<id>.svg (swap for your own .jpg and change IMG_EXT) */
const IMG_EXT = "svg";
const MENU = [
  { id: "ube-latte", cat: "Drinks", name: "Ube Latte", desc: "Espresso, steamed milk and creamy ube.", price: 135 },
  { id: "kape-barako", cat: "Drinks", name: "Kapeng Barako", desc: "Bold Batangas coffee, brewed hot.", price: 95 },
  { id: "caramel-iced", cat: "Drinks", name: "Caramel Iced Coffee", desc: "Cold brew with caramel and milk.", price: 120 },
  { id: "calamansi-cooler", cat: "Drinks", name: "Calamansi Cooler", desc: "Fresh calamansi, honey and sparkling water.", price: 85 },
  { id: "ensaymada", cat: "Bread & Pastry", name: "Ensaymada", desc: "Soft brioche with butter, sugar and cheese.", price: 65 },
  { id: "pandesal", cat: "Bread & Pastry", name: "Pandesal (6 pcs)", desc: "Warm, freshly baked Filipino rolls.", price: 45 },
  { id: "ube-cheese-roll", cat: "Bread & Pastry", name: "Ube Cheese Roll", desc: "Ube-filled roll with a cheese center.", price: 75 },
  { id: "banana-bread", cat: "Bread & Pastry", name: "Banana Bread Slice", desc: "Moist banana loaf with walnuts.", price: 70 },
  { id: "tapsilog", cat: "Meals", name: "Tapsilog", desc: "Beef tapa, garlic rice and fried egg.", price: 160 },
  { id: "longsilog", cat: "Meals", name: "Longsilog", desc: "Sweet longganisa, garlic rice and egg.", price: 140 },
  { id: "chicken-sandwich", cat: "Meals", name: "Chicken Sandwich", desc: "Grilled chicken, lettuce and aioli.", price: 150 },
  { id: "pancit-canton", cat: "Meals", name: "Pancit Canton", desc: "Stir-fried noodles with vegetables.", price: 120 }
];

const $ = (id) => document.getElementById(id);
const peso = (n) => "₱" + Number(n).toFixed(2);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const img = (id, alt) => `<img src="images/${id}.${IMG_EXT}" alt="${esc(alt)}" loading="lazy">`;
const find = (id) => MENU.find((m) => m.id === id);

/* ---------- Storage (safe against missing or corrupt data) ---------- */
function load(key) {
  try { const d = JSON.parse(localStorage.getItem(key)); return Array.isArray(d) ? d : []; }
  catch (e) { return []; }
}
function save(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); return true; }
  catch (e) { toast("Could not save data in this browser.", true); return false; }
}
let cart = load(KEY_CART).filter((i) => i && find(i.id) && Number.isInteger(i.qty) && i.qty > 0 && i.qty <= MAX_QTY);
let orders = load(KEY_ORDERS).filter((o) => o && o.ref && Array.isArray(o.items) && NEXT_STATUS[o.status]);
let openRef = null;

function toast(msg, bad) {
  const t = $("toast");
  t.textContent = msg; t.className = "toast show" + (bad ? " bad" : "");
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => (t.className = "toast"), 3200);
}

/* ---------- Menu ---------- */
function renderMenu() {
  const q = $("menuSearch").value.trim().toLowerCase(), cat = $("menuFilter").value;
  const list = MENU.filter((p) => (cat === "all" || p.cat === cat) && (p.name + " " + p.desc).toLowerCase().includes(q));
  $("menuGrid").innerHTML = list.map((p) => `<article class="card">${img(p.id, p.name)}
    <div class="card-body"><span class="cat">${esc(p.cat)}</span><h3>${esc(p.name)}</h3><p>${esc(p.desc)}</p>
    <span class="price">${peso(p.price)}</span>
    <button type="button" class="btn btn-primary" data-add="${p.id}">Add</button></div></article>`).join("");
  $("menuEmpty").hidden = list.length > 0;
}
$("menuSearch").addEventListener("input", renderMenu);
$("menuFilter").addEventListener("change", renderMenu);
$("menuGrid").addEventListener("click", (e) => {
  const id = e.target.dataset.add; if (!id) return;
  const line = cart.find((i) => i.id === id);
  if (line && line.qty >= MAX_QTY) { toast(`Maximum is ${MAX_QTY} per item.`, true); return; }
  if (line) line.qty++; else cart.push({ id, qty: 1 });
  persistCart(); toast(find(id).name + " added to cart.");
});

/* ---------- Cart ---------- */
const orderType = () => document.querySelector('input[name="type"]:checked').value;
function calcTotals() {
  const subtotal = cart.reduce((s, i) => s + find(i.id).price * i.qty, 0);
  const fee = orderType() === "Delivery" && subtotal > 0 ? DELIVERY_FEE : 0;
  return { subtotal, fee, total: subtotal + fee };
}
function persistCart() { save(KEY_CART, cart); renderCart(); }
function renderCart() {
  if (cart.length === 0) { $("cartBox").innerHTML = `<p class="empty">Your cart is empty. Add items from the <a href="#menu">menu</a>.</p>`; return; }
  const t = calcTotals();
  $("cartBox").innerHTML = cart.map((i) => {
    const p = find(i.id);
    return `<div class="cart-line">${img(p.id, "")}<div class="info"><strong>${esc(p.name)}</strong><br>${peso(p.price)} each</div>
      <div class="qty"><button type="button" data-c="dec" data-id="${p.id}" aria-label="Decrease ${esc(p.name)}">−</button><span>${i.qty}</span>
      <button type="button" data-c="inc" data-id="${p.id}" aria-label="Increase ${esc(p.name)}">+</button></div>
      <strong>${peso(p.price * i.qty)}</strong>
      <button type="button" class="btn btn-danger btn-sm" data-c="del" data-id="${p.id}">Remove</button></div>`;
  }).join("") + `<dl class="totals"><dt>Subtotal</dt><dd>${peso(t.subtotal)}</dd><dt>Delivery fee</dt><dd>${peso(t.fee)}</dd>
    <dt class="grand">Total</dt><dd class="grand">${peso(t.total)}</dd></dl>`;
}
$("cartBox").addEventListener("click", (e) => {
  const act = e.target.dataset.c; if (!act) return;
  const line = cart.find((i) => i.id === e.target.dataset.id); if (!line) return;
  if (act === "inc") { if (line.qty < MAX_QTY) line.qty++; else toast(`Maximum is ${MAX_QTY} per item.`, true); }
  if (act === "dec") line.qty--;
  if (act === "del" || line.qty < 1) cart = cart.filter((i) => i !== line);
  persistCart();
});
document.querySelectorAll('input[name="type"]').forEach((r) => r.addEventListener("change", () => {
  $("addressField").hidden = orderType() !== "Delivery"; renderCart();
}));

/* ---------- Validation ---------- */
const PH_MOBILE = /^(09\d{9}|\+639\d{9})$/;
function validateCustomer(v, needAddress) {
  const e = {};
  if (v.name.length < 2) e.name = "Enter your full name (at least 2 characters).";
  else if (!/^[A-Za-zÑñ .'-]+$/.test(v.name)) e.name = "Name may contain letters, spaces, . ' - only.";
  if (!v.phone) e.phone = "Mobile number is required.";
  else if (!PH_MOBILE.test(v.phone.replace(/[\s-]/g, ""))) e.phone = "Use a valid PH number like 09123456789 or +639123456789.";
  if (needAddress && v.address.length < 8) e.address = "Delivery address is required (at least 8 characters).";
  return e;
}
function showErrors(errors, map) {
  Object.keys(map).forEach((k) => {
    $("err-" + map[k]).textContent = errors[k] || "";
    $(map[k] === "name" ? "custName" : map[k] === "phone" ? "custPhone" : map[k] === "address" ? "custAddress" : map[k]).classList.toggle("invalid", Boolean(errors[k]));
  });
  return Object.keys(errors).length === 0;
}

function newRef() {
  const d = new Date(), p = (n) => String(n).padStart(2, "0");
  let ref;
  do { ref = `KC-${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${Math.floor(1000 + Math.random() * 9000)}`; }
  while (orders.some((o) => o.ref === ref));
  return ref;
}

/* ---------- Place order ---------- */
$("orderForm").addEventListener("submit", (e) => {
  e.preventDefault();
  if (cart.length === 0) { toast("Your cart is empty. Add items first.", true); return; }
  if (cart.some((i) => !Number.isInteger(i.qty) || i.qty < 1 || i.qty > MAX_QTY)) { toast("Fix invalid quantities first.", true); return; }
  const delivery = orderType() === "Delivery";
  const v = { name: $("custName").value.trim(), phone: $("custPhone").value.trim(), address: $("custAddress").value.trim() };
  const ok = showErrors(validateCustomer(v, delivery), { name: "name", phone: "phone", address: "address" });
  if (!ok) { toast("Please fix the highlighted fields.", true); return; }
  const t = calcTotals();
  const order = {
    ref: newRef(), createdAt: new Date().toISOString(), status: "Pending", type: orderType(),
    name: v.name, phone: v.phone.replace(/[\s-]/g, ""), address: delivery ? v.address : "",
    notes: $("custNotes").value.trim(), payment: $("custPayment").value + " (simulated)",
    items: cart.map((i) => ({ name: find(i.id).name, price: find(i.id).price, qty: i.qty })),
    subtotal: t.subtotal, fee: t.fee, total: t.total
  };
  orders.unshift(order);
  if (!save(KEY_ORDERS, orders)) { orders.shift(); return; }
  cart = []; save(KEY_CART, cart); e.target.reset(); $("addressField").hidden = true;
  renderCart(); renderRecords(); showConfirmation(order);
  toast("Order placed successfully!");
});

function itemsHtml(o) {
  return `<ul class="summary-list">${o.items.map((i) => `<li>${esc(i.name)} × ${i.qty} – ${peso(i.price * i.qty)}</li>`).join("")}</ul>
    <p>Subtotal: ${peso(o.subtotal)}<br>Delivery fee: ${peso(o.fee)}<br><strong>Total: ${peso(o.total)}</strong></p>`;
}
function showConfirmation(o) {
  $("confirmation").hidden = false;
  $("confirmBox").innerHTML = `<p>Thank you, ${esc(o.name)}! Keep this reference number:</p><p><strong style="font-size:1.4rem">${esc(o.ref)}</strong></p>
    <p>Status: <span class="status ${o.status}">${o.status}</span><br>Type: ${o.type}${o.address ? " · " + esc(o.address) : ""}<br>
    Mobile: ${esc(o.phone)}<br>Payment: ${esc(o.payment)}</p>${itemsHtml(o)}
    <p class="muted">Demo only: no real payment was taken.</p><a class="btn btn-primary" href="#records">Go to My orders</a>`;
  $("confirmation").scrollIntoView(); $("confirmBox").focus();
}

/* ---------- Records ---------- */
function renderRecords() {
  $("orderCount").textContent = orders.length;
  const q = $("searchBox").value.trim().toLowerCase(), st = $("statusFilter").value;
  const list = orders.filter((o) => (st === "all" || o.status === st) && (o.name + " " + o.ref).toLowerCase().includes(q));
  if (list.length === 0) {
    $("recordsList").innerHTML = `<p class="empty">${orders.length === 0 ? "No orders yet. Place an order or load sample orders." : "No orders match your search or filter."}</p>`;
    return;
  }
  $("recordsList").innerHTML = list.map((o) => {
    const next = NEXT_STATUS[o.status][0];
    return `<article class="card record"><strong>${esc(o.ref)}</strong>
      <p>${esc(o.name)} · ${o.type}</p><p>${peso(o.total)} · <span class="status ${o.status}">${o.status}</span></p>
      <div class="row"><button class="btn btn-sm" data-act="view" data-ref="${o.ref}">Details</button>
      ${next ? `<button class="btn btn-sm btn-primary" data-act="next" data-ref="${o.ref}">Mark ${next}</button>` : ""}
      ${next ? `<button class="btn btn-sm btn-danger" data-act="cancel" data-ref="${o.ref}">Cancel</button>` : ""}
      <button class="btn btn-sm btn-danger" data-act="delete" data-ref="${o.ref}">Delete</button></div></article>`;
  }).join("");
}
$("searchBox").addEventListener("input", renderRecords);
$("statusFilter").addEventListener("change", renderRecords);
$("recordsList").addEventListener("click", (e) => {
  const { act, ref } = e.target.dataset; if (!act) return;
  const o = orders.find((x) => x.ref === ref); if (!o) return;
  if (act === "view") openDetails(o);
  if (act === "next") {
    const next = NEXT_STATUS[o.status][0];
    if (!next) { toast("Invalid status change.", true); return; }
    o.status = next; save(KEY_ORDERS, orders); renderRecords(); toast(`${o.ref} is now ${next}.`);
  }
  if (act === "cancel") {
    if (!NEXT_STATUS[o.status].length) { toast("This order can no longer be changed.", true); return; }
    if (!confirm(`Cancel order ${o.ref}? This cannot be undone.`)) return;
    o.status = "Cancelled"; save(KEY_ORDERS, orders); renderRecords(); toast("Order cancelled.");
  }
  if (act === "delete") {
    if (!confirm(`Delete order ${o.ref} permanently?`)) return;
    orders = orders.filter((x) => x !== o); save(KEY_ORDERS, orders); renderRecords(); toast("Order deleted.");
  }
});

/* ---------- Details / edit dialog ---------- */
function openDetails(o) {
  openRef = o.ref;
  const locked = NEXT_STATUS[o.status].length === 0;
  $("dlgTitle").textContent = "Order " + o.ref;
  $("dlgItems").innerHTML = `<p>Status: <span class="status ${o.status}">${o.status}</span> · ${o.type}${o.address ? " · " + esc(o.address) : ""}<br>Payment: ${esc(o.payment)}</p>${itemsHtml(o)}
    ${locked ? `<p class="empty">This order is ${o.status.toLowerCase()} and cannot be edited.</p>` : ""}`;
  $("editName").value = o.name; $("editPhone").value = o.phone; $("editNotes").value = o.notes || "";
  ["editName", "editPhone", "editNotes"].forEach((id) => { $(id).disabled = locked; $(id).classList.remove("invalid"); });
  $("err-editName").textContent = ""; $("err-editPhone").textContent = "";
  $("dlgSave").hidden = locked;
  $("detailsDialog").showModal();
}
$("dlgClose").addEventListener("click", () => $("detailsDialog").close());
$("editForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const o = orders.find((x) => x.ref === openRef);
  if (!o || NEXT_STATUS[o.status].length === 0) { toast("This order can no longer be edited.", true); return; }
  const v = { name: $("editName").value.trim(), phone: $("editPhone").value.trim(), address: "" };
  if (!showErrors(validateCustomer(v, false), { name: "editName", phone: "editPhone" })) return;
  o.name = v.name; o.phone = v.phone.replace(/[\s-]/g, ""); o.notes = $("editNotes").value.trim();
  save(KEY_ORDERS, orders); $("detailsDialog").close(); renderRecords(); toast("Order updated.");
});

/* ---------- Sample orders ---------- */
$("loadSample").addEventListener("click", () => {
  if (orders.some((o) => o.ref.startsWith("KC-SAMPLE"))) { toast("Sample orders are already loaded.", true); return; }
  const mk = (n, name, status, type, items, pay) => {
    const sub = items.reduce((s, [id, q]) => s + find(id).price * q, 0), fee = type === "Delivery" ? DELIVERY_FEE : 0;
    return { ref: "KC-SAMPLE-" + n, createdAt: new Date().toISOString(), status, type, name, phone: "09171234567",
      address: type === "Delivery" ? "45 Sample Ave., Malolos, Bulacan" : "", notes: "", payment: pay + " (simulated)",
      items: items.map(([id, q]) => ({ name: find(id).name, price: find(id).price, qty: q })), subtotal: sub, fee, total: sub + fee };
  };
  orders.unshift(mk(1, "Maria Santos", "Pending", "Pickup", [["ube-latte", 2], ["ensaymada", 1]], "Cash"),
    mk(2, "Juan Dela Cruz", "Ready", "Delivery", [["tapsilog", 1], ["kape-barako", 1]], "GCash"),
    mk(3, "Ana Reyes", "Completed", "Pickup", [["pandesal", 2]], "Card"));
  save(KEY_ORDERS, orders); renderRecords(); toast("3 sample orders loaded.");
});

/* ---------- Start ---------- */
renderMenu(); renderCart(); renderRecords();
