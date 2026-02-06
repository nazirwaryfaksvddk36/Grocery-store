// Checkout page logic
(function () {
  const $ = (id) => document.getElementById(id);

  GS.ensureSeedProducts();
  GS.syncCartBadge();

  const messageBox = $("message");

  const form = $("checkoutForm");
  const fullName = $("fullName");
  const phone = $("phone");
  const paymentMethod = $("paymentMethod");
  const notes = $("notes");

  const subtotalEl = $("subtotal");
  const taxEl = $("tax");
  const totalEl = $("total");

  const receiptCard = $("receiptCard");
  const receiptTbody = $("receiptTbody");

  const rOrderId = $("rOrderId");
  const rDate = $("rDate");
  const rName = $("rName");
  const rPhone = $("rPhone");
  const rPay = $("rPay");
  const rTotal = $("rTotal");

  const TAX_RATE = 0.05;

  function money(n){ return "$" + GS.money(n); }

  function buildLines() {
    const products = GS.getProducts();
    const cart = GS.getCart();
    const map = new Map(products.map(p => [p.id, p]));

    const lines = [];
    for (const item of cart) {
      const p = map.get(item.productId);
      if (!p) continue;

      const qty = Math.max(1, Number(item.qty) || 1);
      if (qty > Number(p.stock)) {
        return { ok:false, message:`Not enough stock for ${p.name}. Please update your cart.` };
      }
      const price = Number(p.price);
      lines.push({ productId: p.id, name: p.name, price, qty, lineTotal: price * qty });
    }
    return { ok:true, lines };
  }

  function totals(lines) {
    const subtotal = lines.reduce((s,x)=>s+x.lineTotal, 0);
    const tax = subtotal * TAX_RATE;
    return { subtotal, tax, total: subtotal + tax };
  }

  function syncTotals() {
    const r = buildLines();
    if (!r.ok) {
      subtotalEl.textContent = "$0.00";
      taxEl.textContent = "$0.00";
      totalEl.textContent = "$0.00";
      GS.showMessage(messageBox, r.message, "err");
      return null;
    }
    const t = totals(r.lines);
    subtotalEl.textContent = money(t.subtotal);
    taxEl.textContent = money(t.tax);
    totalEl.textContent = money(t.total);
    return { lines: r.lines, totals: t };
  }

  function validateForm() {
    const name = (fullName.value || "").trim();
    const ph = (phone.value || "").trim();
    if (name.length < 2) return { ok:false, message:"Full name is required." };
    if (ph.length < 6) return { ok:false, message:"Phone number looks too short." };
    if (!/^[+\d][\d\s-]{5,}$/.test(ph)) return { ok:false, message:"Phone number format is invalid." };
    if (!paymentMethod.value) return { ok:false, message:"Please select a payment method." };
    return { ok:true, name, ph, pay: paymentMethod.value, notes: (notes.value||"").trim() };
  }

  function placeOrder() {
    if (GS.getCart().length === 0) {
      GS.showMessage(messageBox, "Your cart is empty. Go back and add items.", "err");
      return;
    }

    const cartData = syncTotals();
    if (!cartData) return;

    const v = validateForm();
    if (!v.ok) return GS.showMessage(messageBox, v.message, "err");

    // Reduce stock
    const products = GS.getProducts().map(p => ({...p}));
    const pMap = new Map(products.map(p => [p.id, p]));
    for (const line of cartData.lines) {
      const p = pMap.get(line.productId);
      if (p) p.stock = Math.max(0, Number(p.stock) - Number(line.qty));
    }
    GS.setProducts(products);

    const order = {
      id: GS.makeId("ord"),
      createdAt: new Date().toISOString(),
      customerName: v.name,
      phone: v.ph,
      paymentMethod: v.pay,
      notes: v.notes,
      items: cartData.lines.map(x => ({...x})),
      total: cartData.totals.total
    };

    const orders = GS.getOrders();
    orders.unshift(order);
    GS.setOrders(orders);

    GS.setCart([]);
    GS.syncCartBadge();

    showReceipt(order);
    GS.showMessage(messageBox, "Order placed successfully!", "ok");
  }

  function showReceipt(order) {
    form.hidden = true;
    receiptCard.hidden = false;

    rOrderId.textContent = order.id;
    rDate.textContent = new Date(order.createdAt).toLocaleString();
    rName.textContent = order.customerName;
    rPhone.textContent = order.phone;
    rPay.textContent = order.paymentMethod;
    rTotal.textContent = money(order.total);

    receiptTbody.innerHTML = "";
    for (const it of order.items) {
      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td>${GS.escapeHtml(it.name)}</td>
        <td class="num">${money(it.price)}</td>
        <td class="num">${it.qty}</td>
        <td class="num">${money(it.lineTotal)}</td>
      `;
      receiptTbody.appendChild(tr);
    }
  }

  const init = syncTotals();
  if (!init || init.lines.length === 0) {
    GS.showMessage(messageBox, "Your cart is empty. Go back to shop and add items.", "err");
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    placeOrder();
  });
})();
