/* РОСА БОТАНИКА: Подбор ритуала, каталог 6 средств с INCI, корзина и слои препресса */
(function () {
  "use strict";
  const CART_KEY = "rosa_cart_v1";
  function fmtRub(n) { return new Intl.NumberFormat("ru-RU").format(Math.round(n)) + " \u20BD"; }
  const PRODUCTS = [
    { id: "rb-01", code: "RB-01", cat: "cleanse", catLabel: "Очищение", name: "Гидрофильный гель «Белый Шалфей»", volume: "150 мл / Флакон UV", price: 2400, active: "Экстракт шалфея 1.5%, овсяные аминокислоты, пантенол", note: "Мягкое бессульфатное очищение без стягивания, сохраняет липидный барьер и естественный pH 5.2.", inci: "Aqua, Salvia Officinalis Leaf Water, Coco-Glucoside, Sodium Lauroyl Oat Amino Acids, Glycerin, Panthenol, Bisabolol, Lactic Acid, Benzyl Alcohol.", img: "assets/img/products/rb_01.webp" },
    { id: "rb-02", code: "RB-02", cat: "cleanse", catLabel: "Очищение", name: "Тоник-гидролат «Бессмертник и Роса»", volume: "120 мл / Спрей стекло", price: 1950, active: "Гидролат бессмертника 72%, бетаин, эктоин 1%", note: "Мгновенно успокаивает кожу после умывания, снимает реактивность и готовит к нанесению сыворотки.", inci: "Helichrysum Italicum Flower Water, Aqua, Betaine, Ectoin, Centella Asiatica Extract, Sodium PCA, Gluconolactone.", img: "assets/img/products/rb_02.webp" },
    { id: "rb-03", code: "RB-03", cat: "serum", catLabel: "Сыворотки", name: "Сыворотка «Центелла и Церамиды»", volume: "30 мл / Пипетка", price: 3600, active: "Мадекассосид 0.5%, комплекс церамидов NP/AP, ниацинамид 3%", note: "Восстанавливает микроповреждения после ветра, сухого воздуха и кислот, уменьшает покраснение за 14 дней.", inci: "Aqua, Centella Asiatica Leaf Water, Niacinamide, Glycerin, Ceramide NP, Ceramide AP, Madecassoside, Squalane, Lecithin, Xanthan Gum.", img: "assets/img/products/rb_03.webp" },
    { id: "rb-04", code: "RB-04", cat: "serum", catLabel: "Сыворотки", name: "Эликсир сияния «Дикая Облепиха»", volume: "30 мл / Пипетка", price: 3850, active: "Стабильный витамин C (SAP) 5%, CO2 облепихи, феруловая кислота", note: "Выравнивает тон, возвращает здоровое сияние тусклой городской коже без липкости и раздражения.", inci: "Aqua, Sodium Ascorbyl Phosphate, Hippophae Rhamnoides Fruit Extract, Ferulic Acid, Propanediol, Tocopherol, Sodium Hyaluronate.", img: "assets/img/products/rb_04.webp" },
    { id: "rb-05", code: "RB-05", cat: "cream", catLabel: "Кремы и масла", name: "Крем-барьер «Сквалан и Вербена»", volume: "50 мл / Банка стекло", price: 3400, active: "Оливковый сквалан 8%, масло ши, экстракт вербены", note: "Питательная ламеллярная эмульсия, которая удерживает влагу до 12 часов и не оставляет жирного блеска.", inci: "Aqua, Squalane, Butyrospermum Parkii Butter, Cetearyl Olivate, Sorbitan Olivate, Verbena Officinalis Extract, Panthenol, Tocopherol.", img: "assets/img/products/rb_05.webp" },
    { id: "rb-06", code: "RB-06", cat: "cream", catLabel: "Кремы и масла", name: "Ночное масло-концентрат «Ромашка и Роза»", volume: "30 мл / Пипетка", price: 4100, active: "Масло шиповника холодного отжима, бисаболол, голубая ромашка", note: "Три капли поверх вечернего крема запечатывают влагу и запускают ночное обновление эпидермиса.", inci: "Rosa Canina Fruit Oil, Squalane, Simmondsia Chinensis Seed Oil, Chamomilla Recutita Flower Oil, Bisabolol, Tocopherol.", img: "assets/img/products/rb_06.webp" }
  ];
  function renderBottlePhoto(product) {
    return '<img class="sku-card__photo" src="' + product.img + '" alt="' + product.name + '" loading="lazy" style="width:100%;height:100%;object-fit:cover;display:block;">';
  }
  function readCart() { try { const r = sessionStorage.getItem(CART_KEY); const p = r ? JSON.parse(r) : []; return Array.isArray(p) ? p : []; } catch (_) { return []; } }
  function writeCart(items) { try { sessionStorage.setItem(CART_KEY, JSON.stringify(items)); } catch (_) {} renderCart(); }
  function addItem(product) {
    const cart = readCart();
    const found = cart.find(function (x) { return x.id === product.id; });
    if (found) found.qty += 1; else cart.push({ id: product.id, code: product.code, name: product.name, volume: product.volume, price: product.price, qty: 1 });
    writeCart(cart);
  }
  function changeQty(id, delta) {
    const cart = readCart();
    const idx = cart.findIndex(function (x) { return x.id === id; });
    if (idx === -1) return;
    cart[idx].qty += delta;
    if (cart[idx].qty <= 0) cart.splice(idx, 1);
    writeCart(cart);
  }
  function renderCart() {
    const cart = readCart(), cnt = cart.reduce(function (s, i) { return s + i.qty; }, 0), sum = cart.reduce(function (s, i) { return s + i.price * i.qty; }, 0);
    document.querySelectorAll("[data-rosa-count]").forEach(function (el) { el.textContent = String(cnt); });
    const listEl = document.getElementById("rosaCartList"), footEl = document.getElementById("rosaCartFoot");
    if (!listEl || !footEl) return;
    if (cart.length === 0) {
      listEl.innerHTML = '<p style="color:#576258;font-size:14px;margin:8px 0;">Корзина пока пуста. Подберите ритуал ухода или выберите формулы из каталога ниже.</p>';
      footEl.innerHTML = '<div style="display:flex;justify-content:space-between;font-size:15px;font-weight:600;"><span>Итого</span><span class="mono">0 \u20BD</span></div>';
      return;
    }
    listEl.innerHTML = cart.map(function (i) {
      return '<div class="cart-item"><div><div style="font-weight:600;font-size:14px;">' + i.name + '</div><div class="mono" style="font-size:11px;color:#576258;margin-top:2px;">' + i.code + ' / ' + i.volume + '</div><div class="mono" style="font-size:13px;font-weight:600;margin-top:6px;">' + fmtRub(i.price * i.qty) + '</div></div><div style="display:flex;align-items:center;"><div class="qty-box"><button type="button" class="qty-btn" data-r-dec="' + i.id + '" aria-label="Уменьшить">-</button><span class="qty-val">' + i.qty + '</span><button type="button" class="qty-btn" data-r-inc="' + i.id + '" aria-label="Увеличить">+</button></div></div></div>';
    }).join("");
    const discount = cnt >= 3 ? Math.round(sum * 0.1) : 0, total = sum - discount;
    footEl.innerHTML = '<div style="display:flex;justify-content:space-between;font-size:13px;margin-bottom:6px;"><span>Средств в наборе</span><span class="mono">' + cnt + ' шт.</span></div>' + (discount > 0 ? '<div style="display:flex;justify-content:space-between;font-size:13px;margin-bottom:6px;color:#B67B58;"><span>Скидка за ритуал (-10%)</span><span class="mono">-' + fmtRub(discount) + '</span></div>' : "") + '<div style="display:flex;justify-content:space-between;font-size:17px;font-weight:600;padding-top:10px;border-top:1px solid #DDD3C7;margin-bottom:12px;"><span>Итого</span><span class="mono">' + fmtRub(total) + '</span></div><form id="rosaOrderForm" style="display:flex;flex-direction:column;gap:8px;"><input type="text" name="clientName" required placeholder="Ваше имя" style="padding:9px 11px;border:1px solid #DDD3C7;background:#FDFBF8;font-size:13px;"><input type="text" name="clientPhone" required placeholder="Телефон или Telegram" style="padding:9px 11px;border:1px solid #DDD3C7;background:#FDFBF8;font-size:13px;"><button type="submit" class="btn btn--olive">Оформить набор (демо)</button><p style="margin:0;font-size:11px;color:#576258;">Локальная демонстрация заказа без отправки данных на сервер.</p><div class="form-status" id="rosaOrderStatus" role="status"></div></form>';
    listEl.querySelectorAll("[data-r-dec]").forEach(function (b) { b.addEventListener("click", function () { changeQty(b.getAttribute("data-r-dec"), -1); }); });
    listEl.querySelectorAll("[data-r-inc]").forEach(function (b) { b.addEventListener("click", function () { changeQty(b.getAttribute("data-r-inc"), 1); }); });
    const of = document.getElementById("rosaOrderForm");
    if (of) of.addEventListener("submit", function (e) { e.preventDefault(); const st = document.getElementById("rosaOrderStatus"); if (st) { st.textContent = "Заказ RB-" + Math.floor(1000 + Math.random() * 9000) + " оформлен локально для " + of.elements.clientName.value.trim() + "."; st.classList.add("is-visible"); } setTimeout(function () { writeCart([]); }, 2200); });
  }
  function initRitualBuilder() {
    const stepsEl = document.getElementById("ritualSteps"), titleEl = document.getElementById("ritualPlanTitle"), priceEl = document.getElementById("ritualBundlePrice"), addBundleBtn = document.getElementById("addRitualBundle"), bundleStatus = document.getElementById("ritualBundleStatus");
    if (!stepsEl) return;
    let skin = "dry", goal = "hydrate", time = "morning";
    const skinLabels = { dry: "Сухая кожа", combo: "Комбинированная кожа", sensitive: "Чувствительная кожа" };
    const goalLabels = { hydrate: "Глубокое увлажнение", repair: "Восстановление барьера", glow: "Ровный тон и сияние" };
    const map = {
      hydrate: { morning: ["rb-02", "rb-03", "rb-05"], evening: ["rb-01", "rb-03", "rb-06"] },
      repair: { morning: ["rb-02", "rb-03", "rb-05"], evening: ["rb-01", "rb-03", "rb-06"] },
      glow: { morning: ["rb-02", "rb-04", "rb-05"], evening: ["rb-01", "rb-04", "rb-06"] }
    };
    function currentIds() {
      if (skin === "combo" && time === "morning") return ["rb-01", goal === "glow" ? "rb-04" : "rb-03", "rb-02"];
      if (skin === "sensitive") return time === "morning" ? ["rb-02", "rb-03", "rb-05"] : ["rb-01", "rb-02", "rb-05"];
      return map[goal][time];
    }
    function renderRitual() {
      const ids = currentIds(), items = ids.map(function (id) { return PRODUCTS.find(function (p) { return p.id === id; }); }).filter(Boolean);
      const rawSum = items.reduce(function (s, p) { return s + p.price; }, 0), setSum = Math.round(rawSum * 0.9);
      if (titleEl) titleEl.textContent = skinLabels[skin] + " / " + goalLabels[goal] + " (" + (time === "morning" ? "Утро" : "Вечер") + ")";
      if (priceEl) priceEl.textContent = fmtRub(setSum) + " (вместо " + fmtRub(rawSum) + ")";
      stepsEl.innerHTML = items.map(function (p, i) {
        return '<div class="step-card"><span class="step-card__num">Шаг 0' + (i + 1) + ' / ' + p.catLabel + '</span><h4 class="step-card__name">' + p.name + '</h4><p class="step-card__active">' + p.active + '</p><div class="step-card__price">' + fmtRub(p.price) + '</div></div>';
      }).join("");
    }
    document.querySelectorAll("[data-skin]").forEach(function (b) { b.addEventListener("click", function () { skin = b.getAttribute("data-skin"); document.querySelectorAll("[data-skin]").forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); }); renderRitual(); }); });
    document.querySelectorAll("[data-goal]").forEach(function (b) { b.addEventListener("click", function () { goal = b.getAttribute("data-goal"); document.querySelectorAll("[data-goal]").forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); }); renderRitual(); }); });
    document.querySelectorAll("[data-time]").forEach(function (b) { b.addEventListener("click", function () { time = b.getAttribute("data-time"); document.querySelectorAll("[data-time]").forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); }); renderRitual(); }); });
    if (addBundleBtn) addBundleBtn.addEventListener("click", function () { currentIds().forEach(function (id) { const p = PRODUCTS.find(function (x) { return x.id === id; }); if (p) addItem(p); }); if (bundleStatus) { bundleStatus.textContent = "Набор из 3 средств добавлен в корзину со скидкой 10%."; bundleStatus.classList.add("is-visible"); } });
    renderRitual();
  }
  function initCatalog() {
    const grid = document.getElementById("rosaCatalogGrid");
    if (!grid) return;
    let cat = "all";
    function draw() {
      const list = cat === "all" ? PRODUCTS : PRODUCTS.filter(function (p) { return p.cat === cat; });
      grid.innerHTML = list.map(function (p) {
        return '<article class="sku-card"><div class="sku-card__top"><span>' + p.code + ' / ' + p.catLabel + '</span><span>' + p.volume + '</span></div><div class="sku-card__bottle" style="padding:0;overflow:hidden;aspect-ratio:4/3;">' + renderBottlePhoto(p) + '</div><div class="sku-card__body"><h3 class="sku-card__title">' + p.name + '</h3><p class="sku-card__note">' + p.note + '</p><details class="inci-box"><summary>Состав INCI (+)</summary><p>' + p.inci + '</p></details><div class="sku-card__foot"><span class="sku-card__price">' + fmtRub(p.price) + '</span><button type="button" class="btn btn--olive btn--sm" data-add-rosa="' + p.id + '">В корзину</button></div></div></article>';
      }).join("");
      grid.querySelectorAll("[data-add-rosa]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          const p = PRODUCTS.find(function (x) { return x.id === btn.getAttribute("data-add-rosa"); });
          if (p) { addItem(p); btn.textContent = "Добавлено"; setTimeout(function () { btn.textContent = "В корзину"; }, 1100); }
        });
      });
    }
    document.querySelectorAll("[data-rosa-cat]").forEach(function (b) { b.addEventListener("click", function () { cat = b.getAttribute("data-rosa-cat"); document.querySelectorAll("[data-rosa-cat]").forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); }); draw(); }); });
    draw();
  }
  function initPrepressToggle() {
    const btns = document.querySelectorAll("[data-dieline-mode]"), guides = document.getElementById("dielineGuides"), foil = document.getElementById("dielineFoil");
    if (btns.length === 0) return;
    btns.forEach(function (b) { b.addEventListener("click", function () { const m = b.getAttribute("data-dieline-mode"); btns.forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); }); if (guides) guides.style.opacity = m === "clean" ? "0" : "1"; if (foil) foil.style.opacity = m === "foil" ? "1" : "0.22"; }); });
  }
  document.addEventListener("DOMContentLoaded", function () {
    const mb = document.getElementById("mobileMenuBtn"), md = document.getElementById("mobileDrawer");
    if (mb && md) { mb.addEventListener("click", function () { const op = md.classList.toggle("is-open"); mb.setAttribute("aria-expanded", op ? "true" : "false"); }); md.querySelectorAll("a").forEach(function (a) { a.addEventListener("click", function () { md.classList.remove("is-open"); mb.setAttribute("aria-expanded", "false"); }); }); }
    const cd = document.getElementById("rosaCartDrawer");
    document.querySelectorAll("[data-open-rosa-cart]").forEach(function (b) { b.addEventListener("click", function () { if (cd && !cd.open) { renderCart(); cd.showModal(); } }); });
    document.querySelectorAll("[data-close-rosa-cart]").forEach(function (b) { b.addEventListener("click", function () { if (cd && cd.open) cd.close(); }); });
    if (cd) cd.addEventListener("click", function (e) { if (e.target === cd) cd.close(); });
    const cf = document.getElementById("rosaConsultForm");
    if (cf) cf.addEventListener("submit", function (e) { e.preventDefault(); const st = document.getElementById("rosaConsultStatus"); if (st) { st.textContent = "Запрос на консультацию косметолога сохранён локально для " + cf.elements.name.value.trim() + "."; st.classList.add("is-visible"); } cf.reset(); });
    const rev = document.querySelectorAll("[data-reveal]");
    if ("IntersectionObserver" in window) { const io = new IntersectionObserver(function (es) { es.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add("is-visible"); io.unobserve(en.target); } }); }, { threshold: 0.08 }); rev.forEach(function (el) { io.observe(el); }); } else { rev.forEach(function (el) { el.classList.add("is-visible"); }); }
    renderCart(); initRitualBuilder(); initCatalog(); initPrepressToggle();
  });
})();
