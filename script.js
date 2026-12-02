"use strict";

/* =================================
   KAPE CORNER - ONLINE ORDERING
================================= */

const STORAGE_KEY = "kapeCorner.orders.v1";
const STATUSES = ["Pending", "Preparing", "Ready", "Completed", "Cancelled"];
const LOCKED = ["Completed", "Cancelled"];
const DELIVERY_FEE = 40;
const MAX_QTY = 20;

const MENU = [
  { id: "d1", name: "Ube Latte", category: "Drinks", price: 120,
    image: "https://images.unsplash.com/photo-1461023058943-07fcbe16d735?w=600" },
  { id: "d2", name: "Kapeng Barako", category: "Drinks", price: 85,
    image: "https://images.unsplash.com/photo-1509042239860-f550ce710b93?w=600" },
  { id: "d3", name: "Caramel Iced Coffee", category: "Drinks", price: 130,
    image: "https://images.unsplash.com/photo-1517701604599-bb29b565090c?w=600" },
  { id: "d4", name: "Calamansi Cooler", category: "Drinks", price: 75,
    image: "https://images.unsplash.com/photo-1513558161293-cdaf765edfd4?w=600" },
  { id: "b1", name: "Ensaymada", category: "Bread & Pastry", price: 55,
    image: "https://images.unsplash.com/photo-1509440159596-0249088772ff?w=600" },
  { id: "b2", name: "Pandesal (6 pcs)", category: "Bread & Pastry", price: 45,
    image: "https://images.unsplash.com/photo-1585478259715-876acc5be8eb?w=600" },
  { id: "b3", name: "Ube Cheese Roll", category: "Bread & Pastry", price: 65,
    image: "https://images.unsplash.com/photo-1555507036-ab1f4038808a?w=600" },
  { id: "b4", name: "Banana Bread Slice", category: "Bread & Pastry", price: 50,
    image: "https://images.unsplash.com/photo-1608198093002-ad4e005484e5?w=600" },
  { id: "m1", name: "Tapsilog", category: "Meals", price: 145,
    image: "https://images.unsplash.com/photo-1547592180-85f173990554?w=600" },
  { id: "m2", name: "Longsilog", category: "Meals", price: 135,
    image: "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=600" },
  { id: "m3", name: "Chicken Sandwich", category: "Meals", price: 110,
    image: "https://images.unsplash.com/photo-1521390188846-e2a3a97453a0?w=600" },
  { id: "m4", name: "Pancit Canton", category: "Meals", price: 100,
    image: "https://images.unsplash.com/photo-1569718212165-3a8278d5f624?w=600" }
];

let cart = [];
let orders = loadOrders();
let editingOrderId = null;

const $ = selector => document.querySelector(selector);

const peso = amount =>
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
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

function saveOrders() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(orders));
  } catch {
    showToast("Unable to save orders in this browser.");
  }
}

function showToast(message, bad = false) {
  const toast = $("#toast");
  if (!toast) {
    alert(message);
    return;
  }

  toast.textContent = message;
  toast.classList.toggle("bad", bad);
  toast.classList.add("show");

  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => {
    toast.classList.remove("show");
  }, 2500);
}

function generateReference() {
  const date = new Date();
  const day = [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0")
  ].join("");

  return KC-${day}-${Math.floor(1000 + Math.random() * 9000)};
}

/* =================================
   MENU
================================= */

function imageHTML(item) {
  return `
    <img
      src="${escapeHTML(item.image)}"
      alt="${escapeHTML(item.name)}"
      loading="lazy"
      onerror="this.onerror=null;this.src='https://placehold.co/600x400/f3eee8/5b3f9a?text=Kape+Corner';"
    >
  `;
}

