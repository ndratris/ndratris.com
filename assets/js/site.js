// Shared script for ndratris.com pages
document.documentElement.classList.add("js-ready"); // turns off the CSS fallback that shows everything if this file fails
const IS_ID = document.documentElement.lang === "id";
const t = (en, id) => (IS_ID ? id : en);

// Hover on the header Contact, contact form Send and "See my work" buttons: a fill rises from the bottom while the label
// rolls up (styles in site.css). Screen readers still get the plain text.
// Mouse only: phones and tablets keep the plain buttons.
const HAS_MOUSE = matchMedia("(hover:hover) and (pointer:fine)").matches;
if (HAS_MOUSE) document.querySelectorAll(".nav-links .copy-btn, .btn-send, .hero-ctas .btn-light").forEach(btn => {
  const span = (cls, hidden) => {
    const el = document.createElement("span");
    el.className = cls; if (hidden) el.setAttribute("aria-hidden", "true");
    return el;
  };
  const host = btn.querySelector(".label") || btn;
  [...host.childNodes].forEach(node => {
    if (node.nodeType !== 3 || !node.textContent.trim()) return;
    const sr = span("visually-hidden"), roll = span("roll", true), label = span("roll-text");
    sr.textContent = label.textContent = label.dataset.label = node.textContent.trim();
    roll.append(label);
    node.replaceWith(sr, roll);
  });
  const fill = span("btn-fill", true);
  fill.append(span("btn-wave"));
  btn.prepend(fill);
});
  // Put together when used, so bots that scan files for addresses don't find it
  const EMAIL = document.querySelector(".foot-email")?.textContent.trim() || "hello" + String.fromCharCode(64) + ["ndratris", "com"].join(".");

  // Scrolling down past 10% of the page shrinks the header into a floating bar. Scrolling back up into the top
  // half returns it to normal; 40px of travel is needed to switch there, so small movements don't make it flicker.
  const headerEl = document.querySelector("header");
  let pageMax = 0; // measured once and again when the page changes size, not on every scroll step
  const measure = () => { pageMax = document.documentElement.scrollHeight - innerHeight; };
  let small = false, turnY = 0; // turnY: where the current scroll direction started
  const onScroll = () => {
    const y = window.scrollY, max = pageMax;
    const at = max > 0 ? y / max : 0;
    turnY = small ? Math.max(turnY, y) : Math.min(turnY, y);
    const want = at < 0.1 ? false : at >= 0.5 ? true : small ? turnY - y < 40 : y - turnY >= 40;
    if (want !== small) { small = want; turnY = y; }
    headerEl.classList.toggle("scrolled", small);
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  const onSize = () => { measure(); onScroll(); };
  window.addEventListener("resize", onSize, { passive: true });
  if ("ResizeObserver" in window) new ResizeObserver(onSize).observe(document.body);
  onSize();

  // Mobile menu
  const toggle = document.getElementById("menuToggle");
  const links = document.getElementById("navLinks");
  const setMenu = open => {
    links.classList.toggle("open", open);
    document.body.classList.toggle("menu-open", open);
    toggle.setAttribute("aria-expanded", open);
    if (!open) links.querySelectorAll(".has-sub.open").forEach(sub => {
      sub.classList.remove("open");
      sub.querySelector(".sub-toggle").setAttribute("aria-expanded", false);
    });
  };
  const menuOpen = () => links.classList.contains("open");
  if (toggle) toggle.addEventListener("click", () => setMenu(!menuOpen()));
  links.querySelectorAll("a").forEach(a => a.addEventListener("click", () => setMenu(false)));
  // A tap outside the open menu closes it. On the page that is all the tap does, so it can't open a card
  // by accident; the header's own controls (logo, language, theme) still work.
  document.addEventListener("click", e => {
    if (!menuOpen() || links.contains(e.target) || toggle.contains(e.target)) return;
    setMenu(false);
    if (!e.target.closest("header")) { e.preventDefault(); e.stopPropagation(); }
  }, true);
  document.addEventListener("keydown", e => {
    if (e.key === "Escape" && menuOpen()) { setMenu(false); toggle.focus(); }
  });

  // Submenus (Services, Work): open on mouse hover, or with its arrow button (keyboard, touch)
  links.querySelectorAll(".has-sub").forEach(sub => {
    const btn = sub.querySelector(".sub-toggle");
    let timer;
    const set = open => {
      clearTimeout(timer);
      sub.classList.toggle("open", open);
      btn.setAttribute("aria-expanded", open);
    };
    sub.addEventListener("pointerenter", e => { if (e.pointerType === "mouse") set(true); });
    sub.addEventListener("pointerleave", e => { if (e.pointerType === "mouse") timer = setTimeout(() => set(false), 150); });
    // a mouse has already opened it by hovering, so a mouse click keeps it open
    btn.addEventListener("click", e => set(e.pointerType === "mouse" || !sub.classList.contains("open")));
    sub.addEventListener("focusout", e => { if (e.relatedTarget && !sub.contains(e.relatedTarget)) set(false); });
    sub.querySelectorAll(".sub-menu a").forEach(a => a.addEventListener("click", () => set(false)));
    document.addEventListener("click", e => { if (!sub.contains(e.target)) set(false); });
    document.addEventListener("keydown", e => {
      if (e.key !== "Escape" || !sub.classList.contains("open")) return;
      if (sub.querySelector(".sub-menu").contains(document.activeElement)) btn.focus();
      set(false);
    });
  });

  // Hide the placeholder once a real photo exists
  const heroPhoto = document.getElementById("heroPhoto");
  if (heroPhoto) {
    const img = new Image();
    img.onload = () => heroPhoto.classList.add("has-photo");
    img.src = heroPhoto.dataset.photo || "/assets/hendra.jpg"; // the build adds a WebP version
  }

  // About and project cards: the line art loads when the cards come near the screen, and moves while a card is hovered
  // (mouse only, and not with reduced motion). Without the script the still pictures stay
  const drawNear = (box, cards, load) => box && new IntersectionObserver((es, near) => {
    if (!es.some(e => e.isIntersecting)) return;
    near.disconnect();
    box.classList.add("near");
    if (HAS_MOUSE && !matchMedia("(prefers-reduced-motion:reduce)").matches) load().then(m => m.default(box.querySelectorAll(cards))).catch(() => {});
  }, { rootMargin: "600px 0px" }).observe(box);
  const places = document.querySelector(".places");
  drawNear(places, ".place", () => import("/assets/js/places.js?v=4"));
  drawNear(document.querySelector(".work-cards"), ".work-card", () => import("/assets/js/projects.js?v=2"));

  // Scroll reveal: children of [data-stagger] animate one by one; items that
  // enter the screen together are staggered so each section builds up in order
  document.querySelectorAll("[data-stagger]").forEach(box => [...box.children].forEach(c => c.classList.add("rv")));
  const show = (el, delay) => {
    el.style.setProperty("--d", delay + "ms");
    el.classList.add("in");
    setTimeout(() => el.style.removeProperty("--d"), delay + 1400); // keep hover effects instant afterwards
  };
  const io = new IntersectionObserver(entries => {
    let i = 0;
    entries.filter(e => e.isIntersecting)
      .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top || a.boundingClientRect.left - b.boundingClientRect.left)
      .forEach(e => { show(e.target, Math.min(i++, 5) * 60); io.unobserve(e.target); });
  }, { threshold: 0.15, rootMargin: "0px 0px -8% 0px" });
  document.querySelectorAll(".reveal, .rv").forEach(el => { if (!el.closest(".hero")) io.observe(el); });
  // Safety net: after fast scrolls or menu jumps, show anything already scrolled past
  let sweep = 0, waiting = [...document.querySelectorAll(".reveal, .rv")].filter(el => !el.closest(".hero"));
  window.addEventListener("scroll", () => {
    if (sweep || !waiting.length) return;
    sweep = requestAnimationFrame(() => {
      sweep = 0;
      waiting = waiting.filter(el => !el.classList.contains("in"));
      waiting.forEach(el => { if (el.getBoundingClientRect().top < innerHeight * 0.9) { show(el, 0); io.unobserve(el); } });
    });
  }, { passive: true });

  // About steps (computers, css: .pin): scrolling stays the browser's own, but the row always comes to rest on a card.
  // Every card owns an equal stretch of the section. A little way into the next stretch, a spring carries the row to
  // that card; it can turn round at any moment, and while the page is moving the row leans a touch the same way.
  const pin = document.querySelector(".pin");
  if (pin) {
    const cards = [...places.children], bars = [...pin.querySelectorAll(".pin-steps i")], last = cards.length - 1;
    const EARLY = .3, LEAN = .07, SPEED = 9; // how soon the next card comes, how far the row leans, how quick the spring is
    let at = 0, x = 0, v = 0, frame = 0, then = 0, seenY = scrollY, movedAt = -1e9, held = false;
    const place = () => { // how far through the section, counted in cards
      const box = pin.getBoundingClientRect(), room = pin.offsetHeight - innerHeight;
      return room > 0 ? Math.max(0, Math.min(last, -box.top / room * last)) : 0;
    };
    const paint = () => {
      const step = last ? cards[1].offsetLeft - cards[0].offsetLeft : 0;
      places.style.transform = held ? `translate3d(${-x * step}px,0,0)` : "";
      bars.forEach((bar, i) => bar.style.setProperty("--on", Math.max(0, Math.min(1, x - i + 1)).toFixed(3)));
    };
    const tick = now => {
      const dt = Math.max(0, Math.min(.25, (now - then) / 1000)), p = place(); then = now;
      const lean = now - movedAt < 140 ? Math.max(-1, Math.min(1, p - at)) * LEAN : 0;
      const gap = x - at - lean, pull = v + SPEED * gap, fade = Math.exp(-SPEED * dt); // a spring without bounce
      x = at + lean + (gap + pull * dt) * fade; v = (v - SPEED * pull * dt) * fade;
      const still = !lean && now - movedAt > 160 && Math.abs(x - at) < .0004 && Math.abs(v) < .002;
      if (still) { x = at; v = 0; }
      paint();
      frame = still ? 0 : requestAnimationFrame(tick);
    };
    const follow = () => {
      const down = scrollY > seenY, up = scrollY < seenY, p = place(); seenY = scrollY;
      if (!held) return;
      const top = pin.getBoundingClientRect().top, off = top > innerHeight || top + pin.offsetHeight < 0;
      if (down) at = Math.max(at, Math.min(last, Math.ceil(p - EARLY)));
      if (up) at = Math.min(at, Math.max(0, Math.floor(p + EARLY)));
      if (off) { if (x !== at) { x = at; v = 0; paint(); } return; } // out of sight: be ready, without moving
      movedAt = performance.now();
      if (!frame) { then = movedAt; frame = requestAnimationFrame(tick); }
    };
    const fit = () => { // window resized, or the page opened half way down
      held = getComputedStyle(pin.closest("section")).getPropertyValue("--pin") === "1";
      cancelAnimationFrame(frame); frame = 0; v = 0;
      x = at = held ? Math.round(place()) : 0;
      paint();
    };
    fit();
    addEventListener("resize", fit);
    addEventListener("scroll", follow, { passive: true });
    // Swiping sideways on a trackpad moves through the cards as well
    pin.querySelector(".pin-window").addEventListener("wheel", e => {
      if (!held || e.ctrlKey || Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      e.preventDefault();
      scrollBy({ top: e.deltaX, behavior: "instant" });
    }, { passive: false });
    // All cards fade in together, so none is still appearing while it glides in
    new IntersectionObserver((es, all) => { if (es.some(e => e.isIntersecting)) { all.disconnect(); if (held) cards.forEach((c, i) => { io.unobserve(c); show(c, i * 60); }); } }, { threshold: .15 }).observe(places);
  }

  // Load card photos only when they come near the screen
  // data-bg-set (added by the build) lists WebP sizes: take the smallest that covers the box on this screen
  const pickBg = el => {
    const set = (el.dataset.bgSet || "").split(",").map(x => x.trim().split(/\s+/)).filter(x => x.length === 2)
      .map(([url, w]) => [url, parseInt(w, 10)]).sort((a, b) => a[1] - b[1]);
    if (!set.length) return el.dataset.bg;
    const need = el.getBoundingClientRect().width * Math.min(devicePixelRatio || 1, 2);
    return (set.find(([, w]) => w >= need) || set[set.length - 1])[0];
  };
  const bgIO = new IntersectionObserver(entries => entries.forEach(e => {
    if (!e.isIntersecting) return;
    e.target.style.setProperty("--img", `url("${pickBg(e.target)}")`);
    bgIO.unobserve(e.target);
  }), { rootMargin: "600px 0px" });
  document.querySelectorAll("[data-bg]").forEach(el => bgIO.observe(el));

  // Hero builds in on load
  const buildHero = () => {
    if (heroPhoto) show(heroPhoto, 0);
    document.querySelectorAll(".hero-text > .rv").forEach((el, i) => show(el, 120 + i * 70));
  };
  // With the opening screen on, the hero waits until just before that screen opens
  const intro = document.querySelector(".intro"), lift = intro && intro.getAnimations ? intro.getAnimations()[0] : null;
  if (lift) {
    const sw = document.getElementById("themeToggle"), box = sw && sw.getBoundingClientRect();
    if (box && box.width) { // open from the light/dark switch, like switching the theme
      const x = box.left + box.width / 2, y = box.top + box.height / 2;
      intro.style.setProperty("--x", x + "px");
      intro.style.setProperty("--y", y + "px");
      intro.style.setProperty("--far", Math.ceil(Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))) + 2 + "px");
    }
    setTimeout(buildHero, Math.max(0, lift.effect.getTiming().delay - 350 - (lift.currentTime || 0)));
    const clear = () => document.documentElement.classList.remove("intro-on");
    lift.finished.then(clear, () => {});
    setTimeout(clear, 3750); // never stays longer, even where the browser pauses animations (a background tab)
  } else requestAnimationFrame(() => requestAnimationFrame(buildHero));

  // Reviews: one at a time, with arrows (and a swipe on touch screens)
  document.querySelectorAll("[data-reviews]").forEach(box => {
    const items = [...box.querySelectorAll(".review")], nav = box.querySelector(".reviews-nav");
    if (!nav || items.length < 2) return;
    let at = 0;
    const go = step => {
      at = (at + step + items.length) % items.length;
      box.style.setProperty("--dir", step < 0 ? -1 : 1);
      items.forEach((el, i) => el.classList.toggle("is-on", i === at));
    };
    const turn = step => { box.classList.add("is-moving"); go(step); }; // no fade on the first view
    go(0);
    box.classList.add("is-live");
    nav.hidden = false;
    nav.addEventListener("click", e => { const b = e.target.closest("[data-step]"); if (b) turn(+b.dataset.step); });
    let x = 0, y = 0;
    box.addEventListener("touchstart", e => { x = e.touches[0].clientX; y = e.touches[0].clientY; }, { passive: true });
    box.addEventListener("touchend", e => {
      const dx = e.changedTouches[0].clientX - x, dy = e.changedTouches[0].clientY - y;
      if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.5) turn(dx < 0 ? 1 : -1);
    }, { passive: true });
  });

  // Count-up numbers in the stats strip
  const counts = document.querySelectorAll(".count");
  if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    const countIO = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        countIO.unobserve(entry.target);
        entry.target.querySelectorAll(".count").forEach(el => {
          el.textContent = "0"; // until now the real number stays in the page, for search engines
          const to = +el.dataset.to, start = performance.now(), dur = 1400;
          const tick = now => {
            const p = Math.min(1, (now - start) / dur);
            el.textContent = Math.round(to * (1 - Math.pow(1 - p, 3)));
            if (p < 1) requestAnimationFrame(tick);
          };
          requestAnimationFrame(tick);
        });
      });
    }, { threshold: 0.4 });
    const statsGrid = document.querySelector(".stats-grid");
    if (statsGrid) countIO.observe(statsGrid);
  }

  // Footer: the time in Lombok, today's weather there (Open-Meteo, free and keyless; no visitor data is sent) 
  const nowEl = document.querySelector("[data-foot-now]");
  if (nowEl) {
    const TZ = "Asia/Makassar";
    // Each icon is split into parts that animate once (site.css: weather icon)
    const ICONS = {
      sun: '<g class="w-sun"><circle cx="24" cy="24" r="8"/><path class="w-rays" d="M24 6v4M24 38v4M6 24h4M38 24h4M11.3 11.3l2.8 2.8M33.9 33.9l2.8 2.8M11.3 36.7l2.8-2.8M33.9 14.1l2.8-2.8"/></g>',
      moon: '<path class="w-moon" d="M37 29.5A14 14 0 1 1 22.5 11 11 11 0 0 0 37 29.5z"/><path class="w-star" d="M36 9v4M34 11h4"/>',
      partly: '<g class="w-sun"><circle cx="19" cy="17" r="6"/><path class="w-rays" d="M19 5v2M8.4 9.4l1.4 1.4M29.6 9.4l-1.4 1.4M5 17h2"/></g><path class="w-cloud" d="M15 40h20a7 7 0 0 0 0-14 10 10 0 0 0-19-1 7.5 7.5 0 0 0-1 15z"/>',
      cloud: '<path class="w-cloud" d="M14 37h21a8 8 0 0 0 0-16 11 11 0 0 0-21-1.5A8.8 8.8 0 0 0 14 37z"/>',
      fog: '<path class="w-cloud" d="M14 29h21a8 8 0 0 0 0-16 11 11 0 0 0-21-1.5A8.8 8.8 0 0 0 14 29z"/><path class="w-fog" d="M10 36h28"/><path class="w-fog w-fog2" d="M14 42h20"/>',
      rain: '<path class="w-cloud" d="M14 30h21a8 8 0 0 0 0-16 11 11 0 0 0-21-1.5A8.8 8.8 0 0 0 14 30z"/><path class="w-drop" d="M17 36l-2 5"/><path class="w-drop w-d2" d="M25 36l-2 5"/><path class="w-drop w-d3" d="M33 36l-2 5"/>',
      storm: '<path class="w-cloud" d="M14 30h21a8 8 0 0 0 0-16 11 11 0 0 0-21-1.5A8.8 8.8 0 0 0 14 30z"/><path class="w-bolt" d="M25 32l-4 7h6l-4 7"/>',
    };
    // WMO weather codes -> words and icon
    const sky = (code, day) => code <= 1 ? [t(day ? "Sunny" : "Clear", "Cerah"), day ? "sun" : "moon"]
      : code === 2 ? [t("Partly cloudy", "Cerah berawan"), day ? "partly" : "cloud"]
      : code === 3 ? [t("Cloudy", "Berawan"), "cloud"]
      : code <= 48 ? [t("Foggy", "Berkabut"), "fog"]
      : code <= 57 ? [t("Drizzling", "Gerimis"), "rain"]
      : code <= 82 ? [t("Rainy", "Hujan"), "rain"]
      : [t("Stormy", "Badai"), "storm"];
    let weather = null, shown = null, seen = false, playTimer = 0;
    // Play the icon's animation once (about 2.5 s) when it's on screen, and again if the weather changes
    const iconEl = document.querySelector("[data-foot-icon]");
    const play = () => {
      if (!seen || reduceMotionNow()) return;
      iconEl.classList.remove("play"); void iconEl.offsetWidth; iconEl.classList.add("play");
      clearTimeout(playTimer); playTimer = setTimeout(() => iconEl.classList.remove("play"), 3000);
    };
    const reduceMotionNow = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
    if ("IntersectionObserver" in window) {
      const seenIo = new IntersectionObserver(es => {
        if (!es.some(e => e.isIntersecting)) return;
        seenIo.disconnect(); seen = true;
        setTimeout(play, weather ? 200 : 1200); // give the live weather a moment to arrive first
      }, { threshold: 1 });
      seenIo.observe(iconEl);
    }
    const render = () => {
      const d = new Date();
      const time = d.toLocaleTimeString(t("en-US", "id-ID"), { timeZone: TZ, hour: "numeric", minute: "2-digit" });
      const [words, icon] = weather ? sky(weather.code, weather.day) : [null, null];
      const temp = weather ? `, <b>${weather.temp}°</b>` : "";
      nowEl.innerHTML = t(`It’s <b>${time}</b> in Lombok${temp}`, `Sekarang <b>${time}</b> di Lombok${temp}`) + (words ? ` · <b>${words}</b>` : "");
      if (icon && icon !== shown) { shown = icon; iconEl.querySelector("svg").innerHTML = ICONS[icon]; play(); }
    };
    render();
    setInterval(render, 30000);
    const show = w => { weather = w; render(); };
    let cached = null;
    try { cached = JSON.parse(sessionStorage.getItem("lombok-weather")); } catch { /* private mode */ }
    if (cached && Date.now() - cached.at < 20 * 60000) show(cached);
    else fetch("https://api.open-meteo.com/v1/forecast?latitude=-8.63&longitude=116.12&current=temperature_2m,weather_code,is_day&timezone=Asia%2FMakassar",
      { signal: AbortSignal.timeout(8000), credentials: "omit", referrerPolicy: "no-referrer" })
      .then(r => r.ok ? r.json() : Promise.reject())
      .then(j => {
        const w = { temp: Math.round(Number(j.current.temperature_2m)), code: Number(j.current.weather_code) || 0, day: j.current.is_day === 1, at: Date.now() };
        if (!Number.isFinite(w.temp)) return;
        try { sessionStorage.setItem("lombok-weather", JSON.stringify(w)); } catch { /* private mode */ }
        show(w);
      }).catch(() => { /* time only */ });
  }

  // Footer wordmark: show the letters once it scrolls into view
  const markEl = document.querySelector("[data-foot-mark]");
  if (markEl) {
    if ("IntersectionObserver" in window) {
      const markIo = new IntersectionObserver(es => {
        if (es.some(e => e.isIntersecting)) { markEl.setAttribute("data-shown", ""); markIo.disconnect(); }
      }, { threshold: .35 });
      markIo.observe(markEl);
    } else markEl.setAttribute("data-shown", "");
  }

  const yearEl = document.getElementById("year");
  if (yearEl) yearEl.textContent = new Date().getFullYear();

