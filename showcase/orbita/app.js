import { OrbitaScene3D } from './scene3d.js';

const EMBED_MODE = new URLSearchParams(window.location.search).get('embed');

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function cubicInOut(t) {
  const x = clamp(t, 0, 1);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

function initEmbedMode(embedMode) {
  document.documentElement.classList.add('is-embed', `is-embed-${embedMode}`);
  document.body.classList.add('is-embed', `is-embed-${embedMode}`);

  const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  let isReducedMotion = reducedMotionQuery.matches;
  const canvas = document.getElementById('orbita-canvas');
  const scene3d = new OrbitaScene3D(canvas, { reducedMotion: isReducedMotion, embedMode });
  window.__orbitaEmbed = { scene3d, setPaused: null };

  let paused = false;
  let rafId = null;
  let lastTs = 0;
  let isReadySent = false;

  function notifyReady() {
    isReadySent = true;
    if (window.parent && window.parent !== window) {
      window.parent.postMessage({ type: 'artnix:ready', embed: embedMode, slug: 'orbita' }, '*');
    }
  }

  function tick(now) {
    if (paused) return;
    const rawDt = lastTs ? (now - lastTs) / 1000 : 1 / 60;
    lastTs = now;
    const dt = clamp(rawDt, 0.001, 0.05);
    scene3d.renderStep(dt);
    rafId = requestAnimationFrame(tick);
  }

  function setPaused(nextPaused) {
    const flag = Boolean(nextPaused);
    if (flag === paused) return;
    paused = flag;
    if (paused) {
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    } else {
      lastTs = performance.now();
      if (rafId === null) {
        rafId = requestAnimationFrame(tick);
      }
    }
  }
  if (window.__orbitaEmbed) window.__orbitaEmbed.setPaused = setPaused;

  window.addEventListener('message', (event) => {
    const msg = event.data;
    if (!msg || typeof msg !== 'object') return;
    if (msg.type === 'artnix:ping') {
      if (isReadySent) notifyReady();
    } else if (msg.type === 'artnix:pause') {
      setPaused(msg.paused);
    } else if (msg.type === 'artnix:pointer') {
      scene3d.setPointer(Number(msg.x) || 0, Number(msg.y) || 0);
    } else if (msg.type === 'artnix:state' && embedMode === 'lab') {
      if (typeof msg.mode === 'string') scene3d.setMode(msg.mode);
      if (typeof msg.explode === 'number') scene3d.setLabExplode(msg.explode);
      if (typeof msg.speed === 'number') scene3d.setSpeedMultiplier(msg.speed);
      if (paused || isReducedMotion) {
        scene3d.snapToTargets();
      }
    }
  });

  if (embedMode === 'lab' && canvas) {
    let dragging = false;
    let activePointerId = null;
    let lastX = 0;
    let lastY = 0;

    canvas.addEventListener('pointerdown', (e) => {
      dragging = true;
      activePointerId = e.pointerId;
      lastX = e.clientX;
      lastY = e.clientY;
      scene3d.setDragging(true);
      document.documentElement.classList.add('is-dragging');
      if (canvas.setPointerCapture) {
        try { canvas.setPointerCapture(e.pointerId); } catch {}
      }
    });

    canvas.addEventListener('pointermove', (e) => {
      if (dragging && e.pointerId === activePointerId) {
        const dx = (e.clientX - lastX) * 0.0085;
        const dy = (e.clientY - lastY) * 0.0065;
        lastX = e.clientX;
        lastY = e.clientY;
        scene3d.addDragDelta(dx, dy);
        if (paused) scene3d.renderStep(1 / 60);
      } else if (!dragging && !isReducedMotion) {
        const nx = (e.clientX / Math.max(window.innerWidth, 1)) * 2 - 1;
        const ny = -((e.clientY / Math.max(window.innerHeight, 1)) * 2 - 1);
        scene3d.setPointer(nx, ny);
      }
    }, { passive: true });

    const endDrag = (e) => {
      if (!dragging || (activePointerId !== null && e.pointerId !== activePointerId)) return;
      dragging = false;
      activePointerId = null;
      scene3d.setDragging(false);
      document.documentElement.classList.remove('is-dragging');
    };
    canvas.addEventListener('pointerup', endDrag);
    canvas.addEventListener('pointercancel', endDrag);
    canvas.addEventListener('pointerleave', () => {
      if (!dragging) scene3d.setPointer(0, 0);
    });
  }

  window.addEventListener('resize', () => {
    scene3d.resize(window.innerWidth, window.innerHeight);
  }, { passive: true });

  reducedMotionQuery.addEventListener('change', (e) => {
    isReducedMotion = e.matches;
    scene3d.setReducedMotion(isReducedMotion);
  });

  window.addEventListener('beforeunload', () => {
    if (rafId !== null) cancelAnimationFrame(rafId);
    scene3d.dispose();
  });

  scene3d.snapToTargets();
  lastTs = performance.now();
  rafId = requestAnimationFrame((ts) => {
    tick(ts);
    notifyReady();
  });
}

async function initFullApp() {
  const [gsapMod, stMod, lenisMod] = await Promise.all([
    import('gsap'),
    import('gsap/ScrollTrigger'),
    import('lenis')
  ]);
  const gsap = gsapMod.default || gsapMod;
  const ScrollTrigger = stMod.ScrollTrigger || stMod.default;
  const Lenis = lenisMod.default || lenisMod;

  gsap.registerPlugin(ScrollTrigger);

const MODE_COPY = {
  deals: 'Холодный сапфир: все входящие обращения, этапы переговоров и скорость прохождения воронки в реальном времени.',
  forecast: 'Чистая платина: взвешенный план квартала с учётом вероятности закрытия, маржинальности и сроков оплаты.',
  risks: 'Живой изумруд: автоматический сигнал о зависших этапах, падении активности контакта и смещении дат сделки.'
};

const CONTOUR_DATA = {
  capture: {
    tabId: 'tab-capture',
    title: 'Мгновенная фиксация всех каналов',
    desc: 'Заявки с сайта, почты, мессенджеров и партнёрских порталов очищаются от дублей, обогащаются реквизитами компании и попадают в контур за секунды.',
    metrics: [
      { label: 'Реакция на лид', value: 'до 40 сек' },
      { label: 'Дедупликация', value: 'автоматически' },
      { label: 'Потери обращений', value: '0%' }
    ]
  },
  scoring: {
    tabId: 'tab-scoring',
    title: 'Точный приоритет для каждого менеджера',
    desc: 'Модель оценивает потенциал чека, отрасль и вовлечённость ЛПР, направляя сложные контракты профильной команде без ручного распределения.',
    metrics: [
      { label: 'Факторов скоринга', value: '32' },
      { label: 'Распределение', value: 'по загрузке и чеку' },
      { label: 'Цикл сделки', value: 'быстрее на 24%' }
    ]
  },
  finance: {
    tabId: 'tab-finance',
    title: 'Прозрачный прогноз и дисциплина оплат',
    desc: 'Согласование скидок, график траншей и фактические поступления связаны с воронкой продаж. Руководитель видит реальный денежный поток на 90 дней вперёд.',
    metrics: [
      { label: 'Точность прогноза', value: '94%' },
      { label: 'Горизонт планирования', value: '90 дней' },
      { label: 'Сверка с ERP', value: 'в реальном времени' }
    ]
  }
};

const CRM_DATASETS = {
  deals: {
    kpis: [
      { label: 'Активная воронка', value: '148,4 млн ₽' },
      { label: 'Сделок в работе', value: '64' },
      { label: 'Средний цикл', value: '38 дней' }
    ],
    columns: ['Компания', 'Этап', 'Сумма', 'Статус'],
    rows: [
      ['Нордкомпонент', 'Согласование договора', '18,5 млн ₽', 'В графике'],
      ['Балтприбор', 'Технический пилот', '12,2 млн ₽', 'Активный шаг сегодня'],
      ['Терра Автоматика', 'Защита КП у ЛПР', '9,8 млн ₽', 'Подтверждён бюджет']
    ]
  },
  forecast: {
    kpis: [
      { label: 'Взвешенный квартал', value: '96,2 млн ₽' },
      { label: 'Выполнение плана', value: '108%' },
      { label: 'Точность модели', value: '94,6%' }
    ],
    columns: ['Компания', 'Вероятность', 'Вклад в план', 'Окно оплаты'],
    rows: [
      ['Нордкомпонент', '86%', '15,9 млн ₽', 'До 14 дней'],
      ['Технополимер Групп', '78%', '11,4 млн ₽', 'До 21 дня'],
      ['Арктик Склад', '72%', '8,6 млн ₽', 'Текущий месяц']
    ]
  },
  risks: {
    kpis: [
      { label: 'Сделки под вниманием', value: '5' },
      { label: 'Сумма в зоне риска', value: '21,6 млн ₽' },
      { label: 'Средний простой', value: '9 дней' }
    ],
    columns: ['Компания', 'Сигнал риска', 'Сумма', 'Рекомендация'],
    rows: [
      ['Стальконтур', 'Нет ответа ЛПР 11 дней', '9,4 млн ₽', 'Подключить руководителя'],
      ['Вектор Логистика', 'Сдвиг даты закрытия дважды', '7,1 млн ₽', 'Уточнить состав пакета'],
      ['Полюс Оснастка', 'Запрос нестандартной скидки', '5,1 млн ₽', 'Проверить маржу']
    ]
  }
};

const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
let isReducedMotion = reducedMotionQuery.matches;

const canvas = document.getElementById('orbita-canvas');
const scene3d = new OrbitaScene3D(canvas, { reducedMotion: isReducedMotion });

const state = {
  activeMode: 'deals',
  activeLayer: 'capture',
  activeScene: 'system',
  scrollProgress: 0,
  rafPaused: false,
  smoothStepping: false,
  rafId: null,
  lastFrameTs: 0,
  lastDemoTime: null,
  demoJustRendered: false,
  sectionStops: {
    system: 0.0,
    contours: 0.34,
    analytics: 0.68,
    pilot: 1.0
  }
};

const heroModeCaption = document.getElementById('hero-mode-caption');
const modeButtons = Array.from(document.querySelectorAll('[data-mode-trigger]'));
const contourButtons = Array.from(document.querySelectorAll('[data-layer-trigger]'));
const contourDetailEl = document.getElementById('contour-detail');
const contourDetailTitle = document.getElementById('contour-detail-title');
const contourDetailDesc = document.getElementById('contour-detail-desc');
const contourMetricsEl = document.getElementById('contour-metrics');

const crmSurfaceEl = document.getElementById('crm-surface');
const crmKpiGridEl = document.getElementById('crm-kpi-grid');
const crmTableHeadEl = document.getElementById('crm-table-head');
const crmRowsEl = document.getElementById('crm-rows');

const navLinks = Array.from(document.querySelectorAll('[data-nav-scene]'));
const menuToggleBtn = document.getElementById('menu-toggle');
const mobileDrawer = document.getElementById('mobile-drawer');

let captionTimer = null;
let contourTimer = null;
let crmTimer = null;

/* Измерение реальных DOM-позиций 4 секций для точной синхронизации скролла и 3D */
function measureSectionStops() {
  const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
  const getStop = (id) => {
    const el = document.getElementById(id);
    if (!el) return 0;
    const top = Math.max(0, el.getBoundingClientRect().top + window.scrollY);
    return clamp(top / maxScroll, 0, 1);
  };

  const stops = {
    system: 0.0,
    contours: getStop('contours'),
    analytics: getStop('analytics'),
    pilot: 1.0
  };

  state.sectionStops = stops;
  scene3d.setSectionStops(stops);
  return stops;
}

function resolveSceneByProgress(p) {
  const s = state.sectionStops;
  const m12 = (s.system + s.contours) * 0.5;
  const m23 = (s.contours + s.analytics) * 0.5;
  const m34 = (s.analytics + s.pilot) * 0.5;
  if (p < m12) return 'system';
  if (p < m23) return 'contours';
  if (p < m34) return 'analytics';
  return 'pilot';
}

function setActiveNavScene(sceneId) {
  if (state.activeScene === sceneId) return;
  state.activeScene = sceneId;
  document.body.dataset.scene = sceneId;
  for (const link of navLinks) {
    const active = link.dataset.navScene === sceneId;
    link.classList.toggle('is-active', active);
    if (active) {
      link.setAttribute('aria-current', 'true');
    } else {
      link.removeAttribute('aria-current');
    }
  }
}

function renderCrmDataset(modeKey, immediate = false) {
  const dataset = CRM_DATASETS[modeKey];
  if (!dataset || !crmKpiGridEl || !crmTableHeadEl || !crmRowsEl) return;

  const applyMarkup = () => {
    crmKpiGridEl.innerHTML = '';
    dataset.kpis.forEach((kpi, idx) => {
      const card = document.createElement('div');
      card.className = idx === 0 ? 'crm-kpi crm-kpi-lead' : 'crm-kpi';

      const labelEl = document.createElement('span');
      labelEl.className = 'crm-kpi-label';
      if (idx === 0) {
        const dot = document.createElement('span');
        dot.className = 'crm-accent-dot';
        dot.setAttribute('aria-hidden', 'true');
        labelEl.appendChild(dot);
      }
      const labelText = document.createElement('span');
      labelText.textContent = kpi.label;
      labelEl.appendChild(labelText);

      const valEl = document.createElement('span');
      valEl.className = 'crm-kpi-value tnum';
      valEl.textContent = kpi.value;

      card.appendChild(labelEl);
      card.appendChild(valEl);
      crmKpiGridEl.appendChild(card);
    });

    crmTableHeadEl.innerHTML = '';
    dataset.columns.forEach((col, idx) => {
      const span = document.createElement('span');
      if (idx === 2) span.className = 'crm-col-num';
      span.textContent = col;
      crmTableHeadEl.appendChild(span);
    });

    crmRowsEl.innerHTML = '';
    dataset.rows.forEach((row) => {
      const li = document.createElement('li');
      li.className = 'crm-row';

      const c0 = document.createElement('div');
      c0.className = 'crm-cell crm-cell-company';
      c0.dataset.label = dataset.columns[0];
      c0.textContent = row[0];

      const c1 = document.createElement('div');
      c1.className = 'crm-cell crm-cell-secondary';
      c1.dataset.label = dataset.columns[1];
      c1.textContent = row[1];

      const c2 = document.createElement('div');
      c2.className = 'crm-cell crm-cell-amount tnum';
      c2.dataset.label = dataset.columns[2];
      c2.textContent = row[2];

      const c3 = document.createElement('div');
      c3.className = 'crm-cell crm-cell-status';
      c3.dataset.label = dataset.columns[3];
      const dot = document.createElement('span');
      dot.className = 'crm-status-dot';
      dot.setAttribute('aria-hidden', 'true');
      const statusSpan = document.createElement('span');
      statusSpan.textContent = row[3];
      c3.appendChild(dot);
      c3.appendChild(statusSpan);

      li.appendChild(c0);
      li.appendChild(c1);
      li.appendChild(c2);
      li.appendChild(c3);
      crmRowsEl.appendChild(li);
    });
  };

  if (immediate || isReducedMotion || state.rafPaused) {
    if (crmTimer) clearTimeout(crmTimer);
    crmSurfaceEl.classList.remove('is-updating');
    applyMarkup();
    return;
  }

  if (crmTimer) clearTimeout(crmTimer);
  crmSurfaceEl.classList.add('is-updating');
  crmTimer = setTimeout(() => {
    applyMarkup();
    crmSurfaceEl.classList.remove('is-updating');
  }, 95);
}

function applyMode(modeKey, options = {}) {
  if (!MODE_COPY[modeKey]) return;
  const { immediate = false } = options;

  state.activeMode = modeKey;
  document.documentElement.dataset.mode = modeKey;
  document.body.dataset.mode = modeKey;
  scene3d.setMode(modeKey);

  for (const btn of modeButtons) {
    const active = btn.dataset.modeTrigger === modeKey;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-selected', active ? 'true' : 'false');
    btn.setAttribute('tabindex', active ? '0' : '-1');
  }

  if (heroModeCaption) {
    if (immediate || isReducedMotion || state.rafPaused) {
      if (captionTimer) clearTimeout(captionTimer);
      heroModeCaption.classList.remove('is-updating');
      heroModeCaption.textContent = MODE_COPY[modeKey];
    } else {
      if (captionTimer) clearTimeout(captionTimer);
      heroModeCaption.classList.add('is-updating');
      captionTimer = setTimeout(() => {
        heroModeCaption.textContent = MODE_COPY[modeKey];
        heroModeCaption.classList.remove('is-updating');
      }, 90);
    }
  }

  renderCrmDataset(modeKey, immediate);
}

function applyLayer(layerKey, options = {}) {
  const data = CONTOUR_DATA[layerKey];
  if (!data) return;
  const { immediate = false } = options;

  state.activeLayer = layerKey;
  scene3d.setLayer(layerKey);

  for (const btn of contourButtons) {
    const active = btn.dataset.layerTrigger === layerKey;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-selected', active ? 'true' : 'false');
    btn.setAttribute('tabindex', active ? '0' : '-1');
  }

  const updateDetail = () => {
    if (contourDetailEl) {
      contourDetailEl.setAttribute('aria-labelledby', data.tabId);
    }
    if (contourDetailTitle) contourDetailTitle.textContent = data.title;
    if (contourDetailDesc) contourDetailDesc.textContent = data.desc;
    if (contourMetricsEl) {
      contourMetricsEl.innerHTML = '';
      for (const m of data.metrics) {
        const wrap = document.createElement('div');
        wrap.className = 'contour-metric';
        const dt = document.createElement('dt');
        dt.textContent = m.label;
        const dd = document.createElement('dd');
        dd.className = 'tnum';
        dd.textContent = m.value;
        wrap.appendChild(dt);
        wrap.appendChild(dd);
        contourMetricsEl.appendChild(wrap);
      }
    }
  };

  if (immediate || isReducedMotion || state.rafPaused) {
    if (contourTimer) clearTimeout(contourTimer);
    if (contourDetailEl) contourDetailEl.classList.remove('is-updating');
    updateDetail();
    return;
  }

  if (contourTimer) clearTimeout(contourTimer);
  if (contourDetailEl) contourDetailEl.classList.add('is-updating');
  contourTimer = setTimeout(() => {
    updateDetail();
    if (contourDetailEl) contourDetailEl.classList.remove('is-updating');
  }, 90);
}

function triggerMode(modeKey, options = {}) {
  if (typeof modeKey !== 'string') return;
  if (modeKey.startsWith('layer:')) {
    applyLayer(modeKey.slice(6), options);
    return;
  }
  if (MODE_COPY[modeKey]) {
    applyMode(modeKey, options);
  }
}

/* Клавиатурная и кликовая навигация для режимов и контуров */
function wireTablist(selector, triggerAttr, onSelect, isVertical = false) {
  const containers = document.querySelectorAll(selector);
  containers.forEach((container) => {
    const tabs = Array.from(container.querySelectorAll(`[${triggerAttr}]`));
    tabs.forEach((tab, index) => {
      tab.addEventListener('click', () => {
        onSelect(tab.getAttribute(triggerAttr));
        if (state.rafPaused && !state.smoothStepping) {
          scene3d.snapToTargets();
        }
      });
      tab.addEventListener('keydown', (event) => {
        const prevKey = isVertical ? 'ArrowUp' : 'ArrowLeft';
        const nextKey = isVertical ? 'ArrowDown' : 'ArrowRight';
        let nextIndex = null;
        if (event.key === nextKey || (!isVertical && event.key === 'ArrowDown')) {
          nextIndex = (index + 1) % tabs.length;
        } else if (event.key === prevKey || (!isVertical && event.key === 'ArrowUp')) {
          nextIndex = (index - 1 + tabs.length) % tabs.length;
        } else if (event.key === 'Home') {
          nextIndex = 0;
        } else if (event.key === 'End') {
          nextIndex = tabs.length - 1;
        }
        if (nextIndex !== null) {
          event.preventDefault();
          const targetTab = tabs[nextIndex];
          targetTab.focus();
          onSelect(targetTab.getAttribute(triggerAttr));
          if (state.rafPaused) {
            scene3d.snapToTargets();
          }
        }
      });
    });
  });
}

wireTablist('.segmented-control', 'data-mode-trigger', (key) => applyMode(key), false);
wireTablist('.contour-tabs', 'data-layer-trigger', (key) => applyLayer(key), true);

/* Мобильное меню */
function setMobileMenu(open) {
  if (!menuToggleBtn || !mobileDrawer) return;
  menuToggleBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
  menuToggleBtn.setAttribute('aria-label', open ? 'Закрыть меню навигации' : 'Открыть меню навигации');
  mobileDrawer.hidden = !open;
}

if (menuToggleBtn && mobileDrawer) {
  menuToggleBtn.addEventListener('click', () => {
    const isOpen = menuToggleBtn.getAttribute('aria-expanded') === 'true';
    setMobileMenu(!isOpen);
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && menuToggleBtn.getAttribute('aria-expanded') === 'true') {
      setMobileMenu(false);
      menuToggleBtn.focus();
    }
  });
}

/* Форма Сцены 4 (Запуск пилота) */
const pilotForm = document.getElementById('pilot-form');
const pilotNameInput = document.getElementById('pilot-name');
const pilotContactInput = document.getElementById('pilot-contact');
const pilotTeamSizeInput = document.getElementById('pilot-team-size');
const pilotErrorEl = document.getElementById('pilot-error');
const pilotConfirmEl = document.getElementById('pilot-confirmation');
const sizeButtons = Array.from(document.querySelectorAll('[data-team-size]'));

sizeButtons.forEach((btn, idx) => {
  btn.addEventListener('click', () => {
    const val = btn.dataset.teamSize;
    if (pilotTeamSizeInput) pilotTeamSizeInput.value = val;
    sizeButtons.forEach((item) => {
      const selected = item === btn;
      item.classList.toggle('is-selected', selected);
      item.setAttribute('aria-checked', selected ? 'true' : 'false');
    });
  });

  btn.addEventListener('keydown', (event) => {
    let targetIdx = null;
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
      targetIdx = (idx + 1) % sizeButtons.length;
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
      targetIdx = (idx - 1 + sizeButtons.length) % sizeButtons.length;
    }
    if (targetIdx !== null) {
      event.preventDefault();
      sizeButtons[targetIdx].focus();
      sizeButtons[targetIdx].click();
    }
  });
});

