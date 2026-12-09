// Shared script for ndratris.com pages
  const EMAIL = "teknikhendra@gmail.com";

  // Copy email buttons (fallback to mailto)
  document.querySelectorAll("[data-copy]").forEach(btn => {
    btn.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(EMAIL);
        btn.classList.add("copied");
        setTimeout(() => btn.classList.remove("copied"), 1800);
      } catch (e) {
        window.location.href = "mailto:" + EMAIL;
      }
    });
  });

  // Shrink the header into a floating bar once the page scrolls
  const headerEl = document.querySelector("header");
  const onScroll = () => headerEl.classList.toggle("scrolled", window.scrollY > 24);
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  // Mobile menu
  const toggle = document.getElementById("menuToggle");
  const links = document.getElementById("navLinks");
  if (toggle) toggle.addEventListener("click", () => {
    const open = links.classList.toggle("open");
    document.body.classList.toggle("menu-open", open);
    toggle.setAttribute("aria-expanded", open);
  });
  links.querySelectorAll("a").forEach(a => a.addEventListener("click", () => {
    links.classList.remove("open");
    document.body.classList.remove("menu-open");
    toggle.setAttribute("aria-expanded", false);
  }));

  // Hide the placeholder once a real photo exists
  const heroPhoto = document.getElementById("heroPhoto");
  if (heroPhoto) {
    const img = new Image();
    img.onload = () => heroPhoto.classList.add("has-photo");
    img.src = "/assets/hendra.jpg";
  }

  // Scroll reveal: children of [data-stagger] animate one by one; items that
  // enter the screen together are staggered so each section builds up in order
  document.querySelectorAll("[data-stagger]").forEach(box => [...box.children].forEach(c => c.classList.add("rv")));
  const show = (el, delay) => {
    el.style.setProperty("--d", delay + "ms");
    el.classList.add("in");
    setTimeout(() => el.style.removeProperty("--d"), delay + 1300); // keep hover effects instant afterwards
  };
  const io = new IntersectionObserver(entries => {
    let i = 0;
    entries.filter(e => e.isIntersecting)
      .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top || a.boundingClientRect.left - b.boundingClientRect.left)
      .forEach(e => { show(e.target, Math.min(i++, 6) * 110); io.unobserve(e.target); });
  }, { threshold: 0.15, rootMargin: "0px 0px -8% 0px" });
  document.querySelectorAll(".reveal, .rv").forEach(el => { if (!el.closest(".hero")) io.observe(el); });
  // Safety net: after fast scrolls or menu jumps, show anything already scrolled past
  let sweep = 0;
  window.addEventListener("scroll", () => {
    if (sweep) return;
    sweep = requestAnimationFrame(() => {
      sweep = 0;
      document.querySelectorAll(".reveal:not(.in), .rv:not(.in)").forEach(el => {
        if (!el.closest(".hero") && el.getBoundingClientRect().top < innerHeight * 0.9) { show(el, 0); io.unobserve(el); }
      });
    });
  }, { passive: true });

  // Load card photos only when they come near the screen
  const bgIO = new IntersectionObserver(entries => entries.forEach(e => {
    if (!e.isIntersecting) return;
    e.target.style.setProperty("--img", `url("${e.target.dataset.bg}")`);
    bgIO.unobserve(e.target);
  }), { rootMargin: "600px 0px" });
  document.querySelectorAll("[data-bg]").forEach(el => bgIO.observe(el));

  // Hero builds in on load
  requestAnimationFrame(() => requestAnimationFrame(() => {
    if (heroPhoto) show(heroPhoto, 0);
    document.querySelectorAll(".hero-text > .rv").forEach((el, i) => show(el, 150 + i * 110));
  }));

  // Count-up numbers in the stats strip
  const counts = document.querySelectorAll(".count");
  if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    counts.forEach(el => { el.textContent = "0"; });
    const countIO = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        countIO.unobserve(entry.target);
        entry.target.querySelectorAll(".count").forEach(el => {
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

  const yearEl = document.getElementById("year");
  if (yearEl) yearEl.textContent = new Date().getFullYear();

// Contact form → Contact Form 7 REST API on the headless WordPress.
// Until the CMS is live (FORM_ID placeholder), it opens a pre-filled email instead.
const form = document.getElementById("contactForm");
if (form) {
  const status = form.querySelector(".form-status");
  const setStatus = (msg, cls) => { status.className = "form-status " + (cls || ""); status.innerHTML = msg; };
  const clearErrors = () => form.querySelectorAll(".field").forEach(f => {
    f.classList.remove("invalid"); const e = f.querySelector(".err"); if (e) e.textContent = "";
  });
  const fieldError = (name, msg) => {
    const el = form.querySelector(`[name="${name}"]`); if (!el) return;
    const f = el.closest(".field"); f.classList.add("invalid");
    f.querySelector(".err").textContent = msg; el.setAttribute("aria-invalid", "true");
  };
  const mailtoLink = d => "mailto:" + EMAIL +
    "?subject=" + encodeURIComponent("Web project enquiry — " + d.get("your-service")) +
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
      fieldError(el.name, el.validity.valueMissing ? "Please fill this in." : "Please enter a valid email address.");
      firstBad = firstBad || el;
    });
    if (firstBad) { firstBad.focus(); setStatus("Please check the highlighted fields.", "bad"); return; }

    const data = new FormData(form);
    if (data.get("website")) { form.reset(); setStatus("Thanks! Your message has been sent.", "ok"); return; } // bot filled the honeypot
    data.delete("website");

    const id = form.dataset.formId, endpoint = form.dataset.endpoint;
    if (!id || id === "FORM_ID") { // CMS not connected yet
      window.location.href = mailtoLink(data);
      setStatus("Your email app should open with the message ready to send.", "ok");
      return;
    }
    data.append("_wpcf7", id);
    data.append("_wpcf7_unit_tag", `wpcf7-f${id}-o1`);
    data.append("_wpcf7_locale", "en_US");
    data.append("_wpcf7_container_post", "0");

    form.classList.add("sending");
    setStatus("Sending…");
    try {
      const res = await fetch(endpoint, { method: "POST", body: data, headers: { Accept: "application/json" } });
      const out = await res.json();
      if (out.status === "mail_sent") {
        form.reset(); form.classList.add("sent");
        setStatus(out.message || "Thanks! Your message has been sent. I’ll reply soon.", "ok");
      } else if (out.status === "validation_failed" && Array.isArray(out.invalid_fields)) {
        out.invalid_fields.forEach(f => fieldError(f.field || f.into?.split(".").pop(), f.message));
        setStatus(out.message || "Please check the highlighted fields.", "bad");
      } else {
        throw new Error(out.status || "send_failed");
      }
    } catch (err) {
      setStatus(`Sorry, the message couldn’t be sent. Please <a href="${mailtoLink(data).replace(/"/g, "&quot;")}">email me directly</a> instead.`, "bad");
    } finally {
      form.classList.remove("sending");
    }
  });
}

