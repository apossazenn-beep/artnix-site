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


// === ARTNIX V6 HERO MORPH + DECK INSPECTOR ===
function initHeroMorph(cleanups, reducedMotion) {
  const host = document.querySelector("[data-hero-morph]");
  if (!host) return;
  const layers = Array.from(host.querySelectorAll("[data-morph-layer]"));
  const tabs = Array.from(host.querySelectorAll("[data-morph-tab]"));
  if (!layers.length) return;
  let cur = 0, autoTimer = 0;

  const setMode = (idx) => {
    cur = ((idx % layers.length) + layers.length) % layers.length;
    host.dataset.heroMorph = String(cur);
    layers.forEach((el, i) => el.classList.toggle("is-active", i === cur));
    tabs.forEach((b, i) => {
      const on = i === cur;
      b.classList.toggle("is-active", on);
      b.setAttribute("aria-selected", on ? "true" : "false");
    });
  };

  const scheduleNext = () => {
    if (autoTimer) { clearTimeout(autoTimer); autoTimer = 0; }
    if (reducedMotion) return;
    autoTimer = setTimeout(() => {
      if (!document.hidden) setMode(cur + 1);
      scheduleNext();
    }, 4000);
  };
  cleanups.push(() => { if (autoTimer) clearTimeout(autoTimer); });

  const holdThenResume = (idx) => {
    setMode(idx);
    scheduleNext();
  };

  tabs.forEach((btn, i) => {
    const fn = (ev) => { ev.stopPropagation(); holdThenResume(i); };
    btn.addEventListener("click", fn);
    cleanups.push(() => btn.removeEventListener("click", fn));
  });

  const onClickStage = () => { holdThenResume(cur + 1); };
  host.addEventListener("click", onClickStage);
  cleanups.push(() => host.removeEventListener("click", onClickStage));

  // 1-to-1 sync with Home Hero disciplines:
  // 1. Сайты (0), 2. Магазины (1), 3. Брендинг и презентации (2, auto-cycles to КП=3), 4. Подряд для агентств (4)
  const mapIdx = [0, 1, 2, 4];
  document.querySelectorAll("[data-hero-index]").forEach((link, idx) => {
    const onE = () => {
      if (autoTimer) { clearTimeout(autoTimer); autoTimer = 0; }
      setMode(mapIdx[idx] ?? 0);
    };
    const onL = () => { scheduleNext(); };
    link.addEventListener("pointerenter", onE);
    link.addEventListener("pointerleave", onL);
    cleanups.push(() => { link.removeEventListener("pointerenter", onE); link.removeEventListener("pointerleave", onL); });
  });

  setMode(0);
  scheduleNext();
}

