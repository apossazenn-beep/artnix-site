/* КОРЕНЬ И ОГОНЬ: Общие гастрономические данные, столы, мобильное меню и reveal */
(function () {
  "use strict";

  const MENU_TABS = {
    tasting: {
      title: "Дегустационный сет «Корни и Зола» (7 курсов)",
      meta: "7 400 \u20BD / гость / подаётся всему столу с 18:00",
      items: [
        {
          id: "t1",
          name: "1. Печёный топинамбур в берёзовой золе",
          weight: "95 г",
          price: "в сете",
          desc: "Томлёный клубень, крем из копчёной сметаны, масло зелёного лука и хрустящая кожица.",
          allergens: ["молочное"],
          glutenFree: true,
          dairyFree: false
        },
        {
          id: "t2",
          name: "2. Тартар из северного оленя и можжевельника",
          weight: "110 г",
          price: "в сете",
          desc: "Выдержка 14 дней, маринованная брусника, жёлтый желток на дыму и ржаная галета.",
          allergens: ["яйцо", "глютен"],
          glutenFree: false,
          dairyFree: true
        },
        {
          id: "t3",
          name: "3. Угорь из печи на дубовых углях",
          weight: "120 г",
          price: "в сете",
          desc: "Глазурь из квасного сусла, пюре из жжёного сельдерея и свежий хрен.",
          allergens: ["рыба", "сельдерей"],
          glutenFree: true,
          dairyFree: true
        },
        {
          id: "t4",
          name: "4. Капуста с открытого огня и трюфельный соус",
          weight: "140 г",
          price: "в сете",
          desc: "Карамелизированные листья молодой капусты, ореховое масло и выдержанный овечий сыр.",
          allergens: ["молочное", "орехи"],
          glutenFree: true,
          dairyFree: false
        },
        {
          id: "t5",
          name: "5. Судак ладожский в виноградном листе",
          weight: "155 г",
          price: "в сете",
          desc: "Запекается прямо в углях, подаётся с бульоном из запечённых костей и диким тимьяном.",
          allergens: ["рыба"],
          glutenFree: true,
          dairyFree: true
        },
        {
          id: "t6",
          name: "6. Говяжье ребро 12 часов в каменной печи",
          weight: "170 г",
          price: "в сете",
          desc: "Глазурь из чёрной смородины, печёная морковь на костре и хвойная соль.",
          allergens: ["без аллергенов"],
          glutenFree: true,
          dairyFree: true
        },
        {
          id: "t7",
          name: "7. Мороженое из жжёного сена и мёда",
          weight: "105 г",
          price: "в сете",
          desc: "Тёплый бисквит из гречихи, облепиховый конфитюр и грецкий орех в дыму.",
          allergens: ["молочное", "орехи"],
          glutenFree: true,
          dairyFree: false
        }
      ]
    },
    hearth: {
      title: "Основная дровяная печь (a la carte)",
      meta: "Берёзовые и дубовые дрова / температура свода 380 °C",
      items: [
        {
          id: "h1",
          name: "Фермерская свёкла в соляном коконе",
          weight: "210 г",
          price: "890 \u20BD",
          desc: "Козий творог, жареный фундук, масло чёрной смородины и листья кислицы.",
          allergens: ["молочное", "орехи"],
          glutenFree: true,
          dairyFree: false
        },
        {
          id: "h2",
          name: "Палтус мурманский на решётке",
          weight: "240 г",
          price: "2 150 \u20BD",
          desc: "Соус из печёного лука-порея, зелёный крыжовник и дымное сливочное масло.",
          allergens: ["рыба", "молочное"],
          glutenFree: true,
          dairyFree: false
        },
        {
          id: "h3",
          name: "Утиная грудка сухого вызревания",
          weight: "230 г",
          price: "1 980 \u20BD",
          desc: "Печёная слива, корень петрушки в глазури и густой мясной джус.",
          allergens: ["сельдерей"],
          glutenFree: true,
          dairyFree: true
        },
        {
          id: "h4",
          name: "Стейк бавет из мраморной говядины",
          weight: "260 г",
          price: "2 450 \u20BD",
          desc: "Жарится на открытых углях до medium rare, подаётся с перечным соусом и печёным чесноком.",
          allergens: ["без аллергенов"],
          glutenFree: true,
          dairyFree: true
        },
        {
          id: "h5",
          name: "Корнеплоды в чугунной сковороде",
          weight: "280 г",
          price: "780 \u20BD",
          desc: "Цветная морковь, пастернак, топинамбур, розмарин и копчёная морская соль.",
          allergens: ["без аллергенов"],
          glutenFree: true,
          dairyFree: true
        },
        {
          id: "h6",
          name: "Хлеб на ржаной закваске из печи",
          weight: "180 г",
          price: "490 \u20BD",
          desc: "Подаётся горячим с взбитым маслом из топлёного молока и солью золы.",
          allergens: ["глютен", "молочное"],
          glutenFree: false,
          dairyFree: false
        }
      ]
    },
    pairing: {
      title: "Винная и безалкогольная ботаническая пара",
      meta: "Подобрано сомелье под дымные и корневые акценты",
      items: [
        {
          id: "p1",
          name: "Винный пейринг к сету (5 бокалов)",
          weight: "5 x 100 мл",
          price: "4 900 \u20BD",
          desc: "Минеральный Рислинг, оранжевый Ркацители в квеври, бургундский Пино Нуар, Сира и поздний сбор.",
          allergens: ["сульфиты"],
          glutenFree: true,
          dairyFree: true
        },
        {
          id: "p2",
          name: "Ботанический пейринг 0% (5 подач)",
          weight: "5 x 110 мл",
          price: "3 200 \u20BD",
          desc: "Ферментированный берёзовый сок, настой жжёного сена, кордиал крыжовника, копчёный улун и рябина.",
          allergens: ["без аллергенов"],
          glutenFree: true,
          dairyFree: true
        },
        {
          id: "p3",
          name: "Домашний квас на ржаных корках и можжевельнике",
          weight: "250 мл",
          price: "460 \u20BD",
          desc: "Сухой, слабогазированный, с лёгкой горчинкой обожжённого солода.",
          allergens: ["глютен"],
          glutenFree: false,
          dairyFree: true
        },
        {
          id: "p4",
          name: "Пино Нуар, долины прохладного климата (бокал)",
          weight: "125 мл",
          price: "1 180 \u20BD",
          desc: "Тонкие ноты лесной ягоды, влажной земли и лёгкий дымный шлейф.",
          allergens: ["сульфиты"],
          glutenFree: true,
          dairyFree: true
        }
      ]
    }
  };

  const FULL_CATALOG = [
    { id: "m1", course: "starters", courseLabel: "Закуски", name: "Печёный топинамбур в берёзовой золе", weight: "160 г", price: 790, desc: "Крем из копчёной сметаны, масло зелёного лука и хрустящие чипсы из корня.", allergens: ["молочное"], glutenFree: true, dairyFree: false },
    { id: "m2", course: "starters", courseLabel: "Закуски", name: "Фермерская свёкла в соляном коконе", weight: "210 г", price: 890, desc: "Козий творог, жареный фундук, масло чёрной смородины и листья кислицы.", allergens: ["молочное", "орехи"], glutenFree: true, dairyFree: false },
    { id: "m3", course: "starters", courseLabel: "Закуски", name: "Тартар из северного оленя и можжевельника", weight: "145 г", price: 1290, desc: "Выдержка 14 дней, маринованная брусника, подкопчённый желток и ржаная галета.", allergens: ["яйцо", "глютен"], glutenFree: false, dairyFree: true },
    { id: "m4", course: "starters", courseLabel: "Закуски", name: "Хлеб на ржаной закваске из печи", weight: "180 г", price: 490, desc: "Хрустящая корка, взбитое масло топлёного молока и щепоть соли золы.", allergens: ["глютен", "молочное"], glutenFree: false, dairyFree: false },

    { id: "m5", course: "hearth", courseLabel: "Из печи", name: "Палтус мурманский на решётке", weight: "240 г", price: 2150, desc: "Соус из печёного лука-порея, крыжовник и дымное сливочное масло.", allergens: ["рыба", "молочное"], glutenFree: true, dairyFree: false },
    { id: "m6", course: "hearth", courseLabel: "Из печи", name: "Утиная грудка сухого вызревания", weight: "230 г", price: 1980, desc: "Печёная слива, глазированный корень петрушки и густой мясной соус.", allergens: ["сельдерей"], glutenFree: true, dairyFree: true },
    { id: "m7", course: "hearth", courseLabel: "Из печи", name: "Говяжье ребро 12 часов в каменной печи", weight: "310 г", price: 2590, desc: "Глазурь из чёрной смородины, печёная морковь на костре и хвойная соль.", allergens: ["без аллергенов"], glutenFree: true, dairyFree: true },
    { id: "m8", course: "hearth", courseLabel: "Из печи", name: "Корнеплоды в чугунной сковороде", weight: "280 г", price: 780, desc: "Цветная морковь, пастернак, топинамбур, розмарин и копчёная морская соль.", allergens: ["без аллергенов"], glutenFree: true, dairyFree: true },

    { id: "m9", course: "desserts", courseLabel: "Десерты", name: "Мороженое из жжёного сена и мёда", weight: "130 г", price: 690, desc: "Тёплый бисквит из зелёной гречихи, облепиха и подкопчённый грецкий орех.", allergens: ["молочное", "орехи"], glutenFree: true, dairyFree: false },
    { id: "m10", course: "desserts", courseLabel: "Десерты", name: "Печёное яблоко с солёной карамелью", weight: "180 г", price: 640, desc: "Томится в печи с корицей, подаётся с сорбетом из чёрной рябины.", allergens: ["без аллергенов"], glutenFree: true, dairyFree: true },

    { id: "m11", course: "pairing", courseLabel: "Пейринг", name: "Винная пара к ужину (5 бокалов)", weight: "500 мл", price: 4900, desc: "Рислинг, оранжевое квеври, прохладный Пино Нуар, Сира и десертный сбор.", allergens: ["сульфиты"], glutenFree: true, dairyFree: true },
    { id: "m12", course: "pairing", courseLabel: "Пейринг", name: "Ботанический пейринг 0% (5 подач)", weight: "550 мл", price: 3200, desc: "Ферментированный берёзовый сок, настой сена, кордиал крыжовника и улун.", allergens: ["без аллергенов"], glutenFree: true, dairyFree: true }
  ];

  const TABLES = [
    { id: "T1", zone: "hearth", zoneLabel: "У открытой печи", seats: 2, x: 96, y: 120, w: 72, h: 52, note: "Прямой обзор огня и работы поваров с чугуном.", busySlots: ["19:30"] },
    { id: "T2", zone: "hearth", zoneLabel: "У открытой печи", seats: 4, x: 194, y: 120, w: 94, h: 52, note: "Тёплый стол у каменного свода, идеален для сета.", busySlots: [] },
    { id: "T3", zone: "hearth", zoneLabel: "У открытой печи", seats: 2, x: 314, y: 120, w: 72, h: 52, note: "Камерный стол на двоих с видом на мангал.", busySlots: ["21:00"] },

    { id: "T4", zone: "main", zoneLabel: "Основной зал", seats: 4, x: 86, y: 230, w: 94, h: 56, note: "Дубовый стол у панорамного окна в вечерний двор.", busySlots: ["18:00"] },
    { id: "T5", zone: "main", zoneLabel: "Основной зал", seats: 4, x: 208, y: 230, w: 94, h: 56, note: "Спокойный центр зала, мягкий тёплый свет 2200K.", busySlots: [] },
    { id: "T6", zone: "main", zoneLabel: "Основной зал", seats: 6, x: 330, y: 230, w: 112, h: 56, note: "Просторный стол для компании до 6 гостей.", busySlots: ["19:30"] },
    { id: "T7", zone: "main", zoneLabel: "Основной зал", seats: 2, x: 116, y: 318, w: 76, h: 48, note: "Тихая ниша рядом с винным стеллажом.", busySlots: [] },
    { id: "T8", zone: "main", zoneLabel: "Основной зал", seats: 6, x: 238, y: 318, w: 124, h: 48, note: "Большой семейный стол у кирпичной стены.", busySlots: ["21:00"] },

    { id: "CT1", zone: "chefs", zoneLabel: "Chef's Table", seats: 6, x: 472, y: 132, w: 98, h: 98, note: "Единая стойка у раздачи шефа: комментарии к каждому из 7 курсов.", busySlots: ["18:00"] },
    { id: "CT2", zone: "chefs", zoneLabel: "Chef's Table", seats: 8, x: 472, y: 256, w: 98, h: 110, note: "Приватный стол шефа до 8 гостей с отдельной подачей из печи.", busySlots: [] }
  ];

  function formatRub(num) {
    return new Intl.NumberFormat("ru-RU").format(Math.round(num)) + " \u20BD";
  }

  function initMobileMenu() {
    const btn = document.getElementById("mobileMenuBtn");
    const drawer = document.getElementById("mobileDrawer");
    if (!btn || !drawer) return;

    btn.addEventListener("click", function () {
      const isOpen = drawer.classList.toggle("is-open");
      btn.setAttribute("aria-expanded", String(isOpen));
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

    const obs = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          obs.unobserve(entry.target);
        }
      });
    }, { threshold: 0.08, rootMargin: "0px 0px -24px 0px" });

    nodes.forEach(function (n) { obs.observe(n); });
  }

  window.KorenCore = {
    MENU_TABS: MENU_TABS,
    FULL_CATALOG: FULL_CATALOG,
    TABLES: TABLES,
    formatRub: formatRub
  };

  document.addEventListener("DOMContentLoaded", function () {
    initMobileMenu();
    initReveals();
  });
})();
