// Live 3D WebGL Case Controller, GPU Dispatcher & Short Link Copy for ARTNIX Flagships
// Compatible with Astro View Transitions (ClientRouter) and strict self-only CSP.

const LAB_KEY = "__artnixCaseLabsCleanup";

function runCleanups() {
  if (typeof window[LAB_KEY] === "function") {
    try {
      window[LAB_KEY]();
    } catch {}
    window[LAB_KEY] = null;
  }
}

function formatSpacedInt(n) {
  return Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, " ");
}

function pluralDeals(n) {
  const abs = Math.abs(Math.round(n));
  const m100 = abs % 100;
  const m10 = abs % 10;
  if (m100 >= 11 && m100 <= 14) return `${abs} сделок`;
  if (m10 === 1) return `${abs} сделка`;
  if (m10 >= 2 && m10 <= 4) return `${abs} сделки`;
  return `${abs} сделок`;
}

function postToFrame(frame, payload) {
  if (!frame || !frame.contentWindow) return;
  try {
    frame.contentWindow.postMessage(payload, window.location.origin);
  } catch {
    try {
      frame.contentWindow.postMessage(payload, "*");
    } catch {}
  }
}

// ============================================================================
// Copy Short URL Button
// ============================================================================
function initCopyButtons(cleanups) {
  const buttons = Array.from(document.querySelectorAll("[data-copy-url]"));
  buttons.forEach((btn) => {
    let resetTimer = null;
    const labelEl = btn.querySelector("[data-copy-label]");
    const defaultText = labelEl ? labelEl.textContent : btn.textContent;

    const showCopied = () => {
      if (resetTimer) clearTimeout(resetTimer);
      btn.classList.add("is-copied");
      if (labelEl) labelEl.textContent = "Скопировано ✓";
      else btn.textContent = "Скопировано ✓";
      resetTimer = window.setTimeout(() => {
        btn.classList.remove("is-copied");
        if (labelEl) labelEl.textContent = defaultText;
        else btn.textContent = defaultText;
      }, 2000);
    };

    const onClick = () => {
      const url = btn.getAttribute("data-copy-url");
      if (!url) return;
      if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
        navigator.clipboard.writeText(url).then(showCopied).catch(() => {
          fallbackCopy(url, showCopied);
        });
      } else {
        fallbackCopy(url, showCopied);
      }
    };

    btn.addEventListener("click", onClick);
    cleanups.push(() => {
      btn.removeEventListener("click", onClick);
      if (resetTimer) clearTimeout(resetTimer);
    });
  });
}

function fallbackCopy(text, onSuccess) {
  try {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    ta.style.pointerEvents = "none";
    document.body.appendChild(ta);
    ta.select();
    document.execCommand("copy");
    document.body.removeChild(ta);
    onSuccess();
  } catch {}
}

