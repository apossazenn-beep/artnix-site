// Interactive Case Mini-Labs for ARTNIX Flagships (Orbita, Kvarts, Atlant)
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

function setupCanvas(canvas, cleanups, onResize) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  let width = 1;
  let height = 1;
  let dpr = 1;

  const resize = () => {
    const rect = canvas.getBoundingClientRect();
    width = Math.max(1, Math.round(rect.width || canvas.parentElement?.clientWidth || 520));
    height = Math.max(1, Math.round(rect.height || canvas.parentElement?.clientHeight || 380));
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (onResize) onResize(width, height);
  };

  resize();
  if (typeof ResizeObserver !== "undefined") {
    const ro = new ResizeObserver(resize);
    ro.observe(canvas.parentElement || canvas);
    cleanups.push(() => ro.disconnect());
  } else {
    window.addEventListener("resize", resize, { passive: true });
    cleanups.push(() => window.removeEventListener("resize", resize));
  }

  return {
    ctx,
    getSize: () => ({ width, height }),
  };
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

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function lerpColor(c1, c2, t) {
  return [
    Math.round(lerp(c1[0], c2[0], t)),
    Math.round(lerp(c1[1], c2[1], t)),
    Math.round(lerp(c1[2], c2[2], t)),
  ];
}

function rgbStr(c, a = 1) {
  return a >= 1 ? `rgb(${c[0]}, ${c[1]}, ${c[2]})` : `rgba(${c[0]}, ${c[1]}, ${c[2]}, ${a})`;
}

