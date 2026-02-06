// Shop page logic
(function () {
  const $ = (id) => document.getElementById(id);

  GS.ensureSeedProducts();
  GS.syncCartBadge();

  const grid = $("productsGrid");
  const emptyState = $("emptyState");
  const messageBox = $("message");

  const search = $("search");
  const filterCategory = $("filterCategory");
  const sortBy = $("sortBy");

  function rebuildCategoryFilter(products) {
    const current = filterCategory.value;
    const set = new Set(products.map(p => p.category).filter(Boolean));
    const sorted = Array.from(set).sort((a,b)=>a.localeCompare(b));

    filterCategory.innerHTML = '<option value="">All categories</option>';
    for (const c of sorted) {
      const opt = document.createElement("option");
      opt.value = c;
      opt.textContent = c;
      filterCategory.appendChild(opt);
    }
    if (sorted.includes(current)) filterCategory.value = current;
  }

  function getView(products) {
    const q = (search.value || "").trim().toLowerCase();
    const cat = filterCategory.value;

    let arr = [...products];
    if (q) arr = arr.filter(p => p.name.toLowerCase().includes(q));
    if (cat) arr = arr.filter(p => p.category === cat);

    const [key, dir] = (sortBy.value || "name-asc").split("-");
    arr.sort((a,b)=>{
      let av = a[key], bv = b[key];
      if (typeof av === "string") {
        const cmp = av.localeCompare(bv);
        return dir === "asc" ? cmp : -cmp;
      }
      const cmp = Number(av) - Number(bv);
      return dir === "asc" ? cmp : -cmp;
    });

    return arr;
  }

  function addToCart(productId) {
    const products = GS.getProducts();
    const p = products.find(x => x.id === productId);
    if (!p) return;

    if (p.stock <= 0) {
      GS.showMessage(messageBox, "Out of stock.", "err");
      return;
    }

    const cart = GS.getCart();
    const item = cart.find(x => x.productId === productId);
    const currentQty = item ? Number(item.qty) : 0;

    if (currentQty + 1 > p.stock) {
      GS.showMessage(messageBox, "You reached the maximum stock for this item.", "err");
      return;
    }

    if (item) item.qty = currentQty + 1;
    else cart.push({ productId, qty: 1 });

    GS.setCart(cart);
    GS.syncCartBadge();
    GS.showMessage(messageBox, "Added to cart.", "ok");
    render();
  }

  function render() {
    const products = GS.getProducts();
    rebuildCategoryFilter(products);

    const view = getView(products);
    grid.innerHTML = "";

    emptyState.hidden = products.length !== 0;
    if (products.length === 0) return;

    if (view.length === 0) {
      grid.innerHTML = '<div class="empty" style="grid-column:1/-1;"><p><strong>No matches.</strong> Try another search/filter.</p></div>';
      return;
    }

    const cart = GS.getCart();
    const cartMap = new Map(cart.map(x => [x.productId, Number(x.qty)||0]));

    for (const p of view) {
      const inCart = cartMap.get(p.id) || 0;
      const remaining = Math.max(0, p.stock - inCart);

      const card = document.createElement("div");
      card.className = "product";
      card.innerHTML = `
        <div>
          <h3>${GS.escapeHtml(p.name)}</h3>
          <div class="meta">
            <span class="chip">${GS.escapeHtml(p.category)}</span>
            <span class="price">$${GS.money(p.price)}</span>
          </div>
          <div class="stock">Stock: <strong>${p.stock}</strong> · In cart: <strong>${inCart}</strong></div>
        </div>
        <button class="btn primary" type="button" ${remaining === 0 ? "disabled" : ""}>
          ${remaining === 0 ? "Max reached" : "Add to cart"}
        </button>
      `;
      card.querySelector("button").addEventListener("click", () => addToCart(p.id));
      grid.appendChild(card);
    }
  }

  search.addEventListener("input", render);
  filterCategory.addEventListener("change", render);
  sortBy.addEventListener("change", render);

  render();
})();