// Contact form popup: "Start a conversation" opens the form in a dialog on pages without one
(() => {
  const modal = document.getElementById("contactModal");
  if (!modal || typeof modal.showModal !== "function") return; // old browsers follow the link to /#contact
  const root = document.documentElement;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  let opener = null;

  // Stop the page scrolling behind the popup. Where the scrollbar takes up space it stays visible, so the page
  // doesn't jump sideways; phones and overlay scrollbars have no width to lose, so there it's plain overflow:hidden.
  let lockY = null;
  const canScroll = (el, dy) => {
    for (; el && modal.contains(el); el = el.parentElement) {
      if (/auto|scroll/.test(getComputedStyle(el).overflowY) &&
        (dy > 0 ? el.scrollTop + el.clientHeight < el.scrollHeight - 1 : el.scrollTop > 0)) return true;
    }
    return false;
  };
  const onWheel = e => { if (!e.ctrlKey && !canScroll(e.target, e.deltaY)) e.preventDefault(); }; // ctrl+wheel is zoom
  const onKey = e => {
    if (e.target.closest("input, textarea, select, button, a")) return;
    const dy = { ArrowDown: 1, PageDown: 1, End: 1, " ": 1, ArrowUp: -1, PageUp: -1, Home: -1 }[e.key];
    if (dy && !canScroll(modal, dy)) e.preventDefault();
  };
  const holdScroll = () => { if (window.scrollY !== lockY) window.scrollTo({ top: lockY, behavior: "instant" }); };
  const lock = () => {
    if (innerWidth - root.clientWidth <= 0) { root.classList.add("modal-open"); return; }
    lockY = window.scrollY;
    document.addEventListener("wheel", onWheel, { passive: false });
    document.addEventListener("keydown", onKey);
    window.addEventListener("scroll", holdScroll); // dragging the scrollbar, or any other way
  };
  const unlock = () => {
    root.classList.remove("modal-open");
    document.removeEventListener("wheel", onWheel);
    document.removeEventListener("keydown", onKey);
    window.removeEventListener("scroll", holdScroll);
    lockY = null;
  };

  const open = e => {
    e.preventDefault();
    opener = e.currentTarget;
    modal.classList.remove("closing");
    lock();
    modal.showModal();
    const first = modal.querySelector("input:not([tabindex='-1'])");
    if (first) first.focus({ preventScroll: true });
  };
  const finish = () => { if (modal.open) modal.close(); };
  // Runs however the dialog closes (button, outside click, Esc, or the browser closing it itself)
  modal.addEventListener("close", () => {
    modal.classList.remove("closing");
    unlock();
    if (opener) { opener.focus({ preventScroll: true }); opener = null; }
  });
  const close = () => {
    if (!modal.open || modal.classList.contains("closing")) return;
    if (reduce.matches) return finish();
    modal.classList.add("closing");
    modal.addEventListener("animationend", finish, { once: true });
  };
  document.querySelectorAll("[data-contact-open]").forEach(b => b.addEventListener("click", open));
  modal.querySelector("[data-contact-close]").addEventListener("click", close);
  modal.addEventListener("cancel", e => { e.preventDefault(); close(); }); // Esc key
  modal.addEventListener("click", e => { if (e.target === modal) close(); }); // click outside the card
})();

