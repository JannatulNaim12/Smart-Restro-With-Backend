/* =============================================
   SMART RESTO v3.0 - Main Script
   This version uses the backend API instead of local arrays.
   ============================================= */

const STATUS_FLOW = ["Pending", "Preparing", "Ready", "Served"];
const STATUS_COLORS = {
  Pending: "#4a9eff",
  Preparing: "#f0a500",
  Ready: "#2ecc71",
  Served: "#666"
};

const TAX_RATE = 0.1;
const TABLE_COUNT = 20;

// ===== STATE =====
let currentUser = null;
let editingId = null;
let orders = [];
let menuData = {};

// ===== DOM READY =====
document.addEventListener("DOMContentLoaded", () => {
  setupLogin();
  setupApp();
  updateClock();
  setInterval(updateClock, 1000);
});

// ===========================
// API HELPERS
// ===========================
async function apiRequest(url, options = {}) {
  let response;

  try {
    response = await fetch(url, {
      headers: {
        "Content-Type": "application/json"
      },
      ...options
    });
  } catch (error) {
    throw new Error("Cannot reach the backend server. Start the backend and open http://localhost:3000.");
  }

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.message || "Something went wrong while calling the API");
  }

  return data;
}

async function loadOrders() {
  const data = await apiRequest("/api/orders");
  orders = data.map(normalizeOrder);
}

async function loadMenu() {
  const data = await apiRequest("/api/menu");
  menuData = groupMenuByCategory(data);
}

function groupMenuByCategory(menuItems) {
  const grouped = {};

  menuItems.forEach((item) => {
    if (!grouped[item.category]) {
      grouped[item.category] = [];
    }

    grouped[item.category].push({
      id: item.id,
      name: item.name,
      price: Number(item.price)
    });
  });

  return grouped;
}

function normalizeOrder(order) {
  return {
    id: Number(order.id),
    table: String(order.table),
    item: order.item,
    qty: Number(order.qty),
    price: Number(order.price),
    notes: order.notes || "",
    status: order.status,
    time: new Date(order.time)
  };
}

function toMysqlDateTime(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");
  const seconds = String(date.getSeconds()).padStart(2, "0");

  return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
}

// ===========================
// LOGIN
// ===========================
function setupLogin() {
  document.getElementById("loginForm").addEventListener("submit", handleLogin);

  document.getElementById("togglePass").addEventListener("click", () => {
    const input = document.getElementById("loginPass");
    const icon = document.getElementById("togglePass");

    if (input.type === "password") {
      input.type = "text";
      icon.classList.replace("fa-eye", "fa-eye-slash");
    } else {
      input.type = "password";
      icon.classList.replace("fa-eye-slash", "fa-eye");
    }
  });
}

function setLoginError(message) {
  const errorBox = document.getElementById("loginError");
  errorBox.innerHTML = `<i class="fas fa-exclamation-circle"></i> ${message}`;
  errorBox.classList.remove("hidden");
}

