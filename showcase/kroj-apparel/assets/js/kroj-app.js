/* КРОЙ: Интерактив главной, каталога, 3L мембраны, диалога товара и корзины */
(function () {
  "use strict";
  const CART_KEY = "kroj_cart_v1";
  const DATA = window.KROJ_DATA;
  if (!DATA) return;
  function formatRub(val) { return new Intl.NumberFormat("ru-RU").format(Math.round(val)) + " \u20BD"; }
  function readCart() { try { const r = sessionStorage.getItem(CART_KEY); const p = r ? JSON.parse(r) : []; return Array.isArray(p) ? p : []; } catch (_) { return []; } }
  function writeCart(items) { try { sessionStorage.setItem(CART_KEY, JSON.stringify(items)); } catch (_) {} renderCart(); }
  function addToCart(product, colorName, size) {
    const cart = readCart();
    const key = product.id + "__" + colorName + "__" + size;
    const found = cart.find(function (x) { return x.key === key; });
    if (found) found.qty += 1; else cart.push({ key: key, id: product.id, sku: product.sku, name: product.name, color: colorName, size: size, price: product.price, qty: 1 });
    writeCart(cart);
  }
  function updateQty(key, delta) {
    const cart = readCart();
    const idx = cart.findIndex(function (x) { return x.key === key; });
    if (idx === -1) return;
    cart[idx].qty += delta;
    if (cart[idx].qty <= 0) cart.splice(idx, 1);
    writeCart(cart);
  }
  function renderCart() {
    const cart = readCart();
    const count = cart.reduce(function (s, i) { return s + i.qty; }, 0);
    const total = cart.reduce(function (s, i) { return s + i.price * i.qty; }, 0);
    document.querySelectorAll("[data-cart-count]").forEach(function (el) { el.textContent = String(count); });
    const listEl = document.getElementById("cartItems");
    const footEl = document.getElementById("cartFoot");
    if (!listEl || !footEl) return;
    if (cart.length === 0) {
      listEl.innerHTML = '<p style="color:#5A6577;font-size:14px;margin:8px 0;">Корзина пока пуста. Откройте любую модель коллекции, выберите размер и добавьте изделие в заказ.</p>';
      footEl.innerHTML = '<div class="cart-summary-row"><span>Итого к оплате</span><span class="mono">0 \u20BD</span></div>';
      return;
    }
    listEl.innerHTML = cart.map(function (item) {
      return '<div class="cart-item"><div><div class="cart-item__name">' + item.name + '</div><div class="cart-item__meta">' + item.sku + ' / Цвет: ' + item.color + ' / Размер: ' + item.size + '</div><div class="mono" style="font-size:13px;font-weight:600;margin-top:6px;">' + formatRub(item.price * item.qty) + '</div></div><div style="display:flex;align-items:center;"><div class="qty-box"><button type="button" class="qty-btn" data-qty-dec="' + item.key + '" aria-label="Уменьшить количество">-</button><span class="qty-val">' + item.qty + '</span><button type="button" class="qty-btn" data-qty-inc="' + item.key + '" aria-label="Увеличить количество">+</button></div></div></div>';
    }).join("");
    const delivery = total >= 25000 ? "Бесплатно (курьер)" : "650 \u20BD";
    const grandTotal = total >= 25000 ? total : total + 650;
    footEl.innerHTML = '<div class="cart-summary-row"><span>Изделий в заказе</span><span class="mono">' + count + ' шт.</span></div><div class="cart-summary-row"><span>Доставка по РФ</span><span class="mono">' + delivery + '</span></div><div class="cart-summary-row cart-summary-row--total"><span>Итого</span><span class="mono">' + formatRub(grandTotal) + '</span></div><form class="checkout-box" id="cartCheckoutForm"><input type="text" name="customerName" required placeholder="Ваше имя" aria-label="Ваше имя"><input type="text" name="customerContact" required placeholder="Телефон или Telegram" aria-label="Телефон или Telegram"><button type="submit" class="btn btn--primary">Оформить заказ (демо)</button><p class="form-note" style="margin:0;">Локальная демонстрация оформления заказа без отправки данных на сервер.</p><div class="form-status" id="checkoutStatus" role="status"></div></form>';
    listEl.querySelectorAll("[data-qty-dec]").forEach(function (b) { b.addEventListener("click", function () { updateQty(b.getAttribute("data-qty-dec"), -1); }); });
    listEl.querySelectorAll("[data-qty-inc]").forEach(function (b) { b.addEventListener("click", function () { updateQty(b.getAttribute("data-qty-inc"), 1); }); });
    const form = document.getElementById("cartCheckoutForm");
    if (form) {
      form.addEventListener("submit", function (e) {
        e.preventDefault();
        const nameVal = form.elements.customerName.value.trim();
        const status = document.getElementById("checkoutStatus");
        const orderNo = "KR-" + Math.floor(1000 + Math.random() * 9000);
        if (status) { status.textContent = "Заказ " + orderNo + " сформирован локально для " + nameVal + ". Сумма: " + formatRub(grandTotal) + "."; status.classList.add("is-visible"); }
        setTimeout(function () { writeCart([]); }, 2200);
      });
    }
  }
  let activeProduct = null, selectedColorIdx = 0, selectedSize = "M";
  function openProductModal(productId) {
    const product = DATA.PRODUCTS.find(function (p) { return p.id === productId; });
    const dialog = document.getElementById("productDialog");
    if (!product || !dialog) return;
    activeProduct = product; selectedColorIdx = 0;
    selectedSize = product.sizes.indexOf("M") !== -1 ? "M" : product.sizes[0];
    renderProductModal();
    if (!dialog.open) dialog.showModal();
  }
  function renderProductModal() {
    if (!activeProduct) return;
    const color = activeProduct.colors[selectedColorIdx] || activeProduct.colors[0];
    const byId = function (id) { return document.getElementById(id); };
    if (byId("modalSku")) byId("modalSku").textContent = activeProduct.sku + " / " + activeProduct.categoryLabel + " / " + activeProduct.season;
    if (byId("modalVisual")) byId("modalVisual").innerHTML = DATA.renderSilhouetteSVG(activeProduct.silhouette, color, "front") + '<div class="mono" style="font-size:11px;color:#5A6577;">ВЕС: ' + activeProduct.weight + ' / ЦВЕТ: ' + color.name.toUpperCase() + '</div>';
    if (byId("modalTitle")) byId("modalTitle").textContent = activeProduct.name;
    if (byId("modalPrice")) byId("modalPrice").textContent = formatRub(activeProduct.price);
    if (byId("modalDesc")) byId("modalDesc").textContent = activeProduct.description;
    if (byId("modalSpecs")) byId("modalSpecs").textContent = activeProduct.shortSpec;
    if (byId("modalAddStatus")) { byId("modalAddStatus").classList.remove("is-visible"); byId("modalAddStatus").textContent = ""; }
    if (byId("modalColors")) {
      byId("modalColors").innerHTML = activeProduct.colors.map(function (c, idx) { return '<button type="button" class="color-btn" data-color-idx="' + idx + '" aria-pressed="' + (idx === selectedColorIdx ? "true" : "false") + '"><span class="swatch-dot" style="background:' + c.fill + ';"></span><span>' + c.name + '</span></button>'; }).join("");
      byId("modalColors").querySelectorAll("[data-color-idx]").forEach(function (b) { b.addEventListener("click", function () { selectedColorIdx = Number(b.getAttribute("data-color-idx")); renderProductModal(); }); });
    }
    if (byId("modalSizes")) {
      byId("modalSizes").innerHTML = activeProduct.sizes.map(function (sz) { return '<button type="button" class="size-btn" data-size-val="' + sz + '" aria-pressed="' + (sz === selectedSize ? "true" : "false") + '">' + sz + '</button>'; }).join("");
      byId("modalSizes").querySelectorAll("[data-size-val]").forEach(function (b) { b.addEventListener("click", function () { selectedSize = b.getAttribute("data-size-val"); renderProductModal(); }); });
    }
    if (byId("modalSizeTableBody")) {
      byId("modalSizeTableBody").innerHTML = DATA.SIZE_CHART.map(function (row) { const hl = row.size === selectedSize ? ' style="background:#E8EEFF;font-weight:600;"' : ""; return '<tr' + hl + '><td>' + row.size + '</td><td>' + row.chest + ' см</td><td>' + row.back + ' см</td><td>' + row.sleeve + ' см</td></tr>'; }).join("");
    }
  }
  function renderProductCards(container, items) {
    if (!container) return;
    if (items.length === 0) { container.innerHTML = '<div style="grid-column:1/-1;padding:32px;border:1px solid #D7DCE4;background:#FFFFFF;text-align:center;color:#5A6577;">По выбранным параметрам модели не найдены. Сбросьте часть фильтров.</div>'; return; }
    container.innerHTML = items.map(function (p) {
      const sw = p.colors.map(function (c) { return '<span class="swatch-dot" style="background:' + c.fill + ';" title="' + c.name + '"></span>'; }).join("");
      return '<article class="product-card"><div class="product-card__head"><span>' + p.sku + ' / ' + p.categoryLabel + '</span><span>' + p.waterproof.toLocaleString("ru-RU") + ' мм</span></div><div class="product-card__visual">' + DATA.renderSilhouetteSVG(p.silhouette, p.colors[0], "front") + '</div><div class="product-card__body"><h3 class="product-card__title">' + p.name + '</h3><div class="product-card__specs">' + p.shortSpec + '</div><div class="product-card__swatches" aria-label="Доступные цвета">' + sw + '</div><div class="product-card__foot"><span class="product-card__price">' + formatRub(p.price) + '</span><button type="button" class="btn btn--dark btn--sm" data-open-product="' + p.id + '">Подробнее</button></div></div></article>';
    }).join("");
    container.querySelectorAll("[data-open-product]").forEach(function (b) { b.addEventListener("click", function () { openProductModal(b.getAttribute("data-open-product")); }); });
  }
  function initHeroDraftBoard() {
    const fig = document.getElementById("heroDraftFigure"), cap = document.getElementById("heroDraftCaption"), tabs = document.querySelectorAll("[data-draft-mode]");
    if (!fig || tabs.length === 0) return;
    const parka = DATA.PRODUCTS[0];
    const captions = { front: "KR-Фронтальное лекало, молния YKK AquaGuard #8", back: "KR-Спинка, кокетка вентиляции и анатомический изгиб", seams: "KR-Карта герметичной проклейки швов лентой 13 мм" };
    function setMode(m) { tabs.forEach(function (t) { t.setAttribute("aria-pressed", t.getAttribute("data-draft-mode") === m ? "true" : "false"); }); fig.innerHTML = DATA.renderSilhouetteSVG("parka", parka.colors[0], m); if (cap) cap.textContent = captions[m] || captions.front; }
    tabs.forEach(function (t) { t.addEventListener("click", function () { setMode(t.getAttribute("data-draft-mode")); }); });
    setMode("front");
  }
  function initMembraneLab() {
    const tabs = document.querySelectorAll("[data-layer-select]"), svgLayers = document.querySelectorAll("[data-svg-layer]"), titleEl = document.getElementById("membraneTitle"), descEl = document.getElementById("membraneDesc");
    if (tabs.length === 0 || !titleEl) return;
    const specs = {
      all: { title: "Сборка 3-Layer Laminate (20 000 мм / 15 000 г/м2)", desc: "Все три слоя ламинированы в единое полотно толщиной 0.42 мм. Внешний нейлон держит истирание и сбрасывает воду, средняя мембрана блокирует ветер и дождь, а внутренний трикотаж отводит влагу и защищает швы.", m1: "20 000 мм", m2: "15 000 г/м2", m3: "13 мм лента" },
      outer: { title: "Слой 01: Лицевой Ripstop 40D + C0 DWR", desc: "Высокоплотный матовый нейлон с армированной сеткой Ripstop и бесфторовой пропиткой C0 DWR. Капли дождя скатываются с поверхности без намокания верхнего волокна.", m1: "40D Ripstop", m2: "C0 DWR", m3: "45 000 циклов" },
      core: { title: "Слой 02: Гидрофобная ePTFE мембрана", desc: "Микропоровая мембрана с 1.4 миллиарда пор на квадратный сантиметр. Поры в 20 000 раз меньше капли воды, но в 700 раз больше молекулы пара.", m1: "20 000 мм H2O", m2: "15 000 г/м2/24ч", m3: "0.02 CFM ветер" },
      backer: { title: "Слой 03: Трикотажный бэкер и проклейка швов", desc: "Гладкий защитный трикотаж 15D снижает трение о нижние слои одежды и позволяет термически проклеить все внутренние швы лентой шириной 13 мм.", m1: "15D Tricot", m2: "13 мм шов", m3: "185 C сварка" }
    };
    const offsets = { all: { outer: 0, core: 0, backer: 0 }, outer: { outer: -16, core: 8, backer: 14 }, core: { outer: -14, core: 0, backer: 14 }, backer: { outer: -14, core: -8, backer: 16 } };
    function selectLayer(id) {
      const info = specs[id] || specs.all, shift = offsets[id] || offsets.all;
      tabs.forEach(function (t) { t.setAttribute("aria-pressed", t.getAttribute("data-layer-select") === id ? "true" : "false"); });
      svgLayers.forEach(function (g) { const lid = g.getAttribute("data-svg-layer"); g.style.transform = "translateY(" + (shift[lid] || 0) + "px)"; g.classList.toggle("is-active", id === "all" || lid === id); g.classList.toggle("is-dimmed", id !== "all" && lid !== id); });
      titleEl.textContent = info.title; descEl.textContent = info.desc;
      if (document.getElementById("memM1")) document.getElementById("memM1").textContent = info.m1;
      if (document.getElementById("memM2")) document.getElementById("memM2").textContent = info.m2;
      if (document.getElementById("memM3")) document.getElementById("memM3").textContent = info.m3;
    }
    tabs.forEach(function (t) { t.addEventListener("click", function () { selectLayer(t.getAttribute("data-layer-select")); }); });
    svgLayers.forEach(function (g) { g.addEventListener("click", function () { selectLayer(g.getAttribute("data-svg-layer")); }); });
    selectLayer("all");
  }
  function initHomeCollection() {
    const grid = document.getElementById("homeProductGrid"); if (!grid) return;
    const btns = document.querySelectorAll("[data-home-cat]"); let activeCat = "all";
    function upd() { renderProductCards(grid, DATA.PRODUCTS.filter(function (p) { return activeCat === "all" ? p.featured : p.category === activeCat; })); }
    btns.forEach(function (b) { b.addEventListener("click", function () { activeCat = b.getAttribute("data-home-cat"); btns.forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); }); upd(); }); });
    upd();
  }
  function initCatalogPage() {
    const grid = document.getElementById("catalogProductGrid"); if (!grid) return;
    const catBtns = document.querySelectorAll("[data-cat-filter]"), wpSel = document.getElementById("filterWaterproof"), seasonSel = document.getElementById("filterSeason"), sortSel = document.getElementById("sortCatalog"), countEl = document.getElementById("catalogFoundCount");
    let activeCat = "all";
    function upd() {
      const minWp = wpSel ? Number(wpSel.value) : 0, season = seasonSel ? seasonSel.value : "any", sort = sortSel ? sortSel.value : "default";
      let items = DATA.PRODUCTS.filter(function (p) { if (activeCat !== "all" && p.category !== activeCat) return false; if (p.waterproof < minWp) return false; if (season !== "any" && p.seasonKey !== season) return false; return true; });
      if (sort === "price-asc") items.sort(function (a, b) { return a.price - b.price; });
      else if (sort === "price-desc") items.sort(function (a, b) { return b.price - a.price; });
      else if (sort === "season") { const ord = { winter: 1, demi: 2, all: 3 }; items.sort(function (a, b) { return (ord[a.seasonKey] || 9) - (ord[b.seasonKey] || 9); }); }
      if (countEl) countEl.textContent = "Показано моделей: " + items.length + " из " + DATA.PRODUCTS.length;
      renderProductCards(grid, items);
    }
    catBtns.forEach(function (b) { b.addEventListener("click", function () { activeCat = b.getAttribute("data-cat-filter"); catBtns.forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); }); upd(); }); });
    if (wpSel) wpSel.addEventListener("change", upd); if (seasonSel) seasonSel.addEventListener("change", upd); if (sortSel) sortSel.addEventListener("change", upd);
    upd();
  }
  document.addEventListener("DOMContentLoaded", function () {
    const mb = document.getElementById("mobileMenuBtn"), md = document.getElementById("mobileDrawer");
    if (mb && md) { mb.addEventListener("click", function () { const op = md.classList.toggle("is-open"); mb.setAttribute("aria-expanded", op ? "true" : "false"); }); md.querySelectorAll("a").forEach(function (a) { a.addEventListener("click", function () { md.classList.remove("is-open"); mb.setAttribute("aria-expanded", "false"); }); }); }
    const cd = document.getElementById("cartDrawer"), pd = document.getElementById("productDialog");
    document.querySelectorAll("[data-open-cart]").forEach(function (b) { b.addEventListener("click", function () { if (cd && !cd.open) { renderCart(); cd.showModal(); } }); });
    document.querySelectorAll("[data-close-cart]").forEach(function (b) { b.addEventListener("click", function () { if (cd && cd.open) cd.close(); }); });
    if (cd) cd.addEventListener("click", function (e) { if (e.target === cd) cd.close(); });
    document.querySelectorAll("[data-close-product]").forEach(function (b) { b.addEventListener("click", function () { if (pd && pd.open) pd.close(); }); });
    if (pd) pd.addEventListener("click", function (e) { if (e.target === pd) pd.close(); });
    const addBtn = document.getElementById("modalAddToCart");
    if (addBtn) addBtn.addEventListener("click", function () { if (!activeProduct) return; const c = activeProduct.colors[selectedColorIdx] || activeProduct.colors[0]; addToCart(activeProduct, c.name, selectedSize); const st = document.getElementById("modalAddStatus"); if (st) { st.textContent = "Добавлено в корзину: " + activeProduct.name + " (" + c.name + ", " + selectedSize + ")."; st.classList.add("is-visible"); } });
    document.querySelectorAll("[data-open-product]").forEach(function (b) { b.addEventListener("click", function () { openProductModal(b.getAttribute("data-open-product")); }); });
    const sf = document.getElementById("krojInquiryForm");
    if (sf) sf.addEventListener("submit", function (e) { e.preventDefault(); const st = document.getElementById("krojInquiryStatus"); if (st) { st.textContent = "Заявка на подбор размера принята локально для " + sf.elements.name.value.trim() + "."; st.classList.add("is-visible"); } sf.reset(); });
    const rev = document.querySelectorAll("[data-reveal]");
    if ("IntersectionObserver" in window) { const io = new IntersectionObserver(function (es) { es.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add("is-visible"); io.unobserve(en.target); } }); }, { threshold: 0.08 }); rev.forEach(function (el) { io.observe(el); }); } else { rev.forEach(function (el) { el.classList.add("is-visible"); }); }
    renderCart(); initHeroDraftBoard(); initMembraneLab(); initHomeCollection(); initCatalogPage();
  });
})();