// Contact form → Contact Form 7 REST API on the headless WordPress.
// Until the CMS is live (FORM_ID placeholder), it opens a pre-filled email instead.
const form = document.getElementById("contactForm");
if (form) {
  const status = form.querySelector(".form-status");
  // Status text is always set as plain text (server replies are never parsed as HTML)
  const setStatus = (msg, cls, link) => {
    status.className = "form-status " + (cls || "");
    status.textContent = msg;
    if (link) { // optional trailing link, built with DOM methods
      const a = document.createElement("a"); a.href = link.href; a.textContent = link.text;
      status.append(" ", a, link.after || "");
    }
  };
  // Captcha (Cloudflare Turnstile), when it's switched on in Contact Form 7. The script loads only once
  // the form is near the screen or in use, and usually passes without a puzzle.
  const tsKey = form.dataset.turnstile, tsBox = form.querySelector(".turnstile-box");
  let tsLoad = null, tsWidget = null;
  const turnstileReady = () => tsLoad ||= new Promise((resolve, reject) => {
    window.ndTurnstileLoaded = resolve;
    const s = document.createElement("script");
    s.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=ndTurnstileLoaded";
    s.async = true; s.onerror = () => { tsLoad = null; reject(new Error("turnstile")); };
    document.head.append(s);
  }).then(() => {
    tsBox.hidden = false;
    tsWidget = window.turnstile.render(tsBox, {
      sitekey: tsKey, "response-field-name": "_wpcf7_turnstile_response", appearance: "interaction-only",
      language: IS_ID ? "id" : "en", theme: document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light",
    });
  });
  const turnstileToken = async () => {
    await turnstileReady();
    for (let i = 0; i < 40; i++) { // wait up to 10 s for the check to finish
      const tok = window.turnstile.getResponse(tsWidget);
      if (tok) return tok;
      await new Promise(r => setTimeout(r, 250));
    }
    return "";
  };
  if (tsKey && tsBox) {
    form.addEventListener("focusin", () => turnstileReady().catch(() => {}), { once: true });
    if ("IntersectionObserver" in window) {
      const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { io.disconnect(); turnstileReady().catch(() => {}); } }, { rootMargin: "300px" });
      io.observe(form);
    }
  }
  const clearErrors = () => form.querySelectorAll(".field").forEach(f => {
    f.classList.remove("invalid"); const e = f.querySelector(".err"); if (e) e.textContent = "";
  });
  const fieldError = (name, msg) => {
    if (typeof name !== "string" || !name) return;
    const el = form.querySelector(`[name="${CSS.escape(name)}"]`); if (!el) return;
    const f = el.closest(".field"); f.classList.add("invalid");
    f.querySelector(".err").textContent = msg; el.setAttribute("aria-invalid", "true");
  };
  const mailtoLink = d => "mailto:" + EMAIL +
    "?subject=" + encodeURIComponent(t("Web project enquiry: ", "Pertanyaan proyek web: ") + d.get("your-service")) +
    "&body=" + encodeURIComponent(`${d.get("your-message")}\n\n— ${d.get("your-name")}\n${d.get("your-email")}${d.get("your-company") ? "\n" + d.get("your-company") : ""}`);

  form.addEventListener("input", e => {
    const f = e.target.closest(".field");
    if (f && f.classList.contains("invalid") && e.target.checkValidity()) {
      f.classList.remove("invalid"); f.querySelector(".err").textContent = ""; e.target.removeAttribute("aria-invalid");
    }
  });

  form.addEventListener("submit", async e => {
    e.preventDefault();
    clearErrors();
    // Check fields in the browser first
    let firstBad = null;
    form.querySelectorAll("input[required], textarea[required], input[type=email]").forEach(el => {
      if (el.checkValidity()) return;
      fieldError(el.name, el.validity.valueMissing ? t("Please fill this in.", "Kolom ini wajib diisi.") : t("Please enter a valid email address.", "Masukkan alamat email yang valid."));
      firstBad = firstBad || el;
    });
    if (firstBad) { firstBad.focus(); setStatus(t("Please check the highlighted fields.", "Periksa kembali kolom yang ditandai."), "bad"); return; }

    const data = new FormData(form);
    if (data.get("website")) { form.reset(); setStatus(t("Thanks! Your message has been sent.", "Terima kasih! Pesan Anda sudah terkirim."), "ok"); return; } // bot filled the honeypot
    data.delete("website");

    const id = form.dataset.formId, endpoint = form.dataset.endpoint;
    if (!id || id === "FORM_ID") { // CMS not connected yet
      window.location.href = mailtoLink(data);
      setStatus(t("Your email app should open with the message ready to send.", "Aplikasi email Anda akan terbuka dengan pesan yang siap dikirim."), "ok");
      return;
    }
    if (tsKey && tsBox) {
      let tok = "", loaded = true;
      setStatus(t("Checking…", "Memeriksa…"));
      try { tok = await turnstileToken(); } catch { loaded = false; } // script blocked or offline: send anyway, the server decides
      if (loaded && !tok) { setStatus(t("Please complete the check above the button.", "Selesaikan verifikasi di atas tombol."), "bad"); return; }
      if (tok) data.set("_wpcf7_turnstile_response", tok);
    }
    data.append("_wpcf7", id);
    data.append("_wpcf7_unit_tag", `wpcf7-f${id}-o1`);
    data.append("_wpcf7_locale", IS_ID ? "id_ID" : "en_US");
    data.append("_wpcf7_container_post", "0");

    form.classList.add("sending");
    setStatus(t("Sending…", "Mengirim…"));
    try {
      const res = await fetch(endpoint, { method: "POST", body: data, headers: { Accept: "application/json" } });
      const out = await res.json();
      if (out.status === "mail_sent") {
        form.reset(); form.classList.add("sent");
        setStatus(out.message || t("Thanks! Your message has been sent. I’ll reply soon.", "Terima kasih! Pesan Anda sudah terkirim. Saya akan segera membalas."), "ok");
      } else if (out.status === "validation_failed" && Array.isArray(out.invalid_fields)) {
        out.invalid_fields.forEach(f => fieldError(f.field || f.into?.split(".").pop(), f.message));
        setStatus(out.message || t("Please check the highlighted fields.", "Periksa kembali kolom yang ditandai."), "bad");
      } else {
        throw new Error(out.status || "send_failed");
      }
    } catch (err) {
      setStatus(t("Sorry, the message couldn’t be sent.", "Maaf, pesan gagal terkirim."), "bad",
        { href: mailtoLink(data), text: t("Email me directly", "Kirim email langsung"), after: t(" instead.", " saja.") });
    } finally {
      form.classList.remove("sending");
      if (tsWidget !== null) window.turnstile.reset(tsWidget); // each token works once
    }
  });
}