function renderMenu() {
  const menuGrid = $("#menuGrid");
  if (!menuGrid) return;

  const search = ($("#menuSearch")?.value || "").trim().toLowerCase();
  const filter = ($("#menuFilter")?.value || "all").toLowerCase();

  const filtered = MENU.filter(item => {
    const matchesSearch = item.name.toLowerCase().includes(search);
    const matchesCategory =
      filter === "all" || item.category.toLowerCase() === filter;

    return matchesSearch && matchesCategory;
  });

  menuGrid.innerHTML = filtered.map(item => `
    <article class="card">
      ${imageHTML(item)}
      <div class="card-body">
        <span class="cat">${escapeHTML(item.category)}</span>
        <h3>${escapeHTML(item.name)}</h3>
        <span class="price">${peso(item.price)}</span>
        <button type="button" class="btn btn-primary"
          onclick="addToCart('${item.id}')">
          Add to Cart
        </button>
      </div>
    </article>
  `).join("");

  const empty = $("#menuEmpty");
  if (empty) empty.hidden = filtered.length > 0;
}

/* =================================
   CART
================================= */

function getOrderType() {
  return $('input[name="type"]:checked')?.value || "Pickup";
}

function getSubtotal() {
  return cart.reduce((total, item) =>
    total + item.price * item.qty, 0);
}

function getTotal() {
  return getSubtotal() +
    (getOrderType() === "Delivery" ? DELIVERY_FEE : 0);
}

function addToCart(id) {
  const product = MENU.find(item => item.id === id);
  if (!product) return;

  const existing = cart.find(item => item.id === id);

  if (existing) {
    if (existing.qty >= MAX_QTY) {
      showToast(Maximum quantity is ${MAX_QTY}., true);
      return;
    }
    existing.qty++;
  } else {
    cart.push({ ...product, qty: 1 });
  }

  renderCart();
  showToast(${product.name} added to cart.);
}

function changeQuantity(id, amount) {
  const item = cart.find(product => product.id === id);
  if (!item) return;

  const newQty = item.qty + amount;

  if (newQty > MAX_QTY) {
    showToast(Maximum quantity is ${MAX_QTY}., true);
    return;
  }

  if (newQty <= 0) {
    removeFromCart(id);
    return;
  }

  item.qty = newQty;
  renderCart();
}

function removeFromCart(id) {
  cart = cart.filter(item => item.id !== id);
  renderCart();
}

function renderCart() {
  const cartBox = $("#cartBox");
  if (!cartBox) return;

  if (!cart.length) {
    cartBox.innerHTML = "<p>Your cart is empty.</p>";
    return;
  }

  cartBox.innerHTML = `
    ${cart.map(item => `
      <div class="cart-line">
        ${imageHTML(item)}
        <div class="info">
          <strong>${escapeHTML(item.name)}</strong>
          <p>${peso(item.price)} each</p>
        </div>

        <div class="qty">
          <button type="button"
            onclick="changeQuantity('${item.id}',-1)">−</button>
          <span>${item.qty}</span>
          <button type="button"
            onclick="changeQuantity('${item.id}',1)">+</button>
        </div>

        <button type="button" class="btn btn-sm btn-danger"
          onclick="removeFromCart('${item.id}')">Remove</button>
      </div>
    `).join("")}

    <div class="totals">
      <span>Subtotal</span>
      <strong>${peso(getSubtotal())}</strong>

      <span>Delivery fee</span>
      <strong>${peso(getOrderType() === "Delivery" ? DELIVERY_FEE : 0)}</strong>

      <span class="grand">Total</span>
      <strong class="grand">${peso(getTotal())}</strong>
    </div>
  `;
}

/* =================================
   ORDER FORM
================================= */