// ============================================================================
// Strict GPU Budget Dispatcher (Hero Video Loop vs 60fps Video vs Lazy Lab 3D)
// Ensures at most 1 heavy GPU consumer runs at any moment (8 GB RAM / GTX 1650)
// ============================================================================
function createGpuDispatcher(cleanups, reducedMotion) {
  const heroVideo = document.querySelector(".case-hero__video");
  const heroFrame = document.querySelector("iframe[data-live3d-hero]");
  const labFrame = document.querySelector("iframe[data-live3d-lab]");
  const labStage = labFrame ? labFrame.closest(".mini-lab-stage") : null;
  const labLaunchBtn = labStage ? labStage.querySelector("[data-launch-lab]") : null;
  const heroSection = (heroVideo && heroVideo.closest(".case-hero")) || (heroFrame && heroFrame.closest(".case-hero")) || null;
  const labSection = labFrame ? (labFrame.closest("#case-lab") || labFrame.closest(".case-mini-lab")) : null;
  const autoVideo = document.querySelector("video[data-auto-video]");

  if (heroVideo) {
    heroVideo.defaultPlaybackRate = 1.0;
    heroVideo.playbackRate = 1.0;
    const revealHeroVideo = () => {
      heroVideo.playbackRate = 1.0;
      heroVideo.classList.add("is-ready");
    };
    if (heroVideo.readyState >= 2) {
      revealHeroVideo();
    } else {
      heroVideo.addEventListener("loadeddata", revealHeroVideo, { once: true });
      heroVideo.addEventListener("playing", revealHeroVideo, { once: true });
      cleanups.push(() => {
        heroVideo.removeEventListener("loadeddata", revealHeroVideo);
        heroVideo.removeEventListener("playing", revealHeroVideo);
      });
    }
    if (reducedMotion) {
      heroVideo.pause();
    }
  }

  const state = {
    heroReady: false,
    labReady: false,
    labMounted: Boolean(labFrame && labFrame.getAttribute("src")),
    heroVisible: Boolean(heroSection),
    videoVisible: false,
    labVisible: false,
    heroPaused: null,
    labPaused: null,
    pendingLabState: null,
    onLabReadyCallback: null,
  };

  function mountLabFrameIfNeeded() {
    if (!labFrame || state.labMounted) return;
    const dataSrc = labFrame.getAttribute("data-src");
    if (!dataSrc) return;
    state.labMounted = true;
    if (labStage) labStage.classList.add("is-3d-loading");
    if (labLaunchBtn) {
      const span = labLaunchBtn.querySelector("span");
      if (span) span.textContent = "Загрузка 3D...";
      labLaunchBtn.setAttribute("aria-busy", "true");
    }
    setHeroPaused(true);
    if (autoVideo && !autoVideo.paused) autoVideo.pause();
    labFrame.setAttribute("src", dataSrc);
  }

  if (labLaunchBtn) {
    const onLaunch = (e) => {
      e.preventDefault();
      state.labVisible = true;
      mountLabFrameIfNeeded();
      syncBudget();
    };
    labLaunchBtn.addEventListener("click", onLaunch);
    cleanups.push(() => labLaunchBtn.removeEventListener("click", onLaunch));
  }

  if (labStage) {
    const onStageClick = () => {
      if (!state.labMounted) {
        state.labVisible = true;
        mountLabFrameIfNeeded();
        syncBudget();
      }
    };
    labStage.addEventListener("click", onStageClick);
    cleanups.push(() => labStage.removeEventListener("click", onStageClick));
  }

  function setHeroVideoPlaying(shouldPlay) {
    if (!heroVideo) return;
    if (!shouldPlay || reducedMotion) {
      if (!heroVideo.paused) heroVideo.pause();
    } else if (heroVideo.paused) {
      heroVideo.play().catch(() => {});
    }
  }

  function setHeroPaused(paused) {
    setHeroVideoPlaying(!paused);
    if (!heroFrame || !state.heroReady) return;
    if (state.heroPaused === paused) return;
    state.heroPaused = paused;
    postToFrame(heroFrame, { type: "artnix:pause", paused });
  }

  function setLabPaused(paused) {
    if (!labFrame || !state.labReady) return;
    if (state.labPaused === paused) return;
    state.labPaused = paused;
    postToFrame(labFrame, { type: "artnix:pause", paused });
  }

  function syncBudget() {
    if (document.hidden) {
      setHeroPaused(true);
      setLabPaused(true);
      if (autoVideo && !autoVideo.paused) autoVideo.pause();
      return;
    }

    // Active 3D lab (explicitly launched by user) or visible video gets exclusive GPU
    if (state.labMounted && state.labVisible) {
      setHeroPaused(true);
      if (autoVideo && !autoVideo.paused) autoVideo.pause();
      setLabPaused(false);
      return;
    }

    if (state.videoVisible) {
      setHeroPaused(true);
      setLabPaused(true);
      if (autoVideo && !reducedMotion && autoVideo.paused) {
        autoVideo.play().catch(() => {});
      }
      return;
    }

    if (autoVideo && !autoVideo.paused) {
      autoVideo.pause();
    }

    if (state.heroVisible) {
      setHeroPaused(false);
      setLabPaused(true);
      return;
    }

    setHeroPaused(true);
    setLabPaused(true);
  }

  const onMessage = (event) => {
    const msg = event.data;
    if (!msg || typeof msg !== "object" || msg.type !== "artnix:ready") return;

    if (msg.embed === "hero" && heroFrame && event.source === heroFrame.contentWindow) {
      state.heroReady = true;
      state.heroPaused = null;
      heroFrame.classList.add("is-ready");
      syncBudget();
    } else if (msg.embed === "lab" && labFrame && event.source === labFrame.contentWindow) {
      state.labReady = true;
      state.labPaused = null;
      labFrame.classList.add("is-ready");
      const stage = labFrame.closest(".mini-lab-stage");
      if (stage) stage.classList.add("is-3d-ready");
      if (state.pendingLabState) {
        postToFrame(labFrame, { type: "artnix:state", ...state.pendingLabState });
      }
      if (typeof state.onLabReadyCallback === "function") {
        state.onLabReadyCallback();
      }
      syncBudget();
    }
  };
  window.addEventListener("message", onMessage);
  cleanups.push(() => window.removeEventListener("message", onMessage));

  // Two-way readiness handshake so artnix:ready is never missed if iframe loads before case-labs.js
  if (heroFrame) {
    const pingHero = () => {
      if (!state.heroReady) postToFrame(heroFrame, { type: "artnix:ping" });
    };
    heroFrame.addEventListener("load", pingHero);
    cleanups.push(() => heroFrame.removeEventListener("load", pingHero));
    pingHero();
    const heroPingTimer = window.setTimeout(pingHero, 450);
    cleanups.push(() => window.clearTimeout(heroPingTimer));
  }

  if (labFrame) {
    const pingLab = () => {
      if (state.labMounted && !state.labReady) postToFrame(labFrame, { type: "artnix:ping" });
    };
    labFrame.addEventListener("load", pingLab);
    cleanups.push(() => labFrame.removeEventListener("load", pingLab));
    if (state.labMounted) pingLab();
  }

  const onVisChange = () => syncBudget();
  document.addEventListener("visibilitychange", onVisChange);
  cleanups.push(() => document.removeEventListener("visibilitychange", onVisChange));

  if (typeof IntersectionObserver !== "undefined") {
    if (heroSection) {
      const heroObs = new IntersectionObserver(
        (entries) => {
          state.heroVisible = entries.some((e) => e.isIntersecting);
          syncBudget();
        },
        { threshold: 0.05 }
      );
      heroObs.observe(heroSection);
      cleanups.push(() => heroObs.disconnect());
    }

    if (autoVideo) {
      const vidTarget = autoVideo.closest(".cinema-frame") || autoVideo;
      const vidObs = new IntersectionObserver(
        (entries) => {
          state.videoVisible = entries.some((e) => e.isIntersecting);
          syncBudget();
        },
        { threshold: 0.15 }
      );
      vidObs.observe(vidTarget);
      cleanups.push(() => vidObs.disconnect());
    }

    if (labSection) {
      const labObs = new IntersectionObserver(
        (entries) => {
          state.labVisible = entries.some((e) => e.isIntersecting);
          syncBudget();
        },
        { threshold: 0.08 }
      );
      labObs.observe(labSection);
      cleanups.push(() => labObs.disconnect());
    }
  }

  // Forward subtle pointer parallax to Hero 3D only when Hero is active
  if (heroSection && heroFrame && !reducedMotion) {
    let pointerRaf = 0;
    let pendingX = 0;
    let pendingY = 0;

    const flushPointer = () => {
      pointerRaf = 0;
      if (state.heroReady && state.heroPaused === false) {
        postToFrame(heroFrame, { type: "artnix:pointer", x: pendingX, y: pendingY });
      }
    };

    const onHeroPointer = (e) => {
      if (e.pointerType === "touch") return;
      const rect = heroSection.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      pendingX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pendingY = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
      if (!pointerRaf) pointerRaf = window.requestAnimationFrame(flushPointer);
    };

    const onHeroLeave = () => {
      pendingX = 0;
      pendingY = 0;
      if (!pointerRaf) pointerRaf = window.requestAnimationFrame(flushPointer);
    };

    heroSection.addEventListener("pointermove", onHeroPointer, { passive: true });
    heroSection.addEventListener("pointerleave", onHeroLeave, { passive: true });
    cleanups.push(() => {
      heroSection.removeEventListener("pointermove", onHeroPointer);
      heroSection.removeEventListener("pointerleave", onHeroLeave);
      if (pointerRaf) window.cancelAnimationFrame(pointerRaf);
    });
  }

  return {
    sendLabState(payload, opts) {
      state.pendingLabState = payload;
      if (opts && opts.mount) {
        state.labVisible = true;
        mountLabFrameIfNeeded();
      }
      if (labFrame && state.labReady) {
        postToFrame(labFrame, { type: "artnix:state", ...payload });
      }
    },
    onLabReady(cb) {
      state.onLabReadyCallback = cb;
    },
  };
}

