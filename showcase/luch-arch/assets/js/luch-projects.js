/* ЛУЧ.АРХ: Проекты (День/Вечер) + Интерактивный калькулятор светового проекта */
(function () {
  "use strict";

  const SPACE_CONFIG = {
    gallery: {
      name: "Галерея и музей",
      fixturesPer100: 14,
      accentRatio: 0.45,
      wattsPerUnit: 16,
      unitPrice: 23500,
      optics: "4000K / CRI 99 / 12-15° + Wall-Wash 60°",
      baseDays: 18
    },
    restaurant: {
      name: "Ресторан и бар",
      fixturesPer100: 21,
      accentRatio: 0.52,
      wattsPerUnit: 13,
      unitPrice: 19200,
      optics: "2200-2700K / CRI 98+ / 15-18° UGR < 11",
      baseDays: 14
    },
    residence: {
      name: "Современная резиденция",
      fixturesPer100: 17,
      accentRatio: 0.35,
      wattsPerUnit: 15,
      unitPrice: 18600,
      optics: "3000K / CRI 98+ / Магнитный трек 48В + 36°",
      baseDays: 14
    },
    office: {
      name: "Архитектурный офис",
      fixturesPer100: 12,
      accentRatio: 0.25,
      wattsPerUnit: 26,
      unitPrice: 26400,
      optics: "4000K / CRI 96+ / Линейный 60° UGR < 15",
      baseDays: 16
    }
  };

  const HEIGHT_FACTOR = {
    "2.8": 1.0,
    "3.5": 1.15,
    "4.5": 1.32,
    "6.0": 1.54
  };

  const CONTROL_CONFIG = {
    switch: { label: "Базовый выключатель", mult: 1.0, extraDays: 0 },
    dali2: { label: "DALI-2 сценарный", mult: 1.18, extraDays: 4 },
    casambi: { label: "Casambi беспроводной", mult: 1.22, extraDays: 3 }
  };

  function initProjectSwitchers() {
    document.querySelectorAll("[data-project-card]").forEach(function (card) {
      const noteEl = card.querySelector("[data-scene-note]");
      const dayText = card.getAttribute("data-day-note") || "";
      const eveningText = card.getAttribute("data-evening-note") || "";

      card.querySelectorAll("[data-set-mode]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          const mode = btn.getAttribute("data-set-mode");
          card.setAttribute("data-mode", mode);
          if (noteEl) {
            noteEl.textContent = mode === "day" ? dayText : eveningText;
          }
          card.querySelectorAll("[data-set-mode]").forEach(function (b) {
            const active = b.getAttribute("data-set-mode") === mode;
            b.classList.toggle("is-active", active);
            b.setAttribute("aria-pressed", String(active));
          });
        });
      });
    });
  }

  function initCalculator() {
    const section = document.getElementById("calculator");
    if (!section) return;

    const state = {
      space: "gallery",
      area: 240,
      height: "3.5",
      control: "dali2"
    };

    const areaSlider = document.getElementById("calcAreaSlider");
    const areaValue = document.getElementById("calcAreaValue");
    const outFixtures = document.getElementById("calcOutFixtures");
    const outBreakdown = document.getElementById("calcOutBreakdown");
    const outPower = document.getElementById("calcOutPower");
    const outDensity = document.getElementById("calcOutDensity");
    const outLead = document.getElementById("calcOutLead");
    const outControl = document.getElementById("calcOutControl");
    const outOptics = document.getElementById("calcOutOptics");
    const outBudget = document.getElementById("calcOutBudget");
    const saveBtn = document.getElementById("calcSaveBtn");
    const statusBox = document.getElementById("calcStatus");

    function formatNum(n) {
      return new Intl.NumberFormat("ru-RU").format(Math.round(n));
    }

    function render() {
      const sp = SPACE_CONFIG[state.space];
      const hMult = HEIGHT_FACTOR[state.height] || 1.0;
      const ctrl = CONTROL_CONFIG[state.control];

      const rawCount = Math.max(8, Math.round((state.area / 100) * sp.fixturesPer100 * Math.sqrt(hMult)));
      const accentCount = Math.round(rawCount * sp.accentRatio);
      const baseCount = rawCount - accentCount;

      const totalWatts = Math.round(rawCount * sp.wattsPerUnit * hMult);
      const kw = (totalWatts / 1000).toFixed(2);
      const wPerM2 = (totalWatts / state.area).toFixed(1);

      const days = sp.baseDays + ctrl.extraDays + (state.area > 450 ? 5 : 0);
      const baseCost = rawCount * sp.unitPrice * hMult * ctrl.mult + state.area * 850;
      const lowCost = Math.round((baseCost * 0.92) / 10000) * 10000;
      const highCost = Math.round((baseCost * 1.1) / 10000) * 10000;

      areaValue.textContent = state.area + " м²";
      outFixtures.textContent = rawCount + " шт.";
      outBreakdown.textContent = baseCount + " базовых + " + accentCount + " акцентных";
      outPower.textContent = kw + " кВт";
      outDensity.textContent = formatNum(totalWatts) + " Вт (" + wPerM2 + " Вт/м²)";
      outLead.textContent = days + " раб. дней";
      outControl.textContent = ctrl.label;
      outOptics.textContent = sp.optics;
      outBudget.textContent = formatNum(lowCost) + " - " + formatNum(highCost) + " \u20BD";

      section.querySelectorAll("[data-calc-space]").forEach(function (btn) {
        const active = btn.getAttribute("data-calc-space") === state.space;
        btn.classList.toggle("is-active", active);
        btn.setAttribute("aria-pressed", String(active));
      });

      section.querySelectorAll("[data-calc-height]").forEach(function (btn) {
        const active = btn.getAttribute("data-calc-height") === state.height;
        btn.classList.toggle("is-active", active);
        btn.setAttribute("aria-pressed", String(active));
      });

      section.querySelectorAll("[data-calc-control]").forEach(function (btn) {
        const active = btn.getAttribute("data-calc-control") === state.control;
        btn.classList.toggle("is-active", active);
        btn.setAttribute("aria-pressed", String(active));
      });
    }

    section.querySelectorAll("[data-calc-space]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.space = btn.getAttribute("data-calc-space");
        render();
      });
    });

    section.querySelectorAll("[data-calc-height]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.height = btn.getAttribute("data-calc-height");
        render();
      });
    });

    section.querySelectorAll("[data-calc-control]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.control = btn.getAttribute("data-calc-control");
        render();
      });
    });

    if (areaSlider) {
      areaSlider.addEventListener("input", function () {
        state.area = Number(areaSlider.value);
        render();
      });
    }

    if (saveBtn && statusBox) {
      saveBtn.addEventListener("click", function () {
        const sp = SPACE_CONFIG[state.space];
        const ctrl = CONTROL_CONFIG[state.control];
        statusBox.hidden = false;
        statusBox.textContent =
          "Расчёт сохранён локально: " + sp.name + ", " + state.area + " м², потолки " +
          state.height + " м, управление " + ctrl.label + ". Ориентир: " + outBudget.textContent +
          ". Для финальной спецификации требуется план помещения в DWG или PDF.";
      });
    }

    render();
  }

  document.addEventListener("DOMContentLoaded", function () {
    initProjectSwitchers();
    initCalculator();
  });
})();
