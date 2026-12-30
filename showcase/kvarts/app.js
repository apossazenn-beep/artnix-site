import { createKvartsScene } from './scene3d.js';

const EMBED_MODE = new URLSearchParams(window.location.search).get('embed');

function initKvartsEmbed(embedMode) {
  document.documentElement.classList.add('is-embed', `is-embed-${embedMode}`);
  document.body.classList.add('is-embed', `is-embed-${embedMode}`, 'is-ready');

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const stageCanvas = document.getElementById('kvarts-stage');
  let isReadySent = false;
  function notifyReady() {
    isReadySent = true;
    if (window.parent && window.parent !== window) {
      window.parent.postMessage({ type: 'artnix:ready', embed: embedMode, slug: 'kvarts' }, '*');
    }
  }

  const sceneCtrl = createKvartsScene(stageCanvas, {
    reducedMotion,
    embedMode,
    onReady() {
      notifyReady();
    },
  });

  window.__kvartsScene = sceneCtrl;
  sceneCtrl.ignite();
  sceneCtrl.setKelvin(3500);
  sceneCtrl.setIntensity(75);
  sceneCtrl.setAnatomyNode('lens');

  window.addEventListener('message', (event) => {
    const msg = event.data;
    if (!msg || typeof msg !== 'object') return;
    if (msg.type === 'artnix:ping') {
      if (isReadySent) notifyReady();
    } else if (msg.type === 'artnix:pause') {
      sceneCtrl.setPaused(Boolean(msg.paused));
    } else if (msg.type === 'artnix:pointer') {
      sceneCtrl.setPointer(Number(msg.x) || 0, -(Number(msg.y) || 0));
    } else if (msg.type === 'artnix:state' && embedMode === 'lab') {
      if (msg.kelvin !== undefined) sceneCtrl.setKelvin(Number(msg.kelvin));
      if (typeof msg.intensity === 'number') {
        const pct = msg.intensity <= 1.01 ? Math.round(msg.intensity * 100) : Math.round(msg.intensity);
        sceneCtrl.setIntensity(pct);
      }
      if (typeof msg.explode === 'number') sceneCtrl.setExplode(msg.explode);
      if (typeof msg.node === 'string') sceneCtrl.setAnatomyNode(msg.node);
    }
  });

  if (embedMode === 'lab' && stageCanvas) {
    let dragging = false;
    let activePointerId = null;
    let lastX = 0;
    let lastY = 0;

    stageCanvas.addEventListener('pointerdown', (e) => {
      dragging = true;
      activePointerId = e.pointerId;
      lastX = e.clientX;
      lastY = e.clientY;
      sceneCtrl.setDragging(true);
      document.documentElement.classList.add('is-dragging');
      if (stageCanvas.setPointerCapture) {
        try { stageCanvas.setPointerCapture(e.pointerId); } catch {}
      }
    });

    stageCanvas.addEventListener('pointermove', (e) => {
      if (dragging && e.pointerId === activePointerId) {
        const dx = (e.clientX - lastX) * 0.0085;
        const dy = (e.clientY - lastY) * 0.0055;
        lastX = e.clientX;
        lastY = e.clientY;
        sceneCtrl.addDragDelta(dx, dy);
      } else if (!dragging && !reducedMotion) {
        const nx = (e.clientX / Math.max(window.innerWidth, 1)) * 2 - 1;
        const ny = (e.clientY / Math.max(window.innerHeight, 1)) * 2 - 1;
        sceneCtrl.setPointer(nx, ny);
      }
    }, { passive: true });

    const endDrag = (e) => {
      if (!dragging || (activePointerId !== null && e.pointerId !== activePointerId)) return;
      dragging = false;
      activePointerId = null;
      sceneCtrl.setDragging(false);
      document.documentElement.classList.remove('is-dragging');
    };
    stageCanvas.addEventListener('pointerup', endDrag);
    stageCanvas.addEventListener('pointercancel', endDrag);
    stageCanvas.addEventListener('pointerleave', () => {
      if (!dragging) sceneCtrl.setPointer(0, 0);
    });
  }
}