function setError(id, message) {
  const error = $(#err-${id});
  if (error) error.textContent = message;

  const field = id === "name" ? $("#custName")
    : id === "phone" ? $("#custPhone")
    : id === "address" ? $("#custAddress")
    : null;

  if (field) field.classList.toggle("invalid", Boolean(message));
}

function normalizePhone(value) {
  return value.replace(/[\s-]/g, "");
}

function validateOrder() {
  let valid = true;

  const name = $("#custName").value.trim();
  const phone = normalizePhone($("#custPhone").value.trim());
  const type = getOrderType();
  const address = $("#custAddress").value.trim();

  setError("name", "");
  setError("phone", "");
  setError("address", "");

  if (name.length < 2) {
    setError("name", "Please enter your full name.");
    valid = false;
  }

  if (!/^(09\d{9}|\+639\d{9})$/.test(phone)) {
    setError("phone", "Enter a valid PH mobile number.");
    valid = false;
  }

  if (type === "Delivery" && address.length < 5) {
    setError("address", "Please enter your delivery address.");
    valid = false;
  }

  if (!cart.length) {
    showToast("Please add items to your cart first.", true);
    valid = false;
  }

  return valid;
}

function placeOrder(event) {
  event.preventDefault();

  if (!validateOrder()) return;

  const order = {
    id: generateReference(),
    name: $("#custName").value.trim(),
    phone: normalizePhone($("#custPhone").value.trim()),
    type: getOrderType(),
    address: $("#custAddress").value.trim(),
    payment: $("#custPayment").value,
    notes: $("#custNotes").value.trim(),
    items: cart.map(item => ({ ...item })),
    subtotal: getSubtotal(),
    deliveryFee: getOrderType() === "Delivery" ? DELIVERY_FEE : 0,
    total: getTotal(),
    status: "Pending",
    date: new Date().toISOString()
  };

  orders.unshift(order);
  saveOrders();

  showConfirmation(order);

  cart = [];
  $("#orderForm").reset();
  $("#addressField").hidden = true;

  renderCart();
  renderRecords();
  updateOrderCount();

  $("#confirmation").hidden = false;
  $("#confirmation").scrollIntoView({ behavior: "smooth" });
}

function showConfirmation(order) {
  const box = $("#confirmBox");
  if (!box) return;

  box.innerHTML = `
    <h3>Thank you, ${escapeHTML(order.name)}!</h3>
    <p>Your order has been successfully placed.</p>
    <p><strong>Reference:</strong> ${escapeHTML(order.id)}</p>
    <p><strong>Status:</strong> <span class="status">Pending</span></p>
    <p><strong>Order type:</strong> ${escapeHTML(order.type)}</p>
    <ul class="summary-list">
      ${order.items.map(item => `
        <li>${escapeHTML(item.name)} × ${item.qty} — ${peso(item.price * item.qty)}</li>
      `).join("")}
    </ul>
    <p>Subtotal: ${peso(order.subtotal)}</p>
    <p>Delivery: ${peso(order.deliveryFee)}</p>
    <h3>Total: ${peso(order.total)}</h3>
    <p>Payment: ${escapeHTML(order.payment)} (simulated)</p>
    <button class="btn btn-primary" type="button"
      onclick="location.hash='records'">View My Orders</button>
  `;
}

/* =================================
   MY ORDERS
================================= */

function updateOrderCount() {
  const count = $("#orderCount");
  if (count) count.textContent = orders.length;
}

function renderRecords() {
  const container = $("#recordsList");
  if (!container) return;

  const search = ($("#searchBox")?.value || "").trim().toLowerCase();
  const statusFilter = $("#statusFilter")?.value || "all";

  const filtered = orders.filter(order => {
    const matchesSearch =
      String(order.name || "").toLowerCase().includes(search) ||
      String(order.id || "").toLowerCase().includes(search);

    const matchesStatus =
      statusFilter === "all" || order.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  if (!filtered.length) {
    container.innerHTML =
      '<p class="empty">No orders found.</p>';
    return;
  }

  container.innerHTML = filtered.map(order => `
    <article class="card record">
      <h3>${escapeHTML(order.name)}</h3>
      <p><strong>Reference:</strong> ${escapeHTML(order.id)}</p>
      <p><strong>Date:</strong> ${new Date(order.date).toLocaleString()}</p>
      <p><strong>Phone:</strong> ${escapeHTML(order.phone)}</p>
      <p><strong>Order type:</strong> ${escapeHTML(order.type)}</p>
      ${order.type === "Delivery"
        ? <p><strong>Address:</strong> ${escapeHTML(order.address)}</p>
        : ""}
      <p><strong>Payment:</strong> ${escapeHTML(order.payment)}</p>

      <ul class="summary-list">
        ${(order.items || []).map(item => `
          <li>${escapeHTML(item.name)} × ${item.qty}</li>
        `).join("")}
      </ul>

      <p><strong>Total:</strong> ${peso(order.total)}</p>
      <p><strong>Status:</strong>
        <span class="status ${escapeHTML(order.status)}">
          ${escapeHTML(order.status)}
        </span>
      </p>

      ${!LOCKED.includes(order.status) ? `
        <label for="status-${escapeHTML(order.id)}">Update status</label>
        <select id="status-${escapeHTML(order.id)}"
          onchange="updateStatus('${escapeHTML(order.id)}',this.value)">
          ${STATUSES.map(status => `
            <option value="${status}"
              ${order.status === status ? "selected" : ""}>
              ${status}
            </option>
          `).join("")}
        </select>
      ` : ""}

      <div class="row">
        ${!LOCKED.includes(order.status) ? `
          <button class="btn btn-sm" type="button"
            onclick="editOrder('${escapeHTML(order.id)}')">Edit</button>
          <button class="btn btn-sm btn-danger" type="button"
            onclick="cancelOrder('${escapeHTML(order.id)}')">Cancel</button>
        ` : ""}

        <button class="btn btn-sm btn-danger" type="button"
          onclick="deleteOrder('${escapeHTML(order.id)}')">Delete</button>
      </div>
    </article>
  `).join("");
}

function updateStatus(id, newStatus) {
  const order = orders.find(item => item.id === id);
  if (!order || LOCKED.includes(order.status)) return;

  if (!STATUSES.includes(newStatus)) return;

  order.status = newStatus;
  saveOrders();
  renderRecords();
  showToast(Order status updated to ${newStatus}.);
}

function cancelOrder(id) {
  const order = orders.find(item => item.id === id);
  if (!order || LOCKED.includes(order.status)) return;

  if (!confirm("Are you sure you want to cancel this order?")) return;

  order.status = "Cancelled";
  saveOrders();
  renderRecords();
  showToast("Order cancelled.");
}

function deleteOrder(id) {
  if (!confirm("Permanently delete this order?")) return;

  orders = orders.filter(item => item.id !== id);
  saveOrders();
  renderRecords();
  updateOrderCount();
  showToast("Order deleted.");
}

/* =================================
   EDIT ORDER
================================= */

function editOrder(id) {
  const order = orders.find(item => item.id === id);
  if (!order || LOCKED.includes(order.status)) return;

  editingOrderId = id;

  $("#dlgItems").innerHTML = `
    <p><strong>Reference:</strong> ${escapeHTML(order.id)}</p>
    <p><strong>Items:</strong></p>
    <ul class="summary-list">
      ${order.items.map(item => `
        <li>${escapeHTML(item.name)} × ${item.qty}</li>
      `).join("")}
    </ul>
  `;

  $("#editName").value = order.name;
  $("#editPhone").value = order.phone;
  $("#editNotes").value = order.notes || "";

  setError("editName", "");
  setError("editPhone", "");

  const dialog = $("#detailsDialog");

  if (dialog && typeof dialog.showModal === "function") {
    dialog.showModal();
  } else {
    showToast("Your browser does not support the edit dialog.", true);
  }
}

function saveEditedOrder(event) {
  event.preventDefault();

  const order = orders.find(item => item.id === editingOrderId);
  if (!order || LOCKED.includes(order.status)) return;

  const name = $("#editName").value.trim();
  const phone = normalizePhone($("#editPhone").value.trim());

  setError("editName", "");
  setError("editPhone", "");

  let valid = true;

  if (name.length < 2) {
    setError("editName", "Please enter your full name.");
    valid = false;
  }

  if (!/^(09\d{9}|\+639\d{9})$/.test(phone)) {
    setError("editPhone", "Enter a valid PH mobile number.");
    valid = false;
  }

  if (!valid) return;

  order.name = name;
  order.phone = phone;
  order.notes = $("#editNotes").value.trim();

  saveOrders();
  renderRecords();

  $("#detailsDialog").close();
  editingOrderId = null;

  showToast("Order details updated.");
}

/* =================================
   SAMPLE ORDERS
================================= */

function loadSampleOrders() {
  if (orders.some(order => order.isSample)) {
    showToast("Sample orders have already been added.", true);
    return;
  }

  const samples = [
    {
      name: "Juan Dela Cruz",
      phone: "09123456789",
      type: "Pickup",
      address: "",
      payment: "Cash",
      notes: "Less sugar",
      products: ["d1", "b1"],
      status: "Pending"
    },
    {
      name: "Maria Santos",
      phone: "09987654321",
      type: "Delivery",
      address: "Malolos, Bulacan",
      payment: "GCash",
      notes: "",
      products: ["d2", "m1"],
      status: "Preparing"
    },
    {
      name: "Pedro Reyes",
      phone: "09112223334",
      type: "Pickup",
      address: "",
      payment: "Cash",
      notes: "",
      products: ["d3", "b2"],
      status: "Ready"
    }
  ];

  samples.forEach(sample => {
    const items = sample.products.map(id => {
      const product = MENU.find(item => item.id === id);
      return { ...product, qty: 1 };
    });

    const subtotal = items.reduce((sum, item) =>
      sum + item.price * item.qty, 0);

    const deliveryFee = sample.type === "Delivery" ? DELIVERY_FEE : 0;

    orders.push({
      id: generateReference(),
      name: sample.name,
      phone: sample.phone,
      type: sample.type,
      address: sample.address,
      payment: sample.payment,
      notes: sample.notes,
      items,
      subtotal,
      deliveryFee,
      total: subtotal + deliveryFee,
      status: sample.status,
      date: new Date().toISOString(),
      isSample: true
    });
  });

  saveOrders();
  renderRecords();
  updateOrderCount();
  showToast("Sample orders loaded.");
}

/* =================================
   EVENT LISTENERS
================================= */

function setupEvents() {
  $("#menuSearch")?.addEventListener("input", renderMenu);
  $("#menuFilter")?.addEventListener("change", renderMenu);

  $("#searchBox")?.addEventListener("input", renderRecords);
  $("#statusFilter")?.addEventListener("change", renderRecords);

  $("#orderForm")?.addEventListener("submit", placeOrder);
  $("#editForm")?.addEventListener("submit", saveEditedOrder);

  $("#loadSample")?.addEventListener("click", loadSampleOrders);

  document.querySelectorAll('input[name="type"]').forEach(radio => {
    radio.addEventListener("change", () => {
      const delivery = getOrderType() === "Delivery";
      $("#addressField").hidden = !delivery;

      if (!delivery) {
        $("#custAddress").value = "";
        setError("address", "");
      }

      renderCart();
    });
  });

  $("#dlgClose")?.addEventListener("click", () => {
    $("#detailsDialog").close();
    editingOrderId = null;
  });

  $("#detailsDialog")?.addEventListener("click", event => {
    if (event.target === $("#detailsDialog")) {
      $("#detailsDialog").close();
      editingOrderId = null;
    }
  });
}

/* =================================
   INITIALIZE SYSTEM
================================= */

function init() {
  setupEvents();
  renderMenu();
  renderCart();
  renderRecords();
  updateOrderCount();
}

init();
photo-1461023058943-07fcbe16d735
