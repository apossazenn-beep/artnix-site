/* ЛУЧ.АРХ: Общее ядро (спецификация в sessionStorage, мобильное меню, reveal) */
(function () {
  "use strict";

  const STORAGE_KEY = "luch_arch_spec_v1";

  function readSpec() {
    try {
      const raw = sessionStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch (_) {
      return [];
    }
  }

  function writeSpec(items) {
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch (_) {
      /* ignore storage errors */
    }
    updateSpecUI();
  }

  function addSpecItem(item) {
    const items = readSpec();
    const key = item.id + "_" + item.kelvin;
    const existing = items.find(function (x) { return x.key === key; });
    if (existing) {
      existing.qty += item.qty || 1;
    } else {
      items.push({
        key: key,
        id: item.id,
        name: item.name,
        code: item.code,
        kelvin: item.kelvin,
        watts: item.watts,
        price: item.price,
        qty: item.qty || 1
      });
    }
    writeSpec(items);
  }

  function changeSpecQty(key, delta) {
    const items = readSpec();
    const idx = items.findIndex(function (x) { return x.key === key; });
    if (idx === -1) return;
    items[idx].qty += delta;
    if (items[idx].qty <= 0) {
      items.splice(idx, 1);
    }
    writeSpec(items);
  }

  function clearSpec() {
    writeSpec([]);
  }

  function formatRub(num) {
    return new Intl.NumberFormat("ru-RU").format(Math.round(num)) + " \u20BD";
  }

  function updateSpecUI() {
    const items = readSpec();
    const totalCount = items.reduce(function (s, x) { return s + x.qty; }, 0);
    const totalWatts = items.reduce(function (s, x) { return s + x.watts * x.qty; }, 0);
    const totalPrice = items.reduce(function (s, x) { return s + x.price * x.qty; }, 0);

    document.querySelectorAll("[data-spec-count]").forEach(function (el) {
      el.textContent = String(totalCount);
    });

    const listEl = document.getElementById("specDrawerList");
    const summaryEl = document.getElementById("specDrawerSummary");
    if (!listEl || !summaryEl) return;

    if (items.length === 0) {
      listEl.innerHTML = '<p style="color:#A4A9B4;font-size:14px;margin:0;">Список пуст. Откройте карточку модели в каталоге и нажмите «Добавить в световой расчёт».</p>';
      summaryEl.innerHTML = "";
      return;
    }

    listEl.innerHTML = items.map(function (item) {
      return (
        '<div style="display:flex;justify-content:space-between;align-items:center;gap:12px;padding:12px 0;border-bottom:1px solid rgba(242,239,233,0.12);">' +
          '<div>' +
            '<div style="font-weight:600;font-size:14px;color:#F2EFE9;">' + item.name + '</div>' +
            '<div class="mono" style="font-size:12px;color:#A4A9B4;margin-top:2px;">' + item.code + ' / ' + item.kelvin + ' / ' + item.watts + ' Вт</div>' +
          '</div>' +
          '<div style="display:flex;align-items:center;gap:8px;flex-shrink:0;">' +
            '<button type="button" class="chip-btn" data-spec-dec="' + item.key + '" aria-label="Уменьшить количество">-</button>' +
            '<span class="mono" style="min-width:22px;text-align:center;font-size:13px;">' + item.qty + '</span>' +
            '<button type="button" class="chip-btn" data-spec-inc="' + item.key + '" aria-label="Увеличить количество">+</button>' +
          '</div>' +
        '</div>'
      );
    }).join("");

    summaryEl.innerHTML =
      '<div style="padding:16px;background:#090A0D;border:1px solid rgba(242,239,233,0.16);border-radius:4px;display:flex;flex-direction:column;gap:8px;">' +
        '<div style="display:flex;justify-content:space-between;font-size:13px;"><span style="color:#A4A9B4;">Приборов в спецификации</span><span class="mono">' + totalCount + ' шт.</span></div>' +
        '<div style="display:flex;justify-content:space-between;font-size:13px;"><span style="color:#A4A9B4;">Суммарная мощность</span><span class="mono">' + totalWatts + ' Вт</span></div>' +
        '<div style="display:flex;justify-content:space-between;font-size:15px;font-weight:600;padding-top:8px;border-top:1px solid rgba(242,239,233,0.12);"><span>Ориентир комплектации</span><span class="mono" style="color:var(--kelvin-accent);">' + formatRub(totalPrice) + '</span></div>' +
      '</div>';

    listEl.querySelectorAll("[data-spec-dec]").forEach(function (btn) {
      btn.addEventListener("click", function () { changeSpecQty(btn.getAttribute("data-spec-dec"), -1); });
    });
    listEl.querySelectorAll("[data-spec-inc]").forEach(function (btn) {
      btn.addEventListener("click", function () { changeSpecQty(btn.getAttribute("data-spec-inc"), 1); });
    });
  }

  function initSpecDrawer() {
    const dialog = document.getElementById("specDrawer");
    if (!dialog) return;

    document.querySelectorAll("[data-open-spec]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        updateSpecUI();
        if (typeof dialog.showModal === "function") {
          dialog.showModal();
        } else {
          dialog.setAttribute("open", "");
        }
      });
    });

    dialog.querySelectorAll("[data-close-spec]").forEach(function (btn) {
      btn.addEventListener("click", function () { dialog.close(); });
    });

    const clearBtn = document.getElementById("specClearBtn");
    if (clearBtn) {
      clearBtn.addEventListener("click", clearSpec);
    }

    dialog.addEventListener("click", function (e) {
      if (e.target === dialog) dialog.close();
    });
  }

  function initMobileMenu() {
    const btn = document.getElementById("mobileMenuBtn");
    const drawer = document.getElementById("mobileDrawer");
    if (!btn || !drawer) return;

    btn.addEventListener("click", function () {
      const open = drawer.classList.toggle("is-open");
      btn.setAttribute("aria-expanded", String(open));
    });

    drawer.querySelectorAll("a").forEach(function (a) {
      a.addEventListener("click", function () {
        drawer.classList.remove("is-open");
        btn.setAttribute("aria-expanded", "false");
      });
    });
  }

  function initReveals() {
    const nodes = document.querySelectorAll("[data-reveal]");
    if (!nodes.length) return;
    document.documentElement.classList.add("js-ready");

    if (!("IntersectionObserver" in window)) {
      nodes.forEach(function (n) { n.classList.add("is-visible"); });
      return;
    }

    const observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.08, rootMargin: "0px 0px -30px 0px" });

    nodes.forEach(function (n) { observer.observe(n); });
  }

  window.LuchCore = {
    readSpec: readSpec,
    addSpecItem: addSpecItem,
    clearSpec: clearSpec,
    updateSpecUI: updateSpecUI,
    formatRub: formatRub
  };

  document.addEventListener("DOMContentLoaded", function () {
    initMobileMenu();
    initSpecDrawer();
    updateSpecUI();
    initReveals();
  });
})();