async function initKvartsFullApp() {
  const [{ default: gsap }, { default: ScrollTrigger }, { default: Lenis }] = await Promise.all([
    import('gsap'),
    import('gsap/ScrollTrigger'),
    import('lenis'),
  ]);

  gsap.registerPlugin(ScrollTrigger);

const ANATOMY_NODES = {
  lens: {
    title: 'Оптическая линза',
    desc: 'Массивная линза из литого боросиликатного стекла с ручной полировкой торца. Гасит слепящий край луча и формирует чистую светотеневую границу без вторичной оптики.',
    specs: [
      ['Материал', 'Боросиликатное стекло 18 мм'],
      ['Светопропускание', '94%'],
      ['Угол раскрытия', '12° / 24° / 40°'],
      ['Цветопередача', 'CRI 97'],
    ],
  },
  heatsink: {
    title: 'Радиатор',
    desc: 'Фрезерованный корпус из анодированного алюминия 6061 отводит тепло напрямую от матрицы без вентиляторов. Геометрия рёбер рассчитана на естественную конвекцию при закрытом монтаже.',
    specs: [
      ['Сплав и покрытие', 'Алюминий 6061, твёрдое анодирование'],
      ['Температура среды', 'от -40 °C до +50 °C'],
      ['Защита оболочки', 'IP67'],
      ['Ресурс матрицы', 'L90 > 60 000 ч'],
    ],
  },
  driver: {
    title: 'Драйвер',
    desc: 'Блок питания с плавным диммированием от 0,1% и отсутствием мерцания при фотосъёмке и видеосъёмке. Подключается к архитектурным системам управления зданием.',
    specs: [
      ['Протоколы', 'DALI-2 / DMX512 / 0-10V'],
      ['Диммирование', '0,1% - 100%'],
      ['Пульсация', '< 0,5%'],
      ['Питание', '220-240 В, 50 Гц'],
    ],
  },
  mount: {
    title: 'Крепление',
    desc: 'Скрытый юстировочный кронштейн из нержавеющей стали AISI 316L фиксирует наклон корпуса с шагом 2°. После наведения винт блокируется заподлицо с плоскостью фасада.',
    specs: [
      ['Материал узла', 'Сталь AISI 316L'],
      ['Юстировка', '±30°, шаг фиксации 2°'],
      ['Ударопрочность', 'IK09'],
      ['Монтаж', 'накладной / встраиваемый / консольный'],
    ],
  },
};

const KELVIN_MODES = {
  2700: {
    index: 0,
    label: '2700K',
    modeName: 'Тёплый камерный',
    explanation: 'Мягкий вечерний спектр для частных резиденций, лобби отелей и тёплого камня.',
    beamSpread: 1.06,
  },
  3500: {
    index: 1,
    label: '3500K',
    modeName: 'Нейтральный архитектурный',
    explanation: 'Сбалансированный тон для фасадов, архитектурного бетона, дерева и общественных пространств.',
    beamSpread: 1.0,
  },
  4800: {
    index: 2,
    label: '4800K',
    modeName: 'Холодный экспозиционный',
    explanation: 'Чистая передача фактур и оттенков в галереях, музеях и стеклянных атриумах.',
    beamSpread: 0.92,
  },
};

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const stageCanvas = document.getElementById('kvarts-stage');
const sceneCtrl = createKvartsScene(stageCanvas, { reducedMotion });

// Expose clean diagnostics handle for QA automation
window.__kvartsScene = sceneCtrl;

let activeKelvin = 3500;
let activeIntensity = 75;
let activeNode = 'lens';
let lenis = null;

// =========================================================
// 1. SMOOTH SCROLL (LENIS + GSAP SCROLLTRIGGER)
// =========================================================
function initScrollEngine() {
  if (!reducedMotion) {
    lenis = new Lenis({
      duration: 1.25,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      touchMultiplier: 1.5,
    });

    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((time) => {
      lenis.raf(time * 1000);
    });
    gsap.ticker.lagSmoothing(0);
  }

  // Intercept all internal anchor links to route through Lenis
  document.querySelectorAll('a[href^="#"]').forEach((link) => {
    link.addEventListener('click', (e) => {
      const href = link.getAttribute('href');
      if (!href || href === '#') return;
      const target = document.querySelector(href);
      if (!target) return;
      e.preventDefault();
      closeMobileMenu();
      if (lenis) {
        lenis.scrollTo(target, { duration: 1.15, offset: -12 });
      } else {
        target.scrollIntoView({ behavior: 'auto', block: 'start' });
      }
    });
  });

  // Drive persistent 3D scene choreography from real section scroll windows
  const scrollWeights = {
    anatomy: 0,
    photometry: 0,
    scenarios: 0,
    specification: 0,
  };

  const sectionWeightMap = [
    { id: '#anatomy', key: 'anatomy' },
    { id: '#photometry', key: 'photometry' },
    { id: '#scenarios', key: 'scenarios' },
    { id: '#specification', key: 'specification' },
  ];

  sectionWeightMap.forEach(({ id, key }) => {
    const el = document.querySelector(id);
    if (!el) return;
    ScrollTrigger.create({
      trigger: el,
      start: 'top 80%',
      end: 'bottom 20%',
      onUpdate: (self) => {
        // Smooth bell curve weight peaking while section occupies viewport
        const p = self.progress;
        const w = Math.sin(Math.PI * Math.max(0, Math.min(1, p)));
        scrollWeights[key] = w;
        sceneCtrl.setScrollWeights(scrollWeights);
      },
      onLeave: () => {
        scrollWeights[key] = 0;
        sceneCtrl.setScrollWeights(scrollWeights);
      },
      onLeaveBack: () => {
        scrollWeights[key] = 0;
        sceneCtrl.setScrollWeights(scrollWeights);
      },
    });
  });

  // Active header state & active nav highlight
  const header = document.getElementById('site-header');
  const navLinks = Array.from(document.querySelectorAll('.site-nav .nav-link'));

  const updateHeaderScrolled = () => {
    if (!header) return;
    header.classList.toggle('is-scrolled', window.scrollY > 40);
  };
  window.addEventListener('scroll', updateHeaderScrolled, { passive: true });
  updateHeaderScrolled();

  sectionWeightMap.forEach(({ id }) => {
    const el = document.querySelector(id);
    if (!el) return;
    ScrollTrigger.create({
      trigger: el,
      start: 'top 45%',
      end: 'bottom 45%',
      onToggle: (self) => {
        if (!self.isActive) return;
        navLinks.forEach((a) => {
          a.classList.toggle('is-active', a.getAttribute('href') === id);
        });
      },
    });
  });
}

// =========================================================
// 2. PRELOADER (<= 1.0s, IGNITES 3D CORE)
// =========================================================
function initPreloader() {
  document.body.classList.add('is-ready');
  sceneCtrl.ignite();
}

// =========================================================
// 3. MOBILE MENU
// =========================================================
const menuToggle = document.getElementById('menu-toggle');
const mobileMenu = document.getElementById('mobile-menu');

function closeMobileMenu() {
  if (!menuToggle || !mobileMenu) return;
  menuToggle.setAttribute('aria-expanded', 'false');
  mobileMenu.hidden = true;
}

if (menuToggle && mobileMenu) {
  menuToggle.addEventListener('click', () => {
    const expanded = menuToggle.getAttribute('aria-expanded') === 'true';
    menuToggle.setAttribute('aria-expanded', String(!expanded));
    mobileMenu.hidden = expanded;
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && menuToggle.getAttribute('aria-expanded') === 'true') {
      closeMobileMenu();
      menuToggle.focus();
    }
  });
}

