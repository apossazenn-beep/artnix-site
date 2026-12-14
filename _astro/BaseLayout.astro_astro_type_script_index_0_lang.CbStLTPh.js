const THEME_KEY = "artnix_v5_theme";
let activeCleanup = null;
let initializedBody = null;

function applyTheme(mode, aperture, optical) {
  document.documentElement.setAttribute("data-theme", mode);
  try { localStorage.setItem(THEME_KEY, mode); } catch {}
  document.querySelectorAll("[data-theme-toggle]").forEach((btn) => {
    btn.setAttribute("aria-label", mode === "dark" ? "Включить светлую тему" : "Включить тёмную тему");
    const sun = btn.querySelector("[data-icon-sun]");
    const moon = btn.querySelector("[data-icon-moon]");
    if (sun && moon) { sun.hidden = mode !== "dark"; moon.hidden = mode !== "light"; }
  });
  aperture?.setTheme(mode === "light");
  optical?.setTheme(mode === "light");
}

function initSmoothScroll(cleanups, reducedMotion, coarsePointer) {
  if (reducedMotion || coarsePointer) return null;
  let current = window.scrollY;
  let target = window.scrollY;
  let rafId = 0;
  let active = false;

  const maxScroll = () => Math.max(0, document.documentElement.scrollHeight - window.innerHeight);

  const isNestedScrollable = (el) => {
    let cur = el;
    while (cur && cur !== document.body && cur !== document.documentElement) {
      if (cur.tagName === "DIALOG" || cur.tagName === "TEXTAREA" || cur.tagName === "SELECT") return true;
      const st = getComputedStyle(cur);
      if ((st.overflowY === "auto" || st.overflowY === "scroll") && cur.scrollHeight > cur.clientHeight + 2) return true;
      cur = cur.parentElement;
    }
    return false;
  };

  const tick = () => {
    rafId = 0;
    const diff = target - current;
    if (Math.abs(diff) < 0.35) {
      current = target;
      window.scrollTo(0, Math.round(current));
      active = false;
      return;
    }
    current += diff * 0.115;
    window.scrollTo(0, current);
    rafId = requestAnimationFrame(tick);
  };

  const onWheel = (ev) => {
    if (ev.ctrlKey || ev.metaKey || ev.defaultPrevented) return;
    if (document.querySelector("dialog[open]")) return;
    if (isNestedScrollable(ev.target)) return;
    ev.preventDefault();
    let dy = ev.deltaY;
    if (ev.deltaMode === 1) dy *= 34;
    else if (ev.deltaMode === 2) dy *= window.innerHeight;
    if (!active) {
      current = window.scrollY;
      target = current;
      active = true;
    }
    target = Math.max(0, Math.min(maxScroll(), target + dy * 1.04));
    if (!rafId) rafId = requestAnimationFrame(tick);
  };

  const syncFromNative = () => {
    if (!active) {
      current = window.scrollY;
      target = current;
    }
  };

  const stop = () => {
    active = false;
    if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
    current = window.scrollY;
    target = current;
  };

  const scrollToY = (y) => {
    const dest = Math.max(0, Math.min(maxScroll(), y));
    current = window.scrollY;
    target = dest;
    active = true;
    if (!rafId) rafId = requestAnimationFrame(tick);
  };

  window.addEventListener("wheel", onWheel, { passive: false });
  window.addEventListener("scroll", syncFromNative, { passive: true });
  window.addEventListener("mousedown", stop, { passive: true });
  window.addEventListener("keydown", stop, { passive: true });
  window.addEventListener("resize", stop, { passive: true });
  cleanups.push(() => {
    stop();
    window.removeEventListener("wheel", onWheel);
    window.removeEventListener("scroll", syncFromNative);
    window.removeEventListener("mousedown", stop);
    window.removeEventListener("keydown", stop);
    window.removeEventListener("resize", stop);
  });
  return { scrollToY, stop };
}

