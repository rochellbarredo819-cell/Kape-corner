"use strict";

/* =====================================
   KAPE CORNER - ONLINE ORDERING SYSTEM
===================================== */

const DELIVERY_FEE = 40;
const MAX_QTY = 20;

const KEY_CART = "kapeCornerCart";
const KEY_ORDERS = "kapeCornerOrders";

const NEXT_STATUS = {
  Pending: ["Preparing"],
  Preparing: ["Ready"],
  Ready: ["Completed"],
  Completed: [],
  Cancelled: []
};

/* ---------- MENU WITH PICTURE LINKS ---------- */

const MENU = [
  {
    id: "ube-latte",
    cat: "Drinks",
    name: "Ube Latte",
    desc: "Espresso, steamed milk and creamy ube.",
    price: 135,
    image: "https://images.unsplash.com/photo-1541167760496-1628856ab772?auto=format&fit=crop&w=700&q=80"
  },
  {
    id: "kape-barako",
    cat: "Drinks",
    name: "Kapeng Barako",
    desc: "Bold Batangas coffee, brewed hot.",
    price: 95,
    image: "https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=700&q=80"
  },
  {
    id: "caramel-iced",
    cat: "Drinks",
    name: "Caramel Iced Coffee",
    desc: "Cold coffee with caramel and milk.",
    price: 120,
    image: "https://images.unsplash.com/photo-1517701604599-bb29b565090c?auto=format&fit=crop&w=700&q=80"
  },
  {
    id: "calamansi-cooler",
    cat: "Drinks",
    name: "Calamansi Cooler",
    desc: "Refreshing citrus drink.",
    price: 85,
    image: "https://images.unsplash.com/photo-1513558161293-cdaf765edfd4?auto=format&fit=crop&w=700&q=80"
  },
  {
    id: "ensaymada",
    cat: "Bread & Pastry",
    name: "Ensaymada",
    desc: "Soft pastry with butter, sugar and cheese.",
    price: 65,
    image: "https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=700&q=80"
  },
  {
    id: "pandesal",
    cat: "Bread & Pastry",
    name: "Pandesal (6 pcs)",
    desc: "Warm, freshly baked Filipino rolls.",
    price: 45,
    image: "https://images.unsplash.com/photo-1608198093002-ad4e005484df?auto=format&fit=crop&w=700&q=80"
  },
  {
    id: "ube-cheese-roll",
    cat: "Bread & Pastry",
    name: "Ube Cheese Roll",
    desc: "Ube-filled roll with a cheese center.",
    price: 75,
    image: "https://images.unsplash.com/photo-1555507036-ab1f4038808a?auto=format&fit=crop&w=700&q=80"
  },
  {
    id: "banana-bread",
    cat: "Bread & Pastry",
    name: "Banana Bread Slice",
    desc: "Moist banana bread.",
    price: 70,
    image: "https://images.unsplash.com/photo-1606313564200-e75d5e30476c?auto=format&fit=crop&w=700&q=80"
  },
  {
    id: "tapsilog",
    cat: "Meals",
    name: "Tapsilog",
    desc: "Beef tapa, garlic rice and fried egg.",
    price: 160,
    image: "https://images.unsplash.com/photo-1512058564366-18510be2db19?auto=format&fit=crop&w=700&q=80"
  },
  {
    id: "longsilog",
    cat: "Meals",
    name: "Longsilog",
    desc: "Longganisa, garlic rice and egg.",
    price: 140,
    image: "https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=700&q=80"
  },
  {
    id: "chicken-sandwich",
    cat: "Meals",
    name: "Chicken Sandwich",
    desc: "Grilled chicken, lettuce and sauce.",
    price: 150,
    image: "https://images.unsplash.com/photo-1553909489-cd47e0ef937f?auto=format&fit=crop&w=700&q=80"
  },
  {
    id: "pancit-canton",
    cat: "Meals",
    name: "Pancit Canton",
    desc: "Stir-fried noodles with vegetables.",
    price: 120,
    image: "https://images.unsplash.com/photo-1569718212165-3a8278d5f624?auto=format&fit=crop&w=700&q=80"
  }
];

/* ---------- HELPERS ---------- */