// =========================================================
// 4. SCENE 2: INTERACTIVE SVG ANATOMY & 4 NODE TABS
// =========================================================
const nodeTabs = Array.from(document.querySelectorAll('.node-tab[data-node]'));
const svgParts = Array.from(document.querySelectorAll('.bp-part[data-bp-node]'));
const anatomyPanel = document.getElementById('anatomy-panel');
const nodeTitleEl = document.getElementById('node-title');
const nodeDescEl = document.getElementById('node-desc');
const nodeSpecsEl = document.getElementById('node-specs');

function selectAnatomyNode(nodeKey, options = {}) {
  const data = ANATOMY_NODES[nodeKey];
  if (!data) return;
  activeNode = nodeKey;

  nodeTabs.forEach((tab) => {
    const isMatch = tab.dataset.node === nodeKey;
    tab.classList.toggle('is-active', isMatch);
    tab.setAttribute('aria-selected', String(isMatch));
    tab.setAttribute('tabindex', isMatch ? '0' : '-1');
  });

  svgParts.forEach((part) => {
    part.classList.toggle('is-active', part.dataset.bpNode === nodeKey);
  });

  if (anatomyPanel) {
    anatomyPanel.setAttribute('aria-labelledby', `tab-${nodeKey}`);
    if (!options.silent) {
      anatomyPanel.classList.add('is-switching');
      window.setTimeout(() => anatomyPanel.classList.remove('is-switching'), 120);
    }
  }

  if (nodeTitleEl) nodeTitleEl.textContent = data.title;
  if (nodeDescEl) nodeDescEl.textContent = data.desc;

  if (nodeSpecsEl) {
    nodeSpecsEl.innerHTML = data.specs
      .map(
        ([label, value]) =>
          `<div class="spec-row"><dt>${label}</dt><dd class="tnum">${value}</dd></div>`
      )
      .join('');
  }

  sceneCtrl.setAnatomyNode(nodeKey);
}