// ============================================================================
// 1. ORBITA LAB: Interactive B2B CRM Orbital Contour Simulator
// ============================================================================
function initOrbitaLab(root, cleanups, reducedMotion) {
  const canvas = root.querySelector("[data-orb-canvas]");
  if (!canvas) return;
  const stage = setupCanvas(canvas, cleanups);
  if (!stage) return;

  const MODES = {
    deals: {
      label: "Поток сделок",
      hex: "#5EA2FF",
      rgb: [94, 162, 255],
      soft: [168, 206, 255],
      speedMul: 1.0,
      convBase: 34,
      riskRate: 0.1,
      forecastMul: 0.96,
      tiltOffset: 0.0,
    },
    forecast: {
      label: "Прогноз выручки",
      hex: "#D8E4F8",
      rgb: [216, 228, 248],
      soft: [147, 180, 232],
      speedMul: 0.72,
      convBase: 39,
      riskRate: 0.07,
      forecastMul: 1.08,
      tiltOffset: 0.18,
    },
    risks: {
      label: "Контроль рисков",
      hex: "#4ED8A4",
      rgb: [78, 216, 164],
      soft: [154, 238, 208],
      speedMul: 1.28,
      convBase: 31,
      riskRate: 0.17,
      forecastMul: 0.89,
      tiltOffset: -0.16,
    },
  };

  const modeBtns = Array.from(root.querySelectorAll("[data-orb-mode]"));
  const dealsIn = root.querySelector("[data-orb-deals]");
  const checkIn = root.querySelector("[data-orb-check]");
  const dealsVal = root.querySelector("[data-orb-deals-val]");
  const checkVal = root.querySelector("[data-orb-check-val]");
  const mForecast = root.querySelector("[data-orb-forecast]");
  const mConv = root.querySelector("[data-orb-conv]");
  const mRisks = root.querySelector("[data-orb-risks]");
  const badge = root.querySelector("[data-orb-badge]");

  const state = {
    mode: "deals",
    deals: Number(dealsIn?.value || 42),
    check: Number(checkIn?.value || 3.5),
    curRgb: [...MODES.deals.rgb],
    curSoft: [...MODES.deals.soft],
    curSpeed: 1.0,
    curTilt: 0,
    mx: 0,
    my: 0,
    tmx: 0,
    tmy: 0,
    phase: 0,
  };

  // Ambient deterministic starfield nodes
  const stars = Array.from({ length: 64 }, (_, i) => {
    const a = (i * 137.508 * Math.PI) / 180;
    const r = 0.22 + ((i * 29) % 78) / 100;
    return {
      x: Math.cos(a) * r,
      y: Math.sin(a) * r * 0.72,
      s: 0.8 + (i % 4) * 0.45,
      p: i * 0.41,
    };
  });

  const syncMetrics = () => {
    const cfg = MODES[state.mode] || MODES.deals;
    root.style.setProperty("--lab-color", cfg.hex);
    modeBtns.forEach((b) => {
      const on = b.dataset.orbMode === state.mode;
      b.classList.toggle("is-active", on);
      b.setAttribute("aria-pressed", on ? "true" : "false");
    });

    const conv = Math.max(18, Math.min(54, Math.round(cfg.convBase + (state.deals - 40) * 0.08 - (state.check - 3.5) * 1.1)));
    const quarterly = Math.round(state.deals * state.check * (conv / 100) * 2.85 * cfg.forecastMul);
    const riskCount = Math.max(1, Math.round(state.deals * cfg.riskRate + (state.check > 5 ? 1 : 0)));

    if (dealsVal) dealsVal.textContent = pluralDeals(state.deals);
    if (checkVal) checkVal.textContent = `${state.check.toFixed(1).replace(".0", "")} млн ₽`;
    if (mForecast) mForecast.textContent = `${formatSpacedInt(quarterly)} млн ₽`;
    if (mConv) mConv.textContent = `${conv}%`;
    if (mRisks) mRisks.textContent = pluralDeals(riskCount);
    if (badge) badge.textContent = `${cfg.label} / ${pluralDeals(state.deals)} / ${formatSpacedInt(quarterly)} млн ₽`;
  };

  modeBtns.forEach((btn) => {
    const onClick = () => {
      state.mode = btn.dataset.orbMode || "deals";
      syncMetrics();
      if (reducedMotion) draw(0);
    };
    btn.addEventListener("click", onClick);
    cleanups.push(() => btn.removeEventListener("click", onClick));
  });

  const onDeals = () => {
    state.deals = Number(dealsIn?.value || 42);
    syncMetrics();
    if (reducedMotion) draw(0);
  };
  const onCheck = () => {
    state.check = Number(checkIn?.value || 3.5);
    syncMetrics();
    if (reducedMotion) draw(0);
  };
  dealsIn?.addEventListener("input", onDeals);
  checkIn?.addEventListener("input", onCheck);
  cleanups.push(() => {
    dealsIn?.removeEventListener("input", onDeals);
    checkIn?.removeEventListener("input", onCheck);
  });

  const stageEl = canvas.parentElement;
  const onMove = (ev) => {
    const rect = canvas.getBoundingClientRect();
    state.tmx = ((ev.clientX - rect.left) / Math.max(1, rect.width) - 0.5) * 2;
    state.tmy = ((ev.clientY - rect.top) / Math.max(1, rect.height) - 0.5) * 2;
  };
  const onLeave = () => {
    state.tmx = 0;
    state.tmy = 0;
  };
  stageEl?.addEventListener("pointermove", onMove, { passive: true });
  stageEl?.addEventListener("pointerleave", onLeave, { passive: true });
  cleanups.push(() => {
    stageEl?.removeEventListener("pointermove", onMove);
    stageEl?.removeEventListener("pointerleave", onLeave);
  });

  function drawRing(ctx, cx, cy, rx, ry, rot, ticks, col, soft, pulseCount, speed, checkScale, phase) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot);

    // Base metallic orbital ring
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.strokeStyle = rgbStr(col, 0.28);
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Precision architectural ticks on outer/mid ring
    if (ticks > 0) {
      ctx.strokeStyle = "rgba(237, 242, 250, 0.22)";
      ctx.lineWidth = 1;
      for (let i = 0; i < ticks; i += 1) {
        const a = (i / ticks) * Math.PI * 2 + phase * 0.08;
        const len = i % 6 === 0 ? 7 : 3.5;
        const x1 = Math.cos(a) * (rx - len * 0.5);
        const y1 = Math.sin(a) * (ry - len * 0.5 * (ry / rx));
        const x2 = Math.cos(a) * (rx + len * 0.5);
        const y2 = Math.sin(a) * (ry + len * 0.5 * (ry / rx));
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
      }
    }

    // Running deal light pulses along ellipse
    for (let p = 0; p < pulseCount; p += 1) {
      const head = (phase * speed + (p / pulseCount) * Math.PI * 2) % (Math.PI * 2);
      const trailLen = 0.55;
      const segs = 12;
      for (let s = 0; s < segs; s += 1) {
        const a0 = head - (s / segs) * trailLen;
        const a1 = head - ((s + 1) / segs) * trailLen;
        const alpha = (1 - s / segs) * 0.72;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a0) * rx, Math.sin(a0) * ry);
        ctx.lineTo(Math.cos(a1) * rx, Math.sin(a1) * ry);
        ctx.strokeStyle = rgbStr(soft, alpha);
        ctx.lineWidth = (2.1 + checkScale * 1.1) * (1 - s / (segs * 1.3));
        ctx.stroke();
      }
      const hx = Math.cos(head) * rx;
      const hy = Math.sin(head) * ry;
      const gr = ctx.createRadialGradient(hx, hy, 0, hx, hy, 9 + checkScale * 5);
      gr.addColorStop(0, "rgba(255, 255, 255, 0.96)");
      gr.addColorStop(0.35, rgbStr(col, 0.85));
      gr.addColorStop(1, rgbStr(col, 0));
      ctx.fillStyle = gr;
      ctx.beginPath();
      ctx.arc(hx, hy, 9 + checkScale * 5, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  function draw(dt) {
    const { ctx, getSize } = stage;
    const { width: w, height: h } = getSize();
    const cfg = MODES[state.mode] || MODES.deals;

    const k = reducedMotion ? 1 : 1 - Math.pow(0.06, Math.min(dt, 0.05));
    state.curRgb = lerpColor(state.curRgb, cfg.rgb, k);
    state.curSoft = lerpColor(state.curSoft, cfg.soft, k);
    state.curSpeed = lerp(state.curSpeed, cfg.speedMul * (0.65 + (state.deals / 80) * 0.95), k);
    state.curTilt = lerp(state.curTilt, cfg.tiltOffset, k);
    state.mx = lerp(state.mx, state.tmx, k * 0.7);
    state.my = lerp(state.my, state.tmy, k * 0.7);
    if (!reducedMotion) state.phase += dt * state.curSpeed;

    // Deep sapphire void background
    const bg = ctx.createRadialGradient(w * 0.5, h * 0.48, 12, w * 0.5, h * 0.5, Math.max(w, h) * 0.78);
    bg.addColorStop(0, "#101A32");
    bg.addColorStop(0.55, "#090F1E");
    bg.addColorStop(1, "#060911");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    const isMob = w < 460;
    const cx = w * 0.5 + state.mx * (isMob ? 8 : 14);
    const cy = h * (isMob ? 0.42 : 0.48) + state.my * (isMob ? 6 : 10);
    const baseR = isMob ? Math.min(w * 0.33, h * 0.27) : Math.min(w, h) * 0.36;
    const checkScale = (state.check - 1) / 7;

    // Subtle atmospheric core halo
    const aura = ctx.createRadialGradient(cx, cy, baseR * 0.1, cx, cy, baseR * 1.45);
    aura.addColorStop(0, rgbStr(state.curRgb, 0.24));
    aura.addColorStop(0.5, rgbStr(state.curRgb, 0.07));
    aura.addColorStop(1, rgbStr(state.curRgb, 0));
    ctx.fillStyle = aura;
    ctx.fillRect(0, 0, w, h);

    // Subtle drifting field nodes
    for (let i = 0; i < stars.length; i += 1) {
      const st = stars[i];
      const sx = w * 0.5 + st.x * w * 0.48 - state.mx * 10 * st.s;
      const sy = h * 0.5 + st.y * h * 0.55 - state.my * 8 * st.s;
      const tw = 0.22 + 0.38 * (0.5 + 0.5 * Math.sin(state.phase * 1.4 + st.p));
      ctx.fillStyle = rgbStr(state.curSoft, tw);
      ctx.beginPath();
      ctx.arc(sx, sy, st.s, 0, Math.PI * 2);
      ctx.fill();
    }

    const pOuter = Math.max(2, Math.min(7, Math.round(state.deals / 13)));
    const pMid = Math.max(2, Math.min(5, Math.round(state.deals / 18)));
    const pInner = Math.max(1, Math.min(4, Math.round(state.deals / 24)));

    // 3 Gyroscopic Rings
    drawRing(
      ctx, cx, cy,
      baseR * 1.18, baseR * (0.44 + Math.abs(state.my) * 0.06),
      -0.38 + state.curTilt + state.mx * 0.12,
      48, state.curRgb, state.curSoft, pOuter, 0.62, checkScale, state.phase
    );
    drawRing(
      ctx, cx, cy,
      baseR * 0.92, baseR * (0.54 + Math.abs(state.mx) * 0.05),
      0.52 - state.curTilt * 1.1 - state.my * 0.1,
      24, state.curSoft, state.curRgb, pMid, -0.88, checkScale, state.phase * 1.1
    );
    drawRing(
      ctx, cx, cy,
      baseR * 0.64, baseR * 0.36,
      -0.12 + state.curTilt * 0.7 + state.mx * 0.16,
      0, state.curRgb, [237, 242, 250], pInner, 1.18, checkScale, state.phase * 1.3
    );

    // Central Optical Glass Core (Fresnel rim + specular refraction)
    const coreR = baseR * (0.26 + checkScale * 0.05) + Math.sin(state.phase * 2.1) * 1.8;
    const coreGrad = ctx.createRadialGradient(
      cx - coreR * 0.32, cy - coreR * 0.32, coreR * 0.1,
      cx, cy, coreR
    );
    coreGrad.addColorStop(0, "rgba(255, 255, 255, 0.95)");
    coreGrad.addColorStop(0.28, rgbStr(state.curSoft, 0.72));
    coreGrad.addColorStop(0.68, rgbStr(state.curRgb, 0.32));
    coreGrad.addColorStop(1, "rgba(7, 11, 20, 0.85)");

    ctx.beginPath();
    ctx.arc(cx, cy, coreR, 0, Math.PI * 2);
    ctx.fillStyle = coreGrad;
    ctx.fill();

    // Fresnel rim stroke
    ctx.beginPath();
    ctx.arc(cx, cy, coreR, 0, Math.PI * 2);
    ctx.strokeStyle = rgbStr(state.curSoft, 0.85);
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Subtle specular crescent
    ctx.beginPath();
    ctx.arc(cx, cy, coreR * 0.76, -Math.PI * 0.85, -Math.PI * 0.25);
    ctx.strokeStyle = "rgba(255, 255, 255, 0.65)";
    ctx.lineWidth = 2;
    ctx.lineCap = "round";
    ctx.stroke();
  }

  syncMetrics();
  let rafId = 0;
  let lastTs = performance.now();
  const loop = (ts) => {
    const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
    lastTs = ts;
    draw(dt);
    if (!reducedMotion) rafId = requestAnimationFrame(loop);
  };
  draw(0.016);
  if (!reducedMotion) rafId = requestAnimationFrame(loop);
  cleanups.push(() => {
    if (rafId) cancelAnimationFrame(rafId);
  });
}