if (pilotForm) {
  const clearValidationState = () => {
    if (pilotNameInput) pilotNameInput.classList.remove('is-invalid');
    if (pilotContactInput) pilotContactInput.classList.remove('is-invalid');
    if (pilotErrorEl) pilotErrorEl.hidden = true;
  };

  if (pilotNameInput) pilotNameInput.addEventListener('input', clearValidationState);
  if (pilotContactInput) pilotContactInput.addEventListener('input', clearValidationState);

  pilotForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const nameVal = pilotNameInput ? pilotNameInput.value.trim() : '';
    const contactVal = pilotContactInput ? pilotContactInput.value.trim() : '';

    const nameOk = nameVal.length >= 2;
    const contactOk = contactVal.length >= 3;

    if (!nameOk || !contactOk) {
      if (pilotNameInput) pilotNameInput.classList.toggle('is-invalid', !nameOk);
      if (pilotContactInput) pilotContactInput.classList.toggle('is-invalid', !contactOk);
      if (pilotErrorEl) pilotErrorEl.hidden = false;
      if (pilotConfirmEl) pilotConfirmEl.hidden = true;
      if (!nameOk && pilotNameInput) {
        pilotNameInput.focus();
      } else if (pilotContactInput) {
        pilotContactInput.focus();
      }
      return;
    }

    clearValidationState();
    if (pilotConfirmEl) {
      pilotConfirmEl.hidden = false;
    }
  });
}