nodeTabs.forEach((tab, idx) => {
  tab.addEventListener('click', () => selectAnatomyNode(tab.dataset.node));
  tab.addEventListener('keydown', (e) => {
    let nextIdx = null;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      nextIdx = (idx + 1) % nodeTabs.length;
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      nextIdx = (idx - 1 + nodeTabs.length) % nodeTabs.length;
    } else if (e.key === 'Home') {
      nextIdx = 0;
    } else if (e.key === 'End') {
      nextIdx = nodeTabs.length - 1;
    }
    if (nextIdx !== null) {
      e.preventDefault();
      const targetTab = nodeTabs[nextIdx];
      selectAnatomyNode(targetTab.dataset.node);
      targetTab.focus();
    }
  });
});

svgParts.forEach((part) => {
  part.addEventListener('click', () => selectAnatomyNode(part.dataset.bpNode));
  part.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      selectAnatomyNode(part.dataset.bpNode);
    }
  });
});

// =========================================================
// 5. SCENE 3: PHOTOMETRY (2700K / 3500K / 4800K + 10-100%)
// =========================================================
const kelvinButtons = Array.from(document.querySelectorAll('[data-kelvin-set]'));
const kelvinThumb = document.getElementById('kelvin-thumb');
const kelvinModeNameEl = document.getElementById('kelvin-mode-name');
const kelvinExplanationEl = document.getElementById('kelvin-explanation');
const metricKelvinEl = document.getElementById('metric-kelvin');
const metricLumensEl = document.getElementById('metric-lumens');
const intensitySlider = document.getElementById('intensity-slider');
const intensityOutput = document.getElementById('intensity-output');
const polarPrimary = document.getElementById('polar-lobe-primary');
const polarSecondary = document.getElementById('polar-lobe-secondary');

function formatNumberSpaced(n) {
  return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}

