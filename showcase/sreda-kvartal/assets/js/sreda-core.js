/* СРЕДА КВАРТАЛ: Общие данные домов, SVG-рендерер планировки, мобильное меню и reveal */
(function () {
  "use strict";

  const SERIES_DATA = {
    "128": {
      id: "128",
      code: "SK-128",
      name: "Среда 128",
      subtitle: "Хвоя",
      area: 128,
      floors: 1,
      bedrooms: 3,
      widthM: 12.4,
      depthM: 10.6,
      ceilingM: "3.1 м",
      daysBase: 45,
      priceWarm: 15800000,
      image: "assets/img/nordic_hero.webp",
      summary: "Одноэтажный модульный дом из CLT-панелей с тремя спальнями, кухней-гостиной 42 м² и угловым выходом к соснам.",
      rooms: [
        { name: "Кухня-гостиная", area: 42 },
        { name: "Мастер-спальня", area: 18 },
        { name: "Две жилые спальни", area: 26 },
        { name: "Два санузла и постирочная", area: 16 },
        { name: "Прихожая и технический блок", area: 26 }
      ]
    },
    "176": {
      id: "176",
      code: "SK-176",
      name: "Среда 176",
      subtitle: "Камень",
      area: 176,
      floors: 1,
      bedrooms: 4,
      widthM: 15.2,
      depthM: 11.8,
      ceilingM: "3.4 м",
      daysBase: 55,
      priceWarm: 21400000,
      image: "assets/img/villa_facade.webp",
      summary: "Вытянутый объём с раздельным тихим крылом спален, кабинетом, панорамным углом 9.6 м и просторной столовой.",
      rooms: [
        { name: "Гостиная и столовая", area: 54 },
        { name: "Мастер-блок с гардеробной", area: 28 },
        { name: "Три спальни / кабинет", area: 46 },
        { name: "Две ванные комнаты", area: 18 },
        { name: "Холл, кладовая, котельная", area: 30 }
      ]
    },
    "238": {
      id: "238",
      code: "SK-238",
      name: "Среда 238",
      subtitle: "Берег",
      area: 238,
      floors: 2,
      bedrooms: 4,
      widthM: 17.8,
      depthM: 13.4,
      ceilingM: "3.4-5.4 м",
      daysBase: 68,
      priceWarm: 28900000,
      image: "assets/img/clt_interior.webp",
      summary: "Двухчастная резиденция из CLT и клееного бруса с гостиной 62 м², антресольной галереей и панорамным видом на участок.",
      rooms: [
        { name: "Двусветная гостиная и кухня", area: 62 },
        { name: "Мастер-люкс с видом на лес", area: 34 },
        { name: "Три спальни второго уровня", area: 64 },
        { name: "Три санузла и гардеробные", area: 34 },
        { name: "Входная галерея и инженерия", area: 44 }
      ]
    }
  };

  const CATALOG_PROJECTS = [
    {
      id: "sreda-128",
      seriesKey: "128",
      code: "SK-128",
      name: "Среда 128 Хвоя",
      area: 128,
      areaBand: "small",
      floors: 1,
      bedrooms: 3,
      footprint: "12.4 x 10.6 м",
      days: 45,
      price: 15800000,
      facade: "Лиственница натуральная",
      image: "../assets/img/nordic_hero.webp",
      summary: "Компактный одноэтажный дом с чистой геометрией, кровлей из матового фальца и панорамным выходом в сад.",
      defaultOpts: { sauna: false, terrace: true, void: false },
      rooms: SERIES_DATA["128"].rooms
    },
    {
      id: "sreda-152",
      seriesKey: "128",
      code: "SK-152",
      name: "Среда 152 Склон",
      area: 152,
      areaBand: "small",
      floors: 1,
      bedrooms: 2,
      footprint: "13.8 x 11.2 м",
      days: 48,
      price: 18400000,
      facade: "Обожжённая доска",
      image: "../assets/img/clt_interior.webp",
      summary: "Проект для видовых участков с рельефом: две большие мастер-спальни, встроенная сауна и глубокий навес.",
      defaultOpts: { sauna: true, terrace: true, void: false },
      rooms: [
        { name: "Кухня-гостиная с очагом", area: 48 },
        { name: "Две мастер-спальни", area: 42 },
        { name: "Сауна и душевая зона", area: 16 },
        { name: "Кабинет с угловым окном", area: 18 },
        { name: "Котельная, гардероб, холл", area: 28 }
      ]
    },
    {
      id: "sreda-176",
      seriesKey: "176",
      code: "SK-176",
      name: "Среда 176 Камень",
      area: 176,
      areaBand: "medium",
      floors: 1,
      bedrooms: 4,
      footprint: "15.2 x 11.8 м",
      days: 55,
      price: 21400000,
      facade: "Лиственница и штукатурка",
      image: "../assets/img/villa_facade.webp",
      summary: "Семейный одноэтажный дом с чётким зонированием: шумная гостиная отделена от тихого спального крыла.",
      defaultOpts: { sauna: false, terrace: true, void: true },
      rooms: SERIES_DATA["176"].rooms
    },
    {
      id: "sreda-194",
      seriesKey: "176",
      code: "SK-194",
      name: "Среда 194 Мох",
      area: 194,
      areaBand: "medium",
      floors: 2,
      bedrooms: 3,
      footprint: "14.4 x 11.8 м",
      days: 60,
      price: 23800000,
      facade: "Фальц графит",
      image: "../assets/img/kolumba_light.webp",
      summary: "Двухэтажный объём с защищённым внутренним двориком, вторым светом 5.2 м и приватной спальней наверху.",
      defaultOpts: { sauna: true, terrace: false, void: true },
      rooms: [
        { name: "Гостиная с вторым светом", area: 54 },
        { name: "Кухня-столовая с кладовой", area: 28 },
        { name: "Три изолированные спальни", area: 58 },
        { name: "Сауна и два санузла", area: 24 },
        { name: "Лестничный холл и техблок", area: 30 }
      ]
    },
    {
      id: "sreda-216",
      seriesKey: "238",
      code: "SK-216",
      name: "Среда 216 Лес",
      area: 216,
      areaBand: "large",
      floors: 2,
      bedrooms: 3,
      footprint: "16.4 x 12.6 м",
      days: 64,
      price: 26400000,
      facade: "Обожжённая доска",
      image: "../assets/img/ando_museum.webp",
      summary: "Дом с контрастным фасадом из обожжённой лиственницы, галерейным остеклением и отдельным гостевым блоком.",
      defaultOpts: { sauna: true, terrace: true, void: false },
      rooms: [
        { name: "Гостиная-галерея", area: 58 },
        { name: "Мастер-спальня и гардероб", area: 36 },
        { name: "Две спальни и гостевая", area: 56 },
        { name: "СПА-блок с сауной", area: 26 },
        { name: "Прихожая, постирочная, котельная", area: 40 }
      ]
    },
    {
      id: "sreda-238",
      seriesKey: "238",
      code: "SK-238",
      name: "Среда 238 Берег",
      area: 238,
      areaBand: "large",
      floors: 2,
      bedrooms: 4,
      footprint: "17.8 x 13.4 м",
      days: 68,
      price: 28900000,
      facade: "Лиственница натуральная",
      image: "../assets/img/nordic_hero.webp",
      summary: "Флагманская двухэтажная серия для постоянного проживания семьи с террасой по двум сторонам фасада.",
      defaultOpts: { sauna: true, terrace: true, void: true },
      rooms: SERIES_DATA["238"].rooms
    }
  ];

  function formatRub(num) {
    return new Intl.NumberFormat("ru-RU").format(Math.round(num)) + " \u20BD";
  }

  function renderFloorPlanSVG(opts) {
    const series = SERIES_DATA[opts.seriesId] || SERIES_DATA["128"];
    const hasSauna = Boolean(opts.sauna);
    const hasTerrace = Boolean(opts.terrace);
    const hasVoid = Boolean(opts.void);
    const facadeColor = opts.facadeColor || "#B58453";

    const wM = (series.widthM + (hasSauna ? 2.4 : 0)).toFixed(1);
    const dM = (series.depthM + (hasTerrace ? 2.6 : 0)).toFixed(1);

    const gridLines = [];
    for (let x = 40; x <= 560; x += 26) {
      gridLines.push('<line x1="' + x + '" y1="24" x2="' + x + '" y2="336" stroke="#E5DFD3" stroke-width="0.75"/>');
    }
    for (let y = 24; y <= 336; y += 26) {
      gridLines.push('<line x1="40" y1="' + y + '" x2="560" y2="' + y + '" stroke="#E5DFD3" stroke-width="0.75"/>');
    }

    const baseX = hasSauna ? 74 : 96;
    const baseY = 66;
    const mainW = series.id === "128" ? 316 : (series.id === "176" ? 344 : 368);
    const mainH = series.id === "128" ? 176 : (series.id === "176" ? 186 : 194);

    const splitX = baseX + Math.round(mainW * 0.44);
    const midY = baseY + Math.round(mainH * 0.52);

    const livingLabel = series.id === "128" ? "Гостиная / Кухня 42 м²" : (series.id === "176" ? "Гостиная / Столовая 54 м²" : "Гостиная 62 м²");
    const masterLabel = series.id === "128" ? "Мастер 18 м²" : (series.id === "176" ? "Мастер 28 м²" : "Мастер 34 м²");
    const bedLabel = series.id === "128" ? "Спальни 26 м²" : (series.id === "176" ? "Спальни 46 м²" : "Спальни / 2 эт.");
    const techLabel = series.id === "128" ? "Санузел / Вход" : "Холл / Техблок";

    const terraceSvg = hasTerrace
      ? '<g>' +
          '<rect x="' + splitX + '" y="' + (baseY + mainH) + '" width="' + (baseX + mainW - splitX) + '" height="54" fill="url(#terraceHatch)" stroke="#2E6649" stroke-width="1.5" stroke-dasharray="5 3"/>' +
          '<text x="' + Math.round((splitX + baseX + mainW) / 2) + '" y="' + (baseY + mainH + 31) + '" text-anchor="middle" fill="#2E6649" font-family="Manrope, sans-serif" font-size="11">ТЕРРАСА +24 м²</text>' +
        '</g>'
      : '';

    const saunaX = baseX + mainW;
    const saunaSvg = hasSauna
      ? '<g>' +
          '<rect x="' + saunaX + '" y="' + baseY + '" width="76" height="' + Math.round(mainH * 0.64) + '" fill="#F2E7D8" stroke="#1C2A24" stroke-width="2.5"/>' +
          '<rect x="' + (saunaX + 10) + '" y="' + (baseY + 12) + '" width="56" height="14" fill="#B58453" opacity="0.45"/>' +
          '<rect x="' + (saunaX + 10) + '" y="' + (baseY + 32) + '" width="56" height="12" fill="#B58453" opacity="0.32"/>' +
          '<text x="' + (saunaX + 38) + '" y="' + (baseY + Math.round(mainH * 0.64) - 24) + '" text-anchor="middle" fill="#1C2A24" font-family="Onest, sans-serif" font-size="11" font-weight="600">Сауна</text>' +
          '<text x="' + (saunaX + 38) + '" y="' + (baseY + Math.round(mainH * 0.64) - 10) + '" text-anchor="middle" fill="#525E58" font-family="Manrope, sans-serif" font-size="10">+14 м²</text>' +
        '</g>'
      : '';

    const voidSvg = hasVoid
      ? '<g>' +
          '<rect x="' + (splitX + 16) + '" y="' + (baseY + 16) + '" width="' + (baseX + mainW - splitX - 32) + '" height="' + (mainH - 72) + '" fill="none" stroke="#2E6649" stroke-width="1.2" stroke-dasharray="6 4"/>' +
          '<line x1="' + (splitX + 16) + '" y1="' + (baseY + 16) + '" x2="' + (baseX + mainW - 16) + '" y2="' + (baseY + mainH - 56) + '" stroke="#2E6649" stroke-width="0.9" stroke-dasharray="4 4" opacity="0.6"/>' +
          '<line x1="' + (baseX + mainW - 16) + '" y1="' + (baseY + 16) + '" x2="' + (splitX + 16) + '" y2="' + (baseY + mainH - 56) + '" stroke="#2E6649" stroke-width="0.9" stroke-dasharray="4 4" opacity="0.6"/>' +
          '<rect x="' + Math.round((splitX + baseX + mainW) / 2 - 58) + '" y="' + (baseY + 24) + '" width="116" height="19" rx="2" fill="#2E6649"/>' +
          '<text x="' + Math.round((splitX + baseX + mainW) / 2) + '" y="' + (baseY + 37) + '" text-anchor="middle" fill="#F4F1EA" font-family="Manrope, sans-serif" font-size="10">ВТОРОЙ СВЕТ 5.4м</text>' +
        '</g>'
      : '';

    const totalRightX = hasSauna ? saunaX + 76 : baseX + mainW;
    const totalBottomY = hasTerrace ? baseY + mainH + 54 : baseY + mainH;

    return (
      '<svg viewBox="0 0 600 360" role="img" aria-label="Архитектурная схема планировки ' + series.name + '">' +
        '<defs>' +
          '<pattern id="terraceHatch" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">' +
            '<line x1="0" y1="0" x2="0" y2="8" stroke="#B58453" stroke-width="1.3" opacity="0.55"/>' +
          '</pattern>' +
        '</defs>' +
        '<rect x="0" y="0" width="600" height="360" fill="#FCFBF8"/>' +
        gridLines.join("") +
        '<rect x="' + (baseX - 4) + '" y="' + (baseY - 4) + '" width="' + (mainW + 8) + '" height="' + (mainH + 8) + '" fill="none" stroke="' + facadeColor + '" stroke-width="3" opacity="0.78"/>' +
        '<rect x="' + baseX + '" y="' + baseY + '" width="' + mainW + '" height="' + mainH + '" fill="#FAF8F3" stroke="#1C2A24" stroke-width="3"/>' +
        '<line x1="' + splitX + '" y1="' + baseY + '" x2="' + splitX + '" y2="' + (baseY + mainH) + '" stroke="#1C2A24" stroke-width="2"/>' +
        '<line x1="' + baseX + '" y1="' + midY + '" x2="' + splitX + '" y2="' + midY + '" stroke="#1C2A24" stroke-width="1.6"/>' +
        '<line x1="' + (baseX + Math.round((splitX - baseX) * 0.56)) + '" y1="' + baseY + '" x2="' + (baseX + Math.round((splitX - baseX) * 0.56)) + '" y2="' + midY + '" stroke="#1C2A24" stroke-width="1.2"/>' +
        '<line x1="' + (splitX + 18) + '" y1="' + (baseY + mainH) + '" x2="' + (baseX + mainW - 18) + '" y2="' + (baseY + mainH) + '" stroke="#2E6649" stroke-width="5"/>' +
        '<line x1="' + (splitX + 24) + '" y1="' + baseY + '" x2="' + (baseX + mainW - 24) + '" y2="' + baseY + '" stroke="#2E6649" stroke-width="4"/>' +
        '<rect x="' + (splitX + 26) + '" y="' + (baseY + mainH - 44) + '" width="64" height="22" fill="none" stroke="#8A968F" stroke-width="1.2"/>' +
        '<rect x="' + (baseX + mainW - 64) + '" y="' + (baseY + mainH - 48) + '" width="44" height="28" fill="none" stroke="#8A968F" stroke-width="1.2"/>' +
        '<text x="' + Math.round((splitX + baseX + mainW) / 2) + '" y="' + (baseY + Math.round(mainH * 0.52)) + '" text-anchor="middle" fill="#1C2A24" font-family="Onest, sans-serif" font-size="13" font-weight="600">' + livingLabel + '</text>' +
        '<text x="' + (baseX + Math.round((splitX - baseX) * 0.28)) + '" y="' + (baseY + Math.round((midY - baseY) * 0.54)) + '" text-anchor="middle" fill="#1C2A24" font-family="Onest, sans-serif" font-size="11" font-weight="500">' + bedLabel + '</text>' +
        '<text x="' + (baseX + Math.round((splitX - baseX) * 0.78)) + '" y="' + (baseY + Math.round((midY - baseY) * 0.54)) + '" text-anchor="middle" fill="#525E58" font-family="Onest, sans-serif" font-size="10">' + techLabel + '</text>' +
        '<text x="' + Math.round((baseX + splitX) / 2) + '" y="' + Math.round((midY + baseY + mainH) / 2 + 4) + '" text-anchor="middle" fill="#1C2A24" font-family="Onest, sans-serif" font-size="12" font-weight="500">' + masterLabel + '</text>' +
        voidSvg +
        saunaSvg +
        terraceSvg +
        '<line x1="' + baseX + '" y1="38" x2="' + totalRightX + '" y2="38" stroke="#B58453" stroke-width="1.3"/>' +
        '<line x1="' + baseX + '" y1="33" x2="' + baseX + '" y2="43" stroke="#B58453" stroke-width="1.3"/>' +
        '<line x1="' + totalRightX + '" y1="33" x2="' + totalRightX + '" y2="43" stroke="#B58453" stroke-width="1.3"/>' +
        '<rect x="' + Math.round((baseX + totalRightX) / 2 - 32) + '" y="27" width="64" height="20" fill="#FCFBF8"/>' +
        '<text x="' + Math.round((baseX + totalRightX) / 2) + '" y="41" text-anchor="middle" fill="#1C2A24" font-family="Manrope, sans-serif" font-size="11">' + wM + ' м</text>' +
        '<line x1="42" y1="' + baseY + '" x2="42" y2="' + totalBottomY + '" stroke="#B58453" stroke-width="1.3"/>' +
        '<line x1="37" y1="' + baseY + '" x2="47" y2="' + baseY + '" stroke="#B58453" stroke-width="1.3"/>' +
        '<line x1="37" y1="' + totalBottomY + '" x2="47" y2="' + totalBottomY + '" stroke="#B58453" stroke-width="1.3"/>' +
        '<text x="29" y="' + Math.round((baseY + totalBottomY) / 2) + '" text-anchor="middle" fill="#1C2A24" font-family="Manrope, sans-serif" font-size="11" transform="rotate(-90 29 ' + Math.round((baseY + totalBottomY) / 2) + ')">' + dM + ' м</text>' +
        '<g transform="translate(556, 48)">' +
          '<line x1="0" y1="22" x2="0" y2="0" stroke="#1C2A24" stroke-width="1.3"/>' +
          '<polygon points="0,-4 -4,4 4,4" fill="#1C2A24"/>' +
          '<text x="0" y="36" text-anchor="middle" fill="#525E58" font-family="Manrope, sans-serif" font-size="11">C</text>' +
        '</g>' +
      '</svg>'
    );
  }

  function initMobileMenu() {
    const btn = document.getElementById("mobileMenuBtn");
    const drawer = document.getElementById("mobileDrawer");
    if (!btn || !drawer) return;

    btn.addEventListener("click", function () {
      const isOpen = drawer.classList.toggle("is-open");
      btn.setAttribute("aria-expanded", String(isOpen));
    });

    drawer.querySelectorAll("a").forEach(function (link) {
      link.addEventListener("click", function () {
        drawer.classList.remove("is-open");
        btn.setAttribute("aria-expanded", "false");
      });
    });
  }

  function initReveals() {
    const els = document.querySelectorAll("[data-reveal]");
    if (!els.length) return;
    document.documentElement.classList.add("js-ready");

    if (!("IntersectionObserver" in window)) {
      els.forEach(function (el) { el.classList.add("is-visible"); });
      return;
    }

    const obs = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          obs.unobserve(entry.target);
        }
      });
    }, { threshold: 0.08, rootMargin: "0px 0px -24px 0px" });

    els.forEach(function (el) { obs.observe(el); });
  }

  window.SredaCore = {
    SERIES_DATA: SERIES_DATA,
    CATALOG_PROJECTS: CATALOG_PROJECTS,
    formatRub: formatRub,
    renderFloorPlanSVG: renderFloorPlanSVG
  };

  document.addEventListener("DOMContentLoaded", function () {
    initMobileMenu();
    initReveals();
  });
})();