/* Lenis + ScrollTrigger синхронизация */
const lenis = !isReducedMotion
  ? new Lenis({
      lerp: 0.075,
      smoothWheel: true,
      wheelMultiplier: 0.9,
      syncTouch: false
    })
  : null;

function syncScrollFromDom(explicitScrollY = null) {
  const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
  const currentScroll =
    typeof explicitScrollY === 'number'
      ? explicitScrollY
      : lenis && typeof lenis.scroll === 'number'
        ? lenis.scroll
        : window.scrollY;
  const progress = clamp(currentScroll / maxScroll, 0, 1);
  state.scrollProgress = progress;
  scene3d.setScrollProgress(progress);
  setActiveNavScene(resolveSceneByProgress(progress));
}

if (lenis) {
  lenis.on('scroll', (e) => {
    if (!state.rafPaused) {
      ScrollTrigger.update();
      syncScrollFromDom(typeof e?.scroll === 'number' ? e.scroll : lenis.scroll);
    }
  });
}

window.addEventListener('scroll', () => {
  if (!state.rafPaused && (!lenis || isReducedMotion)) {
    syncScrollFromDom(window.scrollY);
  }
}, { passive: true });

/* Якорные ссылки через Lenis */
document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
  anchor.addEventListener('click', (event) => {
    const href = anchor.getAttribute('href');
    if (!href || href === '#') return;
    const target = document.querySelector(href);
    if (!target) return;
    event.preventDefault();
    setMobileMenu(false);
    if (state.rafPaused || isReducedMotion || !lenis) {
      target.scrollIntoView({ behavior: 'auto' });
      syncScrollFromDom(window.scrollY);
      if (state.rafPaused) scene3d.snapToTargets();
    } else {
      lenis.scrollTo(target, { offset: 0, duration: 1.05 });
    }
  });
});