// ============================================================================
// 1. ORBITA LAB CONTROLS
// ============================================================================
function initOrbitaLab(root, dispatcher, cleanups) {
  const MODES = {
    deals: { label: "Поток сделок", hex: "#5EA2FF", convBase: 34, riskRate: 0.1, forecastMul: 0.96 },
    forecast: { label: "Прогноз выручки", hex: "#D8E4F8", convBase: 39, riskRate: 0.07, forecastMul: 1.08 },
    risks: { label: "Контроль рисков", hex: "#4ED8A4", convBase: 31, riskRate: 0.17, forecastMul: 0.89 },
  };

  const state = {
    mode: "deals",
    explodePct: 0,
    deals: 42,
  };

  const modeBtns = Array.from(root.querySelectorAll("[data-orb-mode]"));
  const explodeInput = root.querySelector("[data-orb-explode]");
  const explodeVal = root.querySelector("[data-orb-explode-val]");
  const dealsInput = root.querySelector("[data-orb-deals]");
  const dealsVal = root.querySelector("[data-orb-deals-val]");
  const forecastEl = root.querySelector("[data-orb-forecast]");
  const convEl = root.querySelector("[data-orb-conv]");
  const risksEl = root.querySelector("[data-orb-risks]");
  const badgeEl = root.querySelector("[data-orb-badge]");

  function sync(userInitiated = false) {
    const m = MODES[state.mode] || MODES.deals;
    root.style.setProperty("--lab-color", m.hex);

    const forecastMln = Math.round(state.deals * 3.4 * m.forecastMul);
    const conv = Math.round(m.convBase + (state.deals - 42) * 0.08);
    const risks = Math.max(1, Math.round(state.deals * m.riskRate));
    const speed = Number((0.5 + ((state.deals - 12) / 68) * 1.5).toFixed(2));
    const explode = Number((state.explodePct / 100).toFixed(3));

    if (explodeVal) explodeVal.textContent = `${state.explodePct}%`;
    if (dealsVal) dealsVal.textContent = pluralDeals(state.deals);
    if (forecastEl) forecastEl.textContent = `${formatSpacedInt(forecastMln)} млн ₽`;
    if (convEl) convEl.textContent = `${conv}%`;
    if (risksEl) risksEl.textContent = pluralDeals(risks);
    if (badgeEl) {
      badgeEl.textContent = `${m.label} / Слои ${state.explodePct}% / ${formatSpacedInt(forecastMln)} млн ₽`;
    }

    modeBtns.forEach((btn) => {
      const active = btn.dataset.orbMode === state.mode;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", String(active));
    });

    dispatcher.sendLabState({ mode: state.mode, explode, speed }, { mount: userInitiated });
  }

  modeBtns.forEach((btn) => {
    const fn = () => {
      const k = btn.dataset.orbMode;
      if (MODES[k]) {
        state.mode = k;
        sync(true);
      }
    };
    btn.addEventListener("click", fn);
    cleanups.push(() => btn.removeEventListener("click", fn));
  });

  if (explodeInput) {
    const fn = () => {
      state.explodePct = Math.max(0, Math.min(100, Math.round(Number(explodeInput.value) || 0)));
      sync(true);
    };
    explodeInput.addEventListener("input", fn);
    cleanups.push(() => explodeInput.removeEventListener("input", fn));
  }

  if (dealsInput) {
    const fn = () => {
      state.deals = Math.max(12, Math.min(80, Math.round(Number(dealsInput.value) || 42)));
      sync(true);
    };
    dealsInput.addEventListener("input", fn);
    cleanups.push(() => dealsInput.removeEventListener("input", fn));
  }

  sync(false);
}

