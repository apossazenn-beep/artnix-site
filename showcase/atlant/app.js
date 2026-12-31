import { createAtlantScene } from './scene3d.js';

const EMBED_MODE = new URLSearchParams(window.location.search).get('embed');

/* ==========================================================================
   АТЛАНТ: Интерактивный контроллер, Lenis + ScrollTrigger и хук захвата 60fps
   ========================================================================== */

const LIGHT_COPY = {
  morning: {
    label: 'Утро 08:00',
    themeColor: '#E9EEF2',
    caption: 'Низкий восточный свет мягко проявляет рельеф травертина и глубокие ниши террас.'
  },
  day: {
    label: 'День 13:00',
    themeColor: '#EFECE5',
    caption: 'Высокое солнце даёт графичную тень от консолей и естественную прохладу в гостиных.'
  },
  sunset: {
    label: 'Закат 19:00',
    themeColor: '#242126',
    caption: 'Вечерний горизонт согревает камень, а в панорамных окнах зажигается мягкий интерьерный свет.'
  }
};

const TIER_DATA = {
  penthouse: {
    tabId: 'tab-penthouse',
    title: 'Верхний ярус с круговой террасой',
    desc: 'Две видовые резиденции на верхнем этаже с потолками 4,2 метра, каминным каналом и открытой террасой по всему периметру.',
    metrics: [
      { label: 'Высота потолков', value: '4,2 м' },
      { label: 'Площадь', value: '310-380 м²' },
      { label: 'Терраса', value: '120 м²' }
    ]
  },
  residences: {
    tabId: 'tab-residences',
    title: 'Две резиденции на этаже',
    desc: 'Свободные планы без несущих перегородок внутри контура, угловое остекление в пол и глубокие лоджии с защитой от ветра.',
    metrics: [
      { label: 'Резиденций в доме', value: '24' },
      { label: 'Площадь', value: '145-240 м²' },
      { label: 'Остекление', value: '3,4 м' }
    ]
  },
  lobby: {
    tabId: 'tab-lobby',
    title: 'Закрытая гостиная и тихий сад',
    desc: 'Двусветный вестибюль из пиленого камня, камерная переговорная, винная комната и прямой выход на террасу склона.',
    metrics: [
      { label: 'Высота вестибюля', value: '6,8 м' },
      { label: 'Доступ', value: 'только для жителей' },
      { label: 'Консьерж', value: '24/7' }
    ]
  },
  parking: {
    tabId: 'tab-parking',
    title: 'Двухуровневый тёплый паркинг',
    desc: 'Широкие проезды без резких поворотов, станции быстрой зарядки электромобилей, мойка и бесшумные лифты прямо на жилой этаж.',
    metrics: [
      { label: 'Машиноместа', value: '2,4 на резиденцию' },
      { label: 'Зарядка EV', value: '22 кВт' },
      { label: 'Климат', value: '+18 °C' }
    ]
  }
};

const LIGHT_ORDER = ['morning', 'day', 'sunset'];
const TIER_ORDER = ['penthouse', 'residences', 'lobby', 'parking'];

function floorToElevation(floor) {
  return Math.round(7 + ((floor - 2) / 12) * 42);
}

function getFloorCaption(floor) {
  if (floor <= 5) {
    return 'Уровень крон деревьев: камерный вид на склон и полная защита от городского шума.';
  }
  if (floor <= 10) {
    return 'Средний горизонт: открытая линия ландшафта и глубокое дневное освещение гостиных.';
  }
  return 'Высокая панорама: свободный круговой обзор и закатный свет до позднего вечера.';
}

const clamp01 = (v) => Math.max(0, Math.min(1, v));
const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);
const lerp = (a, b, t) => a + (b - a) * t;

