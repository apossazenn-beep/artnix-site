/* СРЕДА КВАРТАЛ: Интерактивный конфигуратор планировки и расчёт сметы на главной */
(function () {
  "use strict";

  const FACADES = {
    larch: { label: "Лиственница натуральная", delta: 0, color: "#B58453" },
    charred: { label: "Обожжённая доска", delta: 680000, color: "#3A312B" },
    seam: { label: "Фальц графит", delta: 920000, color: "#3D4648" }
  };

  const STAGES = {
    warm: { label: "Тёплый контур", mult: 1.0, extraDays: 0 },
    whitebox: { label: "White Box", mult: 1.22, extraDays: 14 },
    turnkey: { label: "Под ключ", mult: 1.44, extraDays: 28 }
  };

  const OPTIONS = {
    sauna: { label: "Блок сауны", area: 14, price: 1180000, days: 6 },
    terrace: { label: "Терраса с настилом", area: 24, price: 840000, days: 4 },
    void: { label: "Второй свет 5.4 м", area: 0, price: 960000, days: 5 }
  };

  const state = {
    seriesId: "128",
    sauna: false,
    terrace: true,
    void: false,
    facade: "larch",
    stage: "warm"
  };

  function readQueryPreset() {
    try {
      const params = new URLSearchParams(window.location.search);
      const s = params.get("series");
      if (s && window.SredaCore.SERIES_DATA[s]) {
        state.seriesId = s;
      }
    } catch (_) {
      /* ignore URL parse errors */
    }
  }

  function calculate() {
    const core = window.SredaCore;
    const series = core.SERIES_DATA[state.seriesId];
    const facade = FACADES[state.facade];
    const stage = STAGES[state.stage];

    let totalArea = series.area;
    let optCost = 0;
    let optDays = 0;

    if (state.sauna) {
      totalArea += OPTIONS.sauna.area;
      optCost += OPTIONS.sauna.price;
      optDays += OPTIONS.sauna.days;
    }
    if (state.terrace) {
      optCost += OPTIONS.terrace.price;
      optDays += OPTIONS.terrace.days;
    }
    if (state.void) {
      optCost += OPTIONS.void.price;
      optDays += OPTIONS.void.days;
    }

    const baseWithOpts = series.priceWarm + optCost + facade.delta;
    const grandTotal = Math.round((baseWithOpts * stage.mult) / 10000) * 10000;
    const pricePerSqm = Math.round(grandTotal / totalArea);
    const daysTotal = series.daysBase + optDays + stage.extraDays;

    const foundationPart = Math.round(grandTotal * 0.16);
    const cltPart = Math.round(grandTotal * 0.56);
    const finishPart = grandTotal - foundationPart - cltPart;

    return {
      series: series,
      facade: facade,
      stage: stage,
      totalArea: totalArea,
      grandTotal: grandTotal,
      pricePerSqm: pricePerSqm,
      daysTotal: daysTotal,
      foundationPart: foundationPart,
      cltPart: cltPart,
      finishPart: finishPart
    };
  }

  function render() {
    const core = window.SredaCore;
    const res = calculate();

    document.querySelectorAll("[data-series-id]").forEach(function (btn) {
      const active = btn.getAttribute("data-series-id") === state.seriesId;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", String(active));
    });

    document.querySelectorAll("[data-opt-key]").forEach(function (btn) {
      const key = btn.getAttribute("data-opt-key");
      const active = Boolean(state[key]);
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", String(active));
    });

    document.querySelectorAll("[data-facade-key]").forEach(function (btn) {
      const active = btn.getAttribute("data-facade-key") === state.facade;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", String(active));
    });

    document.querySelectorAll("[data-stage-key]").forEach(function (btn) {
      const active = btn.getAttribute("data-stage-key") === state.stage;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", String(active));
    });

    const stageHost = document.getElementById("blueprintCanvas");
    if (stageHost) {
      stageHost.innerHTML = core.renderFloorPlanSVG({
        seriesId: state.seriesId,
        sauna: state.sauna,
        terrace: state.terrace,
        void: state.void,
        facadeColor: res.facade.color
      });
    }

    const titleEl = document.getElementById("bpTitle");
    const dimsEl = document.getElementById("bpDims");
    const totalEl = document.getElementById("estTotal");
    const sqmEl = document.getElementById("estPerSqm");
    const daysEl = document.getElementById("estDays");
    const areaEl = document.getElementById("estArea");
    const fndEl = document.getElementById("estFoundation");
    const cltEl = document.getElementById("estClt");
    const finEl = document.getElementById("estFinish");

    const wM = (res.series.widthM + (state.sauna ? 2.4 : 0)).toFixed(1);
    const dM = (res.series.depthM + (state.terrace ? 2.6 : 0)).toFixed(1);

    if (titleEl) titleEl.textContent = "План: " + res.series.name + " " + res.series.subtitle;
    if (dimsEl) dimsEl.textContent = wM + " x " + dM + " м / " + res.totalArea + " м²";
    if (totalEl) totalEl.textContent = core.formatRub(res.grandTotal);
    if (sqmEl) sqmEl.textContent = core.formatRub(res.pricePerSqm) + " / м²";
    if (daysEl) daysEl.textContent = res.daysTotal + " дней";
    if (areaEl) areaEl.textContent = res.totalArea + " м²" + (state.terrace ? " + терраса 24 м²" : "");
    if (fndEl) fndEl.textContent = core.formatRub(res.foundationPart);
    if (cltEl) cltEl.textContent = core.formatRub(res.cltPart);
    if (finEl) finEl.textContent = core.formatRub(res.finishPart);
  }

  function bindEvents() {
    document.querySelectorAll("[data-series-id]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.seriesId = btn.getAttribute("data-series-id");
        render();
      });
    });

    document.querySelectorAll("[data-pick-series]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.seriesId = btn.getAttribute("data-pick-series");
        render();
        const cfg = document.getElementById("configurator");
        if (cfg) cfg.scrollIntoView({ behavior: "smooth" });
      });
    });

    document.querySelectorAll("[data-opt-key]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        const key = btn.getAttribute("data-opt-key");
        state[key] = !state[key];
        render();
      });
    });

    document.querySelectorAll("[data-facade-key]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.facade = btn.getAttribute("data-facade-key");
        render();
      });
    });

    document.querySelectorAll("[data-stage-key]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.stage = btn.getAttribute("data-stage-key");
        render();
      });
    });

    const form = document.getElementById("estimateDemoForm");
    const resultEl = document.getElementById("estimateDemoResult");
    if (form && resultEl) {
      form.addEventListener("submit", function (e) {
        e.preventDefault();
        const nameInput = document.getElementById("clientName");
        const plotInput = document.getElementById("clientPlot");
        const nameVal = (nameInput && nameInput.value.trim()) || "Гость";
        const plotVal = (plotInput && plotInput.value.trim()) || "участок не указан";
        const res = calculate();
        const chosenOpts = [];
        if (state.sauna) chosenOpts.push("сауна");
        if (state.terrace) chosenOpts.push("терраса");
        if (state.void) chosenOpts.push("второй свет");
        const optsText = chosenOpts.length ? chosenOpts.join(", ") : "базовая геометрия";

        resultEl.hidden = false;
        resultEl.innerHTML =
          '<div class="demo-result__title">Локальная ведомость сформирована</div>' +
          '<div>' + nameVal + ', выбран проект <strong>' + res.series.name + '</strong> (' + res.totalArea + ' м², ' + optsText + '), фасад «' + res.facade.label + '», комплектация «' + res.stage.label + '».</div>' +
          '<div class="mono" style="margin-top:8px;font-size:13px;">Ориентир: ' + window.SredaCore.formatRub(res.grandTotal) + ' / Срок: ' + res.daysTotal + ' дней / Локация: ' + plotVal + '</div>' +
          '<div style="margin-top:8px;font-size:12px;color:#B8C2BC;">Локальная демонстрация интерфейса: данные никуда не отправляются.</div>';
      });
    }
  }

  document.addEventListener("DOMContentLoaded", function () {
    readQueryPreset();
    bindEvents();
    render();
  });
})();