// ============================================================================
// 2. KVARTS LAB CONTROLS
// ============================================================================
function initKvartsLab(root, dispatcher, cleanups) {
  const KELVINS = {
    2700: { hex: "#E3B474", label: "2700K" },
    3500: { hex: "#F2DEC0", label: "3500K" },
    4800: { hex: "#D6E4F2", label: "4800K" },
  };

  const NODES = {
    lens: {
      title: "Оптическая линза",
      note: "Оптическая линза: Литой боросиликат БК-7, 18 мм, IOR 1.52, индекс CRI 97",
    },
    heatsink: {
      title: "Радиатор",
      note: "Радиатор: Фрезерованный алюминий 6061, пассивный теплоотвод, защита IP67",
    },
    driver: {
      title: "Драйвер",
      note: "Драйвер: Протоколы DALI-2 / DMX512 / 0-10V, диммирование 0.1%-100%, пульсация < 0.5%",
    },
    mount: {
      title: "Крепление",
      note: "Крепление: Нержавеющая сталь AISI 316L, юстировка +/-30°, шаг фиксации 2°",
    },
  };

  const state = {
    kelvin: 3500,
    dim: 75,
    explodePct: 0,
    node: "lens",
  };

  const kelvinBtns = Array.from(root.querySelectorAll("[data-kv-kelvin]"));
  const dimInput = root.querySelector("[data-kv-dim]");
  const dimVal = root.querySelector("[data-kv-dim-val]");
  const explodeInput = root.querySelector("[data-kv-explode]");
  const explodeVal = root.querySelector("[data-kv-explode-val]");
  const nodeBtns = Array.from(root.querySelectorAll("[data-kv-node]"));
  const nodeDesc = root.querySelector("[data-kv-node-desc]");
  const fluxEl = root.querySelector("[data-kv-flux]");
  const badgeEl = root.querySelector("[data-kv-badge]");

  function sync(userInitiated = false) {
    const kInfo = KELVINS[state.kelvin] || KELVINS[3500];
    const nInfo = NODES[state.node] || NODES.lens;
    root.style.setProperty("--lab-color", kInfo.hex);

    const flux = Math.round(240 + ((state.dim - 10) / 90) * 2160);
    if (dimVal) dimVal.textContent = `${state.dim}%`;
    if (explodeVal) explodeVal.textContent = `${state.explodePct}%`;
    if (fluxEl) fluxEl.textContent = `${formatSpacedInt(flux)} лм`;
    if (nodeDesc) nodeDesc.textContent = nInfo.note;
    if (badgeEl) {
      badgeEl.textContent = `${kInfo.label} / ${state.dim}% / ${formatSpacedInt(flux)} лм / ${nInfo.title}`;
    }

    kelvinBtns.forEach((btn) => {
      const active = Number(btn.dataset.kvKelvin) === state.kelvin;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", String(active));
    });

    nodeBtns.forEach((btn) => {
      const active = btn.dataset.kvNode === state.node;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", String(active));
    });

    dispatcher.sendLabState({
      kelvin: state.kelvin,
      intensity: Number((state.dim / 100).toFixed(2)),
      explode: Number((state.explodePct / 100).toFixed(3)),
      node: state.node,
    }, { mount: userInitiated });
  }

  kelvinBtns.forEach((btn) => {
    const fn = () => {
      const k = Number(btn.dataset.kvKelvin);
      if (KELVINS[k]) {
        state.kelvin = k;
        sync(true);
      }
    };
    btn.addEventListener("click", fn);
    cleanups.push(() => btn.removeEventListener("click", fn));
  });

  if (dimInput) {
    const fn = () => {
      state.dim = Math.max(10, Math.min(100, Math.round(Number(dimInput.value) || 75)));
      sync(true);
    };
    dimInput.addEventListener("input", fn);
    cleanups.push(() => dimInput.removeEventListener("input", fn));
  }

  if (explodeInput) {
    const fn = () => {
      state.explodePct = Math.max(0, Math.min(100, Math.round(Number(explodeInput.value) || 0)));
      sync(true);
    };
    explodeInput.addEventListener("input", fn);
    cleanups.push(() => explodeInput.removeEventListener("input", fn));
  }

  nodeBtns.forEach((btn) => {
    const fn = () => {
      const key = btn.dataset.kvNode;
      if (NODES[key]) {
        state.node = key;
        sync(true);
      }
    };
    btn.addEventListener("click", fn);
    cleanups.push(() => btn.removeEventListener("click", fn));
  });

  sync(false);
}