function initAtlantEmbed(embedMode) {
  document.documentElement.classList.add('is-embed', `is-embed-${embedMode}`);
  document.body.classList.add('is-embed', `is-embed-${embedMode}`);

  const canvas = document.getElementById('scene-canvas');
  const scene3d = createAtlantScene(canvas, { embedMode });

  if (embedMode === 'hero') {
    document.documentElement.dataset.light = 'sunset';
    document.body.dataset.time = 'sunset';
    scene3d.setLightMode('sunset', true);
  } else {
    document.documentElement.dataset.light = 'morning';
    document.body.dataset.time = 'morning';
    scene3d.setLightMode('morning', true);
    scene3d.setFloor(9, true);
    scene3d.setExplode(0, true);
  }

  let paused = false;
  let rafId = null;
  let lastTime = performance.now();
  let isReadySent = false;

  function notifyReady() {
    isReadySent = true;
    if (window.parent && window.parent !== window) {
      window.parent.postMessage({ type: 'artnix:ready', embed: embedMode, slug: 'atlant' }, '*');
    }
  }

  function tick(now) {
    if (paused) return;
    const dt = Math.min(Math.max((now - lastTime) / 1000, 0.001), 0.05);
    lastTime = now;
    scene3d.step(dt);
    rafId = window.requestAnimationFrame(tick);
  }

  function setPaused(nextPaused) {
    const flag = Boolean(nextPaused);
    if (flag === paused) return;
    paused = flag;
    if (paused) {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
    } else {
      lastTime = performance.now();
      if (rafId === null) {
        rafId = window.requestAnimationFrame(tick);
      }
    }
  }
  window.__atlantEmbed = { scene3d, setPaused };

  window.addEventListener('message', (event) => {
    const msg = event.data;
    if (!msg || typeof msg !== 'object') return;
    if (msg.type === 'artnix:ping') {
      if (isReadySent) notifyReady();
    } else if (msg.type === 'artnix:pause') {
      setPaused(msg.paused);
    } else if (msg.type === 'artnix:pointer') {
      scene3d.setPointer(Number(msg.x) || 0, Number(msg.y) || 0, false);
    } else if (msg.type === 'artnix:state' && embedMode === 'lab') {
      if (typeof msg.light === 'string' && LIGHT_COPY[msg.light]) {
        document.documentElement.dataset.light = msg.light;
        document.body.dataset.time = msg.light;
        scene3d.setLightMode(msg.light, paused);
      }
      if (typeof msg.floor === 'number') {
        scene3d.setFloor(msg.floor, paused);
      }
      if (typeof msg.explode === 'number') {
        scene3d.setExplode(msg.explode, paused);
      }
      if (paused) {
        scene3d.step(1 / 60);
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
        const dx = -(e.clientX - lastX) * 0.0075;
        const dy = (e.clientY - lastY) * 0.0045;
        lastX = e.clientX;
        lastY = e.clientY;
        scene3d.addDragDelta(dx, dy);
        if (paused) scene3d.step(1 / 60);
      } else if (!dragging) {
        const nx = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
        const ny = -((e.clientY / Math.max(1, window.innerHeight)) * 2 - 1);
        scene3d.setPointer(nx, ny, false);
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
      if (!dragging) scene3d.setPointer(0, 0, false);
    });
  }

  window.addEventListener('resize', () => {
    scene3d.resize();
    scene3d.renderOnly();
  }, { passive: true });

  window.addEventListener('beforeunload', () => {
    if (rafId !== null) window.cancelAnimationFrame(rafId);
    scene3d.dispose();
  });

  scene3d.step(1 / 60);
  lastTime = performance.now();
  rafId = window.requestAnimationFrame((ts) => {
    tick(ts);
    notifyReady();
  });
}

async function initApp() {
  const [{ default: gsap }, { default: ScrollTrigger }, { default: Lenis }] = await Promise.all([
    import('gsap'),
    import('gsap/ScrollTrigger'),
    import('lenis')
  ]);
  gsap.registerPlugin(ScrollTrigger);

  const canvas = document.getElementById('scene-canvas');
  const scene3d = createAtlantScene(canvas);

  const htmlEl = document.documentElement;
  const bodyEl = document.body;
  const themeColorMeta = document.querySelector('meta[name="theme-color"]');

  const navLinks = Array.from(document.querySelectorAll('.nav-link'));
  const sunButtons = Array.from(document.querySelectorAll('.sun-btn'));
  const sunCaptionEl = document.getElementById('sun-caption');
  const headerSunToggle = document.getElementById('header-sun-toggle');
  const headerSunLabel = document.getElementById('header-sun-label');

  const tierTabs = Array.from(document.querySelectorAll('.tier-tab'));
  const tierPanelEl = document.getElementById('tier-panel');
  const tierTitleEl = document.getElementById('tier-panel-title');
  const tierDescEl = document.getElementById('tier-panel-desc');
  const tierMetricsEl = document.getElementById('tier-metrics');

  const floorSlider = document.getElementById('floor-slider');
  const floorNumberEl = document.getElementById('floor-number');
  const floorElevationEl = document.getElementById('floor-elevation');
  const floorCaptionEl = document.getElementById('floor-caption');

  const showForm = document.getElementById('show-form');
  const nameInput = document.getElementById('visitor-name');
  const contactInput = document.getElementById('visitor-contact');
  const interestButtons = Array.from(document.querySelectorAll('.interest-btn'));
  const formErrorEl = document.getElementById('form-error');
  const formSuccessEl = document.getElementById('form-success');

  const appState = {
    lightMode: 'morning',
    activeTier: 'penthouse',
    activeFloor: 8,
    activeScene: 'hero',
    selectedInterest: 'Жилые резиденции',
    scrollProgress: 0,
    rafPaused: false,
    captureTimelineActive: false,
    ready: true
  };

  // =========================================================================
  // 1. UI STATE UPDATERS (Synced with 3D)
  // =========================================================================
  function setActiveScene(sceneId) {
    if (appState.activeScene === sceneId) return;
    appState.activeScene = sceneId;
    bodyEl.dataset.scene = sceneId;
    navLinks.forEach((link) => {
      const active = link.dataset.navTarget === sceneId;
      link.classList.toggle('is-active', active);
      if (active) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  }

  function applyLightModeUI(mode, instant = false) {
    if (!LIGHT_COPY[mode]) return;
    appState.lightMode = mode;
    htmlEl.dataset.light = mode;
    bodyEl.dataset.time = mode;
    if (themeColorMeta) themeColorMeta.setAttribute('content', LIGHT_COPY[mode].themeColor);

    sunButtons.forEach((btn) => {
      const active = btn.dataset.lightMode === mode;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-checked', String(active));
      btn.tabIndex = active ? 0 : -1;
    });

    if (sunCaptionEl) sunCaptionEl.textContent = LIGHT_COPY[mode].caption;
    if (headerSunLabel) headerSunLabel.textContent = LIGHT_COPY[mode].label;

    scene3d.setLightMode(mode, instant);
  }

  function applyTierUI(tierKey) {
    const data = TIER_DATA[tierKey];
    if (!data) return;
    appState.activeTier = tierKey;

    tierTabs.forEach((tab) => {
      const active = tab.dataset.tier === tierKey;
      tab.classList.toggle('is-active', active);
      tab.setAttribute('aria-selected', String(active));
      tab.tabIndex = active ? 0 : -1;
    });

    if (tierPanelEl) tierPanelEl.setAttribute('aria-labelledby', data.tabId);
    if (tierTitleEl) tierTitleEl.textContent = data.title;
    if (tierDescEl) tierDescEl.textContent = data.desc;
    if (tierMetricsEl) {
      tierMetricsEl.innerHTML = data.metrics
        .map(
          (m) => `
          <div class="tier-metric-item">
            <dt class="tier-metric-label">${m.label}</dt>
            <dd class="tier-metric-value">${m.value}</dd>
          </div>`
        )
        .join('');
    }

    scene3d.setActiveTier(tierKey);
  }

  function applyFloorUI(floorVal, snap = false) {
    const f = Math.max(2, Math.min(14, Math.round(Number(floorVal) || 8)));
    appState.activeFloor = f;
    const elev = floorToElevation(f);
    if (floorSlider) {
      floorSlider.value = String(f);
      floorSlider.setAttribute('aria-valuenow', String(f));
    }
    if (floorNumberEl) floorNumberEl.textContent = `Этаж ${f} из 14`;
    if (floorElevationEl) floorElevationEl.textContent = `Отметка +${elev} м`;
    if (floorCaptionEl) floorCaptionEl.textContent = getFloorCaption(f);
    scene3d.setFloor(f, snap);
  }

  // =========================================================================
  // 2. LENIS SMOOTH SCROLL + SCROLLTRIGGER SYNC
  // =========================================================================
  const prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const lenis = new Lenis({
    lerp: prefersReduced ? 1 : 0.08,
    orientation: 'vertical',
    smoothWheel: !prefersReduced,
    wheelMultiplier: 0.9,
    syncTouch: false
  });

  function getSectionScrollAnchors() {
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const tiersEl = document.getElementById('tiers');
    const panoEl = document.getElementById('panorama');
    const showEl = document.getElementById('show');
    const tiersP = tiersEl
      ? clamp01((tiersEl.offsetTop + Math.max(0, (tiersEl.offsetHeight - window.innerHeight) * 0.5)) / maxScroll)
      : 0.36;
    const panoP = panoEl ? clamp01(panoEl.offsetTop / maxScroll) : 0.70;
    const showP = showEl ? clamp01(showEl.offsetTop / maxScroll) : 1.0;
    return { heroP: 0.0, tiersP, panoP, showP };
  }

  let sectionAnchors = getSectionScrollAnchors();

  function computeScrollProgressFromWindow(explicitScrollY = null) {
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const y =
      typeof explicitScrollY === 'number'
        ? explicitScrollY
        : typeof lenis.scroll === 'number'
          ? lenis.scroll
          : window.scrollY;
    return clamp01(y / maxScroll);
  }

  function updateSceneByProgress(p) {
    const a = sectionAnchors;
    const m12 = (a.heroP + a.tiersP) * 0.5;
    const m23 = (a.tiersP + a.panoP) * 0.5;
    const m34 = (a.panoP + a.showP) * 0.5;
    if (p < m12) setActiveScene('hero');
    else if (p < m23) setActiveScene('tiers');
    else if (p < m34) setActiveScene('panorama');
    else setActiveScene('show');
  }

  function syncLiveScroll(explicitScrollY = null) {
    if (appState.rafPaused) return;
    const p = computeScrollProgressFromWindow(explicitScrollY);
    appState.scrollProgress = p;
    scene3d.setScrollProgress(p, false);
    updateSceneByProgress(p);
  }

  lenis.on('scroll', (e) => {
    ScrollTrigger.update();
    syncLiveScroll(typeof e?.scroll === 'number' ? e.scroll : null);
  });

  window.addEventListener('scroll', () => {
    if (prefersReduced) syncLiveScroll(window.scrollY);
  }, { passive: true });

  // Anchor navigation via Lenis
  document.querySelectorAll('[data-scroll-to]').forEach((anchor) => {
    anchor.addEventListener('click', (e) => {
      const selector = anchor.getAttribute('data-scroll-to');
      const target = selector ? document.querySelector(selector) : null;
      if (!target) return;
      e.preventDefault();
      lenis.scrollTo(target, { offset: 0 });
    });
  });

  // =========================================================================
  // 3. INTERACTIVE CONTROLS & KEYBOARD SUPPORT
  // =========================================================================
  sunButtons.forEach((btn) => {
    btn.addEventListener('click', () => applyLightModeUI(btn.dataset.lightMode));
    btn.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      e.preventDefault();
      const idx = LIGHT_ORDER.indexOf(appState.lightMode);
      const nextIdx = (idx + (e.key === 'ArrowRight' ? 1 : -1) + LIGHT_ORDER.length) % LIGHT_ORDER.length;
      const nextMode = LIGHT_ORDER[nextIdx];
      applyLightModeUI(nextMode);
      const nextBtn = sunButtons.find((b) => b.dataset.lightMode === nextMode);
      if (nextBtn) nextBtn.focus();
    });
  });

  if (headerSunToggle) {
    headerSunToggle.addEventListener('click', () => {
      const idx = LIGHT_ORDER.indexOf(appState.lightMode);
      const nextMode = LIGHT_ORDER[(idx + 1) % LIGHT_ORDER.length];
      applyLightModeUI(nextMode);
    });
  }

  tierTabs.forEach((tab) => {
    tab.addEventListener('click', () => applyTierUI(tab.dataset.tier));
    tab.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp' && e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      e.preventDefault();
      const idx = TIER_ORDER.indexOf(appState.activeTier);
      const delta = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : -1;
      const nextTier = TIER_ORDER[(idx + delta + TIER_ORDER.length) % TIER_ORDER.length];
      applyTierUI(nextTier);
      const nextTab = tierTabs.find((t) => t.dataset.tier === nextTier);
      if (nextTab) nextTab.focus();
    });
  });

  if (floorSlider) {
    floorSlider.addEventListener('input', (e) => {
      applyFloorUI(e.target.value, false);
    });
  }

  interestButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      appState.selectedInterest = btn.dataset.interest || 'Жилые резиденции';
      interestButtons.forEach((b) => {
        const active = b === btn;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-checked', String(active));
      });
    });
  });

  if (showForm) {
    showForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const nameVal = (nameInput?.value || '').trim();
      const contactVal = (contactInput?.value || '').trim();

      if (formErrorEl) formErrorEl.hidden = true;
      if (formSuccessEl) formSuccessEl.hidden = true;
      if (nameInput) nameInput.removeAttribute('aria-invalid');
      if (contactInput) contactInput.removeAttribute('aria-invalid');

      if (nameVal.length < 2 || contactVal.length < 4) {
        if (nameVal.length < 2 && nameInput) nameInput.setAttribute('aria-invalid', 'true');
        if (contactVal.length < 4 && contactInput) contactInput.setAttribute('aria-invalid', 'true');
        if (formErrorEl) {
          formErrorEl.textContent = 'Укажите имя и удобный способ связи, чтобы мы могли передать материалы.';
          formErrorEl.hidden = false;
        }
        return;
      }

      if (formSuccessEl) {
        formSuccessEl.textContent =
          'Запрос принят в демонстрационном режиме. В рабочей версии заявка передаётся персональному брокеру проекта.';
        formSuccessEl.hidden = false;
      }
      showForm.reset();
    });
  }

  // Subtle pointer parallax
  window.addEventListener(
    'pointermove',
    (e) => {
      if (appState.rafPaused) return;
      const nx = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
      const ny = -((e.clientY / Math.max(1, window.innerHeight)) * 2 - 1);
      scene3d.setPointer(nx, ny, false);
    },
    { passive: true }
  );

  // Resize handler
  window.addEventListener('resize', () => {
    sectionAnchors = getSectionScrollAnchors();
    scene3d.resize();
    ScrollTrigger.refresh();
    syncLiveScroll();
  });

  // Cleanup WebGL on unload
  window.addEventListener('beforeunload', () => {
    lenis.destroy();
    scene3d.dispose();
  });

  // =========================================================================
  // 4. MAIN RAF LOOP
  // =========================================================================
  let rafId = null;
  let lastTime = performance.now();

  function tick(now) {
    if (appState.rafPaused) return;
    const dt = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;
    lenis.raf(now);
    syncLiveScroll(typeof lenis.scroll === 'number' ? lenis.scroll : null);
    scene3d.step(dt);
    rafId = window.requestAnimationFrame(tick);
  }

  syncLiveScroll(window.scrollY);
  rafId = window.requestAnimationFrame(tick);

  // =========================================================================
  // 5. DETERMINISTIC 60FPS VIDEO CAPTURE API (window.__FLAGSHIP_CAPTURE__)
  // =========================================================================
  const DURATION_SEC = 11.0;

  function setScrollProgressDirect(progress) {
    const p = clamp01(Number(progress) || 0);
    appState.scrollProgress = p;
    const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    const y = Math.round(p * maxScroll);
    window.scrollTo(0, y);
    lenis.scrollTo(y, { immediate: true, force: true });
    ScrollTrigger.update();
    updateSceneByProgress(p);
    scene3d.setScrollProgress(p, true);
  }

  function triggerMode(modeKey) {
    const key = String(modeKey || '').trim();
    if (LIGHT_COPY[key]) {
      applyLightModeUI(key, appState.rafPaused);
      return;
    }
    if (key.startsWith('tier:')) {
      const tier = key.slice(5);
      applyTierUI(tier);
      return;
    }
    if (key.startsWith('floor:')) {
      const floorNum = Number(key.slice(6));
      applyFloorUI(floorNum, appState.rafPaused);
    }
  }

  // Deterministic 11.0s storyboard matching CLIENT_DESIGN.md Section 7
  function runDemoTimeline(timeSec) {
    const t = Math.max(0, Math.min(DURATION_SEC, Number(timeSec) || 0));
    appState.captureTimelineActive = true;
    htmlEl.classList.add('is-capture-mode');

    sectionAnchors = getSectionScrollAnchors();
    const { tiersP, panoP, showP } = sectionAnchors;

    // 1. Scroll progress curve calibrated to exact section offsets (0.0 .. 11.0s)
    // Every state change is synced with a visible cursor click or drag in video capture!
    let scrollP = 0;
    if (t < 2.8) {
      scrollP = lerp(0.0, 0.015, t / 2.8);
    } else if (t < 4.2) {
      scrollP = lerp(0.015, tiersP, easeInOutCubic((t - 2.8) / 1.4));
    } else if (t < 5.7) {
      scrollP = tiersP;
    } else if (t < 6.95) {
      scrollP = lerp(tiersP, panoP, easeInOutCubic((t - 5.7) / 1.25));
    } else if (t < 9.55) {
      scrollP = panoP;
    } else {
      scrollP = lerp(panoP, showP, easeOutCubic((t - 9.55) / 1.45));
    }

    // 2. Smooth physical sun & lighting transitions (triggered ONLY on exact cursor clicks: 1.40s Day, 7.20s Sunset)
    let lightFrom = 'morning';
    let lightTo = 'morning';
    let lightBlend = 1.0;
    let uiLightMode = 'morning';

    if (t < 1.40) {
      lightFrom = 'morning';
      lightTo = 'morning';
      lightBlend = 1.0;
      uiLightMode = 'morning';
    } else if (t < 2.60) {
      lightFrom = 'morning';
      lightTo = 'day';
      lightBlend = easeInOutCubic((t - 1.40) / 1.20);
      uiLightMode = 'day';
    } else if (t < 7.20) {
      lightFrom = 'day';
      lightTo = 'day';
      lightBlend = 1.0;
      uiLightMode = 'day';
    } else if (t < 8.40) {
      lightFrom = 'day';
      lightTo = 'sunset';
      lightBlend = easeInOutCubic((t - 7.20) / 1.20);
      uiLightMode = 'sunset';
    } else {
      lightFrom = 'sunset';
      lightTo = 'sunset';
      lightBlend = 1.0;
      uiLightMode = 'sunset';
    }

    // 3. Active tier in Scene 2 (Penthouse -> cursor click on Lobby at 4.95s)
    const activeTier = t >= 4.95 ? 'lobby' : 'penthouse';

    // 4. Floor slider drag in Scene 3 (8.05s .. 9.40s: floor 4 -> 12 while cursor drags thumb)
    let floorFloat = 4;
    if (t >= 8.05 && t <= 9.40) {
      floorFloat = lerp(4, 12, easeInOutCubic((t - 8.05) / 1.35));
    } else if (t > 9.40) {
      floorFloat = 12;
    }

    // 5. Cinematic gentle camera drift
    const pointerX = Math.sin(t * 0.65) * 0.45;
    const pointerY = Math.cos(t * 0.45) * 0.20;
    const camOrbitOffset = t < 1.4 ? lerp(-0.06, 0.06, t / 1.4) : 0;

    // Sync DOM state cleanly
    setScrollProgressDirect(scrollP);
    applyLightModeUI(uiLightMode, false);
    applyTierUI(activeTier);
    applyFloorUI(Math.round(floorFloat), true);

    // Sync 3D scene analytically with 0 lag
    scene3d.applyDeterministicState({
      scrollProgress: scrollP,
      pointerX,
      pointerY,
      lightFrom,
      lightTo,
      lightBlend,
      envMode: uiLightMode,
      activeTier,
      floor: floorFloat,
      camOrbitOffset
    });

    return {
      scene: appState.activeScene,
      activeMode: uiLightMode,
      progress: Number(scrollP.toFixed(4))
    };
  }

  window.__FLAGSHIP_CAPTURE__ = {
    durationSec: DURATION_SEC,

    pauseRaf() {
      appState.rafPaused = true;
      htmlEl.classList.add('is-capture-mode');
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
    },

    resumeRaf() {
      if (!appState.rafPaused) return;
      appState.rafPaused = false;
      appState.captureTimelineActive = false;
      htmlEl.classList.remove('is-capture-mode');
      lastTime = performance.now();
      rafId = window.requestAnimationFrame(tick);
    },

    setScrollProgress(progress) {
      appState.captureTimelineActive = false;
      setScrollProgressDirect(progress);
      scene3d.applyDeterministicState({
        scrollProgress: appState.scrollProgress,
        pointerX: 0,
        pointerY: 0,
        lightFrom: appState.lightMode,
        lightTo: appState.lightMode,
        lightBlend: 1.0,
        envMode: appState.lightMode,
        activeTier: appState.activeTier,
        floor: appState.activeFloor
      });
    },

    setPointer(nx, ny) {
      scene3d.setPointer(nx, ny, appState.rafPaused);
    },

    triggerMode(modeKey) {
      triggerMode(modeKey);
      if (appState.rafPaused) {
        scene3d.applyDeterministicState({
          scrollProgress: appState.scrollProgress,
          pointerX: 0,
          pointerY: 0,
          lightFrom: appState.lightMode,
          lightTo: appState.lightMode,
          lightBlend: 1.0,
          envMode: appState.lightMode,
          activeTier: appState.activeTier,
          floor: appState.activeFloor
        });
      }
    },

    renderStep(dt = 1 / 60) {
      if (appState.captureTimelineActive) {
        scene3d.renderOnly();
      } else {
        scene3d.step(dt);
      }
    },

    runDemoTimeline(timeSec) {
      return runDemoTimeline(timeSec);
    },

    getDiagnostics() {
      const stats = scene3d.getStats();
      return {
        brand: 'АТЛАНТ',
        webglActive: stats.webglActive,
        ready: appState.ready,
        triangles: stats.triangles,
        drawCalls: stats.calls,
        dpr: stats.dpr,
        scrollProgress: Number(appState.scrollProgress.toFixed(4)),
        activeMode: appState.lightMode,
        activeScene: appState.activeScene
      };
    }
  };
}

function bootAtlant() {
  if (EMBED_MODE === 'hero' || EMBED_MODE === 'lab') {
    initAtlantEmbed(EMBED_MODE);
  } else {
    initApp();
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootAtlant, { once: true });
} else {
  bootAtlant();
}
