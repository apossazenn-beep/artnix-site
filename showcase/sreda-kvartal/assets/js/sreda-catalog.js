/* СРЕДА КВАРТАЛ: Каталог 6 проектов, фильтры и выдвижной <dialog> план */
(function () {
  "use strict";

  const filters = {
    area: "all",
    floors: "all",
    bedrooms: "all"
  };

  function getFiltered() {
    return window.SredaCore.CATALOG_PROJECTS.filter(function (p) {
      if (filters.area !== "all" && p.areaBand !== filters.area) return false;
      if (filters.floors !== "all" && String(p.floors) !== filters.floors) return false;
      if (filters.bedrooms !== "all" && String(p.bedrooms) !== filters.bedrooms) return false;
      return true;
    });
  }

  function openPlanDrawer(projectId) {
    const project = window.SredaCore.CATALOG_PROJECTS.find(function (p) { return p.id === projectId; });
    const dialog = document.getElementById("planDialog");
    if (!project || !dialog) return;

    const codeEl = document.getElementById("dialogCode");
    const titleEl = document.getElementById("dialogTitle");
    const summaryEl = document.getElementById("dialogSummary");
    const svgHost = document.getElementById("dialogPlanSvg");
    const specsEl = document.getElementById("dialogSpecs");
    const roomsEl = document.getElementById("dialogRooms");
    const cfgLink = document.getElementById("dialogConfigLink");

    if (codeEl) codeEl.textContent = project.code + " / " + project.footprint;
    if (titleEl) titleEl.textContent = project.name;
    if (summaryEl) summaryEl.textContent = project.summary;
    if (svgHost) {
      svgHost.innerHTML = window.SredaCore.renderFloorPlanSVG({
        seriesId: project.seriesKey,
        sauna: project.defaultOpts.sauna,
        terrace: project.defaultOpts.terrace,
        void: project.defaultOpts.void,
        facadeColor: "#B58453"
      });
    }
    if (specsEl) {
      specsEl.innerHTML =
        '<div class="est-cell"><div class="est-cell__k">Общая площадь</div><div class="est-cell__v">' + project.area + ' м²</div></div>' +
        '<div class="est-cell"><div class="est-cell__k">Срок монтажа</div><div class="est-cell__v">' + project.days + ' дней</div></div>' +
        '<div class="est-cell"><div class="est-cell__k">Тёплый контур</div><div class="est-cell__v">' + window.SredaCore.formatRub(project.price) + '</div></div>';
    }
    if (roomsEl) {
      roomsEl.innerHTML = project.rooms.map(function (r) {
        return '<tr><td>' + r.name + '</td><td>' + r.area + ' м²</td></tr>';
      }).join("");
    }
    if (cfgLink) {
      cfgLink.setAttribute("href", "../?series=" + project.seriesKey + "#configurator");
    }

    if (typeof dialog.showModal === "function") {
      dialog.showModal();
    } else {
      dialog.setAttribute("open", "");
    }
  }

  function renderCatalog() {
    const grid = document.getElementById("catalogGrid");
    const countEl = document.getElementById("catalogCount");
    if (!grid) return;

    const list = getFiltered();
    if (countEl) {
      countEl.textContent = "Показано проектов: " + list.length + " из " + window.SredaCore.CATALOG_PROJECTS.length;
    }

    if (!list.length) {
      grid.innerHTML =
        '<div style="grid-column:1 / -1;padding:32px;border:1px solid var(--line);background:var(--stone-card);">' +
          '<p style="margin:0 0 12px;font-size:16px;color:var(--moss);">По выбранным фильтрам проектов нет.</p>' +
          '<button type="button" class="btn btn--outline btn--sm" id="resetCatalogFilters">Сбросить фильтры</button>' +
        '</div>';
      const resetBtn = document.getElementById("resetCatalogFilters");
      if (resetBtn) {
        resetBtn.addEventListener("click", resetFilters);
      }
      return;
    }

    grid.innerHTML = list.map(function (p) {
      return (
        '<article class="series-card">' +
          '<div class="series-card__media">' +
            '<img class="series-card__img" src="' + p.image + '" width="800" height="600" alt="Архитектурный дом ' + p.name + '" loading="lazy">' +
          '</div>' +
          '<div class="series-card__body">' +
            '<div class="series-card__top">' +
              '<h2 class="series-card__title">' + p.name + '</h2>' +
              '<span class="series-card__area">' + p.area + ' м²</span>' +
            '</div>' +
            '<p class="series-card__desc">' + p.summary + '</p>' +
            '<div class="series-card__specs">' +
              '<div><div class="spec-kv__k">Этажность</div><div class="spec-kv__v">' + (p.floors === 1 ? "1 этаж" : "2 этажа") + '</div></div>' +
              '<div><div class="spec-kv__k">Спальни</div><div class="spec-kv__v">' + p.bedrooms + ' спальни</div></div>' +
              '<div><div class="spec-kv__k">Пятно дома</div><div class="spec-kv__v">' + p.footprint + '</div></div>' +
              '<div><div class="spec-kv__k">Сборка CLT</div><div class="spec-kv__v">' + p.days + ' дней</div></div>' +
            '</div>' +
          '</div>' +
          '<div class="series-card__foot">' +
            '<span class="series-card__price">от ' + window.SredaCore.formatRub(p.price) + '</span>' +
            '<button type="button" class="btn btn--primary btn--sm" data-open-plan="' + p.id + '">План дома</button>' +
          '</div>' +
        '</article>'
      );
    }).join("");

    grid.querySelectorAll("[data-open-plan]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        openPlanDrawer(btn.getAttribute("data-open-plan"));
      });
    });
  }

  function resetFilters() {
    filters.area = "all";
    filters.floors = "all";
    filters.bedrooms = "all";
    document.querySelectorAll("[data-filter-type]").forEach(function (btn) {
      const isAll = btn.getAttribute("data-filter-val") === "all";
      btn.classList.toggle("is-active", isAll);
      btn.setAttribute("aria-pressed", String(isAll));
    });
    renderCatalog();
  }

  function bindCatalogEvents() {
    document.querySelectorAll("[data-filter-type]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        const type = btn.getAttribute("data-filter-type");
        const val = btn.getAttribute("data-filter-val");
        filters[type] = val;
        document.querySelectorAll('[data-filter-type="' + type + '"]').forEach(function (b) {
          const active = b === btn;
          b.classList.toggle("is-active", active);
          b.setAttribute("aria-pressed", String(active));
        });
        renderCatalog();
      });
    });

    const dialog = document.getElementById("planDialog");
    if (dialog) {
      dialog.querySelectorAll("[data-close-plan]").forEach(function (btn) {
        btn.addEventListener("click", function () { dialog.close(); });
      });
      dialog.addEventListener("click", function (e) {
        if (e.target === dialog) dialog.close();
      });
    }
  }

  document.addEventListener("DOMContentLoaded", function () {
    bindCatalogEvents();
    renderCatalog();
  });
})();
