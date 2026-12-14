/* ЛУЧ.АРХ: Главная страница (Фотометрическая лаборатория, Анатомия, Заявка) */
(function () {
  "use strict";

  const KELVINS = {
    "2200": {
      hex: "#F5A64B",
      core: "#FFF3DC",
      rgb: "245, 166, 75",
      scene: "Ресторан",
      desc: "Янтарный вечерний",
      tint: 0.78,
      litSepia: 0.42,
      litHue: -8
    },
    "3000": {
      hex: "#F8CA88",
      core: "#FFF8EA",
      rgb: "248, 202, 136",
      scene: "Резиденция",
      desc: "Тёплый жилой",
      tint: 0.56,
      litSepia: 0.22,
      litHue: -3
    },
    "4000": {
      hex: "#F4F6FA",
      core: "#FFFFFF",
      rgb: "244, 246, 250",
      scene: "Галерея",
      desc: "Нейтральный музей",
      tint: 0.30,
      litSepia: 0.02,
      litHue: 0
    },
    "5600": {
      hex: "#B8D6FF",
      core: "#F4F9FF",
      rgb: "184, 214, 255",
      scene: "Студия",
      desc: "Дневной студийный",
      tint: 0.62,
      litSepia: 0.08,
      litHue: 185
    }
  };

  const BEAMS = {
    "15": {
      label: "15° Spot",
      diameter: 0.84,
      baseLux: 1480,
      poly: "666,86 688,86 792,695 562,695",
      wall: { cx: 676, cy: 385, rx: 88, ry: 195 },
      floor: { cx: 676, cy: 642, rx: 132, ry: 48 },
      maskRx: "18%",
      maskRy: "58%",
      gridLeft: 562,
      gridRight: 792,
      catalogAngle: "narrow"
    },
    "36": {
      label: "36° Flood",
      diameter: 2.08,
      baseLux: 420,
      poly: "660,86 694,86 960,710 394,710",
      wall: { cx: 668, cy: 405, rx: 215, ry: 235 },
      floor: { cx: 676, cy: 642, rx: 288, ry: 88 },
      maskRx: "34%",
      maskRy: "66%",
      gridLeft: 394,
      gridRight: 960,
      catalogAngle: "medium"
    },
    "60": {
      label: "60° Wall-Wash",
      diameter: 3.69,
      baseLux: 185,
      poly: "654,86 700,86 1152,725 202,725",
      wall: { cx: 625, cy: 418, rx: 410, ry: 275 },
      floor: { cx: 676, cy: 638, rx: 475, ry: 126 },
      maskRx: "56%",
      maskRy: "76%",
      gridLeft: 202,
      gridRight: 1152,
      catalogAngle: "wide"
    }
  };

  const ANATOMY_NODES = {
    "1": {
      tag: "Узел 1: Вторичная оптика",
      title: "Оптическая линза TIR",
      text: "Литая оптика из оптического ПММА с полным внутренним отражением формирует чистую границу светового пятна без цветных ореолов и паразитной засветки потолка.",
      metrics: [
        { val: "94%", lbl: "Оптический КПД" },
        { val: "12-60°", lbl: "Сменные линзы" },
        { val: "SDCM < 2", lbl: "Точность бина" }
      ]
    },
    "2": {
      tag: "Узел 2: Теплоотвод",
      title: "Радиатор CNC 6063-T5",
      text: "Цельнофрезерованный алюминиевый корпус работает как пассивный теплообменник. Кристалл светодиода удерживается ниже 68°C без вентиляторов и шума.",
      metrics: [
        { val: "50 000 ч", lbl: "Ресурс L90 / B10" },
        { val: "< 68°C", lbl: "Температура COB" },
        { val: "0 дБ", lbl: "Пассивное охлаждение" }
      ]
    },
    "3": {
      tag: "Узел 3: Питание и сценарии",
      title: "Драйвер DALI-2",
      text: "Интегрированный в трековый адаптер цифровой драйвер обеспечивает логарифмическое диммирование от 0.1% до 100% без мерцания на фото и видео.",
      metrics: [
        { val: "< 0.3%", lbl: "Коэфф. пульсации" },
        { val: "20 кГц", lbl: "Частота ШИМ" },
        { val: "DALI-2", lbl: "KNX и Casambi" }
      ]
    },
    "4": {
      tag: "Узел 4: Визуальный комфорт",
      title: "Антибликовая бленда UGR < 13",
      text: "Глубокий тёмный тубус и анодированная сотовая решётка отсекают прямой взгляд на источник света под углом 38°. Светильник виден только через результат на поверхностях.",
      metrics: [
        { val: "UGR < 13", lbl: "Индекс ослеплённости" },
        { val: "38°", lbl: "Угол защитной отсечки" },
        { val: "RAL 9005", lbl: "Глубокий мат внутри" }
      ]
    }
  };

  function initPhotometricLab() {
    const labSection = document.getElementById("lab");
    if (!labSection) return;

    const state = {
      kelvin: "3000",
      angle: "36",
      dimming: 85,
      cri: "98",
      showGrid: true
    };

    const stage = document.getElementById("labStage");
    const consoleEl = document.getElementById("labConsole");
    const beamPoly = document.getElementById("beamConePoly");
    const beamWall = document.getElementById("beamWallGlow");
    const beamFloor = document.getElementById("beamFloorPool");
    const beamAperture = document.getElementById("beamAperture");
    const beamApertureGlow = document.getElementById("beamApertureGlow");
    const stop1 = document.getElementById("beamStop1");
    const stop2 = document.getElementById("beamStop2");
    const stop3 = document.getElementById("beamStop3");
    const radStopCore = document.getElementById("radStopCore");
    const radStop1 = document.getElementById("radStop1");
    const radStop2 = document.getElementById("radStop2");

    const gridLeftLine = document.getElementById("gridLeftLine");
    const gridRightLine = document.getElementById("gridRightLine");
    const gridSpanLine = document.getElementById("gridSpanLine");
    const gridSpanText = document.getElementById("gridSpanText");
    const gridAngleText = document.getElementById("gridAngleText");

    const telLux = document.getElementById("telLux");
    const telDia = document.getElementById("telDia");
    const telKelvin = document.getElementById("telKelvin");
    const telKelvinSub = document.getElementById("telKelvinSub");
    const telCri = document.getElementById("telCri");
    const telCriSub = document.getElementById("telCriSub");
    const dimReadout = document.getElementById("dimReadout");
    const catalogLink = document.getElementById("labCatalogLink");

    function render() {
      const k = KELVINS[state.kelvin];
      const b = BEAMS[state.angle];
      const dimFrac = state.dimming / 100;
      const lux = Math.round(b.baseLux * dimFrac);
      const watts = (18 * dimFrac).toFixed(1);

      labSection.style.setProperty("--lab-kelvin", k.hex);
      labSection.style.setProperty("--lab-rgb", k.rgb);
      labSection.style.setProperty("--lab-shadow-ambient", (0.20 + dimFrac * 0.22).toFixed(2));
      labSection.style.setProperty("--lab-mask-rx", b.maskRx);
      labSection.style.setProperty("--lab-mask-ry", b.maskRy);
      const litBright = (0.72 + dimFrac * 0.62).toFixed(2);
      const litSat = state.cri === "98" ? "1.18" : "0.62";
      labSection.style.setProperty(
        "--lab-lit-filter",
        "brightness(" + litBright + ") sepia(" + k.litSepia + ") hue-rotate(" + k.litHue + "deg) saturate(" + litSat + ") contrast(1.10)"
      );
      labSection.style.setProperty("--lab-lit-opacity", (0.24 + dimFrac * 0.74).toFixed(2));
      labSection.style.setProperty("--lab-tint-opacity", (k.tint * (0.28 + dimFrac * 0.70)).toFixed(2));

      document.documentElement.style.setProperty("--kelvin-accent", k.hex);
      document.documentElement.style.setProperty("--kelvin-rgb", k.rgb);

      const coneOpacity = (0.08 + dimFrac * 0.34).toFixed(2);
      const poolOpacity = (0.14 + dimFrac * 0.56).toFixed(2);

      stop1.setAttribute("stop-color", k.core);
      stop2.setAttribute("stop-color", k.hex);
      stop3.setAttribute("stop-color", k.hex);
      if (radStopCore) radStopCore.setAttribute("stop-color", k.core);
      radStop1.setAttribute("stop-color", k.hex);
      radStop2.setAttribute("stop-color", k.hex);
      beamAperture.setAttribute("fill", k.core);
      if (beamApertureGlow) {
        beamApertureGlow.setAttribute("fill", k.hex);
        beamApertureGlow.setAttribute("opacity", (0.25 + dimFrac * 0.72).toFixed(2));
      }

      beamPoly.setAttribute("points", b.poly);
      beamPoly.setAttribute("opacity", coneOpacity);

      beamWall.setAttribute("cx", String(b.wall.cx));
      beamWall.setAttribute("cy", String(b.wall.cy));
      beamWall.setAttribute("rx", String(b.wall.rx));
      beamWall.setAttribute("ry", String(b.wall.ry));
      beamWall.setAttribute("opacity", poolOpacity);

      beamFloor.setAttribute("cx", String(b.floor.cx));
      beamFloor.setAttribute("cy", String(b.floor.cy));
      beamFloor.setAttribute("rx", String(b.floor.rx));
      beamFloor.setAttribute("ry", String(b.floor.ry));
      beamFloor.setAttribute("opacity", (dimFrac * 0.46).toFixed(2));

      gridLeftLine.setAttribute("x2", String(b.gridLeft));
      gridRightLine.setAttribute("x2", String(b.gridRight));
      gridSpanLine.setAttribute("x1", String(b.gridLeft));
      gridSpanLine.setAttribute("x2", String(b.gridRight));
      gridSpanText.textContent = "Пятно: " + b.diameter.toFixed(2) + " м (H = 3.2 м)";
      gridAngleText.textContent = b.label;

      telLux.textContent = new Intl.NumberFormat("ru-RU").format(lux) + " lx";
      telDia.textContent = b.diameter.toFixed(2) + " м";
      telKelvin.textContent = state.kelvin + "K";
      telKelvinSub.textContent = k.desc;

      if (state.cri === "98") {
        telCri.textContent = "CRI 98+";
        telCriSub.textContent = "R9 94 / Музейный спектр";
        consoleEl.classList.add("cri-98");
        consoleEl.classList.remove("cri-80");
      } else {
        telCri.textContent = "CRI 80";
        telCriSub.textContent = "R9 18 / Провал красных тонов";
        consoleEl.classList.add("cri-80");
        consoleEl.classList.remove("cri-98");
      }

      dimReadout.textContent = state.dimming + "% / " + watts + " Вт";
      stage.classList.toggle("show-grid", state.showGrid);
      catalogLink.setAttribute("href", "catalog/?angle=" + b.catalogAngle);

      labSection.querySelectorAll("[data-kelvin]").forEach(function (btn) {
        const active = btn.getAttribute("data-kelvin") === state.kelvin;
        btn.classList.toggle("is-active", active);
        btn.setAttribute("aria-pressed", String(active));
      });

      labSection.querySelectorAll("[data-angle]").forEach(function (btn) {
        const active = btn.getAttribute("data-angle") === state.angle;
        btn.classList.toggle("is-active", active);
        btn.setAttribute("aria-pressed", String(active));
      });

      labSection.querySelectorAll("[data-cri]").forEach(function (btn) {
        const active = btn.getAttribute("data-cri") === state.cri;
        btn.classList.toggle("is-active", active);
        btn.setAttribute("aria-pressed", String(active));
      });
    }

    labSection.querySelectorAll("[data-kelvin]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.kelvin = btn.getAttribute("data-kelvin");
        render();
      });
    });

    labSection.querySelectorAll("[data-angle]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.angle = btn.getAttribute("data-angle");
        render();
      });
    });

    labSection.querySelectorAll("[data-cri]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.cri = btn.getAttribute("data-cri");
        render();
      });
    });

    const dimSlider = document.getElementById("dimSlider");
    if (dimSlider) {
      dimSlider.addEventListener("input", function () {
        state.dimming = Number(dimSlider.value);
        render();
      });
    }

    const gridToggle = document.getElementById("gridToggle");
    if (gridToggle) {
      gridToggle.addEventListener("change", function () {
        state.showGrid = gridToggle.checked;
        render();
      });
    }

    render();
  }

  function initAnatomy() {
    const section = document.getElementById("anatomy");
    if (!section) return;

    const tagEl = document.getElementById("anatomyTag");
    const titleEl = document.getElementById("anatomyTitle");
    const textEl = document.getElementById("anatomyText");
    const metricsEl = document.getElementById("anatomyMetrics");

    function selectNode(id) {
      const data = ANATOMY_NODES[id];
      if (!data) return;

      tagEl.textContent = data.tag;
      titleEl.textContent = data.title;
      textEl.textContent = data.text;
      metricsEl.innerHTML = data.metrics.map(function (m) {
        return (
          '<div>' +
            '<div class="anatomy-metric__val">' + m.val + '</div>' +
            '<div class="anatomy-metric__lbl">' + m.lbl + '</div>' +
          '</div>'
        );
      }).join("");

      section.querySelectorAll("[data-node]").forEach(function (el) {
        const active = el.getAttribute("data-node") === id;
        el.classList.toggle("is-active", active);
        if (el.tagName === "BUTTON") {
          el.setAttribute("aria-pressed", String(active));
        }
      });

      section.querySelectorAll("[data-zone]").forEach(function (zone) {
        zone.classList.toggle("is-active", zone.getAttribute("data-zone") === id);
      });
    }

    section.querySelectorAll("[data-node]").forEach(function (el) {
      el.addEventListener("click", function () {
        selectNode(el.getAttribute("data-node"));
      });
      el.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          selectNode(el.getAttribute("data-node"));
        }
      });
    });

    selectNode("1");
  }

  function initInquiryForm() {
    const form = document.getElementById("inquiryForm");
    const status = document.getElementById("inquiryStatus");
    if (!form || !status) return;

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      const name = (form.elements.name.value || "").trim();
      const contact = (form.elements.contact.value || "").trim();
      const space = form.elements.space.value;
      const area = (form.elements.area.value || "").trim();

      if (name.length < 2 || contact.length < 4) {
        status.hidden = false;
        status.classList.add("form-status--error");
        status.textContent = "Укажите имя и контакт (Telegram или электронную почту) для демонстрационной проверки формы.";
        return;
      }

      const spec = window.LuchCore ? window.LuchCore.readSpec() : [];
      const specNote = spec.length > 0
        ? " К расчёту прикреплено позиций из каталога: " + spec.reduce(function (s, x) { return s + x.qty; }, 0) + " шт."
        : "";

      status.hidden = false;
      status.classList.remove("form-status--error");
      status.textContent =
        "Демонстрационная заявка проверена локально: " + name + ", объект «" + space + "»" +
        (area ? ", площадь " + area + " м²" : "") + "." + specNote +
        " Внешняя отправка данных в демонстрационном режиме отключена.";
    });
  }

  document.addEventListener("DOMContentLoaded", function () {
    initPhotometricLab();
    initAnatomy();
    initInquiryForm();
  });
})();