// ============================================================================
// 3. ATLANT LAB CONTROLS
// ============================================================================
function initAtlantLab(root, dispatcher, cleanups) {
  const SUN_MODES = {
    morning: { label: "Утро 08:00", color: "#9EC0DC", insol: "Восток, 6.4 ч/сут" },
    day: { label: "День 13:00", color: "#E5D7BF", insol: "Юг-восток, 7.8 ч/сут" },
    sunset: { label: "Закат 19:00", color: "#E2A66B", insol: "Запад, 5.6 ч/сут" },
  };

  const state = {
    light: "morning",
    floor: 9,
    explode: 0,
  };

  const sunBtns = Array.from(root.querySelectorAll("[data-atl-sun]"));
  const floorInput = root.querySelector("[data-atl-floor]");
  const floorVal = root.querySelector("[data-atl-floor-val]");
  const explodeBtns = Array.from(root.querySelectorAll("[data-atl-explode]"));
  const elevEl = root.querySelector("[data-atl-elev]");
  const insolEl = root.querySelector("[data-atl-insol]");
  const viewEl = root.querySelector("[data-atl-view]");
  const badgeEl = root.querySelector("[data-atl-badge]");

  function sync(userInitiated = false) {
    const s = SUN_MODES[state.light] || SUN_MODES.morning;
    root.style.setProperty("--lab-color", s.color);

    const elev = Math.round(7 + ((state.floor - 2) / 12) * 42);
    const viewSector =
      state.floor <= 5
        ? "180° склон и сад"
        : state.floor <= 10
          ? "270° река и парк"
          : "360° панорама города";

    if (floorVal) floorVal.textContent = `${state.floor} этаж`;
    if (elevEl) elevEl.textContent = `+${elev} м`;
    if (insolEl) insolEl.textContent = s.insol;
    if (viewEl) viewEl.textContent = viewSector;
    if (badgeEl) {
      const modeLabel = state.explode > 0.5 ? "Раскрытие ярусов" : "Собранный фасад";
      badgeEl.textContent = `${s.label} / ${state.floor} этаж / +${elev} м / ${modeLabel}`;
    }

    sunBtns.forEach((btn) => {
      const active = btn.dataset.atlSun === state.light;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", String(active));
    });

    explodeBtns.forEach((btn) => {
      const active = Number(btn.dataset.atlExplode) === state.explode;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", String(active));
    });

    dispatcher.sendLabState({
      light: state.light,
      floor: state.floor,
      explode: state.explode,
    }, { mount: userInitiated });
  }

  sunBtns.forEach((btn) => {
    const fn = () => {
      const k = btn.dataset.atlSun;
      if (SUN_MODES[k]) {
        state.light = k;
        sync(true);
      }
    };
    btn.addEventListener("click", fn);
    cleanups.push(() => btn.removeEventListener("click", fn));
  });

  if (floorInput) {
    const fn = () => {
      state.floor = Math.max(2, Math.min(14, Math.round(Number(floorInput.value) || 9)));
      sync(true);
    };
    floorInput.addEventListener("input", fn);
    cleanups.push(() => floorInput.removeEventListener("input", fn));
  }

  explodeBtns.forEach((btn) => {
    const fn = () => {
      state.explode = Number(btn.dataset.atlExplode) ? 1 : 0;
      sync(true);
    };
    btn.addEventListener("click", fn);
    cleanups.push(() => btn.removeEventListener("click", fn));
  });

  sync(false);
}