// ============================================================================
// 2. KVARTS LAB: Optical Chamber Series KV-01 + Polar KSS Diagram
// ============================================================================
function initKvartsLab(root, cleanups, reducedMotion) {
  const canvas = root.querySelector("[data-kv-canvas]");
  if (!canvas) return;
  const stage = setupCanvas(canvas, cleanups);
  if (!stage) return;

  const KELVINS = {
    2700: { label: "2700K Камерный", hex: "#E3B474", rgb: [227, 180, 116], glow: [248, 190, 108] },
    3500: { label: "3500K Архитектурный", hex: "#F2DEC0", rgb: [242, 222, 192], glow: [255, 232, 198] },
    4800: { label: "4800K Экспозиционный", hex: "#D6E4F2", rgb: [214, 228, 242], glow: [216, 235, 255] },
  };

  const NODES = {
    lens: {
      title: "Оптическая линза",
      spec: "Литой боросиликат БК-7, 18 мм, IOR 1.52, индекс CRI 97",
      yNorm: 0.56,
      hNorm: 0.44,
    },
    heatsink: {
      title: "Радиатор",
      spec: "Алюминий 6061, твёрдое анодирование, пассивный отвод L90 > 60 000 ч",
      yNorm: 0.255,
      hNorm: 0.12,
    },
    driver: {
      title: "Драйвер",
      spec: "DALI-2, плавное диммирование 0.1% до 100% без пульсаций",
      yNorm: 0.175,
      hNorm: 0.08,
    },
    mount: {
      title: "Крепление",
      spec: "Нержавеющая сталь AISI 316L, шаг 2°, защита оболочки IP67",
      yNorm: 0.085,
      hNorm: 0.07,
    },
  };

  const kBtns = Array.from(root.querySelectorAll("[data-kv-kelvin]"));
  const nBtns = Array.from(root.querySelectorAll("[data-kv-node]"));
  const dimIn = root.querySelector("[data-kv-dim]");
  const dimVal = root.querySelector("[data-kv-dim-val]");
  const nodeDesc = root.querySelector("[data-kv-node-desc]");
  const mFlux = root.querySelector("[data-kv-flux]");
  const mCri = root.querySelector("[data-kv-cri]");
  const mIp = root.querySelector("[data-kv-ip]");
  const badge = root.querySelector("[data-kv-badge]");

  const state = {
    kelvin: 3500,
    dim: Number(dimIn?.value || 75),
    node: "lens",
    curRgb: [...KELVINS[3500].rgb],
    curDim: 0.75,
    curNodeY: NODES.lens.yNorm,
    phase: 0,
  };

  const syncUi = () => {
    const kCfg = KELVINS[state.kelvin] || KELVINS[3500];
    const nCfg = NODES[state.node] || NODES.lens;
    root.style.setProperty("--lab-color", kCfg.hex);

    kBtns.forEach((b) => {
      const on = Number(b.dataset.kvKelvin) === state.kelvin;
      b.classList.toggle("is-active", on);
      b.setAttribute("aria-pressed", on ? "true" : "false");
    });
    nBtns.forEach((b) => {
      const on = b.dataset.kvNode === state.node;
      b.classList.toggle("is-active", on);
      b.setAttribute("aria-pressed", on ? "true" : "false");
    });

    const lumens = Math.round(2400 * (state.dim / 100));
    if (dimVal) dimVal.textContent = `${state.dim}%`;
    if (nodeDesc) nodeDesc.textContent = `${nCfg.title}: ${nCfg.spec}`;
    if (mFlux) mFlux.textContent = `${formatSpacedInt(lumens)} лм`;
    if (mCri) mCri.textContent = "CRI 97";
    if (mIp) mIp.textContent = "IP67";
    if (badge) badge.textContent = `${state.kelvin}K / ${state.dim}% / ${formatSpacedInt(lumens)} лм / ${nCfg.title}`;
  };

  kBtns.forEach((b) => {
    const fn = () => {
      state.kelvin = Number(b.dataset.kvKelvin || 3500);
      syncUi();
      if (reducedMotion) draw(0);
    };
    b.addEventListener("click", fn);
    cleanups.push(() => b.removeEventListener("click", fn));
  });

  nBtns.forEach((b) => {
    const fn = () => {
      state.node = b.dataset.kvNode || "lens";
      syncUi();
      if (reducedMotion) draw(0);
    };
    b.addEventListener("click", fn);
    cleanups.push(() => b.removeEventListener("click", fn));
  });

  const onDim = () => {
    state.dim = Number(dimIn?.value || 75);
    syncUi();
    if (reducedMotion) draw(0);
  };
  dimIn?.addEventListener("input", onDim);
  cleanups.push(() => dimIn?.removeEventListener("input", onDim));

  function draw(dt) {
    const { ctx, getSize } = stage;
    const { width: w, height: h } = getSize();
    const kCfg = KELVINS[state.kelvin] || KELVINS[3500];
    const nCfg = NODES[state.node] || NODES.lens;

    const k = reducedMotion ? 1 : 1 - Math.pow(0.05, Math.min(dt, 0.05));
    state.curRgb = lerpColor(state.curRgb, kCfg.rgb, k);
    state.curDim = lerp(state.curDim, state.dim / 100, k);
    state.curNodeY = lerp(state.curNodeY, nCfg.yNorm, k);
    if (!reducedMotion) state.phase += dt;

    // Dark optical chamber background
    ctx.fillStyle = "#090A0D";
    ctx.fillRect(0, 0, w, h);

    const isMob = w < 460;
    const colX = isMob ? w * 0.20 : w * 0.23;
    const colTop = isMob ? h * 0.08 : h * 0.14;
    const colBot = isMob ? h * 0.77 : h * 0.86;
    const colH = colBot - colTop;
    const colW = isMob ? Math.min(44, Math.max(32, w * 0.14)) : Math.min(68, Math.max(44, w * 0.11));

    // Physical wall light pool behind fluted glass
    const poolR = Math.max(w * 0.34, h * 0.45) * (0.65 + state.curDim * 0.45);
    const pool = ctx.createRadialGradient(colX, colTop + colH * 0.52, colW * 0.2, colX, colTop + colH * 0.52, poolR);
    pool.addColorStop(0, rgbStr(state.curRgb, 0.36 * state.curDim + 0.05));
    pool.addColorStop(0.45, rgbStr(state.curRgb, 0.14 * state.curDim));
    pool.addColorStop(1, "rgba(9, 10, 13, 0)");
    ctx.fillStyle = pool;
    ctx.fillRect(0, 0, w, h);

    // Suspension rod (Mount)
    ctx.strokeStyle = "rgba(218, 224, 232, 0.55)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(colX, 0);
    ctx.lineTo(colX, colTop);
    ctx.stroke();

    // Ceiling canopy
    ctx.fillStyle = "#22262F";
    ctx.fillRect(colX - colW * 0.36, 0, colW * 0.72, h * 0.045);

    // Top driver & anodized heatsink housing
    const driverH = colH * 0.10;
    const sinkH = colH * 0.13;
    const capY = colTop;

    // Driver collar
    ctx.fillStyle = "#171A21";
    ctx.strokeStyle = "rgba(234, 236, 232, 0.22)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(colX - colW * 0.46, capY, colW * 0.92, driverH, 4);
    ctx.fill();
    ctx.stroke();

    // Finned heatsink rings
    const sinkY = capY + driverH;
    ctx.fillStyle = "#1D2129";
    ctx.fillRect(colX - colW * 0.52, sinkY, colW * 1.04, sinkH);
    const finCount = 6;
    for (let f = 0; f < finCount; f += 1) {
      const fy = sinkY + (f + 0.5) * (sinkH / finCount);
      ctx.strokeStyle = "rgba(234, 236, 232, 0.28)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(colX - colW * 0.54, fy);
      ctx.lineTo(colX + colW * 0.54, fy);
      ctx.stroke();
    }

    // Fluted Borosilicate Optical Glass Core
    const glassY = sinkY + sinkH;
    const glassH = colH * 0.68;

    // Core inner luminous filament glow
    const coreG = ctx.createLinearGradient(colX - colW * 0.5, glassY, colX + colW * 0.5, glassY);
    coreG.addColorStop(0, rgbStr(state.curRgb, 0.12 + 0.25 * state.curDim));
    coreG.addColorStop(0.32, rgbStr(state.curRgb, 0.42 + 0.45 * state.curDim));
    coreG.addColorStop(0.5, `rgba(255, 255, 255, ${0.4 + 0.56 * state.curDim})`);
    coreG.addColorStop(0.68, rgbStr(state.curRgb, 0.42 + 0.45 * state.curDim));
    coreG.addColorStop(1, rgbStr(state.curRgb, 0.12 + 0.25 * state.curDim));

    ctx.save();
    ctx.beginPath();
    ctx.roundRect(colX - colW * 0.48, glassY, colW * 0.96, glassH, 8);
    ctx.fillStyle = coreG;
    ctx.fill();

    // Vertical fluted glass ribs (subtle refraction shimmer)
    const ribs = 11;
    for (let r = 1; r < ribs; r += 1) {
      const rx = colX - colW * 0.48 + (r / ribs) * colW * 0.96;
      const dist = Math.abs(r / ribs - 0.5) * 2;
      const shim = 0.08 * Math.sin(state.phase * 1.8 + r * 0.7);
      ctx.strokeStyle = `rgba(255, 255, 255, ${Math.max(0.08, (0.48 - dist * 0.32) * (0.45 + 0.55 * state.curDim) + shim)})`;
      ctx.lineWidth = r === 5 || r === 6 ? 1.6 : 1;
      ctx.beginPath();
      ctx.moveTo(rx, glassY + 3);
      ctx.lineTo(rx, glassY + glassH - 3);
      ctx.stroke();
    }

    // Two optical clamping glass rings
    [0.33, 0.67].forEach((pos) => {
      const ry = glassY + glassH * pos;
      ctx.fillStyle = "rgba(255, 255, 255, 0.18)";
      ctx.strokeStyle = rgbStr(state.curRgb, 0.65);
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(colX - colW * 0.55, ry - 4, colW * 1.1, 8, 4);
      ctx.fill();
      ctx.stroke();
    });
    ctx.restore();

    // Bottom anodized cap
    const botY = glassY + glassH;
    ctx.fillStyle = "#191C24";
    ctx.strokeStyle = "rgba(234, 236, 232, 0.24)";
    ctx.beginPath();
    ctx.roundRect(colX - colW * 0.5, botY, colW, colH * 0.09, [2, 2, 8, 8]);
    ctx.fill();
    ctx.stroke();

    // Highlight bracket for selected structural node
    const hlY = colTop + colH * Math.max(0.02, Math.min(0.92, (state.curNodeY - 0.08) / 0.78));
    const pulse = 0.75 + 0.25 * Math.sin(state.phase * 3.2);
    const bx = colX + colW * 0.66;
    const shortTag = state.node === "lens" ? "БК-7, 18 мм, IOR 1.52"
      : state.node === "heatsink" ? "Al 6061, IP67, L90"
      : state.node === "driver" ? "DALI-2, 0.1%-100%"
      : "AISI 316L, шаг 2°";

    ctx.beginPath();
    ctx.arc(bx, hlY, 4.0, 0, Math.PI * 2);
    ctx.fillStyle = rgbStr(state.curRgb, 0.95);
    ctx.fill();

    if (isMob) {
      // Dedicated top-right callout card with clean elbow leader (zero collision on 320px/390px)
      const cardX = Math.round(w * 0.42);
      const cardY = 14;
      const cardW = Math.max(124, w - cardX - 12);
      const cardH = 52;
      const midCardY = cardY + cardH * 0.5;
      const elbowX = Math.round(bx + (cardX - bx) * 0.48);

      ctx.strokeStyle = rgbStr(state.curRgb, 0.85 * pulse);
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(bx + 5, hlY);
      ctx.lineTo(elbowX, hlY);
      ctx.lineTo(elbowX, midCardY);
      ctx.lineTo(cardX - 2, midCardY);
      ctx.stroke();

      ctx.fillStyle = "rgba(18, 21, 29, 0.92)";
      ctx.strokeStyle = rgbStr(state.curRgb, 0.45);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(cardX, cardY, cardW, cardH, 8);
      ctx.fill();
      ctx.stroke();

      ctx.font = "600 12px 'Inter Tight', 'Golos Text', sans-serif";
      ctx.fillStyle = "#EAECE8";
      ctx.textAlign = "left";
      ctx.fillText(nCfg.title, cardX + 10, cardY + 21);
      ctx.font = "400 10.5px 'Golos Text', sans-serif";
      ctx.fillStyle = "#A6ABB4";
      ctx.fillText(shortTag, cardX + 10, cardY + 38);
    } else {
      const labelX = w * 0.38;
      ctx.strokeStyle = rgbStr(state.curRgb, 0.9 * pulse);
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(bx + 6, hlY);
      ctx.lineTo(labelX - 6, hlY);
      ctx.stroke();

      ctx.font = "600 13px 'Inter Tight', 'Golos Text', sans-serif";
      ctx.fillStyle = "#EAECE8";
      ctx.textAlign = "left";
      ctx.fillText(nCfg.title, labelX, hlY - 4);
      ctx.font = "400 11.5px 'Golos Text', sans-serif";
      ctx.fillStyle = "#A6ABB4";
      ctx.fillText(shortTag, labelX, hlY + 13);
    }

    // Right side: Live Polar KSS Diagram
    const px = isMob ? w * 0.67 : w * 0.77;
    const py = isMob ? h * 0.54 : h * 0.52;
    const pr = isMob ? Math.min(w * 0.18, h * 0.16) : Math.min(w * 0.17, h * 0.28);

    // Polar container frame
    ctx.save();
    ctx.strokeStyle = "rgba(234, 236, 232, 0.13)";
    ctx.lineWidth = 1;
    for (let ring = 1; ring <= 4; ring += 1) {
      ctx.beginPath();
      ctx.arc(px, py, (pr * ring) / 4, 0, Math.PI * 2);
      ctx.stroke();
    }
    for (let deg = 0; deg < 360; deg += 30) {
      const rad = (deg * Math.PI) / 180;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px + Math.cos(rad) * pr, py + Math.sin(rad) * pr);
      ctx.stroke();
    }

    // Polar KSS lobe (realistic symmetric architectural distribution)
    const lobeScale = (0.34 + state.curDim * 0.64) * pr;
    const lobeBreath = 1 + (reducedMotion ? 0 : Math.sin(state.phase * 1.9) * 0.02);
    ctx.beginPath();
    const steps = 96;
    for (let i = 0; i <= steps; i += 1) {
      const theta = (i / steps) * Math.PI * 2;
      // Smooth batwing / architectural 360 toroidal distribution
      const c = Math.cos(theta - Math.PI / 2);
      const s = Math.sin(theta - Math.PI / 2);
      const rVal = lobeScale * lobeBreath * (0.48 + 0.44 * Math.pow(Math.abs(c), 1.35) + 0.12 * Math.abs(s));
      const x = px + Math.cos(theta) * rVal;
      const y = py + Math.sin(theta) * rVal;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    const lobeGrad = ctx.createRadialGradient(px, py, 2, px, py, lobeScale);
    lobeGrad.addColorStop(0, rgbStr(state.curRgb, 0.52 * state.curDim + 0.14));
    lobeGrad.addColorStop(1, rgbStr(state.curRgb, 0.12 * state.curDim + 0.05));
    ctx.fillStyle = lobeGrad;
    ctx.fill();
    ctx.strokeStyle = rgbStr(state.curRgb, 0.92);
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // KSS labels
    ctx.font = isMob ? "500 11px 'Golos Text', sans-serif" : "500 12px 'Golos Text', sans-serif";
    ctx.fillStyle = "#A6ABB4";
    ctx.textAlign = "center";
    ctx.fillText(isMob ? "КСС 360°" : "Полярная кривая КСС 360°", px, py - pr - (isMob ? 11 : 16));
    ctx.fillText("0°", px, py + pr + (isMob ? 13 : 16));
    ctx.textAlign = isMob ? "right" : "center";
    ctx.fillText("90°", isMob ? Math.min(w - 10, px + pr + 22) : px + pr + 18, py + 4);
    ctx.restore();
  }

  syncUi();
  let rafId = 0;
  let lastTs = performance.now();
  const loop = (ts) => {
    const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
    lastTs = ts;
    draw(dt);
    if (!reducedMotion) rafId = requestAnimationFrame(loop);
  };
  draw(0.016);
  if (!reducedMotion) rafId = requestAnimationFrame(loop);
  cleanups.push(() => {
    if (rafId) cancelAnimationFrame(rafId);
  });
}

