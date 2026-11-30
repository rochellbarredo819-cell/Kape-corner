"use strict";

/* =========================
   KAPE CORNER - SCRIPT.JS
========================= */

const STORAGE_KEY = "kapeCorner.orders.v1";
const STATUSES = ["Pending", "Preparing", "Ready", "Completed", "Cancelled"];
const LOCKED = ["Completed", "Cancelled"];
const DELIVERY_FEE = 40;
const MAX_QTY = 20;

const MENU = [
  {
    id: "d1",
    name: "Ube Latte",
    category: "Drinks",
    price: 120,
    image: "https://images.unsplash.com/photo-1461023058943-07fcbe16d735?w=600"
  },
  {
    id: "d2",
    name: "Kapeng Barako",
    category: "Drinks",
    price: 85,
    image: "https://images.unsplash.com/photo-1509042239860-f550ce710b93?w=600"
  },
  {
    id: "d3",
    name: "Caramel Iced Coffee",
    category: "Drinks",
    price: 130,
    image: "https://images.unsplash.com/photo-1517701604599-bb29b565090c?w=600"
  },
  {
    id: "d4",
    name: "Calamansi Cooler",
    category: "Drinks",
    price: 75,
    image: "https://images.unsplash.com/photo-1513558161293-cdaf765edfd4?w=600"
  },
  {
    id: "b1",
    name: "Ensaymada",
    category: "Bread & Pastry",
    price: 55,
    image: "https://images.unsplash.com/photo-1509440159596-0249088772ff?w=600"
  },
  {
    id: "b2",
    name: "Pandesal (6 pcs)",
    category: "Bread & Pastry",
    price: 45,
    image: "https://images.unsplash.com/photo-1585478259715-876acc5be8eb?w=600"
  },
  {
    id: "b3",
    name: "Ube Cheese Roll",
    category: "Bread & Pastry",
    price: 65,
    image: "https://images.unsplash.com/photo-1555507036-ab1f4038808a?w=600"
  },
  {
    id: "b4",
    name: "Banana Bread Slice",
    category: "Bread & Pastry",
    price: 50,
    image: "https://images.unsplash.com/photo-1608198093002-ad4e005484e5?w=600"
  },
  {
    id: "m1",
    name: "Tapsilog",
    category: "Meals",
    price: 145,
    image: "https://images.unsplash.com/photo-1547592180-85f173990554?w=600"
  },
  {
    id: "m2",
    name: "Longsilog",
    category: "Meals",
    price: 135,
    image: "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=600"
  },
  {
    id: "m3",
    name: "Chicken Sandwich",
    category: "Meals",
    price: 110,
    image: "https://images.unsplash.com/photo-1521390188846-e2a3a97453a0?w=600"
  },
  {
    id: "m4",
    name: "Pancit Canton",
    category: "Meals",
    price: 100,
    image: "https://images.unsplash.com/photo-1569718212165-3a8278d5f624?w=600"
  }
];

let cart = [];
let orders = loadOrders();
let currentFilter = "All";
let editingOrderId = null;

/* =========================
   HELPER FUNCTIONS
========================= */

const $ = (selector) => document.querySelector(selector);

const peso = (amount) =>
  "₱" + Number(amount || 0).toLocaleString("en-PH", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[char]);
}

function loadOrders() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  } catch {
    return [];
  }
}

function saveOrders() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(orders));
}

function showToast(message) {
  const toast = $("#toast");

  if (toast) {
    toast.textContent = message;
    toast.classList.add("show");

    setTimeout(() => {
      toast.classList.remove("show");
    }, 2500);
  } else {
    alert(message);
  }
}

function generateReference() {
  const date = new Date();
  const day = date.toISOString().slice(0, 10).replace(/-/g, "");
  const number = Math.floor(1000 + Math.random() * 9000);

  return KC-${day}-${number};
}

/* =========================
   MENU DISPLAY
========================= */