// Smooth, eased scrolling for menu and in-page links (/#section or #section)
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const headerOffset = () => (document.querySelector("header")?.offsetHeight || 0) + 24;
const ease = t => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2); // easeInOutCubic
let scrollAnim = 0;
const smoothTo = target => {
  const startY = window.scrollY;
  const endY = Math.max(0, Math.min(
    target.getBoundingClientRect().top + startY - headerOffset(),
    document.documentElement.scrollHeight - innerHeight));
  if (reduceMotion.matches) { window.scrollTo(0, endY); return; }
  const dist = endY - startY, dur = Math.min(1100, Math.max(550, Math.abs(dist) * 0.45));
  const t0 = performance.now();
  cancelAnimationFrame(scrollAnim);
  document.documentElement.style.scrollBehavior = "auto"; // let the script drive the motion
  const step = now => {
    const p = Math.min(1, (now - t0) / dur);
    window.scrollTo(0, startY + dist * ease(p));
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
    if (meta) meta.setAttribute("content", dark ? "#111111" : "#FBF8F3");
    if (btn) {
      btn.setAttribute("aria-checked", String(dark));
      btn.title = dark ? "Switch to light mode" : "Switch to dark mode";
    }
  }
  apply(root.getAttribute("data-theme") === "dark");
  if (!btn) return;
  btn.addEventListener("click", function () {
    const dark = root.getAttribute("data-theme") !== "dark";
    try { localStorage.setItem("theme", dark ? "dark" : "light"); } catch (e) {}
    const reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (document.startViewTransition && !reduce) {
      document.startViewTransition(function () { apply(dark); });
    } else {
      root.classList.add("theme-anim");
      apply(dark);
      setTimeout(function () { root.classList.remove("theme-anim"); }, 550);
    }
  });
})();
