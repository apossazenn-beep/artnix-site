/* КРОЙ: Каталог SKU и технические векторные лекала (SVG) */
window.KROJ_DATA = (function () {
  "use strict";
  const PRODUCTS = [
    { id: "kr-01", sku: "KR-01", name: "Парка-шелл 3L «ШТОРМ-01»", category: "membrane", categoryLabel: "Мембрана 3L", season: "Зима / Осень", seasonKey: "winter", waterproof: 20000, breathability: 15000, price: 38900, weight: "640 г", featured: true, shortSpec: "20 000 мм / 15 000 г/м2 / Швы 13 мм", description: "Удлинённая трёхслойная городская парка с артикулированным кроем рукава, штормовым капюшоном на трёх осях утяжки и герметичными молниями YKK AquaGuard.", colors: [{ name: "Графит", fill: "#272C36", accent: "#1B49FF", stroke: "#111317" }, { name: "Алебастр", fill: "#DCE0E6", accent: "#1B49FF", stroke: "#111317" }, { name: "Сталь", fill: "#5A6577", accent: "#111317", stroke: "#111317" }], sizes: ["XS", "S", "M", "L", "XL"], silhouette: "parka" },
    { id: "kr-02", sku: "KR-02", name: "Модульный тренч 3L «КОНТУР-02»", category: "membrane", categoryLabel: "Мембрана 3L", season: "Демисезон", seasonKey: "demi", waterproof: 20000, breathability: 18000, price: 42500, weight: "580 г", featured: true, shortSpec: "20 000 мм / 18 000 г/м2 / Магнитная планка", description: "Архитектурный тренч прямого силуэта из японского микро-рипстопа 3L. Скрытые вентиляционные шлицы под мышками и съёмный штормовой воротник.", colors: [{ name: "Сталь", fill: "#697487", accent: "#1B49FF", stroke: "#111317" }, { name: "Графит", fill: "#232832", accent: "#1B49FF", stroke: "#111317" }, { name: "Бетон", fill: "#C5CBD5", accent: "#111317", stroke: "#111317" }], sizes: ["XS", "S", "M", "L", "XL"], silhouette: "trench" },
    { id: "kr-03", sku: "KR-03", name: "Анорак-дождевик «СЕКТОР-03»", category: "membrane", categoryLabel: "Мембрана 3L", season: "Всесезон", seasonKey: "all", waterproof: 18000, breathability: 15000, price: 26400, weight: "390 г", featured: true, shortSpec: "18 000 мм / 15 000 г/м2 / Упаковка в карман", description: "Лёгкий мембранный анорак с центральной нагрудной камерой быстрого доступа, боковой молнией до проймы и влагостойким покрытием C0 DWR.", colors: [{ name: "Сигнальный синий", fill: "#2954F2", accent: "#111317", stroke: "#111317" }, { name: "Графит", fill: "#262B35", accent: "#1B49FF", stroke: "#111317" }, { name: "Алебастр", fill: "#E1E5EB", accent: "#1B49FF", stroke: "#111317" }], sizes: ["XS", "S", "M", "L", "XL"], silhouette: "anorak" },
    { id: "kr-04", sku: "KR-04", name: "Лайнер-жилет «ЯДРО-04»", category: "insulation", categoryLabel: "Утепление", season: "Зима / Осень", seasonKey: "winter", waterproof: 5000, breathability: 20000, price: 19800, weight: "285 г", featured: true, shortSpec: "PrimaLoft Gold 100 г / 5 000 мм DWR", description: "Модульный утепляющий жилет, который пристёгивается внутрь парки KR-01 и тренча KR-02 на внутренние петли или носится как самостоятельный верхний слой.", colors: [{ name: "Графит", fill: "#2B313D", accent: "#1B49FF", stroke: "#111317" }, { name: "Туман", fill: "#B9C1CE", accent: "#1B49FF", stroke: "#111317" }], sizes: ["XS", "S", "M", "L", "XL"], silhouette: "vest" },
    { id: "kr-05", sku: "KR-05", name: "Куртка-трансформер «ТЕРМО-05»", category: "insulation", categoryLabel: "Утепление", season: "Зима / Осень", seasonKey: "winter", waterproof: 12000, breathability: 14000, price: 34200, weight: "790 г", featured: false, shortSpec: "До -20 C / 12 000 мм / Слинг для переноски", description: "Зимняя техническая куртка с внутренним ремнём для ношения на плече в метро и помещениях. Бесшовные термокамеры исключают мостики холода.", colors: [{ name: "Графит", fill: "#1F242D", accent: "#1B49FF", stroke: "#111317" }, { name: "Сталь", fill: "#5A6577", accent: "#1B49FF", stroke: "#111317" }], sizes: ["XS", "S", "M", "L", "XL"], silhouette: "parka" },
    { id: "kr-06", sku: "KR-06", name: "Технический бомбер «ИЗОТЕРМ-06»", category: "insulation", categoryLabel: "Утепление", season: "Демисезон", seasonKey: "demi", waterproof: 8000, breathability: 16000, price: 24900, weight: "460 г", featured: false, shortSpec: "8 000 мм / Графеновая подкладка", description: "Укороченный городской силуэт с терморегулирующей графеновой сеткой внутри, скрытыми карманами в рельефных швах и эластичными манжетами.", colors: [{ name: "Сталь", fill: "#525D6F", accent: "#1B49FF", stroke: "#111317" }, { name: "Графит", fill: "#232730", accent: "#1B49FF", stroke: "#111317" }], sizes: ["XS", "S", "M", "L", "XL"], silhouette: "anorak" },
    { id: "kr-07", sku: "KR-07", name: "Гермосумка через плечо «ГЕРМО-07»", category: "accessories", categoryLabel: "Аксессуары", season: "Всесезон", seasonKey: "all", waterproof: 25000, breathability: 0, price: 11400, weight: "340 г", featured: true, shortSpec: "Cordura 500D + TPU / 25 000 мм / 14 л", description: "Водонепроницаемый кросс-боди мессенджер со сварными швами, магнитной пряжкой Fidlock и мягким отсеком под ноутбук 14 дюймов.", colors: [{ name: "Графит", fill: "#212630", accent: "#1B49FF", stroke: "#111317" }, { name: "Сталь", fill: "#626E80", accent: "#1B49FF", stroke: "#111317" }], sizes: ["ONE SIZE"], silhouette: "bag" },
    { id: "kr-08", sku: "KR-08", name: "Мембранная кепка 5-panel «ЩИТ-08»", category: "accessories", categoryLabel: "Аксессуары", season: "Всесезон", seasonKey: "all", waterproof: 20000, breathability: 15000, price: 5600, weight: "68 г", featured: true, shortSpec: "3L Micro-Ripstop / 20 000 мм / Проклейка", description: "Пятипанельная техническая кепка с гибким полимерным козырьком, лазерной перфорацией по бокам и эластичной микроутяжкой сзади.", colors: [{ name: "Графит", fill: "#242933", accent: "#1B49FF", stroke: "#111317" }, { name: "Алебастр", fill: "#D9DFE8", accent: "#1B49FF", stroke: "#111317" }, { name: "Сигнальный синий", fill: "#1B49FF", accent: "#111317", stroke: "#111317" }], sizes: ["S/M", "L/XL"], silhouette: "cap" }
  ];
  const SIZE_CHART = [
    { size: "XS", chest: "88-92", back: "84", sleeve: "62" },
    { size: "S", chest: "93-97", back: "86", sleeve: "63.5" },
    { size: "M", chest: "98-103", back: "88", sleeve: "65" },
    { size: "L", chest: "104-110", back: "90", sleeve: "66.5" },
    { size: "XL", chest: "111-118", back: "92", sleeve: "68" }
  ];
  function renderSilhouetteSVG(type, palette, mode) {
    const photos = {
      parka: "/showcase/kroj-apparel/assets/img/products/kroj_parka.webp",
      trench: "/showcase/kroj-apparel/assets/img/products/kroj_trench.webp",
      anorak: "/showcase/kroj-apparel/assets/img/products/kroj_anorak.webp",
      vest: "/showcase/kroj-apparel/assets/img/products/kroj_gear.webp",
      bag: "/showcase/kroj-apparel/assets/img/products/kroj_gear.webp",
      cap: "/showcase/kroj-apparel/assets/img/products/kroj_gear.webp"
    };
    const src = photos[type] || photos.parka;
    const altMap = {
      parka: "Парка-шелл 3L КРОЙ, студийная съёмка",
      trench: "Модульный тренч 3L КРОЙ, студийная съёмка",
      anorak: "Мембранный анорак КРОЙ, студийная съёмка",
      vest: "Утеплённый лайнер и гермосумка КРОЙ",
      bag: "Водонепроницаемая гермосумка КРОЙ",
      cap: "Аксессуары и экипировка КРОЙ"
    };
    return '<img src="' + src + '" alt="' + (altMap[type] || altMap.parka) + '" loading="lazy" style="width:100%;height:100%;object-fit:cover;object-position:center top;border-radius:4px;display:block;">';
  }
  return { PRODUCTS: PRODUCTS, SIZE_CHART: SIZE_CHART, renderSilhouetteSVG: renderSilhouetteSVG };
})();