function updatePolarCurve() {
  if (!polarPrimary || !polarSecondary) return;
  const norm = (activeIntensity - 10) / 90; // 0 .. 1
  const spread = KELVIN_MODES[activeKelvin]?.beamSpread ?? 1.0;

  // Primary luminous lobe anchored at apex (90, 24)
  const depth1 = 36 + norm * 82;
  const width1 = (16 + norm * 22) * spread;
  const ctrlY1 = 24 + depth1 * 0.24;
  const lowerY1 = 24 + depth1 * 0.78;
  const tipY1 = 24 + depth1;
  polarPrimary.setAttribute(
    'd',
    `M90 24 C${(90 + width1).toFixed(1)} ${ctrlY1.toFixed(1)} ${(90 + width1 * 0.92).toFixed(1)} ${lowerY1.toFixed(1)} 90 ${tipY1.toFixed(1)} C${(90 - width1 * 0.92).toFixed(1)} ${lowerY1.toFixed(1)} ${(90 - width1).toFixed(1)} ${ctrlY1.toFixed(1)} 90 24 Z`
  );

  // Secondary spill envelope
  const depth2 = 30 + norm * 74;
  const width2 = (26 + norm * 30) * spread;
  const ctrlY2 = 24 + depth2 * 0.22;
  const lowerY2 = 24 + depth2 * 0.72;
  const tipY2 = 24 + depth2;
  polarSecondary.setAttribute(
    'd',
    `M90 24 C${(90 + width2).toFixed(1)} ${ctrlY2.toFixed(1)} ${(90 + width2 * 1.05).toFixed(1)} ${lowerY2.toFixed(1)} 90 ${tipY2.toFixed(1)} C${(90 - width2 * 1.05).toFixed(1)} ${lowerY2.toFixed(1)} ${(90 - width2).toFixed(1)} ${ctrlY2.toFixed(1)} 90 24 Z`
  );
}

function setKelvin(kelvin) {
  const k = Number(kelvin);
  const mode = KELVIN_MODES[k];
  if (!mode) return;
  activeKelvin = k;
  document.body.dataset.kelvin = String(k);

  kelvinButtons.forEach((btn) => {
    const isMatch = Number(btn.dataset.kelvinSet) === k;
    btn.classList.toggle('is-active', isMatch);
    if (btn.getAttribute('role') === 'radio') {
      btn.setAttribute('aria-checked', String(isMatch));
    } else {
      btn.setAttribute('aria-pressed', String(isMatch));
    }
  });

  if (kelvinThumb) {
    kelvinThumb.style.transform = `translateX(${mode.index * 100}%)`;
  }
  if (kelvinModeNameEl) kelvinModeNameEl.textContent = mode.modeName;
  if (kelvinExplanationEl) kelvinExplanationEl.textContent = mode.explanation;
  if (metricKelvinEl) metricKelvinEl.textContent = mode.label;

  // Sync Scenario row highlight with current Kelvin
  scenarioRows.forEach((row) => {
    const match = Number(row.dataset.scenarioKelvin) === k;
    row.classList.toggle('is-active', match);
    row.setAttribute('aria-pressed', String(match));
  });

  updatePolarCurve();
  sceneCtrl.setKelvin(k);
}

function setIntensity(percent) {
  const val = Math.max(10, Math.min(100, Math.round(Number(percent) || 75)));
  activeIntensity = val;

  // Exact linear scale: 10% -> 240 лм, 75% -> 1 800 лм, 100% -> 2 400 лм
  const lumens = 240 + ((val - 10) / 90) * (2400 - 240);
  const pct = ((val - 10) / 90) * 100;

  if (intensitySlider) {
    intensitySlider.value = String(val);
    intensitySlider.style.setProperty('--slider-pct', `${pct.toFixed(1)}%`);
  }
  if (intensityOutput) intensityOutput.textContent = `${val}%`;
  if (metricLumensEl) metricLumensEl.textContent = `${formatNumberSpaced(lumens)} лм`;

  updatePolarCurve();
  sceneCtrl.setIntensity(val);
}

kelvinButtons.forEach((btn) => {
  btn.addEventListener('click', () => setKelvin(btn.dataset.kelvinSet));
});