/* Движение курсора */
window.addEventListener('pointermove', (event) => {
  if (state.rafPaused || isReducedMotion) return;
  const nx = (event.clientX / Math.max(window.innerWidth, 1)) * 2 - 1;
  const ny = -((event.clientY / Math.max(window.innerHeight, 1)) * 2 - 1);
  scene3d.setPointer(nx, ny);
}, { passive: true });

window.addEventListener('resize', () => {
  measureSectionStops();
  scene3d.resize(window.innerWidth, window.innerHeight);
  ScrollTrigger.refresh();
  if (!state.rafPaused) {
    syncScrollFromDom();
  }
});

if (document.fonts && document.fonts.ready) {
  document.fonts.ready.then(() => {
    measureSectionStops();
    if (state.rafPaused) {
      scene3d.snapToTargets();
    }
  });
}

reducedMotionQuery.addEventListener('change', (event) => {
  isReducedMotion = event.matches;
  scene3d.setReducedMotion(isReducedMotion);
});

window.addEventListener('beforeunload', () => {
  if (state.rafId) cancelAnimationFrame(state.rafId);
  if (lenis) lenis.destroy();
  scene3d.dispose();
});

/* Детерминированный 11-секундный шоурил-сценарий на основе реальных DOM-координат */
function evaluateDemoFrame(timeSec) {
  const t = clamp(timeSec, 0, 11.0);
  const stops = state.sectionStops;
  const s2 = stops.contours;
  const s3 = stops.analytics;
  const s4 = 1.0;

  let progress = 0.0;
  let nx = 0.0;
  let ny = 0.0;
  let mode = 'deals';
  let layer = 'capture';

  if (t < 1.0) {
    const k = t / 1.0;
    progress = 0.0;
    mode = 'deals';
    layer = 'capture';
    nx = -0.30 + 0.56 * cubicInOut(k);
    ny = 0.10 - 0.18 * cubicInOut(k);
  } else if (t < 2.0) {
    const k = (t - 1.0) / 1.0;
    progress = 0.0;
    mode = t >= 1.05 ? 'risks' : 'deals';
    layer = 'capture';
    nx = 0.26 - 0.44 * cubicInOut(k);
    ny = -0.08 + 0.20 * cubicInOut(k);
  } else if (t < 3.0) {
    const k = (t - 2.0) / 1.0;
    progress = 0.0;
    mode = t >= 2.05 ? 'forecast' : 'risks';
    layer = 'capture';
    nx = -0.18 + 0.34 * cubicInOut(k);
    ny = 0.12 - 0.08 * cubicInOut(k);
  } else if (t < 4.65) {
    const k = (t - 3.0) / 1.65;
    progress = s2 * cubicInOut(k);
    mode = t >= 4.25 ? 'deals' : 'forecast';
    layer = t >= 4.25 ? 'scoring' : 'capture';
    nx = 0.16 - 0.26 * cubicInOut(k);
    ny = 0.04;
  } else if (t < 6.5) {
    const k = (t - 4.65) / 1.85;
    progress = s2;
    mode = 'deals';
    layer = t >= 5.55 ? 'finance' : 'scoring';
    nx = -0.10 + 0.22 * Math.sin(k * Math.PI);
    ny = -0.05 * k;
  } else if (t < 8.0) {
    const k = (t - 6.5) / 1.5;
    progress = s2 + (s3 - s2) * cubicInOut(k);
    mode = 'deals';
    layer = 'finance';
    nx = 0.06 * Math.cos(k * Math.PI);
    ny = -0.04;
  } else if (t < 9.5) {
    const k = (t - 8.0) / 1.5;
    progress = s3;
    if (t >= 8.80) {
      mode = 'risks';
    } else if (t >= 8.05) {
      mode = 'forecast';
    } else {
      mode = 'deals';
    }
    layer = 'finance';
    nx = -0.14 + 0.30 * cubicInOut(k);
    ny = 0.05 * Math.sin(k * Math.PI);
  } else if (t < 10.45) {
    const k = (t - 9.5) / 0.95;
    progress = s3 + (s4 - s3) * cubicInOut(k);
    mode = t >= 9.70 ? 'deals' : 'risks';
    layer = 'finance';
    nx = 0.16 - 0.20 * cubicInOut(k);
    ny = 0.06 * (1 - k);
  } else {
    const k = (t - 10.45) / 0.55;
    progress = s4;
    mode = 'deals';
    layer = 'finance';
    nx = -0.04 + 0.10 * Math.sin(k * Math.PI);
    ny = 0.02;
  }

  return { progress, nx, ny, mode, layer };
}