// ============================================================================
// 4. HOME PAGE 3D STAGE CAROUSEL VIDEO GUARD (1 active decoder max)
// ============================================================================
function initStageDeckVideoGuard(cleanups, reducedMotion) {
  const deck = document.querySelector(".stage3d-deck");
  if (!deck) return;

  const track = deck.closest("[data-stage-track]") || deck;
  const cards = Array.from(deck.querySelectorAll(".stage3d-card"));
  const mobileList = document.querySelector(".gallery-mobile-list");
  let trackVisible = true;

  function syncDeckVideos() {
    const canPlay = trackVisible && !document.hidden && !reducedMotion;
    cards.forEach((card) => {
      const v = card.querySelector("video");
      if (!v) return;
      if (canPlay && card.classList.contains("is-center")) {
        if (v.preload === "none") v.preload = "metadata";
        if (v.paused) v.play().catch(() => {});
      } else if (!v.paused) {
        v.pause();
      }
    });

    if (mobileList && window.getComputedStyle(mobileList).display === "none") {
      mobileList.querySelectorAll("video").forEach((v) => {
        if (!v.paused) v.pause();
      });
    }
  }

  if (typeof MutationObserver !== "undefined") {
    const mo = new MutationObserver(syncDeckVideos);
    cards.forEach((card) => {
      mo.observe(card, { attributes: true, attributeFilter: ["class"] });
    });
    cleanups.push(() => mo.disconnect());
  }

  if (typeof IntersectionObserver !== "undefined") {
    const io = new IntersectionObserver(
      (entries) => {
        trackVisible = entries.some((e) => e.isIntersecting);
        syncDeckVideos();
      },
      { threshold: 0.05 }
    );
    io.observe(track);
    cleanups.push(() => io.disconnect());
  }

  document.addEventListener("visibilitychange", syncDeckVideos);
  cleanups.push(() => document.removeEventListener("visibilitychange", syncDeckVideos));

  syncDeckVideos();
}

