/* ВЕКТОР МЕТРИКА: Интерактивный дашборд, когорты, ROI-калькулятор и кабинет аналитика */
(function () {
  "use strict";
  function fmtRub(n) { return new Intl.NumberFormat("ru-RU").format(Math.round(n)) + " \u20BD"; }
  function fmtNum(n) { return new Intl.NumberFormat("ru-RU").format(Math.round(n)); }
  const DASH_DATA = {
    "30d": {
      kpis: [
        { label: "Сквозная выручка", val: "14 820 000 \u20BD", delta: "+18.4% к прошлому периоду" },
        { label: "Средний ROMI", val: "342%", delta: "+41 п.п. после отключения потерь" },
        { label: "LTV / CAC", val: "4.8x", delta: "CAC: 14 200 \u20BD" },
        { label: "Окупаемость канала", val: "38 дней", delta: "Быстрее цели на 11 дней" }
      ],
      funnel: [
        { stage: "Визиты (UTM)", val: 84200, conv: "100%" },
        { stage: "Регистрации", val: 6410, conv: "7.6%" },
        { stage: "Квал. лиды CRM", val: 1420, conv: "22.2%" },
        { stage: "Оплаты биллинга", val: 318, conv: "22.4%" }
      ],
      series: [2.1, 2.4, 2.3, 2.7, 3.1, 2.9, 3.4, 3.8, 3.6, 4.1, 4.5, 4.9],
      cohorts: [
        { name: "Окт 2026", users: 412, vals: [100, 74, 62, 55, 51, 48] },
        { name: "Ноя 2026", users: 468, vals: [100, 77, 66, 59, 54, null] },
        { name: "Дек 2026", users: 510, vals: [100, 81, 70, 63, null, null] },
        { name: "Янв 2027", users: 544, vals: [100, 83, 73, null, null, null] },
        { name: "Фев 2027", users: 589, vals: [100, 86, null, null, null, null] }
      ],
      romi: [
        { ch: "Поиск SEO", romi: 485, rev: 4120000 },
        { ch: "Email и ретеншен", romi: 420, rev: 2890000 },
        { ch: "Яндекс Директ", romi: 318, rev: 4380000 },
        { ch: "Telegram Ads", romi: 264, rev: 2140000 },
        { ch: "Партнёры B2B", romi: 225, rev: 1290000 }
      ]
    },
    "qtr": {
      kpis: [
        { label: "Сквозная выручка", val: "43 650 000 \u20BD", delta: "+24.1% к прошлому кварталу" },
        { label: "Средний ROMI", val: "368%", delta: "+52 п.п. за 90 дней" },
        { label: "LTV / CAC", val: "5.2x", delta: "CAC: 13 600 \u20BD" },
        { label: "Окупаемость канала", val: "34 дня", delta: "Медиана по 14 каналам" }
      ],
      funnel: [
        { stage: "Визиты (UTM)", val: 256400, conv: "100%" },
        { stage: "Регистрации", val: 19820, conv: "7.7%" },
        { stage: "Квал. лиды CRM", val: 4410, conv: "22.3%" },
        { stage: "Оплаты биллинга", val: 984, conv: "22.3%" }
      ],
      series: [9.8, 10.6, 11.4, 12.1, 12.9, 13.5, 14.2, 14.8, 15.6, 16.2, 17.0, 17.8],
      cohorts: [
        { name: "Q1 2026", users: 1120, vals: [100, 76, 65, 58, 53, 50] },
        { name: "Q2 2026", users: 1290, vals: [100, 79, 68, 61, 56, 52] },
        { name: "Q3 2026", users: 1440, vals: [100, 82, 71, 65, 60, null] },
        { name: "Q4 2026", users: 1610, vals: [100, 85, 75, 69, null, null] }
      ],
      romi: [
        { ch: "Поиск SEO", romi: 512, rev: 12800000 },
        { ch: "Email и ретеншен", romi: 448, rev: 8420000 },
        { ch: "Яндекс Директ", romi: 334, rev: 13150000 },
        { ch: "Telegram Ads", romi: 288, rev: 5940000 },
        { ch: "Партнёры B2B", romi: 245, rev: 3340000 }
      ]
    },
    "year": {
      kpis: [
        { label: "Сквозная выручка", val: "168 400 000 \u20BD", delta: "+39.6% год к году" },
        { label: "Средний ROMI", val: "394%", delta: "+68 п.п. за 12 месяцев" },
        { label: "LTV / CAC", val: "5.9x", delta: "CAC: 12 900 \u20BD" },
        { label: "Окупаемость канала", val: "31 день", delta: "Ускорение на 26%" }
      ],
      funnel: [
        { stage: "Визиты (UTM)", val: 1042000, conv: "100%" },
        { stage: "Регистрации", val: 82400, conv: "7.9%" },
        { stage: "Квал. лиды CRM", val: 18650, conv: "22.6%" },
        { stage: "Оплаты биллинга", val: 4210, conv: "22.6%" }
      ],
      series: [8.4, 9.2, 10.1, 11.0, 11.8, 12.9, 13.7, 14.5, 15.8, 16.9, 18.1, 19.6],
      cohorts: [
        { name: "2025 H1", users: 2140, vals: [100, 75, 64, 57, 52, 49] },
        { name: "2025 H2", users: 2480, vals: [100, 79, 68, 62, 57, 54] },
        { name: "2026 H1", users: 2910, vals: [100, 83, 73, 67, 62, 58] },
        { name: "2026 H2", users: 3340, vals: [100, 86, 77, 71, null, null] }
      ],
      romi: [
        { ch: "Поиск SEO", romi: 545, rev: 51400000 },
        { ch: "Email и ретеншен", romi: 472, rev: 32900000 },
        { ch: "Яндекс Директ", romi: 356, rev: 48200000 },
        { ch: "Telegram Ads", romi: 304, rev: 22100000 },
        { ch: "Партнёры B2B", romi: 268, rev: 13800000 }
      ]
    }
  };
  function initHeroDashboard() {
    const kpiBox = document.getElementById("dashKpis"), stageEl = document.getElementById("dashStage");
    if (!kpiBox || !stageEl) return;
    const tabBtns = document.querySelectorAll("[data-dash-tab]"), perBtns = document.querySelectorAll("[data-dash-period]");
    let activeTab = "funnel", activePeriod = "30d";
    function render() {
      const d = DASH_DATA[activePeriod] || DASH_DATA["30d"];
      kpiBox.innerHTML = d.kpis.map(function (k) { return "<div class=\x22kpi-card\x22><div class=\x22kpi-card__label\x22>" + k.label + "</div><div class=\x22kpi-card__val\x22>" + k.val + "</div><div class=\x22kpi-card__delta\x22>" + k.delta + "</div></div>"; }).join("");
      if (activeTab === "funnel") {
        const maxS = Math.max.apply(null, d.series);
        const pts = d.series.map(function (v, i) { const x = 40 + i * 54; const y = 210 - (v / maxS) * 150; return x + "," + y.toFixed(1); }).join(" ");
        const area = "40,210 " + pts + " " + (40 + (d.series.length - 1) * 54) + ",210";
        const fRows = d.funnel.map(function (f, idx) {
          const w = [100, 68, 44, 28][idx];
          return '<div style="display:grid;grid-template-columns:140px minmax(0,1fr) 68px;gap:10px;align-items:center;margin-bottom:10px;font-size:13px;"><span style="color:#CBD5E1;">' + f.stage + '</span><div style="height:24px;background:#0D1322;border-radius:4px;overflow:hidden;"><div style="height:100%;width:' + w + '%;background:linear-gradient(90deg,#2A5BFF,#10B981);display:flex;align-items:center;padding-left:10px;font-family:Manrope,monospace;font-size:11px;color:#FFFFFF;">' + fmtNum(f.val) + '</div></div><span class="mono" style="text-align:right;color:#10B981;">' + f.conv + '</span></div>';
        }).join("");
        stageEl.innerHTML = '<div class="dash-stage__head"><h3 class="dash-stage__title">Сквозная воронка и динамика оплат (млн \u20BD)</h3><span class="dash-stage__sub">Атрибуция: Data-Driven / Сверка с биллингом</span></div><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(270px,1fr));gap:24px;align-items:center;"><div>' + fRows + '</div><div><svg viewBox="0 0 680 245" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="График динамики сквозной выручки"><defs><linearGradient id="revArea" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#2A5BFF" stop-opacity="0.42"/><stop offset="100%" stop-color="#2A5BFF" stop-opacity="0.02"/></linearGradient></defs><g stroke="rgba(148,163,184,0.16)" stroke-width="1"><line x1="40" y1="60" x2="650" y2="60"/><line x1="40" y1="110" x2="650" y2="110"/><line x1="40" y1="160" x2="650" y2="160"/><line x1="40" y1="210" x2="650" y2="210"/></g><polygon points="' + area + '" fill="url(#revArea)"/><polyline points="' + pts + '" stroke="#5C85FF" stroke-width="3" fill="none" stroke-linejoin="round"/><text x="40" y="232" fill="#94A3B8" font-family="Manrope,monospace" font-size="11">НАЧАЛО ПЕРИОДА</text><text x="510" y="232" fill="#10B981" font-family="Manrope,monospace" font-size="11">ПИК: ' + maxS + ' МЛН \u20BD</text></svg></div></div>';
      } else if (activeTab === "cohorts") {
        const rows = d.cohorts.map(function (c) {
          const cells = c.vals.map(function (v) {
            if (v === null) return '<td style="background:#0C1220;color:#475569;">-</td>';
            const a = Math.max(0.16, (v / 100) * 0.85).toFixed(2);
            return '<td style="background:rgba(42,91,255,' + a + ');color:#F8FAFC;">' + v + '%</td>';
          }).join("");
          return '<tr><td>' + c.name + ' (' + c.users + ')</td>' + cells + '</tr>';
        }).join("");
        stageEl.innerHTML = '<div class="dash-stage__head"><h3 class="dash-stage__title">Тепловая карта когортного удержания (Retention)</h3><span class="dash-stage__sub">Активные платящие аккаунты по месяцам жизни</span></div><div class="cohort-table-wrap"><table class="cohort-table"><thead><tr><th>Когорта (аккаунты)</th><th>M0</th><th>M1</th><th>M2</th><th>M3</th><th>M4</th><th>M5</th></tr></thead><tbody>' + rows + '</tbody></table></div>';
      } else {
        const maxR = Math.max.apply(null, d.romi.map(function (r) { return r.romi; }));
        const bars = d.romi.map(function (r, idx) {
          const y = 26 + idx * 44, w = Math.round((r.romi / maxR) * 340);
          return '<text x="12" y="' + (y + 18) + '" fill="#E2E8F0" font-family="Onest,sans-serif" font-size="13">' + r.ch + '</text><rect x="176" y="' + y + '" width="340" height="24" rx="4" fill="#0C1220"/><rect x="176" y="' + y + '" width="' + w + '" height="24" rx="4" fill="' + (idx < 2 ? "#10B981" : "#2A5BFF") + '"/><text x="530" y="' + (y + 17) + '" fill="#34D399" font-family="Manrope,monospace" font-size="12" font-weight="700">' + r.romi + '%</text><text x="592" y="' + (y + 17) + '" fill="#94A3B8" font-family="Manrope,monospace" font-size="11">' + (r.rev / 1000000).toFixed(1) + 'M \u20BD</text>';
        }).join("");
        stageEl.innerHTML = '<div class="dash-stage__head"><h3 class="dash-stage__title">Окупаемость маркетинговых каналов (ROMI)</h3><span class="dash-stage__sub">Чистая выручка по оплаченным счетам CRM</span></div><svg viewBox="0 0 680 250" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Сравнительный график ROMI по каналам">' + bars + '</svg>';
      }
    }
    tabBtns.forEach(function (b) { b.addEventListener("click", function () { activeTab = b.getAttribute("data-dash-tab"); tabBtns.forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); }); render(); }); });
    perBtns.forEach(function (b) { b.addEventListener("click", function () { activePeriod = b.getAttribute("data-dash-period"); perBtns.forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); }); render(); }); });
    render();
  }
  function initPricingAndROI() {
    const billBtns = document.querySelectorAll("[data-billing]");
    const prices = { month: ["18 900 \u20BD", "44 000 \u20BD", "95 000 \u20BD"], year: ["15 100 \u20BD", "35 200 \u20BD", "76 000 \u20BD"] };
    billBtns.forEach(function (b) {
      b.addEventListener("click", function () {
        const mode = b.getAttribute("data-billing");
        billBtns.forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
        document.querySelectorAll("[data-plan-price]").forEach(function (el, idx) { el.textContent = prices[mode][idx]; });
      });
    });
    const bIn = document.getElementById("roiBudget"), rIn = document.getElementById("roiCurrent"), cIn = document.getElementById("roiCheck");
    if (!bIn || !rIn || !cIn) return;
    function calc() {
      const budget = Number(bIn.value), romi = Number(rIn.value), check = Number(cIn.value);
      document.getElementById("roiBudgetVal").textContent = fmtRub(budget);
      document.getElementById("roiCurrentVal").textContent = romi + "%";
      document.getElementById("roiCheckVal").textContent = fmtRub(check);
      const saved = budget * 0.14;
      const extraQtr = (saved * (romi / 100) + budget * 0.08 * (romi / 100)) * 3;
      const payback = Math.max(9, Math.round(44000 / Math.max(1, (saved / 30))));
      document.getElementById("roiOutSaved").textContent = fmtRub(saved) + " / мес";
      document.getElementById("roiOutExtra").textContent = "+" + fmtRub(extraQtr);
      document.getElementById("roiOutDays").textContent = payback + " дней";
    }
    [bIn, rIn, cIn].forEach(function (el) { el.addEventListener("input", calc); });
    calc();
  }
  const WS_CHANNELS = [
    { id: 1, name: "Яндекс Директ (Поиск)", seg: "enterprise", segLabel: "B2B Enterprise", spend: 920000, leads: 184, rev: 4180000, cac: 34200, romi: 354 },
    { id: 2, name: "Органический поиск SEO", seg: "enterprise", segLabel: "B2B Enterprise", spend: 280000, leads: 142, rev: 3420000, cac: 14900, romi: 1121 },
    { id: 3, name: "Telegram Ads (B2B каналы)", seg: "smb", segLabel: "SaaS SMB", spend: 460000, leads: 238, rev: 1960000, cac: 11400, romi: 326 },
    { id: 4, name: "Вебинары и контент-хаб", seg: "smb", segLabel: "SaaS SMB", spend: 210000, leads: 165, rev: 1480000, cac: 8200, romi: 605 },
    { id: 5, name: "Яндекс Директ (РСЯ)", seg: "ecom", segLabel: "E-com", spend: 610000, leads: 492, rev: 2180000, cac: 6800, romi: 257 },
    { id: 6, name: "Email и триггерные цепочки", seg: "ecom", segLabel: "E-com", spend: 115000, leads: 310, rev: 1640000, cac: 2100, romi: 1326 },
    { id: 7, name: "Партнёрская сеть интеграторов", seg: "enterprise", segLabel: "B2B Enterprise", spend: 390000, leads: 76, rev: 2690000, cac: 29500, romi: 590 },
    { id: 8, name: "VK Реклама (Ретаргетинг)", seg: "smb", segLabel: "SaaS SMB", spend: 245000, leads: 154, rev: 790000, cac: 9800, romi: 222 }
  ];
  function initWorkspace() {
    const tbody = document.getElementById("wsTableBody");
    if (!tbody) return;
    let seg = "all", query = "", sortKey = "rev", sortDir = -1;
    const segBtns = document.querySelectorAll("[data-ws-seg]"), searchIn = document.getElementById("wsSearch"), sortBtns = document.querySelectorAll("[data-ws-sort]"), exportBtn = document.getElementById("wsExportCsv"), statusEl = document.getElementById("wsToast");
    function getFiltered() {
      let rows = WS_CHANNELS.filter(function (r) {
        if (seg !== "all" && r.seg !== seg) return false;
        if (query && r.name.toLowerCase().indexOf(query) === -1 && r.segLabel.toLowerCase().indexOf(query) === -1) return false;
        return true;
      });
      rows.sort(function (a, b) {
        const av = a[sortKey], bv = b[sortKey];
        if (typeof av === "string") return av.localeCompare(bv, "ru") * sortDir;
        return (av - bv) * sortDir;
      });
      return rows;
    }
    function renderWS() {
      const rows = getFiltered();
      const sumRev = rows.reduce(function (s, r) { return s + r.rev; }, 0);
      const sumSpend = rows.reduce(function (s, r) { return s + r.spend; }, 0);
      const sumLeads = rows.reduce(function (s, r) { return s + r.leads; }, 0);
      const avgRomi = sumSpend > 0 ? Math.round(((sumRev - sumSpend) / sumSpend) * 100) : 0;
      document.getElementById("wsKpiRev").textContent = fmtRub(sumRev);
      document.getElementById("wsKpiSpend").textContent = fmtRub(sumSpend);
      document.getElementById("wsKpiLeads").textContent = fmtNum(sumLeads);
      document.getElementById("wsKpiRomi").textContent = avgRomi + "%";
      tbody.innerHTML = rows.map(function (r) {
        const cls = r.romi >= 300 ? "romi-pill" : "romi-pill romi-pill--warn";
        return '<tr><td style="font-weight:600;color:#F8FAFC;">' + r.name + '</td><td class="mono" style="color:#94A3B8;">' + r.segLabel + '</td><td class="mono">' + fmtRub(r.spend) + '</td><td class="mono">' + fmtNum(r.leads) + '</td><td class="mono" style="font-weight:600;">' + fmtRub(r.rev) + '</td><td class="mono">' + fmtRub(r.cac) + '</td><td><span class="' + cls + '">' + r.romi + '%</span></td></tr>';
      }).join("");
      const chartEl = document.getElementById("wsChartSvg");
      if (chartEl && rows.length) {
        const maxRev = Math.max.apply(null, rows.map(function (r) { return r.rev; }));
        const colW = Math.floor(640 / rows.length);
        chartEl.innerHTML = rows.map(function (r, idx) {
          const h = Math.max(18, Math.round((r.rev / maxRev) * 145)), x = 36 + idx * colW, bw = Math.min(46, colW - 16), y = 178 - h;
          return '<rect x="' + x + '" y="' + y + '" width="' + bw + '" height="' + h + '" rx="4" fill="#2A5BFF"/><text x="' + (x + bw / 2) + '" y="' + (y - 6) + '" text-anchor="middle" fill="#34D399" font-family="Manrope,monospace" font-size="10">' + (r.rev / 1000000).toFixed(1) + 'M</text><text x="' + (x + bw / 2) + '" y="196" text-anchor="middle" fill="#94A3B8" font-family="Manrope,monospace" font-size="9">#' + r.id + '</text>';
        }).join("");
      }
    }
    segBtns.forEach(function (b) { b.addEventListener("click", function () { seg = b.getAttribute("data-ws-seg"); segBtns.forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); }); renderWS(); }); });
    if (searchIn) searchIn.addEventListener("input", function () { query = searchIn.value.trim().toLowerCase(); renderWS(); });
    sortBtns.forEach(function (b) { b.addEventListener("click", function () { const k = b.getAttribute("data-ws-sort"); if (sortKey === k) sortDir *= -1; else { sortKey = k; sortDir = -1; } renderWS(); }); });
    if (exportBtn) {
      exportBtn.addEventListener("click", function () {
        const rows = getFiltered();
        const lines = ["Канал;Сегмент;Расход_RUB;Лиды;Выручка_RUB;CAC_RUB;ROMI_pct"].concat(rows.map(function (r) { return [r.name, r.segLabel, r.spend, r.leads, r.rev, r.cac, r.romi].join(";"); }));
        const blob = new Blob(["\uFEFF" + lines.join("\r\n")], { type: "text/csv;charset=utf-8;" });
        const url = URL.createObjectURL(blob), a = document.createElement("a");
        a.href = url; a.download = "vektor-metrika-report.csv"; document.body.appendChild(a); a.click(); document.body.removeChild(a); setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
        if (statusEl) { statusEl.textContent = "Отчёт CSV сформирован локально (" + rows.length + " строк)."; statusEl.classList.add("is-visible"); }
      });
    }
    const sideBtn = document.getElementById("wsMobileToggle"), side = document.getElementById("wsSidebar");
    if (sideBtn && side) sideBtn.addEventListener("click", function () { side.classList.toggle("is-open"); });
    renderWS();
  }
  document.addEventListener("DOMContentLoaded", function () {
    const mb = document.getElementById("mobileMenuBtn"), md = document.getElementById("mobileDrawer");
    if (mb && md) { mb.addEventListener("click", function () { const op = md.classList.toggle("is-open"); mb.setAttribute("aria-expanded", op ? "true" : "false"); }); md.querySelectorAll("a").forEach(function (a) { a.addEventListener("click", function () { md.classList.remove("is-open"); mb.setAttribute("aria-expanded", "false"); }); }); }
    const df = document.getElementById("vektorDemoForm");
    if (df) df.addEventListener("submit", function (e) { e.preventDefault(); const st = document.getElementById("vektorDemoStatus"); if (st) { st.textContent = "Заявка на аудит сквозной аналитики сохранена локально для " + df.elements.company.value.trim() + "."; st.classList.add("is-visible"); } df.reset(); });
    const rev = document.querySelectorAll("[data-reveal]");
    if ("IntersectionObserver" in window) { const io = new IntersectionObserver(function (es) { es.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add("is-visible"); io.unobserve(en.target); } }); }, { threshold: 0.08 }); rev.forEach(function (el) { io.observe(el); }); } else { rev.forEach(function (el) { el.classList.add("is-visible"); }); }
    initHeroDashboard(); initPricingAndROI(); initWorkspace();
  });
})();