function imageHTML(item) {
  return `
    <img
      src="${escapeHTML(item.image)}"
      alt="${escapeHTML(item.name)}"
      class="menu-image"
      loading="lazy"
      onerror="this.onerror=null;this.src='https://placehold.co/600x400/f3eee8/5b3f9a?text=Kape+Corner';"
      style="width:100%;height:180px;object-fit:cover;"
    >
  `;
}

function renderMenu() {
  const menuGrid = $("#menuGrid");
  if (!menuGrid) return;

  const search = ($("#menuSearch")?.value || "").toLowerCase();
  const filter = $("#menuFilter")?.value || currentFilter;

  const filtered = MENU.filter(item => {
    const matchesSearch =
      item.name.toLowerCase().includes(search);

    const matchesCategory =
      filter === "All" || filter === "" || item.category === filter;

    return matchesSearch && matchesCategory;
  });

  menuGrid.innerHTML = filtered.map(item => `
    <article class="menu-card">
      ${imageHTML(item)}
      <div class="menu-card-content">
        <h3>${escapeHTML(item.name)}</h3>
        <p>${escapeHTML(item.category)}</p>
        <strong>${peso(item.price)}</strong>
        <button type="button" onclick="addToCart('${item.id}')">
          Add to Cart
        </button>
      </div>
    </article>
  `).join("");

  const empty = $("#menuEmpty");
  if (empty) {
    empty.hidden = filtered.length > 0;
  }
}

/* =========================
   CART FUNCTIONS
========================= */

function addToCart(id) {
  const item = MENU.find(product => product.id === id);
  if (!item) return;

  const existing = cart.find(product => product.id === id);

  if (existing) {
    if (existing.qty >= MAX_QTY) {
      showToast(Maximum quantity is ${MAX_QTY}.);
      return;
    }
    existing.qty++;
  } else {
    cart.push({ ...item, qty: 1 });
  }

  renderCart();
  showToast(${item.name} added to cart.);
}

function changeQuantity(id, amount) {
  const item = cart.find(product => product.id === id);
  if (!item) return;

  item.qty += amount;

  if (item.qty <= 0) {
    cart = cart.filter(product => product.id !== id);
  } else if (item.qty > MAX_QTY) {
    item.qty = MAX_QTY;
    showToast(Maximum quantity is ${MAX_QTY}.);
  }

  renderCart();
}

function removeFromCart(id) {
  cart = cart.filter(item => item.id !== id);
  renderCart();
}

function getSubtotal() {
  return cart.reduce((total, item) => {
    return total + item.price * item.qty;
  }, 0);
}

function getOrderType() {
  return $('input[name="orderType"]:checked')?.value ||
    $("#orderType")?.value ||
    "Pickup";
}

function renderCart() {
  const cartBox = $("#cartBox");
  if (!cartBox) return;

  if (cart.length === 0) {
    cartBox.innerHTML = "<p>Your cart is empty.</p>";
    return;
  }

  cartBox.innerHTML = `
    <div class="cart-items">
      ${cart.map(item => `
        <div class="cart-item">
          <div>
            <strong>${escapeHTML(item.name)}</strong>
            <p>${peso(item.price)} each</p>
          </div>

          <div class="cart-controls">
            <button type="button" onclick="changeQuantity('${item.id}', -1)">−</button>
            <span>${item.qty}</span>
            <button type="button" onclick="changeQuantity('${item.id}', 1)">+</button>
            <button type="button" onclick="removeFromCart('${item.id}')">Remove</button>
          </div>

          <strong>${peso(item.price * item.qty)}</strong>
        </div>
      `).join("")}
    </div>

    <hr>
    <p>Subtotal: <strong>${peso(getSubtotal())}</strong></p>
    <p>Delivery Fee: <strong>${peso(getOrderType() === "Delivery" ? DELIVERY_FEE : 0)}</strong></p>
    <h3>Total: ${peso(getSubtotal() + (getOrderType() === "Delivery" ? DELIVERY_FEE : 0))}</h3>
  `;
}
