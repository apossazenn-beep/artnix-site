/* ЛУЧ.АРХ: Каталог светильников (8 моделей, мульти-фильтры, drawer + полярная КСС) */
(function () {
  "use strict";

  const MODELS = [
    {
      id: "t15",
      code: "LA-T15",
      name: "ЛУЧ-Т15 Спот",
      mount: "track",
      mountLabel: "Трековый 48В",
      angle: 15,
      angleBand: "narrow",
      lumens: 1150,
      watts: 14,
      cri: "98+ (R9 94)",
      ugr: "11",
      ip: "IP20",
      cd: 8400,
      dims: "Ø54 x 138 мм",
      control: "DALI-2 / Casambi",
      price: 18400,
      summary: "Узколучевой поворотный спот с оптической линзой TIR и глубоким антибликовым тубусом для выделения картин, скульптур и обеденных столов.",
      svgType: "spot"
    },
    {
      id: "m36",
      code: "LA-M36",
      name: "ЛУЧ-М36 Магнитный трек",
      mount: "track",
      mountLabel: "Трековый 48В",
      angle: 36,
      angleBand: "medium",
      lumens: 1680,
      watts: 18,
      cri: "97+ (R9 91)",
      ugr: "13",
      ip: "IP20",
      cd: 3620,
      dims: "180 x 26 x 48 мм",
      control: "DALI-2 / 0-10В",
      price: 21900,
      summary: "Линейный модуль с шестью микролинзами в тёмных ячейках. Даёт мягкий равномерный свет в жилых интерьерах и рабочих зонах без видимой точки свечения.",
      svgType: "magnetic"
    },
    {
      id: "w60",
      code: "LA-W60",
      name: "ЛУЧ-W60 Стенной залив",
      mount: "recessed",
      mountLabel: "Встраиваемый",
      angle: 60,
      angleBand: "wide",
      lumens: 2240,
      watts: 24,
      cri: "98+ (R9 93)",
      ugr: "14",
      ip: "IP40",
      cd: 1940,
      dims: "165 x 68 x 84 мм",
      control: "DALI-2 / Casambi",
      price: 24500,
      summary: "Асимметричный wall-washer для ровной вертикальной засветки бетонных, каменных и выставочных стен от самого карниза до пола.",
      svgType: "wallwash"
    },
    {
      id: "r24",
      code: "LA-R24",
      name: "ЛУЧ-Р24 Встраиваемый безрамочный",
      mount: "recessed",
      mountLabel: "Встраиваемый",
      angle: 36,
      angleBand: "medium",
      lumens: 1320,
      watts: 15,
      cri: "98+ (R9 94)",
      ugr: "10",
      ip: "IP44",
      cd: 2890,
      dims: "Ø78 x 92 мм",
      control: "DALI-2 / Triac",
      price: 16800,
      summary: "Безрамочный гипсовый монтаж под шпаклёвку. Светодиод утоплен на 42 мм, поэтому потолок остаётся визуально чистым при любом угле взгляда.",
      svgType: "trimless"
    },
    {
      id: "l120",
      code: "LA-L120",
      name: "ЛУЧ-Л120 Линейный профиль",
      mount: "pendant",
      mountLabel: "Подвесной",
      angle: 60,
      angleBand: "wide",
      lumens: 3400,
      watts: 36,
      cri: "96+ (R9 88)",
      ugr: "15",
      ip: "IP20",
      cd: 2150,
      dims: "1200 x 32 x 58 мм",
      control: "DALI-2 двухканальный",
      price: 34200,
      summary: "Архитектурный подвесной профиль из анодированного алюминия с раздельным управлением нижним рабочим и верхним отражённым светом.",
      svgType: "linear"
    },
    {
      id: "p18",
      code: "LA-P18",
      name: "ЛУЧ-П18 Подвесной цилиндр",
      mount: "pendant",
      mountLabel: "Подвесной",
      angle: 18,
      angleBand: "narrow",
      lumens: 1080,
      watts: 12,
      cri: "98+ (R9 95)",
      ugr: "11",
      ip: "IP20",
      cd: 6950,
      dims: "Ø46 x 280 мм",
      control: "DALI-2 / Casambi",
      price: 19600,
      summary: "Тонкий вертикальный подвес на коаксиальном тросе для ресторанов, кухонных островов и высоких атриумов. Формирует камерное пятно прямо на столешнице.",
      svgType: "pendant"
    },
    {
      id: "a12",
      code: "LA-A12",
      name: "ЛУЧ-А12 Музейный зум",
      mount: "track",
      mountLabel: "Трековый 48В",
      angle: 12,
      angleBand: "narrow",
      lumens: 980,
      watts: 14,
      cri: "99 (R9 97)",
      ugr: "9",
      ip: "IP20",
      cd: 11200,
      dims: "Ø62 x 162 мм",
      control: "DALI-2 / Локальный диммер",
      price: 29800,
      summary: "Прецизионный галерейный проектор с механическим кольцом фокусировки и кадрирующими шторками. Максимальный индекс цветопередачи CRI 99.",
      svgType: "museum"
    },
    {
      id: "f40",
      code: "LA-F40",
      name: "ЛУЧ-F40 Фасадный",
      mount: "facade",
      mountLabel: "Фасадный IP67",
      angle: 15,
      angleBand: "narrow",
      lumens: 2850,
      watts: 28,
      cri: "92+ (R9 76)",
      ugr: "12",
      ip: "IP67 / IK09",
      cd: 16400,
      dims: "Ø94 x 154 мм",
      control: "DALI-2 / DMX512",
      price: 27400,
      summary: "Герметичный архитектурный прожектор для ночной подсветки колонн, бетонных фасадов и ландшафтных стен при температуре от -40°C до +50°C.",
      svgType: "facade"
    }
  ];

  const KELVIN_COLORS = {
    "2700K": "#F6B564",
    "3000K": "#F8CA88",
    "4000K": "#F4F6FA"
  };

  function renderFixtureSVG(type) {
    const photos = {
      spot: "/showcase/luch-arch/assets/img/products/prod_spot.webp",
      museum: "/showcase/luch-arch/assets/img/products/prod_spot.webp",
      facade: "/showcase/luch-arch/assets/img/products/prod_spot.webp",
      magnetic: "/showcase/luch-arch/assets/img/products/prod_magnetic.webp",
      wallwash: "/showcase/luch-arch/assets/img/products/prod_wallwash.webp",
      trimless: "/showcase/luch-arch/assets/img/products/prod_wallwash.webp",
      pendant: "/showcase/luch-arch/assets/img/products/prod_pendant.webp",
      linear: "/showcase/luch-arch/assets/img/products/prod_pendant.webp"
    };
    const src = photos[type] || photos.spot;
    return '<img src="' + src + '" alt="Архитектурный светильник ЛУЧ.АРХ" loading="lazy" style="width:100%;height:100%;object-fit:cover;border-radius:4px;display:block;">';
  }

  function renderPolarKSS(angleDeg, colorHex) {
    const cx = 90;
    const cy = 22;
    const maxR = 132;
    const halfRad = (angleDeg / 2) * (Math.PI / 180);
    const n = Math.log(0.5) / Math.log(Math.max(0.05, Math.cos(halfRad)));
    const pts = [];

    for (let deg = -85; deg <= 85; deg += 5) {
      const rad = deg * (Math.PI / 180);
      const intensity = Math.pow(Math.max(0, Math.cos(rad)), n);
      const r = maxR * intensity;
      const x = cx + r * Math.sin(rad);
      const y = cy + r * Math.cos(rad);
      pts.push(x.toFixed(1) + "," + y.toFixed(1));
    }

    const polygonPoints = cx + "," + cy + " " + pts.join(" ") + " " + cx + "," + cy;

    return (
      '<svg viewBox="0 0 180 170" width="180" height="170" role="img" aria-label="Кривая силы света ' + angleDeg + ' градусов">' +
        '<g stroke="rgba(242,239,233,0.16)" fill="none" stroke-width="1">' +
          '<path d="M 46 22 A 44 44 0 0 0 134 22"/>' +
          '<path d="M 2 22 A 88 88 0 0 0 178 22"/>' +
          '<path d="M 10 80 A 132 132 0 0 0 170 80" stroke-dasharray="3 3"/>' +
          '<line x1="90" y1="22" x2="90" y2="162"/>' +
          '<line x1="90" y1="22" x2="24" y2="136"/>' +
          '<line x1="90" y1="22" x2="156" y2="136"/>' +
          '<line x1="12" y1="22" x2="168" y2="22"/>' +
        '</g>' +
        '<polygon points="' + polygonPoints + '" fill="' + colorHex + '" fill-opacity="0.28" stroke="' + colorHex + '" stroke-width="2"/>' +
        '<circle cx="90" cy="22" r="3" fill="' + colorHex + '"/>' +
        '<text x="90" y="167" text-anchor="middle" fill="#A4A9B4" font-family="Manrope, sans-serif" font-size="9">0° (макс. кд)</text>' +
        '<text x="16" y="144" fill="#7B818E" font-family="Manrope, sans-serif" font-size="8">30°</text>' +
        '<text x="150" y="144" fill="#7B818E" font-family="Manrope, sans-serif" font-size="8">30°</text>' +
      '</svg>'
    );
  }

  function initCatalog() {
    const grid = document.getElementById("catalogGrid");
    if (!grid) return;

    const state = {
      mount: "all",
      angle: "all",
      query: "",
      sort: "default"
    };

    const params = new URLSearchParams(window.location.search);
    const paramAngle = params.get("angle");
    if (paramAngle && ["narrow", "medium", "wide"].indexOf(paramAngle) !== -1) {
      state.angle = paramAngle;
    }

    const countEl = document.getElementById("catalogCount");
    const searchInput = document.getElementById("catalogSearch");
    const sortSelect = document.getElementById("catalogSort");
    const drawer = document.getElementById("modelDrawer");

    let activeModel = null;
    let selectedKelvin = "3000K";

    function openModelDrawer(model) {
      activeModel = model;
      selectedKelvin = "3000K";
      renderDrawerContent();
      if (typeof drawer.showModal === "function") {
        drawer.showModal();
      } else {
        drawer.setAttribute("open", "");
      }
    }

    function renderDrawerContent() {
      if (!activeModel) return;
      const m = activeModel;
      const kColor = KELVIN_COLORS[selectedKelvin] || "#F8CA88";
      const kSuffix = selectedKelvin.replace("00K", "K");
      const fullCode = m.code + "-" + kSuffix + "-98";

      document.getElementById("drawerTitle").textContent = m.name;
      document.getElementById("drawerCode").textContent = fullCode + " / " + m.mountLabel;
      document.getElementById("drawerSummary").textContent = m.summary;
      document.getElementById("drawerKssChart").innerHTML = renderPolarKSS(m.angle, kColor);
      document.getElementById("drawerKssPeak").textContent = new Intl.NumberFormat("ru-RU").format(m.cd) + " кд";
      document.getElementById("drawerKssAngle").textContent = m.angle + "° (TIR)";
      document.getElementById("drawerPrice").textContent = window.LuchCore.formatRub(m.price);

      document.getElementById("drawerSpecsTable").innerHTML =
        '<tr><th>Световой поток</th><td>' + new Intl.NumberFormat("ru-RU").format(m.lumens) + ' лм</td></tr>' +
        '<tr><th>Мощность системы</th><td>' + m.watts + ' Вт</td></tr>' +
        '<tr><th>Угол оптики</th><td>' + m.angle + '°</td></tr>' +
        '<tr><th>Индекс цветопередачи</th><td>CRI ' + m.cri + '</td></tr>' +
        '<tr><th>Показатель дискомфорта</th><td>UGR < ' + m.ugr + '</td></tr>' +
        '<tr><th>Степень защиты</th><td>' + m.ip + '</td></tr>' +
        '<tr><th>Управление</th><td>' + m.control + '</td></tr>' +
        '<tr><th>Габариты корпуса</th><td>' + m.dims + '</td></tr>';

      drawer.querySelectorAll("[data-drawer-kelvin]").forEach(function (btn) {
        const active = btn.getAttribute("data-drawer-kelvin") === selectedKelvin;
        btn.classList.toggle("is-active", active);
        btn.setAttribute("aria-pressed", String(active));
      });

      const addBtn = document.getElementById("drawerAddSpecBtn");
      addBtn.textContent = "Добавить в световой расчёт";
    }

    function renderGrid() {
      let list = MODELS.filter(function (m) {
        if (state.mount !== "all" && m.mount !== state.mount) return false;
        if (state.angle !== "all" && m.angleBand !== state.angle) return false;
        if (state.query) {
          const hay = (m.name + " " + m.code + " " + m.mountLabel + " " + m.summary).toLowerCase();
          if (hay.indexOf(state.query.toLowerCase()) === -1) return false;
        }
        return true;
      });

      if (state.sort === "lumens-asc") {
        list = list.slice().sort(function (a, b) { return a.lumens - b.lumens; });
      } else if (state.sort === "lumens-desc") {
        list = list.slice().sort(function (a, b) { return b.lumens - a.lumens; });
      } else if (state.sort === "price-asc") {
        list = list.slice().sort(function (a, b) { return a.price - b.price; });
      }

      if (countEl) {
        countEl.textContent = "Показано моделей: " + list.length + " из " + MODELS.length;
      }

      document.querySelectorAll("[data-filter-mount]").forEach(function (btn) {
        const active = btn.getAttribute("data-filter-mount") === state.mount;
        btn.classList.toggle("is-active", active);
        btn.setAttribute("aria-pressed", String(active));
      });

      document.querySelectorAll("[data-filter-angle]").forEach(function (btn) {
        const active = btn.getAttribute("data-filter-angle") === state.angle;
        btn.classList.toggle("is-active", active);
        btn.setAttribute("aria-pressed", String(active));
      });

      if (list.length === 0) {
        grid.innerHTML =
          '<div class="empty-state" style="grid-column:1 / -1;">' +
            '<p style="margin:0 0 12px;">По заданным фильтрам моделей не найдено.</p>' +
            '<button type="button" class="btn btn--ghost btn--sm" id="resetFiltersBtn">Сбросить фильтры</button>' +
          '</div>';
        const resetBtn = document.getElementById("resetFiltersBtn");
        if (resetBtn) {
          resetBtn.addEventListener("click", function () {
            state.mount = "all";
            state.angle = "all";
            state.query = "";
            if (searchInput) searchInput.value = "";
            renderGrid();
          });
        }
        return;
      }

      grid.innerHTML = list.map(function (m) {
        return (
          '<article class="product-card">' +
            '<div class="product-card__visual">' + renderFixtureSVG(m.svgType) + '</div>' +
            '<div class="product-card__body">' +
              '<div class="product-card__code">' + m.code + ' / ' + m.mountLabel + '</div>' +
              '<h2 class="product-card__title">' + m.name + '</h2>' +
              '<div class="product-card__specs">' +
                '<div>Поток <strong>' + new Intl.NumberFormat("ru-RU").format(m.lumens) + ' лм</strong></div>' +
                '<div>Оптика <strong>' + m.angle + '°</strong></div>' +
                '<div>Мощность <strong>' + m.watts + ' Вт</strong></div>' +
                '<div>Защита <strong>' + m.ip + '</strong></div>' +
              '</div>' +
              '<div class="product-card__footer">' +
                '<span class="product-card__price">' + window.LuchCore.formatRub(m.price) + '</span>' +
                '<button type="button" class="btn btn--ghost btn--sm" data-open-model="' + m.id + '">Фотометрия</button>' +
              '</div>' +
            '</div>' +
          '</article>'
        );
      }).join("");

      grid.querySelectorAll("[data-open-model]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          const id = btn.getAttribute("data-open-model");
          const model = MODELS.find(function (x) { return x.id === id; });
          if (model) openModelDrawer(model);
        });
      });
    }

    document.querySelectorAll("[data-filter-mount]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.mount = btn.getAttribute("data-filter-mount");
        renderGrid();
      });
    });

    document.querySelectorAll("[data-filter-angle]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.angle = btn.getAttribute("data-filter-angle");
        renderGrid();
      });
    });

    if (searchInput) {
      searchInput.addEventListener("input", function () {
        state.query = searchInput.value.trim();
        renderGrid();
      });
    }

    if (sortSelect) {
      sortSelect.addEventListener("change", function () {
        state.sort = sortSelect.value;
        renderGrid();
      });
    }

    if (drawer) {
      drawer.querySelectorAll("[data-close-model]").forEach(function (btn) {
        btn.addEventListener("click", function () { drawer.close(); });
      });

      drawer.addEventListener("click", function (e) {
        if (e.target === drawer) drawer.close();
      });

      drawer.querySelectorAll("[data-drawer-kelvin]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          selectedKelvin = btn.getAttribute("data-drawer-kelvin");
          renderDrawerContent();
        });
      });

      const addBtn = document.getElementById("drawerAddSpecBtn");
      if (addBtn) {
        addBtn.addEventListener("click", function () {
          if (!activeModel) return;
          window.LuchCore.addSpecItem({
            id: activeModel.id,
            name: activeModel.name,
            code: activeModel.code,
            kelvin: selectedKelvin,
            watts: activeModel.watts,
            price: activeModel.price,
            qty: 1
          });
          addBtn.textContent = "Добавлено в спецификацию";
        });
      }
    }

    renderGrid();
  }

  document.addEventListener("DOMContentLoaded", initCatalog);
})();
