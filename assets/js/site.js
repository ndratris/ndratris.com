// Shared script for ndratris.com pages
const IS_ID = document.documentElement.lang === "id";
const t = (en, id) => (IS_ID ? id : en);

// Hover roll on the header Contact button and the contact form Send button: split the label into letters
// (screen readers still get the plain text)
document.querySelectorAll(".nav-links .copy-btn, .btn-send").forEach(btn => {
  const host = btn.querySelector(".label") || btn;
  [...host.childNodes].forEach(node => {
    if (node.nodeType !== 3 || !node.textContent.trim()) return;
    const text = node.textContent.trim();
    const wrap = document.createElement("span");
    wrap.className = "roll"; wrap.setAttribute("aria-hidden", "true");
    [...text].forEach((ch, i) => {
      const c = document.createElement("span");
      c.className = "roll-ch"; c.style.setProperty("--i", i);
      c.textContent = ch === " " ? "\u00a0" : ch;
      wrap.appendChild(c);
    });
    const sr = document.createElement("span");
    sr.className = "visually-hidden"; sr.textContent = text;
    node.replaceWith(sr, wrap);
  });
});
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
    img.src = heroPhoto.dataset.photo || "/assets/hendra.jpg"; // the build adds a WebP version
  }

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
  requestAnimationFrame(() => requestAnimationFrame(() => {
    if (heroPhoto) show(heroPhoto, 0);
    document.querySelectorAll(".hero-text > .rv").forEach((el, i) => show(el, 120 + i * 70));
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

// Contact form popup: "Start a conversation" opens the form in a dialog on pages without one
(() => {
  const modal = document.getElementById("contactModal");
  if (!modal || typeof modal.showModal !== "function") return; // old browsers follow the link to /#contact
  const root = document.documentElement;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  let opener = null;
  const open = e => {
    e.preventDefault();
    opener = e.currentTarget;
    modal.classList.remove("closing");
    modal.showModal();
    root.classList.add("modal-open");
    const first = modal.querySelector("input:not([tabindex='-1'])");
    if (first) first.focus({ preventScroll: true });
  };
  const finish = () => { if (modal.open) modal.close(); };
  // Runs however the dialog closes (button, outside click, Esc, or the browser closing it itself)
  modal.addEventListener("close", () => {
    modal.classList.remove("closing");
    root.classList.remove("modal-open");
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
    if (meta) meta.setAttribute("content", dark ? "#111111" : "#F5F5F3");
    if (btn) {
      btn.setAttribute("aria-checked", String(dark));
      btn.title = dark ? t("Switch to light mode", "Beralih ke mode terang") : t("Switch to dark mode", "Beralih ke mode gelap");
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
    if (a) a.setAttribute("aria-current", "page");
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