async function handleLogin(e) {
  e.preventDefault();

  const username = document.getElementById("loginUser").value.trim();
  const password = document.getElementById("loginPass").value;

  try {
    const user = await apiRequest("/api/users/login", {
      method: "POST",
      body: JSON.stringify({ username, password })
    });

    currentUser = user;
    document.getElementById("loginError").classList.add("hidden");
    document.getElementById("loginPage").classList.add("hidden");
    document.getElementById("mainApp").classList.remove("hidden");

    // Fill the user area in the sidebar and topbar.
    const initials = user.name
      .split(" ")
      .map((namePart) => namePart[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);

    document.getElementById("userAvatar").textContent = initials;
    document.getElementById("userName").textContent = user.name;
    document.getElementById("userRole").textContent = user.role;
    document.getElementById("topbarRole").textContent = user.role;

    await initApp();
  } catch (error) {
    const message = await getFriendlyLoginError(error);
    setLoginError(message);
    document.getElementById("loginPass").value = "";
    document.getElementById("loginPass").focus();
  }
}

async function getFriendlyLoginError(error) {
  if (error.message === "Invalid username or password") {
    return "Wrong username or password. Try admin / admin123 or waiter / 1234.";
  }

  if (error.message.includes("Cannot reach the backend server")) {
    return error.message;
  }

  try {
    const health = await apiRequest("/api/health");

    if (!health.databaseReady) {
      return health.databaseError || "Backend is running, but MySQL is not connected.";
    }
  } catch (healthError) {
    return "Backend is not responding. Start the backend with npm start in the backend folder.";
  }

  return error.message || "Login failed. Check the backend terminal for details.";
}

function logout() {
  if (!confirm("Are you sure you want to sign out?")) return;

  currentUser = null;
  editingId = null;
  document.getElementById("mainApp").classList.add("hidden");
  document.getElementById("loginPage").classList.remove("hidden");
  document.getElementById("loginForm").reset();
  document.getElementById("loginUser").focus();
}

// ===========================
// APP SETUP
// ===========================
function setupApp() {
  document.querySelectorAll(".nav-item").forEach((item) => {
    item.addEventListener("click", (e) => {
      e.preventDefault();
      navigateTo(item.dataset.section);
      document.getElementById("sidebar").classList.remove("open");
    });
  });

  document.getElementById("logoutBtn").addEventListener("click", logout);

  document.getElementById("menuToggle").addEventListener("click", () => {
    document.getElementById("sidebar").classList.toggle("open");
  });

  document.getElementById("modalBackdrop").addEventListener("click", () => {
    document.getElementById("billModal").classList.add("hidden");
  });

  document.getElementById("orderForm").addEventListener("submit", handleOrderSubmit);
  document.getElementById("menuCategory").addEventListener("change", onCategoryChange);
  document.getElementById("orderItem").addEventListener("change", updatePricePreview);
  document.getElementById("orderQty").addEventListener("input", updatePricePreview);
  document.getElementById("cancelEdit").addEventListener("click", resetForm);

  document.getElementById("filterStatus").addEventListener("change", renderOrders);
  document.getElementById("filterTable").addEventListener("input", renderOrders);

  document.getElementById("closeBill").addEventListener("click", () => {
    document.getElementById("billModal").classList.add("hidden");
  });

  document.getElementById("closeBill2").addEventListener("click", () => {
    document.getElementById("billModal").classList.add("hidden");
  });
}

async function initApp() {
  try {
    await Promise.all([loadMenu(), loadOrders()]);
    populateCategoryDropdown();
    renderMenu();
    navigateTo("dashboard");
  } catch (error) {
    showToast(`Could not load app data: ${error.message}`);
  }
}

// ===========================
// NAVIGATION
// ===========================
function navigateTo(section) {
  document.querySelectorAll(".nav-item").forEach((navItem) => navItem.classList.remove("active"));
  const navEl = document.querySelector(`[data-section="${section}"]`);
  if (navEl) navEl.classList.add("active");

  document.querySelectorAll(".section").forEach((sectionEl) => sectionEl.classList.add("hidden"));
  const currentSection = document.getElementById(`section-${section}`);
  if (currentSection) currentSection.classList.remove("hidden");

  const titles = {
    dashboard: "Dashboard",
    orders: "Live Orders",
    "new-order": "New Order",
    tables: "Tables Overview",
    menu: "Full Menu"
  };

  document.getElementById("topbarTitle").textContent = titles[section] || section;

  if (section === "dashboard") renderDashboard();
  if (section === "orders") renderOrders();
  if (section === "tables") renderTables();
  if (section === "menu") renderMenu();

  updateNavBadge();
}

function updateNavBadge() {
  const active = orders.filter((order) => order.status === "Pending" || order.status === "Preparing").length;
  const badge = document.getElementById("navBadge");
  badge.textContent = active;
  badge.style.display = active > 0 ? "inline-block" : "none";
}

// ===========================
// DASHBOARD
// ===========================
function renderDashboard() {
  const total = orders.length;
  const pending = orders.filter((order) => order.status === "Pending").length;
  const preparing = orders.filter((order) => order.status === "Preparing").length;
  const done = orders.filter((order) => order.status === "Ready" || order.status === "Served").length;
  const revenue = orders.reduce((sum, order) => sum + order.price * order.qty, 0);

  const occupiedTables = new Set(
    orders.filter((order) => order.status !== "Served").map((order) => order.table)
  ).size;

  document.getElementById("statTotal").textContent = total;
  document.getElementById("statPending").textContent = pending;
  document.getElementById("statPreparing").textContent = preparing;
  document.getElementById("statDone").textContent = done;
  document.getElementById("statRevenue").textContent = `$${revenue.toFixed(2)}`;
  document.getElementById("statTables").textContent = `${occupiedTables} / ${TABLE_COUNT}`;

  const activity = document.getElementById("recentActivity");
  const recent = [...orders].sort((a, b) => b.time - a.time).slice(0, 10);

  if (!recent.length) {
    activity.innerHTML = `<div class="activity-item"><span style="color:var(--muted)">No activity yet.</span></div>`;
    return;
  }

  activity.innerHTML = recent
    .map(
      (order) => `
        <div class="activity-item">
            <div class="act-dot" style="background:${STATUS_COLORS[order.status]}"></div>
            <div class="act-text">
                Table <strong>${order.table}</strong> - ${order.item} x${order.qty}
                ${order.notes ? `<span style="color:var(--muted);font-size:0.78rem"> - ${order.notes}</span>` : ""}
            </div>
            <span class="badge ${order.status.toLowerCase()}">${order.status}</span>
            <div class="act-time">${timeAgo(order.time)}</div>
        </div>
    `
    )
    .join("");
}

// ===========================
// ORDERS TABLE
// ===========================
function renderOrders() {
  const statusFilter = document.getElementById("filterStatus").value;
  const tableFilter = document.getElementById("filterTable").value.trim().toLowerCase();

  let filtered = [...orders];

  if (statusFilter) {
    filtered = filtered.filter((order) => order.status === statusFilter);
  }

  if (tableFilter) {
    filtered = filtered.filter((order) => order.table.toLowerCase().includes(tableFilter));
  }

  filtered.sort((a, b) => {
    const getStatusIndex = (status) => STATUS_FLOW.indexOf(status);

    if (getStatusIndex(a.status) !== getStatusIndex(b.status)) {
      return getStatusIndex(a.status) - getStatusIndex(b.status);
    }

    return b.time - a.time;
  });

  const body = document.getElementById("ordersBody");

  if (!filtered.length) {
    body.innerHTML = `
      <tr>
        <td colspan="9" style="text-align:center;padding:48px;color:var(--muted)">
          <i class="fas fa-receipt" style="font-size:2rem;display:block;margin-bottom:10px;opacity:0.3"></i>
          No orders found
        </td>
      </tr>
    `;
    return;
  }

  body.innerHTML = filtered
    .map((order) => {
      const total = (order.price * order.qty).toFixed(2);
      const nextIdx = STATUS_FLOW.indexOf(order.status) + 1;
      const nextStatus = STATUS_FLOW[nextIdx];

      return `
        <tr>
          <td class="order-id">#${order.id}</td>
          <td class="table-num">T-${order.table.padStart(2, "0")}</td>
          <td class="item-name">${order.item}</td>
          <td>${order.qty}</td>
          <td class="order-notes" title="${order.notes || ""}">${order.notes || "-"}</td>
          <td class="order-total">$${total}</td>
          <td><span class="badge ${order.status.toLowerCase()}">${order.status}</span></td>
          <td class="order-time">${timeAgo(order.time)}</td>
          <td>
            <div class="action-btns">
              ${
                nextStatus
                  ? `
                <button class="btn-icon advance" onclick="advanceStatus(${order.id})" title="Mark as ${nextStatus}">
                  <i class="fas fa-arrow-right"></i> ${nextStatus}
                </button>`
                  : ""
              }
              <button class="btn-icon edit-btn" onclick="startEdit(${order.id})" title="Edit">
                <i class="fas fa-pen"></i>
              </button>
              <button class="btn-icon del-btn" onclick="deleteOrder(${order.id})" title="Delete">
                <i class="fas fa-trash"></i>
              </button>
            </div>
          </td>
        </tr>
      `;
    })
    .join("");

  updateNavBadge();
}

async function advanceStatus(id) {
  const order = orders.find((currentOrder) => currentOrder.id === id);
  if (!order) return;

  const idx = STATUS_FLOW.indexOf(order.status);
  if (idx >= STATUS_FLOW.length - 1) return;

  const nextStatus = STATUS_FLOW[idx + 1];

  try {
    await apiRequest(`/api/orders/${id}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status: nextStatus })
    });

    await loadOrders();
    renderOrders();
    renderDashboard();
    renderTables();
    showToast(`Order #${id} moved to ${nextStatus}`);
  } catch (error) {
    showToast(`Could not update status: ${error.message}`);
  }
}

async function deleteOrder(id) {
  if (!confirm("Remove this order permanently?")) return;

  try {
    await apiRequest(`/api/orders/${id}`, { method: "DELETE" });
    await loadOrders();
    renderOrders();
    renderDashboard();
    renderTables();
    showToast("Order removed");
  } catch (error) {
    showToast(`Could not delete order: ${error.message}`);
  }
}

// ===========================
// NEW ORDER FORM
// ===========================
function populateCategoryDropdown() {
  const categorySelect = document.getElementById("menuCategory");
  categorySelect.innerHTML = `<option value="">Select category...</option>`;

  Object.keys(menuData).forEach((category) => {
    const option = document.createElement("option");
    option.value = category;
    option.textContent = category;
    categorySelect.appendChild(option);
  });
}

function onCategoryChange() {
  const category = document.getElementById("menuCategory").value;
  const itemSelect = document.getElementById("orderItem");
  itemSelect.innerHTML = `<option value="">Select item...</option>`;

  if (category && menuData[category]) {
    menuData[category].forEach((item) => {
      const option = document.createElement("option");
      option.value = item.name;
      option.dataset.price = item.price;
      option.textContent = `${item.name} - $${item.price}`;
      itemSelect.appendChild(option);
    });
  }

  updatePricePreview();
}

function updatePricePreview() {
  const itemSelect = document.getElementById("orderItem");
  const selected = itemSelect.options[itemSelect.selectedIndex];
  const qty = parseInt(document.getElementById("orderQty").value, 10) || 1;
  const preview = document.getElementById("pricePreview");

  if (selected && selected.dataset.price) {
    const price = parseFloat(selected.dataset.price);
    const total = (price * qty).toFixed(2);
    preview.innerHTML = `<i class="fas fa-tag"></i> ${selected.value} x ${qty} = <strong style="color:var(--gold-lt)">$${total}</strong>`;
    preview.classList.add("active");
  } else {
    preview.innerHTML = `<i class="fas fa-tag"></i> Select an item to see price`;
    preview.classList.remove("active");
  }
}

async function handleOrderSubmit(e) {
  e.preventDefault();

  const table = document.getElementById("tableNumber").value.trim();
  const itemSelect = document.getElementById("orderItem");
  const selectedOption = itemSelect.options[itemSelect.selectedIndex];
  const item = itemSelect.value;
  const qty = parseInt(document.getElementById("orderQty").value, 10) || 1;
  const notes = document.getElementById("orderNotes").value.trim();
  const price = parseFloat(selectedOption?.dataset.price) || 0;

  if (!item) {
    showToast("Please select a menu item!");
    return;
  }

  if (!table || parseInt(table, 10) < 1 || parseInt(table, 10) > TABLE_COUNT) {
    showToast(`Table number must be between 1 and ${TABLE_COUNT}`);
    return;
  }

  try {
    if (editingId) {
      const existingOrder = orders.find((order) => order.id === editingId);
      if (!existingOrder) return;

      await apiRequest(`/api/orders/${editingId}`, {
        method: "PUT",
        body: JSON.stringify({
          table,
          item,
          qty,
          price,
          notes,
          status: existingOrder.status,
          time: toMysqlDateTime(existingOrder.time)
        })
      });

      showToast("Order updated successfully!");
      editingId = null;
    } else {
      await apiRequest("/api/orders", {
        method: "POST",
        body: JSON.stringify({
          table,
          item,
          qty,
          price,
          notes,
          status: "Pending",
          time: toMysqlDateTime(new Date())
        })
      });

      showToast("Order sent to kitchen!");
    }

    await loadOrders();
    resetForm();
    renderDashboard();
    renderOrders();
    renderTables();
  } catch (error) {
    showToast(`Could not save order: ${error.message}`);
  }
}

function startEdit(id) {
  const order = orders.find((currentOrder) => currentOrder.id === id);
  if (!order) return;

  editingId = id;

  let orderCategory = "";
  for (const [category, items] of Object.entries(menuData)) {
    if (items.find((item) => item.name === order.item)) {
      orderCategory = category;
      break;
    }
  }

  document.getElementById("tableNumber").value = order.table;
  document.getElementById("menuCategory").value = orderCategory;
  onCategoryChange();

  setTimeout(() => {
    const itemSelect = document.getElementById("orderItem");

    for (const option of itemSelect.options) {
      if (option.value === order.item) {
        option.selected = true;
        break;
      }
    }

    updatePricePreview();
  }, 50);

  document.getElementById("orderQty").value = order.qty;
  document.getElementById("orderNotes").value = order.notes;
  document.getElementById("submitBtn").innerHTML = `<i class="fas fa-save"></i> Update Order`;
  document.getElementById("formTitle").textContent = `Edit Order #${id}`;
  document.getElementById("cancelEdit").classList.remove("hidden");

  navigateTo("new-order");
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function resetForm() {
  editingId = null;
  document.getElementById("orderForm").reset();
  document.getElementById("orderItem").innerHTML = `<option value="">Select item...</option>`;
  document.getElementById("pricePreview").innerHTML = `<i class="fas fa-tag"></i> Select an item to see price`;
  document.getElementById("pricePreview").classList.remove("active");
  document.getElementById("submitBtn").innerHTML = `<i class="fas fa-paper-plane"></i> Send to Kitchen`;
  document.getElementById("formTitle").textContent = "New Order";
  document.getElementById("cancelEdit").classList.add("hidden");
}

// ===========================
// TABLES VIEW
// ===========================
function renderTables() {
  const grid = document.getElementById("tablesGrid");
  let html = "";

  for (let tableNumber = 1; tableNumber <= TABLE_COUNT; tableNumber += 1) {
    const tableOrders = orders.filter(
      (order) => parseInt(order.table, 10) === tableNumber && order.status !== "Served"
    );

    const occupied = tableOrders.length > 0;
    const totalAmount = tableOrders.reduce((sum, order) => sum + order.price * order.qty, 0);
    const orderCount = tableOrders.length;

    const statusSummary = occupied
      ? tableOrders
          .map(
            (order) =>
              `<span class="badge ${order.status.toLowerCase()}" style="font-size:0.6rem;padding:2px 7px">${order.status}</span>`
          )
          .slice(0, 3)
          .join(" ")
      : "";

    html += `
      <div class="table-card ${occupied ? "occupied" : ""}">
        <div class="tc-dot"></div>
        <div class="tc-number">${String(tableNumber).padStart(2, "0")}</div>
        <div class="tc-label">${occupied ? "Occupied" : "Free"}</div>
        <div class="tc-details">
          ${
            occupied
              ? `<div>${orderCount} order${orderCount > 1 ? "s" : ""} active</div>
                 <div>Bill: <strong>$${totalAmount.toFixed(2)}</strong></div>
                 <div style="margin-top:6px;display:flex;gap:3px;flex-wrap:wrap;justify-content:center">${statusSummary}</div>`
              : `<div style="color:var(--dim)">Available</div>`
          }
        </div>
        ${
          occupied
            ? `<button class="btn-bill" onclick="showBill(${tableNumber})"><i class="fas fa-file-invoice"></i> View Bill</button>`
            : ""
        }
      </div>
    `;
  }

  grid.innerHTML = html;
}

// ===========================
// BILL MODAL
// ===========================
function showBill(tableNum) {
  const tableOrders = orders.filter((order) => parseInt(order.table, 10) === tableNum);
  const modal = document.getElementById("billModal");
  const content = document.getElementById("billContent");

  if (!tableOrders.length) {
    showToast("No orders for this table");
    return;
  }

  const subtotal = tableOrders.reduce((sum, order) => sum + order.price * order.qty, 0);
  const tax = subtotal * TAX_RATE;
  const total = subtotal + tax;
  const now = new Date().toLocaleString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  });

  content.innerHTML = `
    <div class="bill-header">
      <div class="bill-table-num">Table ${tableNum}</div>
      <div class="bill-meta">${now} · SmartResto</div>
    </div>
    <div class="bill-items">
      ${tableOrders
        .map(
          (order) => `
        <div class="bill-item">
          <div class="bill-item-left">
            <div class="bill-item-name">${order.item}</div>
            ${order.notes ? `<div class="bill-item-note">${order.notes}</div>` : ""}
            <span class="badge ${order.status.toLowerCase()}" style="margin-top:4px">${order.status}</span>
          </div>
          <div class="bill-item-right">
            <div class="bill-item-qty">x${order.qty} @ $${order.price.toFixed(2)}</div>
            <div class="bill-item-price">$${(order.price * order.qty).toFixed(2)}</div>
          </div>
        </div>
      `
        )
        .join("")}
    </div>
    <hr class="bill-divider">
    <div class="bill-row"><span>Subtotal</span><span>$${subtotal.toFixed(2)}</span></div>
    <div class="bill-row"><span>Tax (10%)</span><span>$${tax.toFixed(2)}</span></div>
    <hr class="bill-divider">
    <div class="bill-row total"><span>TOTAL</span><span>$${total.toFixed(2)}</span></div>
    <div class="bill-footer">
      <i class="fas fa-heart" style="color:var(--gold);margin-right:6px"></i>
      Thank you for dining with us!
    </div>
  `;

  modal.classList.remove("hidden");
}

// ===========================
// MENU DISPLAY
// ===========================
function renderMenu() {
  const container = document.getElementById("menuDisplay");

  container.innerHTML = Object.entries(menuData)
    .map(
      ([category, items]) => `
      <div class="menu-category">
        <div class="menu-cat-title">${category}</div>
        <div class="menu-items-grid">
          ${items
            .map(
              (item) => `
            <div class="menu-item-card">
              <span class="menu-item-name">${item.name}</span>
              <span class="menu-item-price">$${item.price}</span>
            </div>
          `
            )
            .join("")}
        </div>
      </div>
    `
    )
    .join("");
}

// ===========================
// UTILITIES
// ===========================
function showToast(message) {
  const toast = document.getElementById("toast");
  toast.innerHTML = message;
  toast.classList.remove("hidden");
  clearTimeout(toast._timer);
  toast._timer = setTimeout(() => toast.classList.add("hidden"), 3200);
}

function updateClock() {
  const element = document.getElementById("clock");

  if (element) {
    element.textContent = new Date().toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit"
    });
  }
}

function timeAgo(date) {
  const safeDate = date instanceof Date ? date : new Date(date);
  const diff = Math.floor((Date.now() - safeDate.getTime()) / 1000);

  if (diff < 60) return `${diff}s ago`;
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  return `${Math.floor(diff / 3600)}h ago`;
}
