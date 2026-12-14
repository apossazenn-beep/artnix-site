/* КОРЕНЬ И ОГОНЬ: Полная карта меню, фильтры и локальный конструктор предзаказа */
(function () {
  "use strict";

  const state = {
    course: "all",
    diet: "all",
    order: {}
  };

  function getFiltered() {
    return window.KorenCore.FULL_CATALOG.filter(function (item) {
      if (state.course !== "all" && item.course !== state.course) return false;
      if (state.diet === "gf" && !item.glutenFree) return false;
      if (state.diet === "df" && !item.dairyFree) return false;
      return true;
    });
  }

  function changeQty(id, delta) {
    const next = (state.order[id] || 0) + delta;
    if (next <= 0) {
      delete state.order[id];
    } else {
      state.order[id] = next;
    }
    renderList();
    renderPreorder();
  }

  function renderList() {
    const host = document.getElementById("fullMenuList");
    const countEl = document.getElementById("menuFilterCount");
    if (!host) return;

    const list = getFiltered();
    if (countEl) {
      countEl.textContent = "Позиций в карте: " + list.length + " из " + window.KorenCore.FULL_CATALOG.length;
    }

    if (!list.length) {
      host.innerHTML = '<p style="color:var(--ink-dark-muted);padding:20px 0;">По выбранному фильтру блюд нет.</p>';
      return;
    }

    host.innerHTML = list.map(function (item) {
      const qty = state.order[item.id] || 0;
      const tags = item.allergens.map(function (a) {
        return '<span class="allergen-tag">' + a + '</span>';
      }).join("");
      return (
        '<article class="card-dish">' +
          '<div>' +
            '<div class="card-dish__course">' + item.courseLabel + ' / ' + item.weight + '</div>' +
            '<h2 class="dish-row__name">' + item.name + '</h2>' +
            '<p class="dish-row__desc" style="margin-top:5px;">' + item.desc + '</p>' +
            '<div class="dish-row__meta" style="margin-top:8px;">' + tags + '</div>' +
          '</div>' +
          '<div class="card-dish__right">' +
            '<span class="dish-row__price">' + window.KorenCore.formatRub(item.price) + '</span>' +
            (qty === 0
              ? '<button type="button" class="btn btn--outline-dark btn--sm" data-add-id="' + item.id + '">Добавить</button>'
              : '<div class="qty-control">' +
                  '<button type="button" class="qty-btn" data-dec-id="' + item.id + '" aria-label="Уменьшить">-</button>' +
                  '<span class="mono" style="min-width:22px;text-align:center;font-size:13px;color:var(--ink-dark);">' + qty + '</span>' +
                  '<button type="button" class="qty-btn" data-inc-id="' + item.id + '" aria-label="Увеличить">+</button>' +
                '</div>') +
          '</div>' +
        '</article>'
      );
    }).join("");

    host.querySelectorAll("[data-add-id]").forEach(function (btn) {
      btn.addEventListener("click", function () { changeQty(btn.getAttribute("data-add-id"), 1); });
    });
    host.querySelectorAll("[data-inc-id]").forEach(function (btn) {
      btn.addEventListener("click", function () { changeQty(btn.getAttribute("data-inc-id"), 1); });
    });
    host.querySelectorAll("[data-dec-id]").forEach(function (btn) {
      btn.addEventListener("click", function () { changeQty(btn.getAttribute("data-dec-id"), -1); });
    });
  }

  function renderPreorder() {
    const listEl = document.getElementById("preorderList");
    const totalEl = document.getElementById("preorderTotal");
    const countEl = document.getElementById("preorderCount");
    const submitBtn = document.getElementById("preorderSubmitBtn");
    const msgEl = document.getElementById("preorderMessage");
    if (!listEl || !totalEl) return;

    const entries = Object.keys(state.order).map(function (id) {
      const item = window.KorenCore.FULL_CATALOG.find(function (x) { return x.id === id; });
      return { item: item, qty: state.order[id] };
    }).filter(function (e) { return Boolean(e.item); });

    let total = 0;
    let count = 0;
    entries.forEach(function (e) {
      total += e.item.price * e.qty;
      count += e.qty;
    });

    if (countEl) countEl.textContent = count + " поз.";
    totalEl.textContent = window.KorenCore.formatRub(total);
    if (submitBtn) submitBtn.disabled = entries.length === 0;
    if (msgEl && entries.length === 0) msgEl.hidden = true;

    if (!entries.length) {
      listEl.innerHTML = '<p style="margin:0;font-size:13px;color:var(--ink-light-muted);line-height:1.55;">Выберите блюда слева, чтобы собрать предварительный порядок подач к вашему столу.</p>';
      return;
    }

    listEl.innerHTML = entries.map(function (e) {
      return (
        '<div class="preorder-item">' +
          '<div>' +
            '<div style="color:var(--ink-light);font-weight:500;">' + e.item.name + '</div>' +
            '<div class="mono" style="font-size:11px;color:var(--ink-light-dim);margin-top:2px;">' + e.qty + ' x ' + window.KorenCore.formatRub(e.item.price) + '</div>' +
          '</div>' +
          '<button type="button" class="zone-btn" data-remove-id="' + e.item.id + '" aria-label="Убрать позицию">&times;</button>' +
        '</div>'
      );
    }).join("");

    listEl.querySelectorAll("[data-remove-id]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        delete state.order[btn.getAttribute("data-remove-id")];
        renderList();
        renderPreorder();
      });
    });
  }

  function bindEvents() {
    document.querySelectorAll("[data-course-filter]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.course = btn.getAttribute("data-course-filter");
        document.querySelectorAll("[data-course-filter]").forEach(function (b) {
          const active = b === btn;
          b.classList.toggle("is-active", active);
          b.setAttribute("aria-pressed", String(active));
        });
        renderList();
      });
    });

    document.querySelectorAll("[data-diet-filter]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.diet = btn.getAttribute("data-diet-filter");
        document.querySelectorAll("[data-diet-filter]").forEach(function (b) {
          const active = b === btn;
          b.classList.toggle("is-active", active);
          b.setAttribute("aria-pressed", String(active));
        });
        renderList();
      });
    });

    const submitBtn = document.getElementById("preorderSubmitBtn");
    const clearBtn = document.getElementById("preorderClearBtn");
    const msgEl = document.getElementById("preorderMessage");

    if (submitBtn && msgEl) {
      submitBtn.addEventListener("click", function () {
        const count = Object.values(state.order).reduce(function (s, v) { return s + v; }, 0);
        if (!count) return;
        msgEl.hidden = false;
        msgEl.innerHTML =
          '<div class="booking-confirm__head">Локальная карта предзаказа готова</div>' +
          '<div>Собрано позиций: <strong>' + count + '</strong>. Подачу можно закрепить за выбранным столом на главной странице.</div>' +
          '<div style="margin-top:6px;font-size:12px;color:#786A61;">Локальная демонстрация: предзаказ не отправляется во внешнюю систему.</div>';
      });
    }

    if (clearBtn) {
      clearBtn.addEventListener("click", function () {
        state.order = {};
        if (msgEl) msgEl.hidden = true;
        renderList();
        renderPreorder();
      });
    }
  }

  document.addEventListener("DOMContentLoaded", function () {
    state.order = { m1: 1, m7: 1, m12: 1 };
    bindEvents();
    renderList();
    renderPreorder();
  });
})();
