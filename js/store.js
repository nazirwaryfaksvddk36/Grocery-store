// Shared store helpers (localStorage + basic utilities)
(function () {
  const KEYS = {
    products: "gs_products",
    cart: "gs_cart",
    orders: "gs_orders",
    session: "gs_admin_session"
  };

  function load(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return fallback;
      const data = JSON.parse(raw);
      return data ?? fallback;
    } catch {
      return fallback;
    }
  }

  function save(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
  }

  function makeId(prefix) {
    return (prefix || "id") + "_" + Math.random().toString(16).slice(2) + "_" + Date.now().toString(16);
  }

  function money(n) {
    return Number(n).toFixed(2);
  }

  function escapeHtml(s) {
    return String(s)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");
  }

  function showMessage(el, text, type) {
    if (!el) return;
    el.hidden = false;
    el.className = "message " + (type === "err" ? "err" : "ok");
    el.textContent = text;
    window.clearTimeout(showMessage._t);
    showMessage._t = window.setTimeout(() => { el.hidden = true; }, 2200);
  }

  function getProducts() {
    let products = load(KEYS.products, []);
    if (!Array.isArray(products)) products = [];
    return products;
  }

  function setProducts(products) {
    save(KEYS.products, products);
  }

  function getCart() {
    let cart = load(KEYS.cart, []);
    if (!Array.isArray(cart)) cart = [];
    return cart;
  }

  function setCart(cart) {
    save(KEYS.cart, cart);
  }

  function getOrders() {
    let orders = load(KEYS.orders, []);
    if (!Array.isArray(orders)) orders = [];
    return orders;
  }

  function setOrders(orders) {
    save(KEYS.orders, orders);
  }

  function isAdmin() {
    return load(KEYS.session, false) === true;
  }

  function setAdminSession(v) {
    save(KEYS.session, v === true);
  }

  function getCartCount() {
    return getCart().reduce((sum, x) => sum + (Number(x.qty) || 0), 0);
  }

  function syncCartBadge() {
    const badge = document.getElementById("cartBadge");
    if (!badge) return;
    const count = getCartCount();
    badge.textContent = String(count);
    badge.hidden = count === 0;
  }

  function ensureSeedProducts() {
    const current = getProducts();
    if (current.length > 0) return;

    const sample = [
      { id: makeId("p"), name: "Rice", category: "Grains", price: 1.50, stock: 20 },
      { id: makeId("p"), name: "Milk", category: "Dairy", price: 0.90, stock: 10 },
      { id: makeId("p"), name: "Bananas", category: "Produce", price: 0.35, stock: 35 },
      { id: makeId("p"), name: "Water Bottle", category: "Beverages", price: 0.60, stock: 50 },
      { id: makeId("p"), name: "Dish Soap", category: "Household", price: 1.20, stock: 15 },
      { id: makeId("p"), name: "Chips", category: "Snacks", price: 0.75, stock: 25 }
    ];
    setProducts(sample);
  }

  window.GS = {
    KEYS,
    load, save,
    makeId, money, escapeHtml,
    showMessage,
    getProducts, setProducts,
    getCart, setCart,
    getOrders, setOrders,
    isAdmin, setAdminSession,
    getCartCount, syncCartBadge,
    ensureSeedProducts
  };
})();