// Smooth, eased scrolling for menu and in-page links (/#section or #section)
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const headerOffset = () => (document.querySelector("header")?.offsetHeight || 0) + 24;
const isPinned = el => getComputedStyle(el).getPropertyValue("--pin") === "1"; // the About section holds still at the top
const ease = t => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2); // easeInOutCubic
let scrollAnim = 0;
const smoothTo = target => {
  const startY = window.scrollY;
  const endY = Math.max(0, Math.min(
    target.getBoundingClientRect().top + startY - (isPinned(target) ? 0 : headerOffset()),
    document.documentElement.scrollHeight - innerHeight));
  if (reduceMotion.matches) { window.scrollTo(0, endY); return; }
  const dist = endY - startY, dur = Math.min(1100, Math.max(550, Math.abs(dist) * 0.45));
  const t0 = performance.now();
  cancelAnimationFrame(scrollAnim);
  document.documentElement.style.scrollBehavior = "auto"; // let the script drive the motion
  const pinned = isPinned(target); // must land exactly, also when the header shrinks on the way
  const step = now => {
    const p = Math.min(1, (now - t0) / dur);
    const way = pinned ? target.getBoundingClientRect().top + window.scrollY - startY : dist;
    window.scrollTo(0, startY + way * ease(p));
    if (p < 1) scrollAnim = requestAnimationFrame(step);
    else document.documentElement.style.scrollBehavior = "";
  };
  scrollAnim = requestAnimationFrame(step);
};
// Stop the animation if the visitor scrolls themselves
["wheel", "touchstart", "keydown"].forEach(ev => window.addEventListener(ev, () => {
  if (scrollAnim) { cancelAnimationFrame(scrollAnim); scrollAnim = 0; document.documentElement.style.scrollBehavior = ""; }
}, { passive: true }));

