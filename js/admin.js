// Admin dashboard logic (guard + tabs + products CRUD + orders view)
(function () {
  const $ = (id) => document.getElementById(id);

  if (!GS.isAdmin()) {
    window.location.href = "login.html";
    return;
  }

  GS.ensureSeedProducts();
  GS.syncCartBadge();

  const messageBox = $("message");
  const logoutBtn = $("logoutBtn");

  const tabs = Array.from(document.querySelectorAll(".tab"));
  const panelProducts = $("tab-products");
  const panelOrders = $("tab-orders");

  tabs.forEach(btn => {
    btn.addEventListener("click", () => {
      tabs.forEach(x => x.classList.remove("active"));
      btn.classList.add("active");

      const tab = btn.getAttribute("data-tab");
      panelProducts.hidden = tab !== "products";
      panelOrders.hidden = tab !== "orders";

      if (tab === "products") renderProducts();
      if (tab === "orders") renderOrders();
    });
  });

  logoutBtn.addEventListener("click", () => {
    GS.setAdminSession(false);
    window.location.href = "login.html";
  });

  const productForm = $("productForm");
  const formTitle = $("formTitle");
  const idInput = $("productId");
  const nameInput = $("name");
  const categoryInput = $("category");
  const priceInput = $("price");
  const stockInput = $("stock");

  const cancelBtn = $("cancelBtn");
  const saveBtn = $("saveBtn");
  const seedBtn = $("seedBtn");
  const clearBtn = $("clearBtn");

  const countPill = $("countPill");
  const productsTbody = $("productsTbody");
  const emptyProducts = $("emptyProducts");

  let editingId = null;

  const SAMPLE_PRODUCTS = [
    { id: GS.makeId("p"), name: "Rice", category: "Grains", price: 1.50, stock: 20 },
    { id: GS.makeId("p"), name: "Milk", category: "Dairy", price: 0.90, stock: 10 },
    { id: GS.makeId("p"), name: "Bananas", category: "Produce", price: 0.35, stock: 35 },
    { id: GS.makeId("p"), name: "Water Bottle", category: "Beverages", price: 0.60, stock: 50 },
    { id: GS.makeId("p"), name: "Dish Soap", category: "Household", price: 1.20, stock: 15 },
  ];

  function readProductForm() {
    return {
      name: (nameInput.value || "").trim(),
      category: categoryInput.value,
      price: Number(priceInput.value),
      stock: Number(stockInput.value)
    };
  }

  function validateProduct(p) {
    if (p.name.length < 2 || p.name.length > 40) return { ok:false, message:"Name must be 2–40 characters." };
    if (!p.category) return { ok:false, message:"Please select a category." };
    if (!Number.isFinite(p.price) || p.price < 0) return { ok:false, message:"Price must be 0 or more." };
    if (!/^(\d+)(\.\d{1,2})?$/.test(String(priceInput.value).trim())) return { ok:false, message:"Price can have at most 2 decimals." };
    if (!Number.isFinite(p.stock) || p.stock < 0 || !Number.isInteger(p.stock)) return { ok:false, message:"Stock must be a whole number 0 or more." };
    return { ok:true };
  }

  productForm.addEventListener("submit", (e) => {
    e.preventDefault();

    const payload = readProductForm();
    const v = validateProduct(payload);
    if (!v.ok) return GS.showMessage(messageBox, v.message, "err");

    let products = GS.getProducts();

    const nameTaken = products.some(p => p.name.toLowerCase() === payload.name.toLowerCase() && p.id !== editingId);
    if (nameTaken) return GS.showMessage(messageBox, "That product name already exists.", "err");

    if (editingId) {
      const idx = products.findIndex(p => p.id === editingId);
      if (idx !== -1) products[idx] = { ...products[idx], ...payload };
      GS.setProducts(products);
      GS.showMessage(messageBox, "Product updated.", "ok");
      exitEdit();
    } else {
      products.unshift({ id: GS.makeId("p"), ...payload });
      GS.setProducts(products);
      GS.showMessage(messageBox, "Product added.", "ok");
      productForm.reset();
      nameInput.focus();
    }

    renderProducts();
  });

  cancelBtn.addEventListener("click", () => {
    exitEdit();
    GS.showMessage(messageBox, "Edit cancelled.", "ok");
  });

  seedBtn.addEventListener("click", () => {
    const products = GS.getProducts();
    if (products.length > 0 && !confirm("Replace current products with sample data?")) return;
    GS.setProducts(SAMPLE_PRODUCTS.map(p => ({...p, id: GS.makeId("p")})));
    exitEdit(true);
    renderProducts();
    GS.showMessage(messageBox, "Loaded sample products.", "ok");
  });

  clearBtn.addEventListener("click", () => {
    const products = GS.getProducts();
    if (products.length === 0) return GS.showMessage(messageBox, "Nothing to clear.", "ok");
    if (!confirm("Clear ALL products? This cannot be undone.")) return;

    GS.setProducts([]);
    GS.setCart([]);
    GS.syncCartBadge();

    exitEdit(true);
    renderProducts();
    GS.showMessage(messageBox, "All products cleared.", "ok");
  });

  productsTbody.addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-action]");
    if (!btn) return;
    const id = btn.getAttribute("data-id");
    const action = btn.getAttribute("data-action");
    if (action === "edit") startEdit(id);
    if (action === "delete") deleteProduct(id);
  });

  function startEdit(id) {
    const p = GS.getProducts().find(x => x.id === id);
    if (!p) return;

    editingId = id;
    idInput.value = id;
    nameInput.value = p.name;
    categoryInput.value = p.category;
    priceInput.value = p.price;
    stockInput.value = p.stock;

    formTitle.textContent = "Edit Product";
    saveBtn.textContent = "Update";
    cancelBtn.hidden = false;

    nameInput.focus();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function exitEdit(silent) {
    editingId = null;
    idInput.value = "";
    productForm.reset();
    formTitle.textContent = "Add Product";
    saveBtn.textContent = "Save";
    cancelBtn.hidden = true;
    if (!silent) nameInput.focus();
  }

  function deleteProduct(id) {
    const products = GS.getProducts();
    const p = products.find(x => x.id === id);
    if (!p) return;
    if (!confirm(`Delete "${p.name}"?`)) return;

    GS.setProducts(products.filter(x => x.id !== id));
    GS.setCart(GS.getCart().filter(x => x.productId !== id));
    GS.syncCartBadge();

    if (editingId === id) exitEdit(true);

    renderProducts();
    GS.showMessage(messageBox, "Product deleted.", "ok");
  }

  function renderProducts() {
    const products = GS.getProducts();
    countPill.textContent = `${products.length} product${products.length === 1 ? "" : "s"}`;
    productsTbody.innerHTML = "";
    emptyProducts.hidden = products.length !== 0;
    if (products.length === 0) return;

    for (const p of products) {
      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td>${GS.escapeHtml(p.name)}</td>
        <td>${GS.escapeHtml(p.category)}</td>
        <td class="num">$${GS.money(p.price)}</td>
        <td class="num">${p.stock}</td>
        <td class="actions-col">
          <div class="cell-actions">
            <button class="btn small edit" type="button" data-action="edit" data-id="${p.id}">Edit</button>
            <button class="btn small del" type="button" data-action="delete" data-id="${p.id}">Delete</button>
          </div>
        </td>
      `;
      productsTbody.appendChild(tr);
    }
  }

  const ordersTbody = $("ordersTbody");
  const emptyOrders = $("emptyOrders");
  const orderSearch = $("orderSearch");
  const orderSort = $("orderSort");

  const orderDetails = $("orderDetails");
  const closeDetailsBtn = $("closeDetailsBtn");

  const dOrderId = $("dOrderId");
  const dDate = $("dDate");
  const dName = $("dName");
  const dPhone = $("dPhone");
  const dPay = $("dPay");
  const dTotal = $("dTotal");
  const detailsTbody = $("detailsTbody");

  closeDetailsBtn.addEventListener("click", () => { orderDetails.hidden = true; });
  orderSearch.addEventListener("input", renderOrders);
  orderSort.addEventListener("change", renderOrders);

  ordersTbody.addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-action='view']");
    if (!btn) return;
    const id = btn.getAttribute("data-id");
    const order = GS.getOrders().find(o => o.id === id);
    if (order) showOrderDetails(order);
  });

  function showOrderDetails(order) {
    orderDetails.hidden = false;
    dOrderId.textContent = order.id;
    dDate.textContent = new Date(order.createdAt).toLocaleString();
    dName.textContent = order.customerName;
    dPhone.textContent = order.phone;
    dPay.textContent = order.paymentMethod;
    dTotal.textContent = "$" + GS.money(order.total);

    detailsTbody.innerHTML = "";
    for (const it of (order.items || [])) {
      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td>${GS.escapeHtml(it.name)}</td>
        <td class="num">$${GS.money(it.price)}</td>
        <td class="num">${it.qty}</td>
        <td class="num">$${GS.money(it.lineTotal)}</td>
      `;
      detailsTbody.appendChild(tr);
    }

    window.scrollTo({ top: document.body.scrollHeight, behavior: "smooth" });
  }

  function renderOrders() {
    const q = (orderSearch.value || "").trim().toLowerCase();
    let orders = GS.getOrders();

    if (q) {
      orders = orders.filter(o =>
        String(o.id).toLowerCase().includes(q) ||
        String(o.phone).toLowerCase().includes(q)
      );
    }

    const [key, dir] = (orderSort.value || "date-desc").split("-");
    orders = [...orders].sort((a,b)=>{
      if (key === "date") {
        const av = new Date(a.createdAt).getTime();
        const bv = new Date(b.createdAt).getTime();
        return dir === "asc" ? av - bv : bv - av;
      }
      if (key === "total") {
        const av = Number(a.total) || 0;
        const bv = Number(b.total) || 0;
        return dir === "asc" ? av - bv : bv - av;
      }
      return 0;
    });

    ordersTbody.innerHTML = "";
    emptyOrders.hidden = orders.length !== 0;
    if (orders.length === 0) return;

    for (const o of orders) {
      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td>${new Date(o.createdAt).toLocaleString()}</td>
        <td><code>${GS.escapeHtml(o.id)}</code></td>
        <td>${GS.escapeHtml(o.customerName)}</td>
        <td>${GS.escapeHtml(o.phone)}</td>
        <td class="num">$${GS.money(o.total)}</td>
        <td class="actions-col">
          <div class="cell-actions">
            <button class="btn small more" type="button" data-action="view" data-id="${o.id}">View</button>
          </div>
        </td>
      `;
      ordersTbody.appendChild(tr);
    }
  }

  renderProducts();
  renderOrders();
})();
