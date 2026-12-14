/* КОРЕНЬ И ОГОНЬ: Интерактивное меню и SVG-карта зала с бронированием */
(function () {
  "use strict";

  const state = {
    activeTab: "tasting",
    activeZone: "all",
    timeSlot: "19:30",
    selectedTableId: "T2"
  };

  function renderMenuTab() {
    const data = window.KorenCore.MENU_TABS[state.activeTab];
    const introEl = document.getElementById("menuPanelIntro");
    const gridEl = document.getElementById("menuDishGrid");
    if (!data || !introEl || !gridEl) return;

    document.querySelectorAll("[data-menu-tab]").forEach(function (btn) {
      const active = btn.getAttribute("data-menu-tab") === state.activeTab;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-selected", String(active));
    });

    introEl.innerHTML =
      '<h3 class="menu-panel-intro__title">' + data.title + '</h3>' +
      '<span class="menu-panel-intro__meta">' + data.meta + '</span>';

    gridEl.innerHTML = data.items.map(function (item) {
      const tags = item.allergens.map(function (a) {
        return '<span class="allergen-tag">' + a + '</span>';
      }).join("");
      return (
        '<article class="dish-row">' +
          '<div class="dish-row__top">' +
            '<h4 class="dish-row__name">' + item.name + '</h4>' +
            '<span class="dish-row__price">' + item.price + '</span>' +
          '</div>' +
          '<p class="dish-row__desc">' + item.desc + '</p>' +
          '<div class="dish-row__meta">' +
            '<span>' + item.weight + '</span>' +
            tags +
          '</div>' +
        '</article>'
      );
    }).join("");
  }

  function formatSeats(n) {
    if (n === 1) return n + " гость";
    if (n >= 2 && n <= 4) return n + " гостя";
    return n + " гостей";
  }

  function isTableBusy(table) {
    return table.busySlots.indexOf(state.timeSlot) !== -1;
  }

  function ensureAvailableSelection() {
    const tables = window.KorenCore.TABLES;
    const current = tables.find(function (t) { return t.id === state.selectedTableId; });
    if (!current || isTableBusy(current)) {
      const firstFree = tables.find(function (t) { return !isTableBusy(t); });
      if (firstFree) state.selectedTableId = firstFree.id;
    }
  }

  function renderHallMap() {
    ensureAvailableSelection();
    const wrap = document.getElementById("hallSvgWrap");
    if (!wrap) return;

    const tables = window.KorenCore.TABLES;
    const tableNodes = tables.map(function (t) {
      const busy = isTableBusy(t);
      const selected = t.id === state.selectedTableId;
      const dimmed = state.activeZone !== "all" && t.zone !== state.activeZone;

      let fill = "#241C18";
      let stroke = "#8D7F74";
      let textColor = "#F3EBE0";
      if (busy) {
        fill = "#191311";
        stroke = "#473C35";
        textColor = "#75675E";
      } else if (selected) {
        fill = "#D9622B";
        stroke = "#F3EBE0";
        textColor = "#FFFBF7";
      }

      const cx = t.x + t.w / 2;
      const cy = t.y + t.h / 2;

      return (
        '<g class="svg-table' + (busy ? " is-occupied" : "") + '" data-table-id="' + t.id + '" role="button" tabindex="' + (busy ? "-1" : "0") + '" aria-label="Стол ' + t.id + ', ' + t.zoneLabel + ', до ' + t.seats + ' гостей, ' + (busy ? "занят" : "свободен") + '" opacity="' + (dimmed ? "0.28" : "1") + '">' +
          '<rect x="' + t.x + '" y="' + t.y + '" width="' + t.w + '" height="' + t.h + '" rx="4" fill="' + fill + '" stroke="' + stroke + '" stroke-width="' + (selected ? "2.4" : "1.4") + '"/>' +
          '<text x="' + cx + '" y="' + (cy - 3) + '" text-anchor="middle" fill="' + textColor + '" font-family="Golos Text, sans-serif" font-size="13" font-weight="600">' + t.id + '</text>' +
          '<text x="' + cx + '" y="' + (cy + 14) + '" text-anchor="middle" fill="' + textColor + '" font-family="Golos Text, sans-serif" font-size="11" opacity="0.9">' + (busy ? "занят" : formatSeats(t.seats)) + '</text>' +
        '</g>'
      );
    }).join("");

    wrap.innerHTML =
      '<svg viewBox="0 0 600 400" role="img" aria-label="Интерактивная схема зала ресторана Корень и Огонь">' +
        '<rect x="0" y="0" width="600" height="400" fill="#120E0C"/>' +
        '<rect x="20" y="20" width="560" height="360" fill="none" stroke="rgba(243,235,224,0.18)" stroke-width="1.5"/>' +

        /* Open Hearth Zone */
        '<rect x="76" y="34" width="328" height="44" rx="3" fill="#2A1710" stroke="#D9622B" stroke-width="1.5"/>' +
        '<rect x="176" y="42" width="128" height="10" rx="2" fill="#D9622B" opacity="0.75"/>' +
        '<text x="240" y="68" text-anchor="middle" fill="#F3EBE0" font-family="Golos Text, sans-serif" font-size="11">ОТКРЫТАЯ ДРОВЯНАЯ ПЕЧЬ 380 °C</text>' +

        /* Zone dividers */
        '<line x1="60" y1="200" x2="452" y2="200" stroke="rgba(243,235,224,0.12)" stroke-dasharray="5 5"/>' +
        '<line x1="454" y1="34" x2="454" y2="366" stroke="rgba(217,98,43,0.34)" stroke-dasharray="4 4"/>' +

        /* Zone headings */
        '<text x="76" y="106" fill="#D9622B" font-family="Golos Text, sans-serif" font-size="10">У ПЕЧИ</text>' +
        '<text x="76" y="218" fill="#B9ABA0" font-family="Golos Text, sans-serif" font-size="10">ОСНОВНОЙ ЗАЛ</text>' +
        '<text x="472" y="112" fill="#D9622B" font-family="Golos Text, sans-serif" font-size="10">CHEF\u2019S TABLE</text>' +

        /* Wine wall cue */
        '<rect x="34" y="236" width="18" height="118" rx="2" fill="#1F1815" stroke="rgba(243,235,224,0.22)"/>' +
        '<text x="43" y="295" text-anchor="middle" fill="#8D7F74" font-family="Golos Text, sans-serif" font-size="9" transform="rotate(-90 43 295)">ВИННЫЙ ШКАФ</text>' +

        tableNodes +
      '</svg>';

    wrap.querySelectorAll("[data-table-id]").forEach(function (node) {
      function selectHandler() {
        const id = node.getAttribute("data-table-id");
        const tbl = tables.find(function (t) { return t.id === id; });
        if (!tbl || isTableBusy(tbl)) return;
        state.selectedTableId = id;
        renderHallMap();
        renderSelectedBox();
      }
      node.addEventListener("click", selectHandler);
      node.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          selectHandler();
        }
      });
    });

    renderSelectedBox();
  }

  function renderSelectedBox() {
    const tbl = window.KorenCore.TABLES.find(function (t) { return t.id === state.selectedTableId; });
    const titleEl = document.getElementById("selectedTableTitle");
    const noteEl = document.getElementById("selectedTableNote");
    const guestsSelect = document.getElementById("resGuests");
    if (!tbl) return;

    if (titleEl) {
      titleEl.textContent = "Стол " + tbl.id + " / " + tbl.zoneLabel + " (до " + tbl.seats + " гостей)";
    }
    if (noteEl) {
      noteEl.textContent = tbl.note + " Посадка на " + state.timeSlot + ".";
    }
    if (guestsSelect && Number(guestsSelect.value) > tbl.seats) {
      guestsSelect.value = String(tbl.seats);
    }
  }

  function bindEvents() {
    document.querySelectorAll("[data-menu-tab]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.activeTab = btn.getAttribute("data-menu-tab");
        renderMenuTab();
      });
    });

    document.querySelectorAll("[data-zone-filter]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.activeZone = btn.getAttribute("data-zone-filter");
        document.querySelectorAll("[data-zone-filter]").forEach(function (b) {
          const active = b === btn;
          b.classList.toggle("is-active", active);
          b.setAttribute("aria-pressed", String(active));
        });
        renderHallMap();
      });
    });

    document.querySelectorAll("[data-time-slot]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.timeSlot = btn.getAttribute("data-time-slot");
        document.querySelectorAll("[data-time-slot]").forEach(function (b) {
          const active = b === btn;
          b.classList.toggle("is-active", active);
          b.setAttribute("aria-pressed", String(active));
        });
        renderHallMap();
      });
    });

    const dateInput = document.getElementById("resDate");
    if (dateInput && !dateInput.value) {
      const tomorrow = new Date(Date.now() + 86400000);
      dateInput.value = tomorrow.toISOString().slice(0, 10);
    }

    const form = document.getElementById("reserveForm");
    const confirmBox = document.getElementById("bookingConfirm");
    if (form && confirmBox) {
      form.addEventListener("submit", function (e) {
        e.preventDefault();
        const tbl = window.KorenCore.TABLES.find(function (t) { return t.id === state.selectedTableId; });
        const guestName = (document.getElementById("resName").value || "Гость").trim();
        const guests = document.getElementById("resGuests").value;
        const dateVal = document.getElementById("resDate").value || "ближайший вечер";
        const allergy = (document.getElementById("resAllergy").value || "не указаны").trim();
        const code = "KO-" + tbl.id + "-" + state.timeSlot.replace(":", "");

        confirmBox.hidden = false;
        confirmBox.innerHTML =
          '<div class="booking-confirm__head">Локальное подтверждение / Код ' + code + '</div>' +
          '<div><strong>' + guestName + '</strong>, выбран стол <strong>' + tbl.id + '</strong> (' + tbl.zoneLabel + ') на <strong>' + guests + ' гостей</strong>.</div>' +
          '<div class="mono" style="margin-top:6px;font-size:12px;">Дата: ' + dateVal + ' / Время: ' + state.timeSlot + '</div>' +
          '<div style="margin-top:6px;font-size:13px;color:#594D46;">Пожелания и аллергии: ' + allergy + '.</div>' +
          '<div style="margin-top:8px;font-size:12px;color:#786A61;">Локальная демонстрация интерфейса: данные брони никуда не отправляются.</div>';
      });
    }
  }

  document.addEventListener("DOMContentLoaded", function () {
    bindEvents();
    renderMenuTab();
    renderHallMap();
  });
})();