// Keyboard arrow support inside segmented Kelvin radiogroup
const segmentedRadios = Array.from(document.querySelectorAll('.kelvin-option[role="radio"]'));
segmentedRadios.forEach((radio, idx) => {
  radio.addEventListener('keydown', (e) => {
    let nextIdx = null;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      nextIdx = (idx + 1) % segmentedRadios.length;
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      nextIdx = (idx - 1 + segmentedRadios.length) % segmentedRadios.length;
    }
    if (nextIdx !== null) {
      e.preventDefault();
      const target = segmentedRadios[nextIdx];
      setKelvin(target.dataset.kelvinSet);
      target.focus();
    }
  });
});

if (intensitySlider) {
  intensitySlider.addEventListener('input', (e) => setIntensity(e.target.value));
}

// =========================================================
// 6. SCENE 4A: SCENARIO INDEX ROWS -> SYNC KELVIN & FORM
// =========================================================
const scenarioRows = Array.from(document.querySelectorAll('.scenario-row'));
const objectTypeBtns = Array.from(document.querySelectorAll('.object-type-btn'));
const objectTypeInput = document.getElementById('field-object-type');

function selectObjectType(typeValue) {
  if (!typeValue) return;
  if (objectTypeInput) objectTypeInput.value = typeValue;
  objectTypeBtns.forEach((btn) => {
    const match = btn.dataset.objectType === typeValue;
    btn.classList.toggle('is-active', match);
    btn.setAttribute('aria-checked', String(match));
  });
}

scenarioRows.forEach((row) => {
  row.addEventListener('click', () => {
    const k = row.dataset.scenarioKelvin;
    const objType = row.dataset.scenarioObject;
    if (k) setKelvin(k);
    if (objType) selectObjectType(objType);
  });
});

objectTypeBtns.forEach((btn, idx) => {
  btn.addEventListener('click', () => selectObjectType(btn.dataset.objectType));
  btn.addEventListener('keydown', (e) => {
    let nextIdx = null;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      nextIdx = (idx + 1) % objectTypeBtns.length;
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      nextIdx = (idx - 1 + objectTypeBtns.length) % objectTypeBtns.length;
    }
    if (nextIdx !== null) {
      e.preventDefault();
      const nextBtn = objectTypeBtns[nextIdx];
      selectObjectType(nextBtn.dataset.objectType);
      nextBtn.focus();
    }
  });
});

// =========================================================
// 7. SCENE 4B: SPECIFICATION FORM VALIDATION & DEMO SUBMIT
// =========================================================
const specForm = document.getElementById('spec-form');
const fieldName = document.getElementById('field-name');
const fieldContact = document.getElementById('field-contact');
const formStatus = document.getElementById('form-status');

if (specForm && fieldName && fieldContact && formStatus) {
  const clearInvalid = (el) => el.classList.remove('is-invalid');
  fieldName.addEventListener('input', () => clearInvalid(fieldName));
  fieldContact.addEventListener('input', () => clearInvalid(fieldContact));

  specForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const nameVal = fieldName.value.trim();
    const contactVal = fieldContact.value.trim();

    const nameEmpty = nameVal.length === 0;
    const contactEmpty = contactVal.length === 0;

    fieldName.classList.toggle('is-invalid', nameEmpty);
    fieldContact.classList.toggle('is-invalid', contactEmpty);

    if (nameEmpty || contactEmpty) {
      formStatus.className = 'form-status is-error';
      formStatus.textContent =
        'Укажите имя и контакт, чтобы мы знали, куда отправить пакет IES и спецификацию.';
      if (nameEmpty) {
        fieldName.focus();
      } else {
        fieldContact.focus();
      }
      return;
    }

    formStatus.className = 'form-status is-ok';
    formStatus.textContent =
      'Запрос зафиксирован в демо-форме. В рабочей версии сайта данные передаются в CRM ателье с выдачей пакета IES/LDT и DWG.';
  });
}

// =========================================================
// BOOTSTRAP
// =========================================================
selectAnatomyNode('lens', { silent: true });
setKelvin(3500);
setIntensity(75);
initScrollEngine();
initPreloader();
}

if (EMBED_MODE === 'hero' || EMBED_MODE === 'lab') {
  initKvartsEmbed(EMBED_MODE);
} else {
  initKvartsFullApp();
}