document.addEventListener("click", e => {
  const a = e.target.closest("a[href]");
  if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target === "_blank") return;
  const url = new URL(a.href, location.href);
  if (url.pathname !== location.pathname || url.origin !== location.origin) return; // other page: normal navigation
  if (!url.hash && url.search !== location.search) return;
  const toTop = !url.hash || url.hash === "#top";
  const target = toTop ? document.body : document.getElementById(decodeURIComponent(url.hash.slice(1)));
  if (!target) return;
  e.preventDefault();
  smoothTo(target);
  history.pushState(null, "", toTop ? url.pathname : url.hash);
  if (a.hasAttribute("data-form-focus")) target.querySelector("input")?.focus({ preventScroll: true }); // "Free consultation": ready to type
});
// Coming from another page (e.g. blog → /#contact): glide into place after load
if (location.hash && document.getElementById(location.hash.slice(1))) {
  window.addEventListener("load", () => {
    const t = document.getElementById(location.hash.slice(1));
    window.scrollTo(0, 0);
    setTimeout(() => smoothTo(t), 120);
  });
}

/* ---------- Light / dark theme toggle (light is the default) ---------- */
(function () {
  const root = document.documentElement;
  const btn = document.getElementById("themeToggle");
  const meta = document.querySelector('meta[name="theme-color"]');
  function apply(dark) {
    if (dark) root.setAttribute("data-theme", "dark"); else root.removeAttribute("data-theme");
    if (meta) meta.setAttribute("content", dark ? "#111111" : "#FFFFFF");
    if (btn) {
      btn.setAttribute("aria-checked", String(dark));
      btn.title = dark ? t("Switch to light mode", "Beralih ke mode terang") : t("Switch to dark mode", "Beralih ke mode gelap");
    }
  }
  apply(root.getAttribute("data-theme") === "dark");
  if (!btn) return;
  btn.addEventListener("click", function (e) {
    const dark = root.getAttribute("data-theme") !== "dark";
    try { localStorage.setItem("theme", dark ? "dark" : "light"); } catch (e) {}
    const reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (document.startViewTransition && !reduce) {
      // From the click point, or the switch's centre when it's pressed with the keyboard
      const box = btn.getBoundingClientRect(), mouse = e.detail > 0;
      const x = mouse ? e.clientX : box.left + box.width / 2, y = mouse ? e.clientY : box.top + box.height / 2;
      const r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
      // The page snapshots drop the navbar's frosted blur, so it goes solid for the switch (site.css: theme-solid)
      root.classList.add("theme-solid");
      const swap = document.startViewTransition(function () { root.classList.add("theme-swap"); apply(dark); });
      swap.finished.finally(function () { root.classList.remove("theme-swap", "theme-solid"); });
      swap.ready.then(function () {
        root.animate({ clipPath: ["circle(0 at " + x + "px " + y + "px)", "circle(" + r + "px at " + x + "px " + y + "px)"] },
          { duration: 750, easing: "cubic-bezier(.77,0,.175,1)", pseudoElement: "::view-transition-new(root)" });
      }, function () {});
    } else {
      root.classList.add("theme-anim");
      apply(dark);
      setTimeout(function () { root.classList.remove("theme-anim"); }, 550);
    }
  });
})();

