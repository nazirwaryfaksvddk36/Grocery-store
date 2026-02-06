// Cart page logic
(function () {
  const $ = (id) => document.getElementById(id);

  GS.ensureSeedProducts();
  GS.syncCartBadge();

  const tbody = $("cartTbody");
  const emptyState = $("emptyState");
  const messageBox = $("message");

  const subtotalEl = $("subtotal");
  const taxEl = $("tax");
  const totalEl = $("total");

  const clearBtn = $("clearCartBtn");
  const checkoutLink = $("checkoutLink");

  const TAX_RATE = 0.05;

  function money(n){ return "$" + GS.money(n); }

  function getCartLines() {
    const products = GS.getProducts();
    const cart = GS.getCart();
    const map = new Map(products.map(p => [p.id, p]));

    const lines = [];
    for (const item of cart) {
      const p = map.get(item.productId);
      if (!p) continue;
      const qty = Math.max(1, Number(item.qty) || 1);
      const lineTotal = qty * Number(p.price);
      lines.push({ productId: p.id, name: p.name, price: Number(p.price), qty, stock: Number(p.stock), lineTotal });
    }
    return lines;
  }

  function setQty(productId, newQty) {
    const p = GS.getProducts().find(x => x.id === productId);
    if (!p) return;

    if (!Number.isInteger(newQty) || newQty < 1) {
      GS.showMessage(messageBox, "Quantity must be at least 1.", "err");
      return;
    }
    if (newQty > p.stock) {
      GS.showMessage(messageBox, "Quantity cannot exceed stock.", "err");
      return;
    }

    const cart = GS.getCart();
    const item = cart.find(x => x.productId === productId);
    if (!item) return;
    item.qty = newQty;

    GS.setCart(cart);
    GS.syncCartBadge();
    render();
  }

  function removeItem(productId) {
    GS.setCart(GS.getCart().filter(x => x.productId !== productId));
    GS.syncCartBadge();
    render();
    GS.showMessage(messageBox, "Item removed.", "ok");
  }

  function clearCart() {
    const cart = GS.getCart();
    if (cart.length === 0) {
      GS.showMessage(messageBox, "Cart is already empty.", "ok");
      return;
    }
    if (!confirm("Clear your cart?")) return;
    GS.setCart([]);
    GS.syncCartBadge();
    render();
    GS.showMessage(messageBox, "Cart cleared.", "ok");
  }

  function render() {
    const lines = getCartLines();
    tbody.innerHTML = "";

    emptyState.hidden = lines.length !== 0;

    let subtotal = 0;
    for (const l of lines) subtotal += l.lineTotal;
    const tax = subtotal * TAX_RATE;
    const total = subtotal + tax;

    subtotalEl.textContent = money(subtotal);
    taxEl.textContent = money(tax);
    totalEl.textContent = money(total);

    if (lines.length === 0) return;

    for (const l of lines) {
      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td>${GS.escapeHtml(l.name)}</td>
        <td class="num">${money(l.price)}</td>
        <td class="num">
          <div class="cell-actions" style="justify-content:flex-end;">
            <button class="btn small" data-action="dec" data-id="${l.productId}">-</button>
            <span class="chip" style="min-width:46px;text-align:center;">${l.qty}</span>
            <button class="btn small" data-action="inc" data-id="${l.productId}">+</button>
          </div>
        </td>
        <td class="num">${money(l.lineTotal)}</td>
        <td class="actions-col">
          <div class="cell-actions">
            <button class="btn small del" data-action="remove" data-id="${l.productId}">Remove</button>
          </div>
        </td>
      `;
      tbody.appendChild(tr);
    }
  }

  tbody.addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-action]");
    if (!btn) return;
    const id = btn.getAttribute("data-id");
    const action = btn.getAttribute("data-action");

    const line = getCartLines().find(x => x.productId === id);
    if (!line) return;

    if (action === "dec") setQty(id, line.qty - 1);
    if (action === "inc") setQty(id, line.qty + 1);
    if (action === "remove") removeItem(id);
  });

  clearBtn.addEventListener("click", clearCart);

  checkoutLink.addEventListener("click", (e) => {
    if (GS.getCart().length === 0) {
      e.preventDefault();
      GS.showMessage(messageBox, "Add items to cart before checkout.", "err");
    }
  });

  render();
})();