function setScrollProgressDeterministic(progress) {
  const p = clamp(progress, 0, 1);
  state.scrollProgress = p;
  const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
  window.scrollTo(0, p * maxScroll);
  scene3d.setScrollProgress(p);
  setActiveNavScene(resolveSceneByProgress(p));
}

/* Обязательный хук 60fps захвата window.__FLAGSHIP_CAPTURE__ */
window.__FLAGSHIP_CAPTURE__ = {
  durationSec: 11.0,

  pauseRaf() {
    state.rafPaused = true;
    state.demoJustRendered = false;
    if (state.rafId) {
      cancelAnimationFrame(state.rafId);
      state.rafId = null;
    }
    if (lenis) lenis.stop();
  },

  resumeRaf() {
    if (!state.rafPaused) return;
    state.rafPaused = false;
    state.lastDemoTime = null;
    state.demoJustRendered = false;
    state.lastFrameTs = performance.now();
    if (lenis) lenis.start();
    startRafLoop();
  },

  setSmoothStepping(enabled) {
    state.smoothStepping = Boolean(enabled);
  },

  getSectionStops() {
    return measureSectionStops();
  },

  setScrollProgressSmooth(progress) {
    measureSectionStops();
    setScrollProgressDeterministic(progress);
    state.demoJustRendered = false;
  },

  setScrollProgress(progress) {
    measureSectionStops();
    setScrollProgressDeterministic(progress);
    state.demoJustRendered = false;
    if (state.rafPaused && !state.smoothStepping) {
      scene3d.snapToTargets();
    }
  },

  setPointer(nx, ny) {
    scene3d.setPointer(nx, ny);
    state.demoJustRendered = false;
    if (state.rafPaused && !state.smoothStepping) {
      scene3d.renderStep(1 / 60);
    }
  },

  triggerMode(modeKey) {
    triggerMode(modeKey, { immediate: state.rafPaused });
    state.demoJustRendered = false;
    if (state.rafPaused && !state.smoothStepping) {
      scene3d.snapToTargets();
    }
  },

  renderStep(dtSec = 1 / 60) {
    if (state.demoJustRendered) {
      state.demoJustRendered = false;
      scene3d.renderNow();
      return;
    }
    scene3d.renderStep(dtSec);
  },

  runDemoTimeline(timeSec) {
    measureSectionStops();
    const t = clamp(timeSec, 0, this.durationSec);
    const frame = evaluateDemoFrame(t);
    const isJump = state.lastDemoTime === null || Math.abs(t - state.lastDemoTime) > 0.15;
    const stepDt = isJump ? 1 / 60 : clamp(Math.abs(t - state.lastDemoTime) || 1 / 60, 1 / 120, 0.05);
    state.lastDemoTime = t;

    setScrollProgressDeterministic(frame.progress);
    scene3d.setPointer(frame.nx, frame.ny);

    if (state.activeMode !== frame.mode) {
      applyMode(frame.mode, { immediate: true });
    }
    if (state.activeLayer !== frame.layer) {
      applyLayer(frame.layer, { immediate: true });
    }

    if (isJump) {
      scene3d.time = t;
      scene3d.snapToTargets();
    } else {
      scene3d.renderStep(stepDt);
    }
    state.demoJustRendered = true;

    return {
      scene: state.activeScene,
      activeMode: state.activeMode,
      progress: state.scrollProgress
    };
  },

  getDiagnostics() {
    return {
      brand: 'ОРБИТА',
      webglActive: scene3d.webglActive,
      ready: scene3d.ready,
      triangles: scene3d.getTriangleCount(),
      dpr: scene3d.dpr || Math.min(window.devicePixelRatio || 1, 2),
      scrollProgress: Number(state.scrollProgress.toFixed(4)),
      activeMode: state.activeMode,
      activeScene: state.activeScene
    };
  }
};

/* Основной цикл рендеринга */
function tick(now) {
  if (state.rafPaused) return;
  const rawDt = state.lastFrameTs ? (now - state.lastFrameTs) / 1000 : 1 / 60;
  state.lastFrameTs = now;
  const dt = clamp(rawDt, 0.001, 0.05);

  if (lenis && !isReducedMotion) {
    lenis.raf(now);
    syncScrollFromDom(lenis.scroll);
  }
  scene3d.renderStep(dt);

  state.rafId = requestAnimationFrame(tick);
}

function startRafLoop() {
  if (state.rafPaused) return;
  state.lastFrameTs = performance.now();
  state.rafId = requestAnimationFrame(tick);
}

/* Мгновенная инициализация первого кадра (0 прелоадеров) */
measureSectionStops();
syncScrollFromDom();
scene3d.snapToTargets();
startRafLoop();
}

if (EMBED_MODE === 'hero' || EMBED_MODE === 'lab') {
  initEmbedMode(EMBED_MODE);
} else {
  initFullApp();
}