// ============================================================================
// Bootstrapper for direct load + Astro View Transitions (ClientRouter)
// ============================================================================
function initAllCaseLabs() {
  runCleanups();

  const orb = document.querySelector("[data-orbita-lab]");
  const kv = document.querySelector("[data-kvarts-lab]");
  const atl = document.querySelector("[data-atlant-lab]");
  const hasHero3d = Boolean(document.querySelector("iframe[data-live3d-hero]"));
  const hasHeroVideo = Boolean(document.querySelector(".case-hero__video"));
  const hasStageDeck = Boolean(document.querySelector(".stage3d-deck"));
  const hasCopy = Boolean(document.querySelector("[data-copy-url]"));

  if (!orb && !kv && !atl && !hasHero3d && !hasHeroVideo && !hasStageDeck && !hasCopy) return;

  const cleanups = [];
  const reducedMotion = Boolean(
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );

  initCopyButtons(cleanups);
  initStageDeckVideoGuard(cleanups, reducedMotion);

  if (orb || kv || atl || hasHero3d || hasHeroVideo) {
    const dispatcher = createGpuDispatcher(cleanups, reducedMotion);
    if (orb) initOrbitaLab(orb, dispatcher, cleanups);
    if (kv) initKvartsLab(kv, dispatcher, cleanups);
    if (atl) initAtlantLab(atl, dispatcher, cleanups);
  }

  window[LAB_KEY] = () => {
    cleanups.forEach((fn) => {
      try {
        fn();
      } catch {}
    });
  };
}

if (!window.__artnixCaseLabsListenersAttached) {
  window.__artnixCaseLabsListenersAttached = true;
  document.addEventListener("astro:before-swap", runCleanups);
  document.addEventListener("astro:page-load", initAllCaseLabs);
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initAllCaseLabs, { once: true });
  } else {
    initAllCaseLabs();
  }
} else {
  initAllCaseLabs();
}