function initDeckInspector(cleanups) {
  const wraps = Array.from(document.querySelectorAll("[data-deck-inspector]"));
  if (!wraps.length) return;
  const lb = document.getElementById("artnix-lightbox");
  const lImg = lb?.querySelector("[data-lightbox-img]");
  const lCap = lb?.querySelector("[data-lightbox-caption]");

  wraps.forEach((wrap) => {
    const dataEl = wrap.querySelector("[data-deck-json]");
    if (!dataEl) return;
    let slides = [];
    try { slides = JSON.parse(dataEl.textContent || "[]"); } catch { return; }
    if (!slides.length) return;

    const frame = wrap.querySelector("[data-di-frame]");
    const img = wrap.querySelector("[data-di-img]");
    const overlay = wrap.querySelector("[data-di-overlay]");
    const svg = wrap.querySelector("[data-di-svg]");
    const counter = wrap.querySelector("[data-di-counter]");
    const titleEl = wrap.querySelector("[data-di-title]");
    const goalEl = wrap.querySelector("[data-di-goal]");
    const pointsBox = wrap.querySelector("[data-di-points]");
    const dotsBox = wrap.querySelector("[data-di-dots]");
    const thumbsBox = wrap.querySelector("[data-di-thumbs]");
    const prevBtn = wrap.querySelector("[data-di-prev]");
    const nextBtn = wrap.querySelector("[data-di-next]");
    const toggleBtn = wrap.querySelector("[data-di-toggle-pins]");

    let cur = 0, activePin = 0;

    const buildDotsAndThumbs = () => {
      if (dotsBox) {
        dotsBox.innerHTML = "";
        slides.forEach((_, i) => {
          const b = document.createElement("button");
          b.type = "button";
          b.className = "di-dot";
          b.textContent = String(i + 1);
          b.setAttribute("aria-label", `Слайд ${i + 1}`);
          b.addEventListener("click", () => renderSlide(i));
          dotsBox.appendChild(b);
        });
      }
      if (thumbsBox) {
        thumbsBox.innerHTML = "";
        slides.forEach((sl, i) => {
          const b = document.createElement("button");
          b.type = "button";
          b.className = "di-thumb";
          b.setAttribute("aria-label", `Открыть слайд ${i + 1}: ${sl.title}`);
          const im = document.createElement("img");
          im.src = sl.src;
          im.alt = sl.title;
          im.loading = "lazy";
          b.appendChild(im);
          b.addEventListener("click", () => renderSlide(i));
          thumbsBox.appendChild(b);
        });
      }
    };

    const setActivePin = (pIdx) => {
      activePin = pIdx;
      overlay?.querySelectorAll(".di-pin").forEach((el, i) => el.classList.toggle("is-active", i === pIdx));
      svg?.querySelectorAll(".di-arrow-path").forEach((el, i) => el.classList.toggle("is-active", i === pIdx));
      pointsBox?.querySelectorAll(".di-point").forEach((el, i) => el.classList.toggle("is-active", i === pIdx));
    };

    const renderSlide = (idx) => {
      cur = Math.max(0, Math.min(slides.length - 1, idx));
      const sl = slides[cur];
      activePin = 0;

      if (img) {
        img.classList.add("is-switching");
        setTimeout(() => {
          img.src = sl.src;
          img.alt = sl.title;
          img.classList.remove("is-switching");
        }, 90);
      }
      if (counter) counter.textContent = `${sl.unit || "Слайд"} ${cur + 1} из ${slides.length}`;
      if (titleEl) titleEl.textContent = sl.title;
      if (goalEl) goalEl.textContent = sl.goal;
      if (prevBtn) prevBtn.disabled = cur <= 0;
      if (nextBtn) nextBtn.disabled = cur >= slides.length - 1;

      dotsBox?.querySelectorAll(".di-dot").forEach((b, i) => b.classList.toggle("is-active", i === cur));
      thumbsBox?.querySelectorAll(".di-thumb").forEach((b, i) => b.classList.toggle("is-active", i === cur));

      // Render minimalist SVG leader arrows + numbered pins
      if (overlay && svg) {
        overlay.querySelectorAll(".di-pin").forEach((n) => n.remove());
        svg.innerHTML = `<defs><marker id="diHead-${cur}" markerWidth="4.5" markerHeight="4.5" refX="3.6" refY="2.2" orient="auto"><path d="M0,0.4 L4,2.2 L0,4 Z" fill="var(--case-accent, #2A5BFF)"/></marker></defs>`;
        (sl.pins || []).forEach((pin, i) => {
          const sx = pin.x, sy = pin.y;
          const tx = pin.tx ?? sx, ty = pin.ty ?? sy;
          if (Math.hypot(tx - sx, ty - sy) > 1.5) {
            const mx = (sx + tx) / 2 + (pin.bend || 0);
            const my = (sy + ty) / 2 - Math.abs(pin.bend || 0) * 0.4;
            const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
            path.setAttribute("d", `M ${sx} ${sy} Q ${mx} ${my} ${tx} ${ty}`);
            path.setAttribute("class", `di-arrow-path${i === 0 ? " is-active" : ""}`);
            path.setAttribute("marker-end", `url(#diHead-${cur})`);
            svg.appendChild(path);
          }
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = `di-pin${i === 0 ? " is-active" : ""}`;
          btn.style.left = `${sx}%`;
          btn.style.top = `${sy}%`;
          btn.textContent = String(i + 1);
          btn.setAttribute("aria-label", `${i + 1}. ${pin.head}`);
          btn.addEventListener("mouseenter", () => setActivePin(i));
          btn.addEventListener("click", (ev) => { ev.stopPropagation(); setActivePin(i); });
          overlay.appendChild(btn);
        });
      }

      // Render synced logic cards
      if (pointsBox) {
        pointsBox.innerHTML = "";
        (sl.pins || []).forEach((pin, i) => {
          const card = document.createElement("button");
          card.type = "button";
          card.className = `di-point${i === 0 ? " is-active" : ""}`;
          card.innerHTML = `<span class="di-point__num">${i + 1}</span><span><strong class="di-point__head"></strong><span class="di-point__text"></span></span>`;
          card.querySelector(".di-point__head").textContent = pin.head;
          card.querySelector(".di-point__text").textContent = pin.text;
          card.addEventListener("mouseenter", () => setActivePin(i));
          card.addEventListener("click", () => setActivePin(i));
          pointsBox.appendChild(card);
        });
      }
    };

    buildDotsAndThumbs();
    renderSlide(0);

    if (prevBtn) { const fn = () => renderSlide(cur - 1); prevBtn.addEventListener("click", fn); cleanups.push(() => prevBtn.removeEventListener("click", fn)); }
    if (nextBtn) { const fn = () => renderSlide(cur + 1); nextBtn.addEventListener("click", fn); cleanups.push(() => nextBtn.removeEventListener("click", fn)); }
    if (toggleBtn && frame) {
      const fn = () => {
        const hidden = frame.classList.toggle("is-pins-hidden");
        toggleBtn.textContent = hidden ? "Показать стрелки" : "Скрыть стрелки";
      };
      toggleBtn.addEventListener("click", fn);
      cleanups.push(() => toggleBtn.removeEventListener("click", fn));
    }
    if (img && lb && lImg) {
      const fn = () => {
        lImg.src = slides[cur].src;
        lImg.alt = slides[cur].title;
        if (lCap) { lCap.textContent = slides[cur].title; lCap.hidden = false; }
        lb.showModal();
      };
      img.addEventListener("click", fn);
      cleanups.push(() => img.removeEventListener("click", fn));
    }

    // Touch swipe on slide frame
    if (frame) {
      let sx = 0, sy = 0;
      const ts = (ev) => { if (ev.touches.length === 1) { sx = ev.touches[0].clientX; sy = ev.touches[0].clientY; } };
      const te = (ev) => {
        if (!ev.changedTouches.length) return;
        const dx = ev.changedTouches[0].clientX - sx, dy = ev.changedTouches[0].clientY - sy;
        if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy) * 1.3) {
          if (dx < 0) renderSlide(cur + 1);
          else renderSlide(cur - 1);
        }
      };
      frame.addEventListener("touchstart", ts, { passive: true });
      frame.addEventListener("touchend", te, { passive: true });
      cleanups.push(() => { frame.removeEventListener("touchstart", ts); frame.removeEventListener("touchend", te); });
    }

    // Keyboard Left/Right navigation
    const onKey = (ev) => {
      if (document.querySelector("dialog[open]")) return;
      if (ev.key === "ArrowRight") renderSlide(cur + 1);
      else if (ev.key === "ArrowLeft") renderSlide(cur - 1);
    };
    window.addEventListener("keydown", onKey);
    cleanups.push(() => window.removeEventListener("keydown", onKey));
  });
}
// === END ARTNIX V6 ===