const $ = (id) => document.getElementById(id);

const peso = 👎 => "₱" + Number(n).toFixed(2);

const esc = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[c]));

const find = (id) => MENU.find((m) => m.id === id);

const img = (item) => `
  <img
    src="${esc(item.image)}"
    alt="${esc(item.name)}"
    class="menu-image"
    loading="lazy"
    style="width:100%;height:190px;object-fit:cover;display:block;"
    onerror="this.onerror=null;this.src='https://placehold.co/600x400?text=Kape+Corner';"
  >
`;

/* ---------- STORAGE ---------- */

function load(key) {
  try {
    const data = JSON.parse(localStorage.getItem(key));
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

function save(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    toast("Could not save data in this browser.", true);
    return false;
  }
}

let cart = load(KEY_CART).filter(
  (i) => i && find(i.id) &&
    Number.isInteger(i.qty) &&
    i.qty > 0 &&
    i.qty <= MAX_QTY
);

let orders = load(KEY_ORDERS).filter(
  (o) => o && o.ref &&
    Array.isArray(o.items) &&
    NEXT_STATUS[o.status]
);

let openRef = null;

/* ---------- TOAST ---------- */

function toast(message, bad = false) {
  const t = $("toast");
  if (!t) return;

  t.textContent = message;
  t.className = "toast show" + (bad ? " bad" : "");

  clearTimeout(toast.timer);

  toast.timer = setTimeout(() => {
    t.className = "toast";
  }, 3200);
}

/* ---------- MENU ---------- */

function renderMenu() {
  const q = $("menuSearch").value.trim().toLowerCase();
  const cat = $("menuFilter").value;

  const list = MENU.filter((p) =>
    (cat === "all" || p.cat === cat) &&
    (p.name + " " + p.desc).toLowerCase().includes(q)
  );

  $("menuGrid").innerHTML = list.map((p) => `
    <article class="card">
      ${img(p)}

      <div class="card-body">
        <span class="cat">${esc(p.cat)}</span>
        <h3>${esc(p.name)}</h3>
        <p>${esc(p.desc)}</p>
        <span class="price">${peso(p.price)}</span>

        <button type="button"
          class="btn btn-primary"
          data-add="${p.id}">
          Add to Cart
        </button>
      </div>
    </article>
  `).join("");

  $("menuEmpty").hidden = list.length > 0;
}

$("menuSearch").addEventListener("input", renderMenu);
$("menuFilter").addEventListener("change", renderMenu);

$("menuGrid").addEventListener("click", (e) => {
  const button = e.target.closest("[data-add]");
  if (!button) return;

  const id = button.dataset.add;
  const line = cart.find((i) => i.id === id);

  if (line && line.qty >= MAX_QTY) {
    toast(Maximum is ${MAX_QTY} per item., true);
    return;
  }

  if (line) {
    line.qty++;
  } else {
    cart.push({ id, qty: 1 });
  }

  persistCart();
  toast(find(id).name + " added to cart.");
});

/* ---------- CART ---------- */

const orderType = () =>
  document.querySelector('input[name="type"]:checked')?.value || "Pickup";

function calcTotals() {
  const subtotal = cart.reduce(
    (sum, i) => sum + find(i.id).price * i.qty,
    0
  );

  const fee =
    orderType() === "Delivery" && subtotal > 0
      ? DELIVERY_FEE
      : 0;

  return {
    subtotal,
    fee,
    total: subtotal + fee
  };
}

function persistCart() {
  save(KEY_CART, cart);
  renderCart();
}

function renderCart() {
  if (cart.length === 0) {
    $("cartBox").innerHTML = `
      <p class="empty">
        Your cart is empty.
        Add items from the <a href="#menu">menu</a>.
      </p>
    `;
    return;
  }

  const t = calcTotals();

  $("cartBox").innerHTML = cart.map((i) => {
    const p = find(i.id);

    return `
      <div class="cart-line">
        ${img(p)}

        <div class="info">
          <strong>${esc(p.name)}</strong><br>
          ${peso(p.price)} each
        </div>

        <div class="qty">
          <button type="button" data-c="dec" data-id="${p.id}">−</button>
          <span>${i.qty}</span>
          <button type="button" data-c="inc" data-id="${p.id}">+</button>
        </div>

        <strong>${peso(p.price * i.qty)}</strong>

        <button type="button"
          class="btn btn-danger btn-sm"
          data-c="del"
          data-id="${p.id}">
          Remove
        </button>
      </div>
    `;
  }).join("") + `
    <dl class="totals">
      <dt>Subtotal</dt>
      <dd>${peso(t.subtotal)}</dd>

      <dt>Delivery fee</dt>
      <dd>${peso(t.fee)}</dd>

      <dt class="grand">Total</dt>
      <dd class="grand">${peso(t.total)}</dd>
    </dl>
  `;
}

$("cartBox").addEventListener("click", (e) => {
  const button = e.target.closest("[data-c]");
  if (!button) return;

  const act = button.dataset.c;
  const line = cart.find((i) => i.id === button.dataset.id);

  if (!line) return;

  if (act === "inc") {
    if (line.qty < MAX_QTY) {
      line.qty++;
    } else {
      toast(Maximum is ${MAX_QTY} per item., true);
    }
  }

  if (act === "dec") {
    line.qty--;
  }

  if (act === "del" || line.qty < 1) {
    cart = cart.filter((i) => i !== line);
  }

  persistCart();
});

document.querySelectorAll('input[name="type"]').forEach((r) => {
  r.addEventListener("change", () => {
    $("addressField").hidden = orderType() !== "Delivery";
    renderCart();
  });
});

/* ---------- VALIDATION ---------- */

const PH_MOBILE = /^(09\d{9}|\+639\d{9})$/;

function validateCustomer(v, needAddress) {
  const errors = {};

  if (v.name.length < 2) {
    errors.name = "Enter your full name.";
  } else if (!/^[A-Za-zÑñ .'-]+$/.test(v.name)) {
    errors.name = "Please enter a valid name.";
  }

  if (!v.phone) {
    errors.phone = "Mobile number is required.";
  } else if (!PH_MOBILE.test(v.phone.replace(/[\s-]/g, ""))) {
    errors.phone = "Use a valid PH mobile number.";
  }

  if (needAddress && v.address.length < 😎 {
    errors.address = "Enter your complete delivery address.";
  }

  return errors;
}

function showErrors(errors, fields) {
  Object.keys(fields).forEach((key) => {
    const field = fields[key].field;
    const error = fields[key].error;

    if ($(field)) {
      $(field).classList.toggle("invalid", Boolean(errors[key]));
    }

    if ($(error)) {
      $(error).textContent = errors[key] || "";
    }
  });

  return Object.keys(errors).length === 0;
}

function newRef() {
  const d = new Date();

  const pad = 👎 => String(n).padStart(2, "0");

  let ref;

  do {
    ref = KC-${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${Math.floor(1000 + Math.random() * 9000)};
  } while (orders.some((o) => o.ref === ref));

  return ref;
}

/* ---------- PLACE ORDER ---------- */

$("orderForm").addEventListener("submit", (e) => {
  e.preventDefault();

  if (cart.length === 0) {
    toast("Your cart is empty. Add items first.", true);
    return;
  }

  const delivery = orderType() === "Delivery";

  const v = {
    name: $("custName").value.trim(),
    phone: $("custPhone").value.trim(),
    address: $("custAddress").value.trim()
  };

  const ok = showErrors(
    validateCustomer(v, delivery),
    {
      name: { field: "custName", error: "err-name" },
      phone: { field: "custPhone", error: "err-phone" },
      address: { field: "custAddress", error: "err-address" }
    }
  );

  if (!ok) {
    toast("Please check your information.", true);
    return;
  }

  const t = calcTotals();

  const order = {
    ref: newRef(),
    createdAt: new Date().toISOString(),
    status: "Pending",
    type: orderType(),
    name: v.name,
    phone: v.phone.replace(/[\s-]/g, ""),
    address: delivery ? v.address : "",
    notes: $("custNotes").value.trim(),
    payment: $("custPayment").value + " (simulated)",

    items: cart.map((i) => ({
      name: find(i.id).name,
      price: find(i.id).price,
      qty: i.qty
    })),

    subtotal: t.subtotal,
    fee: t.fee,
    total: t.total
  };

  orders.unshift(order);

  if (!save(KEY_ORDERS, orders)) {
    orders.shift();
    return;
  }

  cart = [];
  save(KEY_CART, cart);

  e.target.reset();
  $("addressField").hidden = true;

  renderCart();
  renderRecords();
  showConfirmation(order);

  toast("Order placed successfully!");
});

/* ---------- ORDER SUMMARY ---------- */

function itemsHtml(o) {
  return `
    <ul class="summary-list">
      ${o.items.map((i) => `
        <li>${esc(i.name)} × ${i.qty} – ${peso(i.price * i.qty)}</li>
      `).join("")}
    </ul>

    <p>
      Subtotal: ${peso(o.subtotal)}<br>
      Delivery fee: ${peso(o.fee)}<br>
      <strong>Total: ${peso(o.total)}</strong>
    </p>
  `;
}

function showConfirmation(o) {
  $("confirmation").hidden = false;

  $("confirmBox").innerHTML = `
    <p>Thank you, ${esc(o.name)}!</p>

    <p><strong style="font-size:1.4rem">${esc(o.ref)}</strong></p>

    <p>
      Status: ${esc(o.status)}<br>
      Type: ${esc(o.type)}<br>
      ${o.address ? "Address: " + esc(o.address) + "<br>" : ""}
      Mobile: ${esc(o.phone)}<br>
      Payment: ${esc(o.payment)}
    </p>

    ${itemsHtml(o)}

    <p class="muted">Demo only: no real payment was taken.</p>

    <a class="btn btn-primary" href="#records">
      Go to My Orders
    </a>
  `;

  $("confirmation").scrollIntoView();
}

/* ---------- MY ORDERS ---------- */

function renderRecords() {
  $("orderCount").textContent = orders.length;

  const q = $("searchBox").value.trim().toLowerCase();
  const st = $("statusFilter").value;

  const list = orders.filter((o) =>
    (st === "all" || o.status === st) &&
    (o.name + " " + o.ref).toLowerCase().includes(q)
  );

  if (list.length === 0) {
    $("recordsList").innerHTML = `
      <p class="empty">
        ${orders.length === 0
          ? "No orders yet. Place an order or load sample orders."
          : "No orders match your search or filter."}
      </p>
    `;
    return;
  }

  $("recordsList").innerHTML = list.map((o) => {
    const next = NEXT_STATUS[o.status][0];

    return `
      <article class="card record">
        <strong>${esc(o.ref)}</strong>
        <p>${esc(o.name)} · ${esc(o.type)}</p>

        <p>
          ${peso(o.total)} ·
          <span class="status ${o.status}">${esc(o.status)}</span>
        </p>

        <div class="row">
          <button class="btn btn-sm"
            data-act="view" data-ref="${esc(o.ref)}">
            Details
          </button>

          ${next ? `
            <button class="btn btn-sm btn-primary"
              data-act="next" data-ref="${esc(o.ref)}">
              Mark ${next}
            </button>

            <button class="btn btn-sm btn-danger"
              data-act="cancel" data-ref="${esc(o.ref)}">
              Cancel
            </button>
          ` : ""}

          <button class="btn btn-sm btn-danger"
            data-act="delete" data-ref="${esc(o.ref)}">
            Delete
          </button>
        </div>
      </article>
    `;
  }).join("");
}

$("searchBox").addEventListener("input", renderRecords);
$("statusFilter").addEventListener("change", renderRecords);

$("recordsList").addEventListener("click", (e) => {
  const button = e.target.closest("[data-act]");
  if (!button) return;

  const { act, ref } = button.dataset;
  const o = orders.find((x) => x.ref === ref);

  if (!o) return;

  if (act === "view") {
    openDetails(o);
  }

  if (act === "next") {
    const next = NEXT_STATUS[o.status][0];

    if (!next) return;

    o.status = next;
    save(KEY_ORDERS, orders);
    renderRecords();
    toast(${o.ref} is now ${next}.);
  }

  if (act === "cancel") {
    if (!NEXT_STATUS[o.status].length) {
      toast("This order can no longer be changed.", true);
      return;
    }

    if (!confirm(Cancel order ${o.ref}? This cannot be undone.)) return;

    o.status = "Cancelled";
    save(KEY_ORDERS, orders);
    renderRecords();
    toast("Order cancelled.");
  }

  if (act === "delete") {
    if (!confirm(Delete order ${o.ref} permanently?)) return;

    orders = orders.filter((x) => x !== o);
    save(KEY_ORDERS, orders);
    renderRecords();
    toast("Order deleted.");
  }
});

/* ---------- DETAILS / EDIT ---------- */

function openDetails(o) {
  openRef = o.ref;

  const locked = NEXT_STATUS[o.status].length === 0;

  $("dlgTitle").textContent = "Order " + o.ref;

  $("dlgItems").innerHTML = `
    <p>
      Status: ${esc(o.status)} · ${esc(o.type)}<br>
      ${o.address ? "Address: " + esc(o.address) + "<br>" : ""}
      Payment: ${esc(o.payment)}
    </p>

    ${itemsHtml(o)}

    ${locked ? `
      <p class="empty">
        This order is ${o.status.toLowerCase()} and cannot be edited.
      </p>
    ` : ""}
  `;

  $("editName").value = o.name;
  $("editPhone").value = o.phone;
  $("editNotes").value = o.notes || "";

  ["editName", "editPhone", "editNotes"].forEach((id) => {
    $(id).disabled = locked;
    $(id).classList.remove("invalid");
  });

  $("err-editName").textContent = "";
  $("err-editPhone").textContent = "";

  $("dlgSave").hidden = locked;

  $("detailsDialog").showModal();
}

$("dlgClose").addEventListener("click", () => {
  $("detailsDialog").close();
});

$("editForm").addEventListener("submit", (e) => {
  e.preventDefault();

  const o = orders.find((x) => x.ref === openRef);

  if (!o || NEXT_STATUS[o.status].length === 0) {
    toast("This order can no longer be edited.", true);
    return;
  }

  const v = {
    name: $("editName").value.trim(),
    phone: $("editPhone").value.trim(),
    address: ""
  };

  const ok = showErrors(
    validateCustomer(v, false),
    {
      name: { field: "editName", error: "err-editName" },
      phone: { field: "editPhone", error: "err-editPhone" }
    }
  );

  if (!ok) return;

  o.name = v.name;
  o.phone = v.phone.replace(/[\s-]/g, "");
  o.notes = $("editNotes").value.trim();

  save(KEY_ORDERS, orders);
  $("detailsDialog").close();
  renderRecords();

  toast("Order updated.");
});

/* ---------- SAMPLE ORDERS ---------- */

$("loadSample").addEventListener("click", () => {
  if (orders.some((o) => o.ref.startsWith("KC-SAMPLE"))) {
    toast("Sample orders are already loaded.", true);
    return;
  }

  const mk = (n, name, status, type, items, pay) => {
    const sub = items.reduce(
      (s, [id, q]) => s + find(id).price * q,
      0
    );

    const fee = type === "Delivery" ? DELIVERY_FEE : 0;

    return {
      ref: "KC-SAMPLE-" + n,
      createdAt: new Date().toISOString(),
      status,
      type,
      name,
      phone: "09171234567",
      address: type === "Delivery"
        ? "45 Sample Ave., Malolos, Bulacan"
        : "",
      notes: "",
      payment: pay + " (simulated)",

      items: items.map(([id, q]) => ({
        name: find(id).name,
        price: find(id).price,
        qty: q
      })),

      subtotal: sub,
      fee,
      total: sub + fee
    };
  };

  orders.unshift(
    mk(1, "Maria Santos", "Pending", "Pickup",
      [["ube-latte", 2], ["ensaymada", 1]], "Cash"),

    mk(2, "Juan Dela Cruz", "Ready", "Delivery",
      [["tapsilog", 1], ["kape-barako", 1]], "GCash"),

    mk(3, "Ana Reyes", "Completed", "Pickup",
      [["pandesal", 2]], "Card")
  );

  save(KEY_ORDERS, orders);
  renderRecords();

  toast("3 sample orders loaded.");
});

/* ---------- START SYSTEM ---------- */

renderMenu();
renderCart();
renderRecords();