function initScrollReveals(cleanups, reducedMotion) {
  const sel = ["[data-reveal-card]","[data-video-reveal]",".mobile-work-item",".svc-art-card",".case-grid-card",".principle-row",".rc-highlight-card",".rc-chapter-card",".rc-shot",".mobile-shot",".svc-summary-box",".svc-stage-card",".svc-fit-card",".contact-card",".contact-form-panel",".closing-inner"];
  const targets = Array.from(document.querySelectorAll(sel.join(",")));
  if (!targets.length) return;
  if (reducedMotion || typeof IntersectionObserver === "undefined") {
    targets.forEach((el) => { el.classList.remove("anx-reveal"); el.classList.add("is-in"); });
    return;
  }
  const vh = window.innerHeight || 800;
  const pending = [];
  targets.forEach((el) => {
    if (el.getBoundingClientRect().top <= vh * 0.94) { el.classList.remove("anx-reveal"); el.classList.add("is-in"); return; }
    el.classList.add("anx-reveal");
    pending.push(el);
  });
  if (!pending.length) return;
  const revealEl = (el, delay = 0) => {
    if (!el.classList.contains("anx-reveal") || el.classList.contains("is-in")) return;
    if (delay > 0) el.style.transitionDelay = `${delay}ms`;
    el.classList.add("is-in");
    const t = setTimeout(() => { el.style.transitionDelay = ""; }, 650 + delay);
    cleanups.push(() => clearTimeout(t));
  };
  const io = new IntersectionObserver((entries) => {
    let b = 0;
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      revealEl(e.target, Math.min(b * 45, 180));
      b += 1;
      io.unobserve(e.target);
    });
  }, { threshold: 0.06, rootMargin: "0px 0px -24px 0px" });
  pending.forEach((el) => io.observe(el));
  cleanups.push(() => io.disconnect());
  const sweep = () => {
    const lim = (window.innerHeight || 800) * 1.02;
    for (let i = pending.length - 1; i >= 0; i -= 1) {
      const el = pending[i];
      if (el.classList.contains("is-in")) { pending.splice(i, 1); continue; }
      if (el.getBoundingClientRect().top <= lim) { revealEl(el, 0); io.unobserve(el); pending.splice(i, 1); }
    }
  };
  window.addEventListener("scroll", sweep, { passive: true });
  cleanups.push(() => window.removeEventListener("scroll", sweep));
  const fs = setTimeout(() => {
    pending.forEach((el) => { if (el.getBoundingClientRect().top <= (window.innerHeight || 800) * 1.35) { revealEl(el, 0); io.unobserve(el); } });
  }, 1600);
  cleanups.push(() => clearTimeout(fs));
}