function initMinDeck(cleanups) {
  const hosts = Array.from(document.querySelectorAll("[data-min-deck]"));
  if (!hosts.length) return;
  const lb = document.getElementById("artnix-lightbox");
  const lImg = lb?.querySelector("[data-lightbox-img]");
  const lCap = lb?.querySelector("[data-lightbox-caption]");
  hosts.forEach((host) => {
    const dataEl = host.querySelector("[data-md-json]");
    if (!dataEl) return;
    let slides = [];
    try { slides = JSON.parse(dataEl.textContent || "[]"); } catch { return; }
    if (!slides.length) return;
    const stage = host.querySelector("[data-md-stage]");
    const img = host.querySelector("[data-md-img]");
    const cap = host.querySelector("[data-md-cap]");
    const prev = host.querySelector("[data-md-prev]");
    const next = host.querySelector("[data-md-next]");
    const nums = Array.from(host.querySelectorAll("[data-md-idx]"));
    let cur = 0;
    const go = (idx) => {
      cur = Math.max(0, Math.min(slides.length - 1, idx));
      const sl = slides[cur];
      if (img) {
        img.classList.add("is-fade");
        setTimeout(() => { img.src = sl.src; img.alt = sl.caption; img.classList.remove("is-fade"); }, 85);
      }
      if (cap) cap.textContent = sl.caption;
      if (prev) prev.disabled = cur <= 0;
      if (next) next.disabled = cur >= slides.length - 1;
      nums.forEach((b, i) => b.classList.toggle("is-active", i === cur));
    };
    if (prev) { const fn = () => go(cur - 1); prev.addEventListener("click", fn); cleanups.push(() => prev.removeEventListener("click", fn)); }
    if (next) { const fn = () => go(cur + 1); next.addEventListener("click", fn); cleanups.push(() => next.removeEventListener("click", fn)); }
    nums.forEach((b, i) => { const fn = () => go(i); b.addEventListener("click", fn); cleanups.push(() => b.removeEventListener("click", fn)); });
    if (img && lb && lImg) {
      const fn = () => { lImg.src = slides[cur].src; lImg.alt = slides[cur].caption; if (lCap) { lCap.textContent = slides[cur].caption; lCap.hidden = false; } lb.showModal(); };
      img.addEventListener("click", fn); cleanups.push(() => img.removeEventListener("click", fn));
    }
    if (stage) {
      let sx = 0, sy = 0;
      const ts = (ev) => { if (ev.touches.length === 1) { sx = ev.touches[0].clientX; sy = ev.touches[0].clientY; } };
      const te = (ev) => {
        if (!ev.changedTouches.length) return;
        const dx = ev.changedTouches[0].clientX - sx, dy = ev.changedTouches[0].clientY - sy;
        if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.2) { if (dx < 0) go(cur + 1); else go(cur - 1); }
      };
      stage.addEventListener("touchstart", ts, { passive: true });
      stage.addEventListener("touchend", te, { passive: true });
      cleanups.push(() => { stage.removeEventListener("touchstart", ts); stage.removeEventListener("touchend", te); });
    }
    const onK = (ev) => {
      if (document.querySelector("dialog[open]")) return;
      if (ev.key === "ArrowRight") go(cur + 1);
      else if (ev.key === "ArrowLeft") go(cur - 1);
    };
    window.addEventListener("keydown", onK);
    cleanups.push(() => window.removeEventListener("keydown", onK));
  });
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
    let active = -1, curPos = 0, tgtPos = 0, rafId = 0, isDragging = false, vidTimer = 0;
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
        if (i !== idx) {
          const v = el.querySelector("video");
          if (v && !v.paused) v.pause();
        }
      });
      if (vidTimer) clearTimeout(vidTimer);
      if (!reducedMotion) {
        vidTimer = setTimeout(() => {
          const v = cards[idx]?.querySelector("video");
          if (v && active === idx) v.play().catch(() => {});
        }, 260);
      }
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
      if (!isDragging) tgtPos = getProg() * (total - 1);
      const df = tgtPos - curPos;
      if (Math.abs(df) > 0.002) {
        curPos += df * (isMobMode() ? 0.24 : 0.26);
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
          if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy) * 1.2) lockAxis = "x";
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
          goTo(Math.max(0, Math.min(total - 1, dest)));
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

    const onScrollStage = () => { kick(); };
    const onResizeStage = () => { tgtPos = getProg() * (total - 1); curPos = tgtPos; render(curPos); };
    window.addEventListener("scroll", onScrollStage, { passive: true });
    window.addEventListener("resize", onResizeStage, { passive: true });
    cleanups.push(() => { window.removeEventListener("scroll", onScrollStage); window.removeEventListener("resize", onResizeStage); if (rafId) cancelAnimationFrame(rafId); if (vidTimer) clearTimeout(vidTimer); });
    nums.forEach((b, i) => { const fn = () => goTo(i); b.addEventListener("click", fn); cleanups.push(() => b.removeEventListener("click", fn)); });
    if (prev) { const fn = () => goTo(Math.max(0, active - 1)); prev.addEventListener("click", fn); cleanups.push(() => prev.removeEventListener("click", fn)); }
    if (next) { const fn = () => goTo(Math.min(total - 1, active + 1)); next.addEventListener("click", fn); cleanups.push(() => next.removeEventListener("click", fn)); }
    if (hit) { const en = () => vp?.classList.add("is-hovering-center"), lv = () => vp?.classList.remove("is-hovering-center"); hit.addEventListener("pointerenter", en); hit.addEventListener("pointerleave", lv); cleanups.push(() => { hit.removeEventListener("pointerenter", en); hit.removeEventListener("pointerleave", lv); }); }
    curPos = tgtPos = getProg() * (total - 1);
    render(curPos);
  }

  initScrollReveals(cleanups, reducedMotion);
  initHeroMorph(cleanups, reducedMotion);
  initDeckInspector(cleanups);
  initMinDeck(cleanups);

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