// ============================================================================
// 3. ATLANT LAB: Architectural Insolation, Floor & Exploded Tiers Simulator
// ============================================================================
function initAtlantLab(root, cleanups, reducedMotion) {
  const canvas = root.querySelector("[data-atl-canvas]");
  if (!canvas) return;
  const stage = setupCanvas(canvas, cleanups);
  if (!stage) return;

  const SUNS = {
    morning: {
      label: "Утро 08:00",
      hex: "#9EC0DC",
      skyTop: [184, 208, 228],
      skyMid: [220, 230, 239],
      skyBot: [236, 240, 244],
      sunPos: [0.18, 0.34],
      sunCol: [255, 244, 214],
      stone: [232, 226, 216],
      stoneShade: [182, 179, 174],
      bronze: [142, 109, 73],
      winGlow: 0.06,
      shadowDir: 1.0,
      insol: "Восток, 6.4 ч/сут",
    },
    day: {
      label: "День 13:00",
      hex: "#E2CFAF",
      skyTop: [168, 198, 226],
      skyMid: [216, 228, 238],
      skyBot: [239, 236, 229],
      sunPos: [0.54, 0.16],
      sunCol: [255, 250, 232],
      stone: [242, 237, 227],
      stoneShade: [194, 188, 178],
      bronze: [132, 100, 68],
      winGlow: 0.02,
      shadowDir: 0.25,
      insol: "Юг, 7.8 ч/сут",
    },
    sunset: {
      label: "Закат 19:00",
      hex: "#DFB17B",
      skyTop: [30, 33, 42],
      skyMid: [86, 68, 74],
      skyBot: [216, 156, 106],
      sunPos: [0.84, 0.48],
      sunCol: [255, 192, 118],
      stone: [162, 134, 118],
      stoneShade: [82, 68, 66],
      bronze: [223, 177, 123],
      winGlow: 0.92,
      shadowDir: -1.1,
      insol: "Запад, янтарный свет",
    },
  };

  const sunBtns = Array.from(root.querySelectorAll("[data-atl-sun]"));
  const expBtns = Array.from(root.querySelectorAll("[data-atl-explode]"));
  const floorIn = root.querySelector("[data-atl-floor]");
  const floorVal = root.querySelector("[data-atl-floor-val]");
  const mElev = root.querySelector("[data-atl-elev]");
  const mInsol = root.querySelector("[data-atl-insol]");
  const mView = root.querySelector("[data-atl-view]");
  const badge = root.querySelector("[data-atl-badge]");

  const state = {
    sun: "morning",
    floor: Number(floorIn?.value || 9),
    explode: 0,
    curTop: [...SUNS.morning.skyTop],
    curMid: [...SUNS.morning.skyMid],
    curBot: [...SUNS.morning.skyBot],
    curSunX: SUNS.morning.sunPos[0],
    curSunY: SUNS.morning.sunPos[1],
    curSunCol: [...SUNS.morning.sunCol],
    curStone: [...SUNS.morning.stone],
    curShade: [...SUNS.morning.stoneShade],
    curBronze: [...SUNS.morning.bronze],
    curGlow: SUNS.morning.winGlow,
    curShadow: SUNS.morning.shadowDir,
    curExplode: 0,
    curFloor: 9,
  };

  const syncUi = () => {
    const sCfg = SUNS[state.sun] || SUNS.morning;
    root.style.setProperty("--lab-color", sCfg.hex);

    sunBtns.forEach((b) => {
      const on = b.dataset.atlSun === state.sun;
      b.classList.toggle("is-active", on);
      b.setAttribute("aria-pressed", on ? "true" : "false");
    });
    expBtns.forEach((b) => {
      const on = Number(b.dataset.atlExplode) === state.explode;
      b.classList.toggle("is-active", on);
      b.setAttribute("aria-pressed", on ? "true" : "false");
    });

    const elev = Math.round(8 + ((state.floor - 2) / 12) * 40);
    const sector = state.floor >= 13 ? "360° панорама" : state.floor >= 8 ? "270° река и парк" : "180° склон и сад";
    if (floorVal) floorVal.textContent = `${state.floor} этаж`;
    if (mElev) mElev.textContent = `+${elev} м`;
    if (mInsol) mInsol.textContent = sCfg.insol;
    if (mView) mView.textContent = sector;
    if (badge) badge.textContent = `${sCfg.label} / ${state.floor} этаж / +${elev} м`;
  };

  sunBtns.forEach((b) => {
    const fn = () => {
      state.sun = b.dataset.atlSun || "morning";
      syncUi();
      if (reducedMotion) draw(0);
    };
    b.addEventListener("click", fn);
    cleanups.push(() => b.removeEventListener("click", fn));
  });

  expBtns.forEach((b) => {
    const fn = () => {
      state.explode = Number(b.dataset.atlExplode || 0);
      syncUi();
      if (reducedMotion) draw(0);
    };
    b.addEventListener("click", fn);
    cleanups.push(() => b.removeEventListener("click", fn));
  });

  const onFloor = () => {
    state.floor = Number(floorIn?.value || 9);
    syncUi();
    if (reducedMotion) draw(0);
  };
  floorIn?.addEventListener("input", onFloor);
  cleanups.push(() => floorIn?.removeEventListener("input", onFloor));

  function draw(dt) {
    const { ctx, getSize } = stage;
    const { width: w, height: h } = getSize();
    const sCfg = SUNS[state.sun] || SUNS.morning;

    const k = reducedMotion ? 1 : 1 - Math.pow(0.04, Math.min(dt, 0.05));
    state.curTop = lerpColor(state.curTop, sCfg.skyTop, k);
    state.curMid = lerpColor(state.curMid, sCfg.skyMid, k);
    state.curBot = lerpColor(state.curBot, sCfg.skyBot, k);
    state.curSunX = lerp(state.curSunX, sCfg.sunPos[0], k);
    state.curSunY = lerp(state.curSunY, sCfg.sunPos[1], k);
    state.curSunCol = lerpColor(state.curSunCol, sCfg.sunCol, k);
    state.curStone = lerpColor(state.curStone, sCfg.stone, k);
    state.curShade = lerpColor(state.curShade, sCfg.stoneShade, k);
    state.curBronze = lerpColor(state.curBronze, sCfg.bronze, k);
    state.curGlow = lerp(state.curGlow, sCfg.winGlow, k);
    state.curShadow = lerp(state.curShadow, sCfg.shadowDir, k);
    state.curExplode = lerp(state.curExplode, state.explode, k);
    state.curFloor = lerp(state.curFloor, state.floor, k);

    // 1. Dynamic sky gradient
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, rgbStr(state.curTop));
    sky.addColorStop(0.58, rgbStr(state.curMid));
    sky.addColorStop(1, rgbStr(state.curBot));
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // 2. Solar disc & atmospheric halo
    const sx = w * state.curSunX;
    const sy = h * state.curSunY;
    const sunHalo = ctx.createRadialGradient(sx, sy, 4, sx, sy, Math.min(w, h) * 0.42);
    sunHalo.addColorStop(0, rgbStr(state.curSunCol, 0.95));
    sunHalo.addColorStop(0.18, rgbStr(state.curSunCol, 0.45));
    sunHalo.addColorStop(1, rgbStr(state.curSunCol, 0));
    ctx.fillStyle = sunHalo;
    ctx.fillRect(0, 0, w, h);

    ctx.beginPath();
    ctx.arc(sx, sy, 13, 0, Math.PI * 2);
    ctx.fillStyle = rgbStr(state.curSunCol, 0.98);
    ctx.fill();

    // 3. Natural slope silhouette in atmospheric mist
    ctx.beginPath();
    ctx.moveTo(0, h * 0.84);
    ctx.quadraticCurveTo(w * 0.35, h * 0.78, w * 0.65, h * 0.83);
    ctx.quadraticCurveTo(w * 0.85, h * 0.86, w, h * 0.81);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fillStyle = rgbStr(state.curShade, 0.35);
    ctx.fill();

    // Ground cast shadow from tower
    const isMob = w < 460;
    const towerCx = isMob ? w * 0.42 : w * 0.46;
    const baseBottom = isMob ? h * 0.78 : h * 0.86;
    const towerW = isMob ? Math.min(112, Math.max(82, w * 0.34)) : Math.min(188, w * 0.38);
    const shShift = state.curShadow * (isMob ? 34 : 56);
    ctx.beginPath();
    ctx.moveTo(towerCx - towerW * 0.56, baseBottom);
    ctx.lineTo(towerCx + towerW * 0.56, baseBottom);
    ctx.lineTo(towerCx + towerW * 0.56 + shShift, baseBottom + 16);
    ctx.lineTo(towerCx - towerW * 0.56 + shShift, baseBottom + 16);
    ctx.closePath();
    ctx.fillStyle = "rgba(18, 20, 26, 0.22)";
    ctx.fill();

    // 4. Four Architectural Cantilevered Tiers (bottom to top)
    const exp = state.curExplode;
    const vScale = isMob ? 0.84 : 1.0;
    const plinthH = h * 0.072 * vScale;
    const lobbyH = h * 0.082 * vScale;
    const resFloors = 11; // floors 2..12
    const resFloorH = (h * 0.39 * vScale) / resFloors;
    const resH = resFloorH * resFloors;
    const pentH = h * 0.11 * vScale;

    const gap1 = exp * (isMob ? 9 : 12);
    const gap2 = exp * (isMob ? 13 : 18);
    const gap3 = exp * (isMob ? 15 : 22);

    const plinthY = baseBottom - plinthH;
    const lobbyY = plinthY - lobbyH - gap1;
    const resY = lobbyY - resH - gap2;
    const pentY = resY - pentH - gap3;

    const drawTierBlock = (x, y, bw, bh, isDarkBase, hasWindows, rows, cols, label) => {
      // Side 3D depth face
      const sideW = isMob ? 9 : 16;
      ctx.fillStyle = isDarkBase ? "rgba(38, 40, 46, 0.94)" : rgbStr(state.curShade, 0.96);
      ctx.fillRect(x + bw, y + 3, sideW, bh);

      // Front travertine or dark fluted plinth face
      ctx.fillStyle = isDarkBase ? "rgba(52, 54, 60, 0.96)" : rgbStr(state.curStone, 0.98);
      ctx.fillRect(x, y, bw, bh);

      // Directional sunlight highlight on lit edge
      const litLeft = state.curShadow >= 0;
      const edgeG = ctx.createLinearGradient(x, y, x + bw, y);
      edgeG.addColorStop(0, litLeft ? "rgba(255, 250, 236, 0.24)" : "rgba(20, 22, 28, 0.16)");
      edgeG.addColorStop(1, litLeft ? "rgba(20, 22, 28, 0.14)" : "rgba(255, 235, 200, 0.22)");
      ctx.fillStyle = edgeG;
      ctx.fillRect(x, y, bw, bh);

      // Panoramic bronze-framed windows + warm 2700K sunset glow
      if (hasWindows) {
        const padX = 10;
        const padY = 4;
        const cellW = (bw - padX * 2) / cols;
        const cellH = (bh - padY * 2) / rows;
        for (let r = 0; r < rows; r += 1) {
          // Cantilever overhang shadow under each terrace slab
          const rowY = y + padY + r * cellH;
          ctx.fillStyle = "rgba(18, 20, 26, 0.18)";
          ctx.fillRect(x, rowY, bw, Math.min(3.5, cellH * 0.24));

          for (let c = 0; c < cols; c += 1) {
            const wx = x + padX + c * cellW + 2;
            const wy = rowY + 2;
            const ww = cellW - 4;
            const wh = Math.max(3, cellH - 4);
            // Sky reflection base
            ctx.fillStyle = rgbStr(lerpColor([58, 72, 86], state.curTop, 0.35), 0.78);
            ctx.fillRect(wx, wy, ww, wh);
            // Warm 2700K interior light on sunset (deterministic pattern so it looks lived-in)
            const litWeight = ((r * 7 + c * 13) % 5) === 0 ? 0.55 : 1.0;
            if (state.curGlow > 0.08) {
              ctx.fillStyle = `rgba(248, 198, 124, ${(state.curGlow * 0.85 * litWeight).toFixed(3)})`;
              ctx.fillRect(wx + 0.5, wy + 0.5, ww - 1, wh - 1);
            }
          }
          // Thin travertine terrace slab line
          ctx.fillStyle = rgbStr(state.curStone, 0.95);
          ctx.fillRect(x - 3, rowY + cellH - 1.5, bw + 6, 2);
        }
      }

      // Crisp architectural hairline border
      ctx.strokeStyle = rgbStr(state.curBronze, 0.5);
      ctx.lineWidth = 1;
      ctx.strokeRect(x, y, bw, bh);

      // Exploded tier annotation on right (right-anchored on mobile to guarantee zero clipping)
      if (exp > 0.15 && label) {
        ctx.save();
        ctx.globalAlpha = Math.min(1, (exp - 0.15) / 0.6);
        const ly = y + bh * 0.5;
        ctx.font = isMob ? "600 10.5px 'Golos Text', sans-serif" : "600 11.5px 'Golos Text', sans-serif";
        ctx.fillStyle = state.curGlow > 0.45 ? "#F5F0E8" : "#1E2229";
        ctx.strokeStyle = rgbStr(state.curBronze, 0.78);
        ctx.lineWidth = 1;

        if (isMob) {
          const rightEdge = w - 10;
          const tw = ctx.measureText(label).width;
          const lineStart = x + bw + sideW + 4;
          const lineEnd = Math.max(lineStart + 4, rightEdge - tw - 6);
          ctx.beginPath();
          ctx.moveTo(lineStart, ly);
          ctx.lineTo(lineEnd, ly);
          ctx.stroke();
          ctx.textAlign = "right";
          ctx.fillText(label, rightEdge, ly + 3.5);
        } else {
          const lx = x + bw + sideW + 10;
          ctx.beginPath();
          ctx.moveTo(lx, ly);
          ctx.lineTo(lx + 18, ly);
          ctx.stroke();
          ctx.textAlign = "left";
          ctx.fillText(label, lx + 23, ly + 4);
        }
        ctx.restore();
      }
    };

    drawTierBlock(towerCx - towerW * 0.56, plinthY, towerW * 1.12, plinthH, true, false, 1, 1, "Паркинг");
    drawTierBlock(towerCx - towerW * 0.46, lobbyY, towerW * 0.92, lobbyH, false, true, 1, 4, "Лобби");
    // Cantilevered residences volume (asymmetric offset!)
    drawTierBlock(towerCx - towerW * 0.50, resY, towerW * 1.0, resH, false, true, resFloors, 5, "Резиденции");
    // Cantilevered penthouse crown shifted right
    drawTierBlock(towerCx - towerW * 0.40, pentY, towerW * 0.88, pentH, false, true, 2, 4, "Пентхаус");

    // 5. Selected Floor Highlight Contour + Elevation Callout
    let selY = resY;
    let selH = resFloorH;
    let selX = towerCx - towerW * 0.50;
    let selW = towerW * 1.0;

    if (state.curFloor >= 12.5) {
      const pIdx = Math.max(0, Math.min(1, state.curFloor - 13));
      selH = pentH * 0.5;
      selY = pentY + pentH - (pIdx + 1) * selH;
      selX = towerCx - towerW * 0.40;
      selW = towerW * 0.88;
    } else {
      const fIdx = Math.max(0, Math.min(resFloors - 1, state.curFloor - 2));
      selH = resFloorH;
      selY = resY + resH - (fIdx + 1) * resFloorH;
    }

    // Glowing bronze contour around active floor
    ctx.save();
    ctx.fillStyle = rgbStr(state.curBronze, 0.34);
    ctx.fillRect(selX - 4, selY, selW + 8, selH);
    ctx.strokeStyle = state.curGlow > 0.45 ? "#F6CC92" : "#765736";
    ctx.lineWidth = 2;
    ctx.strokeRect(selX - 4, selY, selW + 8, selH);

    // Left datum callout line + floor elevation pill (safe top-left elbow on mobile <460px)
    const elev = Math.round(8 + ((state.floor - 2) / 12) * 40);
    const midY = selY + selH * 0.5;
    if (isMob) {
      const tagW = 84;
      const tagH = 24;
      const tagX = 10;
      const tagY = 12;
      const anchorX = Math.min(tagX + 20, Math.max(18, selX - 18));

      ctx.strokeStyle = state.curGlow > 0.45 ? "#F6CC92" : "#765736";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(anchorX, tagY + tagH);
      ctx.lineTo(anchorX, midY);
      ctx.lineTo(selX - 5, midY);
      ctx.stroke();

      ctx.fillStyle = "rgba(22, 24, 30, 0.9)";
      ctx.strokeStyle = state.curGlow > 0.45 ? "rgba(246, 204, 146, 0.55)" : "rgba(118, 87, 54, 0.55)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(tagX, tagY, tagW, tagH, 6);
      ctx.fill();
      ctx.stroke();
      ctx.font = "600 11.5px 'Golos Text', sans-serif";
      ctx.fillStyle = "#F5F0E8";
      ctx.textAlign = "center";
      ctx.fillText(`${state.floor} эт / +${elev} м`, tagX + tagW * 0.5, tagY + 15.5);
    } else {
      const tagW = 80;
      const tagX = Math.max(12, selX - tagW - 26);
      ctx.strokeStyle = state.curGlow > 0.45 ? "#F6CC92" : "#765736";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(selX - 5, midY);
      ctx.lineTo(tagX + tagW + 2, midY);
      ctx.stroke();

      ctx.fillStyle = "rgba(22, 24, 30, 0.88)";
      ctx.beginPath();
      ctx.roundRect(tagX, midY - 13, tagW, 26, 6);
      ctx.fill();
      ctx.font = "600 12px 'Golos Text', sans-serif";
      ctx.fillStyle = "#F5F0E8";
      ctx.textAlign = "center";
      ctx.fillText(`${state.floor} эт / +${elev} м`, tagX + tagW * 0.5, midY + 4);
    }
    ctx.restore();
  }

  syncUi();
  let rafId = 0;
  let lastTs = performance.now();
  const loop = (ts) => {
    const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
    lastTs = ts;
    draw(dt);
    if (!reducedMotion) rafId = requestAnimationFrame(loop);
  };
  draw(0.016);
  if (!reducedMotion) rafId = requestAnimationFrame(loop);
  cleanups.push(() => {
    if (rafId) cancelAnimationFrame(rafId);
  });
}

// ============================================================================
// Bootstrapper for direct load + Astro View Transitions (ClientRouter)
// ============================================================================
function initAllCaseLabs() {
  runCleanups();
  const orb = document.querySelector("[data-orbita-lab]");
  const kv = document.querySelector("[data-kvarts-lab]");
  const atl = document.querySelector("[data-atlant-lab]");
  if (!orb && !kv && !atl) return;

  const cleanups = [];
  const reducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (orb) initOrbitaLab(orb, cleanups, reducedMotion);
  if (kv) initKvartsLab(kv, cleanups, reducedMotion);
  if (atl) initAtlantLab(atl, cleanups, reducedMotion);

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