function initPage() {
  if (initializedBody === document.body && activeCleanup) return;
  if (activeCleanup) { activeCleanup(); activeCleanup = null; }
  initializedBody = document.body;
  const cleanups = [];
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const coarsePointer = window.matchMedia("(pointer: coarse)").matches;
  const isDesktop = window.innerWidth > 900 && !coarsePointer;
  const saveData = Boolean(navigator.connection && navigator.connection.saveData);
  const allowWebGL = !reducedMotion && !saveData;
  let aperture = null, optical = null;

  const smoothScroller = initSmoothScroll(cleanups, reducedMotion, coarsePointer);

  const apertureWrap = document.getElementById("obsidian-aperture-wrap");
  if (apertureWrap && allowWebGL) {
    import("./obsidian-aperture.t8PlQZTd.js").then(({ mountObsidianAperture }) => {
      if (!document.body.contains(apertureWrap)) return;
      aperture = mountObsidianAperture(apertureWrap);
      if (!aperture) return;
      aperture.setTheme(document.documentElement.getAttribute("data-theme") === "light");
      cleanups.push(() => aperture?.destroy());
      const hero = document.getElementById("scene-hero");
      if (hero) {
        const onH = () => { const r = hero.getBoundingClientRect(); aperture?.setScroll(Math.max(0, Math.min(1, -r.top / Math.max(1, r.height)))); };
        onH(); window.addEventListener("scroll", onH, { passive: true });
        cleanups.push(() => window.removeEventListener("scroll", onH));
      }
    }).catch(() => {});
  }

  const opticalTrack = document.querySelector("[data-optical-track]");
  const opticalWrap = document.getElementById("optical-flow-wrap");
  if (opticalTrack) {
    const stages = Array.from(opticalTrack.querySelectorAll("[data-optical-stage]"));
    const dots = Array.from(opticalTrack.querySelectorAll("[data-optical-dot]"));
    const syncOptical = () => {
      const r = opticalTrack.getBoundingClientRect();
      const span = Math.max(1, r.height - window.innerHeight);
      const pVal = Math.max(0, Math.min(1, -r.top / span));
      optical?.setProgress(pVal);
      const idx = pVal < 0.34 ? 0 : pVal < 0.68 ? 1 : 2;
      stages.forEach((el, i) => el.classList.toggle("is-active", i === idx));
      dots.forEach((el, i) => el.classList.toggle("is-active", i === idx));
    };
    if (opticalWrap && allowWebGL) {
      import("./optical-flow.BoVmTlvR.js").then(({ mountOpticalFlow }) => {
        if (!document.body.contains(opticalWrap)) return;
        optical = mountOpticalFlow(opticalWrap);
        if (!optical) return;
        optical.setTheme(document.documentElement.getAttribute("data-theme") === "light");
        cleanups.push(() => optical?.destroy());
        syncOptical();
      }).catch(() => {});
    }
    syncOptical();
    window.addEventListener("scroll", syncOptical, { passive: true });
    window.addEventListener("resize", syncOptical, { passive: true });
    cleanups.push(() => { window.removeEventListener("scroll", syncOptical); window.removeEventListener("resize", syncOptical); });
  }

  let theme = "dark";
  try { const sv = localStorage.getItem(THEME_KEY); if (sv === "light" || sv === "dark") theme = sv; } catch {}
  applyTheme(theme, aperture, optical);
  document.querySelectorAll("[data-theme-toggle]").forEach((btn) => {
    const onT = () => { const cur = document.documentElement.getAttribute("data-theme") === "light" ? "light" : "dark"; applyTheme(cur === "dark" ? "light" : "dark", aperture, optical); };
    btn.addEventListener("click", onT); cleanups.push(() => btn.removeEventListener("click", onT));
  });

  const header = document.querySelector(".v5-header");
  if (header) {
    const lights = Array.from(document.querySelectorAll('[data-surface="light"]'));
    const syncH = () => {
      header.classList.toggle("is-scrolled", window.scrollY > 36);
      const onL = lights.some((el) => { const r = el.getBoundingClientRect(); return r.top <= 68 && r.bottom > 68; });
      if (onL) header.setAttribute("data-tone", "light"); else header.removeAttribute("data-tone");
    };
    syncH(); window.addEventListener("scroll", syncH, { passive: true });
    cleanups.push(() => window.removeEventListener("scroll", syncH));
  }

  const emblem = document.querySelector("[data-hero-emblem]");
  if (emblem && !reducedMotion) {
    if (isDesktop) {
      let tf = 0, tx = 0, ty = 0;
      const app = () => { tf = 0; emblem.style.transform = `rotateY(${(tx * 10).toFixed(2)}deg) rotateX(${(-ty * 7).toFixed(2)}deg)`; };
      const onM = (ev) => { tx = (ev.clientX / Math.max(1, window.innerWidth) - 0.5) * 2; ty = (ev.clientY / Math.max(1, window.innerHeight) - 0.5) * 2; if (!tf) tf = requestAnimationFrame(app); };
      window.addEventListener("pointermove", onM, { passive: true });
      cleanups.push(() => { window.removeEventListener("pointermove", onM); if (tf) cancelAnimationFrame(tf); });
    } else {
      const hero = document.getElementById("scene-hero");
      const onMobScroll = () => {
        const p = Math.max(0, Math.min(1, window.scrollY / Math.max(260, hero?.offsetHeight || 540)));
        emblem.style.transform = `translate3d(0, ${(p * -18).toFixed(1)}px, 0) rotateY(${(p * 18).toFixed(1)}deg) scale(${(1 - p * 0.06).toFixed(3)})`;
      };
      onMobScroll();
      window.addEventListener("scroll", onMobScroll, { passive: true });
      cleanups.push(() => window.removeEventListener("scroll", onMobScroll));
    }
  }

  document.querySelectorAll("[data-hero-index]").forEach((link, idx) => {
    const onE = () => aperture?.setDisciplineTint(0.35 + idx * 0.22);
    const onL = () => aperture?.setDisciplineTint(0);
    link.addEventListener("pointerenter", onE); link.addEventListener("pointerleave", onL);
    cleanups.push(() => { link.removeEventListener("pointerenter", onE); link.removeEventListener("pointerleave", onL); });
  });

  const stageTrack = document.querySelector("[data-stage-track]");
  if (stageTrack) {
    const vp = stageTrack.querySelector(".stage3d-viewport");
    const deck = stageTrack.querySelector("[data-stage-deck]");
    const cards = Array.from(stageTrack.querySelectorAll("[data-stage-card]"));
    const copies = Array.from(stageTrack.querySelectorAll("[data-stage-copy]"));
    const nums = Array.from(stageTrack.querySelectorAll("[data-stage-num]"));
    const hit = stageTrack.querySelector("[data-stage-hit]");
    const prev = stageTrack.querySelector("[data-stage-prev]");
    const next = stageTrack.querySelector("[data-stage-next]");
    const cnt = stageTrack.querySelector("[data-stage-counter]");
    const prog = stageTrack.querySelector("[data-stage-progress]");
    const total = cards.length;
    let active = -1, curPos = 0, tgtPos = 0, rafId = 0, isDragging = false;
    const isMobMode = () => window.innerWidth <= 900;

    const setActive = (idx) => {
      if (idx === active) return;
      active = idx;
      const card = cards[idx]; if (!card) return;
      if (card.dataset.aura && vp) vp.style.setProperty("--stage-aura", card.dataset.aura);
      if (cnt) cnt.textContent = `${idx + 1} / ${total}`;
      if (hit) { hit.href = card.dataset.caseUrl || "/cases/"; hit.setAttribute("aria-label", `Открыть кейс ${card.dataset.name || ""}`); }
      copies.forEach((el, i) => el.classList.toggle("is-active", i === idx));
      nums.forEach((el, i) => el.classList.toggle("is-active", i === idx));
      if (prev) prev.disabled = idx <= 0;
      if (next) next.disabled = idx >= total - 1;
      cards.forEach((el, i) => {
        el.classList.toggle("is-center", i === idx);
        el.setAttribute("aria-hidden", i === idx ? "false" : "true");
        const v = el.querySelector("video");
        if (v) { if (i === idx && !reducedMotion) v.play().catch(() => {}); else v.pause(); }
      });
    };

    const render = (pos) => {
      const cl = Math.max(0, Math.min(total - 1, pos));
      const mob = isMobMode();
      if (prog) prog.style.width = `${Math.max(8, total > 1 ? (cl / (total - 1)) * 100 : 100)}%`;
      cards.forEach((card, i) => {
        const d = i - cl, a = Math.abs(d);
        const tx = d * (mob ? 86 : 78);
        const tz = -Math.min(a, 2.3) * (mob ? 190 : 260);
        const ry = Math.max(-38, Math.min(38, -d * (mob ? 26 : 30)));
        const sc = Math.max(mob ? 0.68 : 0.58, 1 - Math.min(a, 1.8) * (mob ? 0.16 : 0.22));
        const op = a > (mob ? 1.8 : 2.1) ? 0 : Math.max(0, 1 - Math.max(0, a - 0.1) * (mob ? 0.58 : 0.52));
        card.style.transform = `translate3d(${tx.toFixed(2)}%, 0, ${tz.toFixed(1)}px) rotateY(${ry.toFixed(2)}deg) scale(${sc.toFixed(4)})`;
        card.style.opacity = op.toFixed(3);
        card.style.zIndex = String(Math.max(1, Math.round(25 - a * 7)));
      });
      setActive(Math.round(cl));
    };

    const getProg = () => { const r = stageTrack.getBoundingClientRect(); const sp = Math.max(1, r.height - window.innerHeight); return Math.max(0, Math.min(sp, -r.top)) / sp; };
    const step = () => {
      rafId = 0;
      if (!isMobMode() && !isDragging) tgtPos = getProg() * (total - 1);
      const df = tgtPos - curPos;
      if (Math.abs(df) > 0.002) {
        curPos += df * (isMobMode() ? 0.22 : 0.26);
        render(curPos);
        rafId = requestAnimationFrame(step);
      } else {
        curPos = tgtPos;
        render(curPos);
      }
    };
    const kick = () => { if (!rafId) rafId = requestAnimationFrame(step); };
    const goTo = (idx) => {
      const cl = Math.max(0, Math.min(total - 1, idx));
      if (isMobMode()) {
        tgtPos = cl;
        setActive(cl);
        kick();
        return;
      }
      const r = stageTrack.getBoundingClientRect(), top = window.scrollY + r.top, sp = Math.max(1, r.height - window.innerHeight);
      const dest = top + sp * (total > 1 ? cl / (total - 1) : 0);
      if (smoothScroller && !reducedMotion) smoothScroller.scrollToY(dest);
      else window.scrollTo({ top: dest, behavior: reducedMotion ? "auto" : "smooth" });
      tgtPos = cl; setActive(cl); kick();
    };

    if (deck) {
      let sx = 0, sy = 0, startPos = 0, lockAxis = "";
      const onTS = (ev) => {
        if (!isMobMode() || ev.touches.length !== 1) return;
        sx = ev.touches[0].clientX; sy = ev.touches[0].clientY;
        startPos = curPos; lockAxis = ""; isDragging = true;
      };
      const onTM = (ev) => {
        if (!isDragging || !isMobMode() || ev.touches.length !== 1) return;
        const dx = ev.touches[0].clientX - sx, dy = ev.touches[0].clientY - sy;
        if (!lockAxis) {
          if (Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy)) lockAxis = "x";
          else if (Math.abs(dy) > 8) { lockAxis = "y"; isDragging = false; return; }
          else return;
        }
        if (lockAxis === "x") {
          ev.preventDefault();
          const w = Math.max(240, window.innerWidth * 0.72);
          tgtPos = Math.max(-0.25, Math.min(total - 0.75, startPos - dx / w));
          curPos = tgtPos;
          render(curPos);
        }
      };
      const onTE = () => {
        if (!isDragging) return;
        isDragging = false;
        if (lockAxis === "x") {
          const delta = curPos - startPos;
          let dest = Math.round(curPos);
          if (delta > 0.14) dest = Math.min(total - 1, Math.ceil(startPos + 0.01));
          else if (delta < -0.14) dest = Math.max(0, Math.floor(startPos - 0.01));
          tgtPos = Math.max(0, Math.min(total - 1, dest));
          kick();
        }
      };
      deck.addEventListener("touchstart", onTS, { passive: true });
      deck.addEventListener("touchmove", onTM, { passive: false });
      deck.addEventListener("touchend", onTE, { passive: true });
      deck.addEventListener("touchcancel", onTE, { passive: true });
      cleanups.push(() => {
        deck.removeEventListener("touchstart", onTS);
        deck.removeEventListener("touchmove", onTM);
        deck.removeEventListener("touchend", onTE);
        deck.removeEventListener("touchcancel", onTE);
      });
    }

    const onScrollStage = () => { if (!isMobMode()) kick(); };
    const onResizeStage = () => render(curPos);
    window.addEventListener("scroll", onScrollStage, { passive: true });
    window.addEventListener("resize", onResizeStage, { passive: true });
    cleanups.push(() => { window.removeEventListener("scroll", onScrollStage); window.removeEventListener("resize", onResizeStage); if (rafId) cancelAnimationFrame(rafId); });
    nums.forEach((b, i) => { const fn = () => goTo(i); b.addEventListener("click", fn); cleanups.push(() => b.removeEventListener("click", fn)); });
    if (prev) { const fn = () => goTo(Math.max(0, active - 1)); prev.addEventListener("click", fn); cleanups.push(() => prev.removeEventListener("click", fn)); }
    if (next) { const fn = () => goTo(Math.min(total - 1, active + 1)); next.addEventListener("click", fn); cleanups.push(() => next.removeEventListener("click", fn)); }
    if (hit) { const en = () => vp?.classList.add("is-hovering-center"), lv = () => vp?.classList.remove("is-hovering-center"); hit.addEventListener("pointerenter", en); hit.addEventListener("pointerleave", lv); cleanups.push(() => { hit.removeEventListener("pointerenter", en); hit.removeEventListener("pointerleave", lv); }); }
    curPos = tgtPos = isMobMode() ? 0 : getProg() * (total - 1);
    render(curPos);
  }

  initScrollReveals(cleanups, reducedMotion);

  const autoVids = Array.from(document.querySelectorAll("video[data-auto-video]"));
  if (autoVids.length && typeof IntersectionObserver !== "undefined") {
    const vo = new IntersectionObserver((es) => { es.forEach((e) => { if (e.isIntersecting && !reducedMotion) e.target.play().catch(() => {}); else e.target.pause(); }); }, { threshold: 0.15 });
    autoVids.forEach((v) => vo.observe(v)); cleanups.push(() => vo.disconnect());
  }

  const lab = document.querySelector("[data-v5-photometry]");
  if (lab) {
    const kIn = lab.querySelector("[data-lab-kelvin]"), aIn = lab.querySelector("[data-lab-angle]");
    const kV = lab.querySelector("[data-lab-k-val]"), aV = lab.querySelector("[data-lab-a-val]");
    const lxEl = lab.querySelector("[data-lab-lx]"), dEl = lab.querySelector("[data-lab-diam]");
    const mEl = lab.querySelector("[data-lab-mood]"), bEl = lab.querySelector("[data-lab-badge]");
    const imgEl = lab.querySelector("[data-lab-img]"), amb = lab.querySelector("[data-lab-ambient]");
    const wall = lab.querySelector("[data-lab-wallglow]"), flr = lab.querySelector("[data-lab-floorpool]");
    const poly = lab.querySelector("[data-lab-poly]"), src = lab.querySelector("[data-lab-source]");
    const s1 = lab.querySelector("[data-lab-stop-1]"), s2 = lab.querySelector("[data-lab-stop-2]");
    const presets = Array.from(lab.querySelectorAll("[data-lab-preset-k]"));
    const kCol = (k) => {
      const t = Math.max(0, Math.min(1, (k - 2200) / 3400));
      const st = [[0,255,148,42],[0.28,255,206,134],[0.62,245,248,255],[1,136,194,255]];
      let r = 255, g = 206, b = 134;
      for (let i = 0; i < st.length - 1; i += 1) {
        const [p0,r0,g0,b0] = st[i], [p1,r1,g1,b1] = st[i+1];
        if (t >= p0 && t <= p1) { const u = (t - p0) / Math.max(0.001, p1 - p0); r = Math.round(r0 + (r1 - r0) * u); g = Math.round(g0 + (g1 - g0) * u); b = Math.round(b0 + (b1 - b0) * u); break; }
      }
      const hex = `#${[r,g,b].map((v) => v.toString(16).padStart(2, "0")).join("")}`;
      const mood = k <= 2500 ? "Янтарный вечерний" : k <= 3400 ? "Тёплый жилой" : k <= 4600 ? "Музейный нейтральный" : "Холодный студийный";
      return { r, g, b, hex, rgb: `${r}, ${g}, ${b}`, mood, t };
    };
    const upd = () => {
      const k = Number(kIn?.value || 3000), ang = Number(aIn?.value || 34), col = kCol(k);
      lab.style.setProperty("--lab-color", col.hex);
      const diam = 2 * 3.2 * Math.tan((ang * Math.PI / 180) / 2), area = Math.PI * (diam / 2) ** 2;
      const lx = Math.round(1680 / Math.max(0.45, area)), sp = (ang - 15) / 45, hw = 68 + sp * 235;
      if (imgEl) { const w = Math.max(0, 1 - col.t * 1.55), c2 = Math.max(0, (col.t - 0.55) / 0.45); imgEl.style.filter = `brightness(${(0.72 + sp * 0.24).toFixed(2)}) contrast(1.06) sepia(${(w * 0.42).toFixed(2)}) saturate(${(1.05 + w * 0.65 + c2 * 0.35).toFixed(2)}) hue-rotate(${(c2 * -18).toFixed(1)}deg)`; }
      if (amb) { const op = (0.38 + sp * 0.3).toFixed(2); amb.style.background = `radial-gradient(ellipse ${Math.round(52 + sp * 46)}% ${Math.round(68 + sp * 32)}% at 50% 34%, rgba(${col.rgb}, ${op}) 0%, rgba(${col.rgb}, ${(Number(op) * 0.42).toFixed(2)}) 58%, rgba(${col.rgb}, 0.08) 100%)`; }
      if (wall) wall.style.background = `radial-gradient(ellipse ${Math.round(22 + sp * 44)}% ${Math.round(38 + sp * 36)}% at 50% 48%, rgba(${col.rgb}, 0.66) 0%, rgba(${col.rgb}, 0.24) 48%, transparent 78%)`;
      if (flr) flr.style.background = `radial-gradient(ellipse ${Math.round(24 + sp * 42)}% 24% at 50% 90%, rgba(${col.rgb}, 0.72) 0%, rgba(${col.rgb}, 0.2) 55%, transparent 82%)`;
      poly?.setAttribute("points", `308,10 332,10 ${Math.round(320 + hw)},360 ${Math.round(320 - hw)},360`);
      src?.setAttribute("fill", col.hex); s1?.setAttribute("stop-color", col.hex); s2?.setAttribute("stop-color", col.hex);
      if (kV) kV.textContent = `${k}K`; if (aV) aV.textContent = `${ang}°`;
      if (lxEl) lxEl.textContent = `${lx.toString().replace(/\B(?=(\d{3})+(?!\d))/g, " ")} лк`;
      if (dEl) dEl.textContent = `${diam.toFixed(2)} м`; if (mEl) mEl.textContent = col.mood; if (bEl) bEl.textContent = `${k}K / ${ang}° / CRI 98+`;
      presets.forEach((b) => b.classList.toggle("is-active", Math.abs(Number(b.dataset.labPresetK || 0) - k) <= 200));
    };
    presets.forEach((b) => { const fn = () => { if (kIn && b.dataset.labPresetK) kIn.value = b.dataset.labPresetK; if (aIn && b.dataset.labPresetA) aIn.value = b.dataset.labPresetA; upd(); }; b.addEventListener("click", fn); cleanups.push(() => b.removeEventListener("click", fn)); });
    kIn?.addEventListener("input", upd); aIn?.addEventListener("input", upd); upd();
    cleanups.push(() => { kIn?.removeEventListener("input", upd); aIn?.removeEventListener("input", upd); });
  }

  const fg = document.querySelector("[data-cases-filter]");
  if (fg) {
    const pills = Array.from(fg.querySelectorAll("[data-filter]"));
    const cards = Array.from(document.querySelectorAll("[data-case-card]"));
    pills.forEach((pill) => {
      const onF = () => {
        const cat = pill.dataset.filter || "all";
        pills.forEach((x) => { const on = x === pill; x.classList.toggle("is-active", on); x.setAttribute("aria-pressed", on ? "true" : "false"); });
        cards.forEach((card) => {
          const ok = cat === "all" || card.dataset.cat === cat;
          card.hidden = !ok;
          if (ok) { card.classList.remove("anx-reveal"); card.classList.add("is-in"); if (!reducedMotion) { card.classList.remove("is-filter-enter"); void card.offsetWidth; card.classList.add("is-filter-enter"); } }
        });
      };
      pill.addEventListener("click", onF); cleanups.push(() => pill.removeEventListener("click", onF));
    });
  }

  const lb = document.getElementById("artnix-lightbox");
  if (lb) {
    const lImg = lb.querySelector("[data-lightbox-img]"), lCap = lb.querySelector("[data-lightbox-caption]"), lCls = lb.querySelector("[data-close-lightbox]");
    const closeLb = () => { if (lb.open) lb.close(); };
    document.querySelectorAll(".mobile-shot img, .rc-shot img").forEach((img) => {
      const onZ = () => { if (!lImg) return; lImg.src = img.currentSrc || img.src; lImg.alt = img.alt || ""; const cap = img.closest("figure")?.querySelector("figcaption")?.textContent?.trim() || img.alt || ""; if (lCap) { lCap.textContent = cap; lCap.hidden = !cap; } lb.showModal(); };
      img.addEventListener("click", onZ); cleanups.push(() => img.removeEventListener("click", onZ));
    });
    const onBg = (ev) => { if (ev.target === lb) closeLb(); };
    lCls?.addEventListener("click", closeLb); lb.addEventListener("click", onBg);
    cleanups.push(() => { lCls?.removeEventListener("click", closeLb); lb.removeEventListener("click", onBg); });
  }

  const brief = document.getElementById("brief-drawer"), mob = document.getElementById("mobile-menu-dialog");
  const selChip = (g, val) => {
    if (!brief || !val) return;
    const grp = brief.querySelector(`[data-chip-group="${g}"]`), hid = brief.querySelector(`input[name="${g}"]`);
    grp?.querySelectorAll(".brief-chip").forEach((ch) => { const ok = (ch.dataset.value || "").toLowerCase() === val.toLowerCase(); ch.setAttribute("aria-pressed", ok ? "true" : "false"); if (ok && hid) hid.value = ch.dataset.value || val; });
  };
  const openBrief = (svc = "") => { if (!brief) return; if (mob?.open) mob.close(); if (svc) selChip("service", svc); if (!brief.open) brief.showModal(); };
  const closeAll = () => { if (brief?.open) brief.close(); if (mob?.open) mob.close(); };
  document.querySelectorAll("[data-open-brief]").forEach((b) => { const fn = () => openBrief(b.dataset.briefService || ""); b.addEventListener("click", fn); cleanups.push(() => b.removeEventListener("click", fn)); });
  document.querySelectorAll("[data-close-brief]").forEach((b) => { b.addEventListener("click", closeAll); cleanups.push(() => b.removeEventListener("click", closeAll)); });
  if (brief) {
    brief.querySelectorAll("[data-chip-group]").forEach((grp) => {
      const nm = grp.dataset.chipGroup || "", hid = brief.querySelector(`input[name="${nm}"]`);
      grp.querySelectorAll(".brief-chip").forEach((ch) => { const fn = () => { grp.querySelectorAll(".brief-chip").forEach((x) => x.setAttribute("aria-pressed", x === ch ? "true" : "false")); if (hid) hid.value = ch.dataset.value || ch.textContent?.trim() || ""; }; ch.addEventListener("click", fn); cleanups.push(() => ch.removeEventListener("click", fn)); });
    });
    const onBg = (ev) => { if (ev.target === brief) closeAll(); }; brief.addEventListener("click", onBg); cleanups.push(() => brief.removeEventListener("click", onBg));
  }
  document.querySelectorAll("[data-open-mobile-menu]").forEach((b) => { const fn = () => { if (mob && !mob.open) mob.showModal(); }; b.addEventListener("click", fn); cleanups.push(() => b.removeEventListener("click", fn)); });
  document.querySelectorAll("[data-close-mobile-menu]").forEach((b) => { b.addEventListener("click", closeAll); cleanups.push(() => b.removeEventListener("click", closeAll)); });
  if (mob) {
    mob.querySelectorAll("a").forEach((a) => { a.addEventListener("click", closeAll); cleanups.push(() => a.removeEventListener("click", closeAll)); });
    const onBg = (ev) => { if (ev.target === mob) closeAll(); }; mob.addEventListener("click", onBg); cleanups.push(() => mob.removeEventListener("click", onBg));
  }

  document.querySelectorAll("[data-brief-form]").forEach((form) => {
    const holder = form.closest("[data-telegram-url]");
    if (holder && holder !== brief) {
      holder.querySelectorAll("[data-chip-group]").forEach((grp) => {
        const nm = grp.dataset.chipGroup || "", hid = form.querySelector(`input[name="${nm}"]`);
        grp.querySelectorAll(".brief-chip").forEach((ch) => { const fn = () => { grp.querySelectorAll(".brief-chip").forEach((x) => x.setAttribute("aria-pressed", x === ch ? "true" : "false")); if (hid) hid.value = ch.dataset.value || ch.textContent?.trim() || ""; }; ch.addEventListener("click", fn); cleanups.push(() => ch.removeEventListener("click", fn)); });
      });
    }
    const st = form.querySelector("[data-brief-status]"), tg = holder?.dataset.telegramUrl || "https://t.me/artnixmgr";
    const onSub = (ev) => {
      ev.preventDefault();
      const nEl = form.querySelector('[name="name"]'), tEl = form.querySelector('[name="task"]'), cEl = form.querySelector('[name="consent"]');
      const svc = form.querySelector('input[name="service"]')?.value || "";
      const miss = [];
      [nEl, tEl].forEach((f) => { if (!f) return; const em = !f.value.trim(); f.setAttribute("aria-invalid", em ? "true" : "false"); if (em) miss.push(f.dataset.label || f.name); });
      if (cEl && !cEl.checked) miss.push("согласие на обработку персональных данных");
      if (miss.length) { if (st) { st.hidden = false; st.className = "brief-status brief-status--err"; st.textContent = `Заполните поля: ${miss.join(", ")}.`; } return; }
      const msg = ["Здравствуйте! Заявка с сайта ARTNIX.", `Направление: ${svc}`, `Имя / компания: ${nEl?.value.trim() || ""}`, `Задача: ${tEl?.value.trim() || ""}`].join("\n");
      const url = `${tg}?text=${encodeURIComponent(msg)}`;
      window.open(url, "_blank", "noopener,noreferrer");
      if (st) {
        st.hidden = false; st.className = "brief-status"; st.textContent = "";
        st.appendChild(document.createTextNode("Открываем Telegram... Если окно не открылось, "));
        const a = document.createElement("a"); a.href = url; a.target = "_blank"; a.rel = "noopener noreferrer"; a.style.textDecoration = "underline"; a.style.fontWeight = "600"; a.textContent = "нажмите здесь";
        st.appendChild(a); st.appendChild(document.createTextNode("."));
      }
    };
    form.addEventListener("submit", onSub); cleanups.push(() => form.removeEventListener("submit", onSub));
  });

  document.querySelectorAll('a[href^="#"], a[href^="/#"]').forEach((link) => {
    const onA = (ev) => {
      const h = link.getAttribute("href") || "";
      if (h.startsWith("/#") && window.location.pathname !== "/") return;
      const hash = h.startsWith("/#") ? h.slice(1) : h;
      if (!hash || hash === "#") return;
      const tgt = document.querySelector(hash);
      if (tgt) {
        ev.preventDefault();
        if (smoothScroller && !reducedMotion) smoothScroller.scrollToY(window.scrollY + tgt.getBoundingClientRect().top);
        else tgt.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth" });
      }
    };
    link.addEventListener("click", onA); cleanups.push(() => link.removeEventListener("click", onA));
  });

  activeCleanup = () => { cleanups.forEach((fn) => { try { fn(); } catch {} }); };
}

document.addEventListener("astro:before-swap", () => { if (activeCleanup) { activeCleanup(); activeCleanup = null; } initializedBody = null; });
document.addEventListener("astro:page-load", initPage);
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", initPage, { once: true });
else initPage();