/* ---------- Active menu link: current page, or the section in view on the home page ---------- */
(function () {
  const nav = document.getElementById("navLinks");
  if (!nav) return;
  const here = location.pathname.replace(/^\/id(?=\/)/, "");
  const links = [...nav.querySelectorAll("a")];
  const sectionOf = a => { const m = a.getAttribute("href").match(/^(?:\/id)?\/#(.+)$/); return m && m[1]; };
  if (here !== "/") {
    const a = links.find(a => !sectionOf(a) && here.startsWith(a.getAttribute("href").replace(/^\/id/, "")))
      || (here.startsWith("/work/") && links.find(a => sectionOf(a) === "work"));
    if (a) {
      a.setAttribute("aria-current", "page");
      const sub = a.closest(".sub-menu"); // a submenu page also highlights its parent
      if (sub) sub.parentElement.querySelector("a").classList.add("is-active");
    }
    return;
  }
  const map = new Map();
  links.forEach(a => { const id = sectionOf(a); const el = id && document.getElementById(id); if (el) map.set(el, a); });
  if (!map.size || !("IntersectionObserver" in window)) return;
  const visible = new Set();
  const update = () => {
    let best = null;
    map.forEach((a, el) => { if (visible.has(el) && (!best || el.offsetTop > best.offsetTop)) best = el; });
    links.forEach(a => a.classList.toggle("is-active", !!best && map.get(best) === a));
  };
  const io = new IntersectionObserver(entries => {
    entries.forEach(e => e.isIntersecting ? visible.add(e.target) : visible.delete(e.target));
    update();
  }, { rootMargin: "-45% 0px -50% 0px" });
  map.forEach((a, el) => io.observe(el));
})();

/* ---------- Title lens: follows the mouse over the banner heading and text and the contact box heading, and inverts their colours (mouse only) ---------- */
(function () {
  // Never on phones or tablets: needs a real mouse and a desktop-size window
  const mouse = matchMedia("(hover:hover) and (pointer:fine) and (min-width:821px)");
  if (!HAS_MOUSE || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const TITLES = ".hero h1, .hero p.lead, .cta-card h2"; // home banner heading and text, and the contact box above the footer
  const lens = document.createElement("div");
  lens.className = "title-lens";
  lens.setAttribute("aria-hidden", "true");
  document.body.append(lens);
  const range = document.createRange();
  let mx = 0, my = 0, x = 0, y = 0, on = false, frame = 0;
  const follow = () => {
    x += (mx - x) * 0.2; y += (my - y) * 0.2;
    lens.style.translate = x + "px " + y + "px";
    frame = Math.abs(mx - x) > 0.1 || Math.abs(my - y) > 0.1 ? requestAnimationFrame(follow) : 0;
  };
  // Over the words themselves (not the empty space beside them, and not the red word)
  const overTitle = el => {
    const title = el instanceof Element && el.closest(TITLES);
    if (!title) return false;
    return [...title.childNodes].some(node => { // plain text only: skips the red <em> word and screen-reader text
      if (node.nodeType !== 3) return false;
      range.selectNode(node);
      return [...range.getClientRects()].some(r => mx >= r.left && mx <= r.right && my >= r.top - 6 && my <= r.bottom + 6); // 6px bridges the gap between lines
    });
  };
  const update = el => {
    const now = mouse.matches && overTitle(el);
    if (!now && !on) return;
    if (now && !on) { x = mx; y = my; }
    on = now;
    lens.classList.toggle("on", on);
    if (!frame) frame = requestAnimationFrame(follow);
  };
  let seen = false;
  addEventListener("pointermove", e => {
    if (e.pointerType !== "mouse" && e.pointerType !== "pen") return;
    seen = true; mx = e.clientX; my = e.clientY;
    update(e.target);
  }, { passive: true });
  addEventListener("scroll", () => { if (seen) update(document.elementFromPoint(mx, my)); }, { passive: true });
  document.documentElement.addEventListener("mouseleave", () => update(null));
})();

// Cookie notice. Google Analytics loads only after a visitor accepts; "Cookie settings" in the footer asks again.
(() => {
  const box = document.querySelector("[data-cookie]"), settings = document.querySelectorAll("[data-cookie-settings]"), root = document.documentElement;
  if (!box) return;
  const KEY = "analytics-consent";
  let answer = null;
  // saved as "yes 1766620800000": the time lets the notice ask again after 12 months
  try {
    const [a, at] = (localStorage.getItem(KEY) || "").split(" ");
    if (!at || Date.now() - at < 365 * 864e5) answer = a || null;
  } catch (e) {}
  const start = () => {
    if (window.dataLayer) return; // already running
    window.dataLayer = [];
    function gtag() { window.dataLayer.push(arguments); } // Google needs the arguments object, not an array
    gtag("js", new Date());
    const s = document.createElement("script");
    s.async = true;
    s.src = "https://www.googletagmanager.com/gtm.js?id=GTM-PRZQGFNB";
    document.head.append(s);
  };
  const wipe = () => document.cookie.split("; ").map(c => c.split("=")[0]).filter(n => /^_ga(_|$)/.test(n)).forEach(n =>
    ["", `;domain=${location.hostname}`].forEach(d => { document.cookie = `${n}=;path=/;max-age=0${d}`; }));
  const open = () => { box.hidden = false; };
  if (answer === "yes") start();
  else {
    wipe();
    if (answer !== "no") {
      // wait for the opening screen to finish
      if (!root.classList.contains("intro-on")) open();
      else new MutationObserver((_, o) => { if (!root.classList.contains("intro-on")) { o.disconnect(); open(); } }).observe(root, { attributes: true, attributeFilter: ["class"] });
    }
  }
  let asked = null; // the button that opened the notice: keyboard focus goes back there
  settings.forEach(s => s.addEventListener("click", () => { asked = s; open(); box.querySelector("button").focus({ preventScroll: true }); }));
  box.addEventListener("click", e => {
    const b = e.target.closest("[data-cookie-answer]");
    if (!b) return;
    const was = answer;
    answer = b.dataset.cookieAnswer;
    try { localStorage.setItem(KEY, `${answer} ${Date.now()}`); } catch (e) {}
    box.hidden = true;
    if (asked) asked.focus({ preventScroll: true });
    if (answer === "yes") start();
    else { window["ga-disable-G-4F5WN2JR5B"] = true; wipe(); if (was === "yes") location.reload(); } // reload stops a running Analytics; its cookies are cleared on load too
  });
})();
