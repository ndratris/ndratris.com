(() => {
  const $ = (id) => document.getElementById(id), form = document.querySelector('.request'), help = $('help');
  const iso = (d) => new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
  const say = (d) => new Date(d + 'T12:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
  // Calendar: replaces the browser's own date popup, one month at a time
  const at12 = (s) => new Date(s + 'T12:00'), plus = (s, n) => { const d = at12(s); d.setDate(d.getDate() + n); return iso(d); };
  const short = (s) => at12(s).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  const el = (tag, cls, props = {}) => Object.assign(document.createElement(tag), { className: cls }, props);
  const today = iso(new Date()), cals = {};
  const closeAll = () => Object.values(cals).forEach((x) => x.close());
  const makeCal = (id, title) => {
    const input = $(id), field = input.parentElement, label = field.querySelector('label');
    const btn = el('button', 'date', { type: 'button', id: id + '-btn' }), panel = el('div', 'cal', { id: id + '-cal', hidden: true });
    btn.setAttribute('aria-haspopup', 'dialog'); btn.setAttribute('aria-expanded', 'false'); btn.setAttribute('aria-controls', panel.id); btn.setAttribute('aria-describedby', 'help');
    panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-label', title + ' date');
    input.type = 'hidden'; label.htmlFor = btn.id; field.append(btn, panel);
    let cursor = today;
    const min = () => (id === 'out' ? plus($('in').value || today, 1) : today);
    const show = () => { btn.textContent = input.value ? short(input.value) : 'Add date'; btn.setAttribute('aria-label', title + ', ' + (input.value ? say(input.value) : 'choose a date')); };
    const month = (n) => { const d = at12(cursor), day = d.getDate(); d.setDate(1); d.setMonth(d.getMonth() + n); const last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate(); d.setDate(Math.min(day, last)); cursor = iso(d); if (cursor < min()) cursor = min(); };
    const draw = (focus) => {
      const first = cursor.slice(0, 8) + '01', lead = (at12(first).getDay() + 6) % 7, days = new Date(+cursor.slice(0, 4), +cursor.slice(5, 7), 0).getDate();
      const head = el('div', 'cal__head'), grid = el('div', 'cal__grid');
      const step = (n, name, path) => { const b = el('button', 'cal__step', { type: 'button', innerHTML: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${path}"/></svg>` }); b.setAttribute('aria-label', name); b.disabled = n < 0 && first <= min(); b.onclick = () => { month(n); draw(); const again = panel.querySelectorAll('.cal__step')[n < 0 ? 0 : 1]; (again.disabled ? panel.querySelector('[tabindex="0"]') : again).focus(); }; return b; };
      const name = el('p', 'cal__month', { textContent: at12(first).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }) }); name.setAttribute('aria-live', 'polite');
      head.append(step(-1, 'Previous month', 'm15 18-6-6 6-6'), name, step(1, 'Next month', 'm9 18 6-6-6-6'));
      ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'].forEach((d) => { const s = el('span', 'cal__dow', { textContent: d }); s.setAttribute('aria-hidden', 'true'); grid.append(s); });
      for (let n = 1; n <= days; n++) {
        const date = first.slice(0, 8) + String(n).padStart(2, '0'), b = el('button', 'cal__day', { type: 'button', textContent: n, disabled: date < min(), tabIndex: date === cursor ? 0 : -1 });
        if (n === 1) b.style.gridColumnStart = lead + 1;
        b.dataset.date = date; b.setAttribute('aria-label', say(date));
        if (date === input.value) b.setAttribute('aria-pressed', 'true');
        if ($('in').value && $('out').value && date >= $('in').value && date <= $('out').value) b.classList.add('is-stay');
        if (date === $('in').value || date === $('out').value) b.classList.add('is-end');
        b.onclick = () => pick(date);
        grid.append(b);
      }
      panel.replaceChildren(head, grid);
      if (focus) panel.querySelector('[tabindex="0"]').focus({ preventScroll: true });
    };
    const pick = (date) => {
      input.value = date; btn.removeAttribute('aria-invalid');
      if (id === 'in' && $('out').value <= date) $('out').value = plus(date, 1);
      Object.values(cals).forEach((x) => x.show());
      closeAll();
      if (id === 'in') cals.out.open(); else btn.focus({ preventScroll: true });
    };
    const open = () => {
      closeAll(); cursor = input.value && input.value >= min() ? input.value : min();
      panel.hidden = false; panel.classList.remove('is-up'); btn.setAttribute('aria-expanded', 'true'); draw(true);
      const box = panel.getBoundingClientRect(), room = btn.getBoundingClientRect().top;
      if (!matchMedia('(max-width: 40rem)').matches && box.bottom > innerHeight && room > box.height + 40) panel.classList.add('is-up'); else panel.scrollIntoView({ block: 'nearest' });
    };
    const close = () => { panel.hidden = true; btn.setAttribute('aria-expanded', 'false'); };
    btn.addEventListener('click', () => (panel.hidden ? open() : close()));
    panel.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') { close(); btn.focus(); return; }
      const move = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key], page = { PageUp: -1, PageDown: 1 }[e.key];
      if (!e.target.matches('.cal__day') || !(move || page)) return;
      e.preventDefault();
      if (page) month(page); else { const to = plus(cursor, move); if (to >= min()) cursor = to; }
      draw(true);
    });
    show();
    cals[id] = { open, close, show, btn };
  };
  makeCal('in', 'Check in'); makeCal('out', 'Check out');
  document.addEventListener('pointerdown', (e) => { if (!e.target.closest('.field')) closeAll(); });
  form.addEventListener('focusin', (e) => { if (!e.target.closest('.field')) closeAll(); });
  document.querySelectorAll('[data-room]').forEach((a) => a.addEventListener('click', () => { $('room').value = a.dataset.room; }));
  // Hero slideshow: moves on by itself until the visitor uses an arrow
  const hero = document.querySelector('.hero'), frame = hero.querySelector('.hero__photo'), shots = [...frame.querySelectorAll('img')], arrows = [...frame.querySelectorAll('.hero__arrow')];
  let at = 0, busy = false, auto = !matchMedia('(prefers-reduced-motion: reduce)').matches;
  const go = (step) => {
    const to = (at + step + shots.length) % shots.length;
    if (!shots[to].complete || !shots[to].naturalWidth) return;
    shots.forEach((s) => s.classList.remove('is-out'));
    frame.classList.toggle('is-back', step < 0);
    void frame.offsetWidth; // place the incoming photo on its side before it moves
    shots[at].classList.replace('is-on', 'is-out');
    shots[to].classList.add('is-on');
    at = to;
  };
  arrows.forEach((b) => {
    b.hidden = false;
    b.addEventListener('click', () => { auto = false; go(Number(b.dataset.step)); });
    b.addEventListener('pointerenter', () => { busy = true; });
    b.addEventListener('pointerleave', () => { busy = false; });
  });
  hero.addEventListener('focusin', () => { busy = true; });
  hero.addEventListener('focusout', () => { busy = false; });
  setInterval(() => { if (auto && !busy && !document.hidden) go(1); }, 5000);

  // Header: slides down and stays once 20% of the page is scrolled, slides away again above that
  const nav = document.querySelector('.nav');
  let ticking = false;
  const release = () => { nav.classList.remove('is-fixed', 'is-ready', 'is-down'); document.body.style.paddingTop = ''; };
  const place = () => {
    ticking = false;
    const past = scrollY >= (document.documentElement.scrollHeight - innerHeight) * 0.2, fixed = nav.classList.contains('is-fixed');
    if (past && !fixed) {
      document.body.style.paddingTop = nav.offsetHeight + 'px'; // keeps the page from jumping
      nav.classList.add('is-fixed');
      nav.getBoundingClientRect(); // start from above the screen
      nav.classList.add('is-ready', 'is-down');
    } else if (past) nav.classList.add('is-down');
    else if (fixed) { nav.classList.remove('is-down'); if (scrollY <= nav.offsetHeight) release(); }
  };
  nav.addEventListener('transitionend', (e) => { if (e.target === nav && !nav.classList.contains('is-down')) release(); });
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(place); } }, { passive: true });
  addEventListener('resize', () => { if (nav.classList.contains('is-fixed')) document.body.style.paddingTop = nav.offsetHeight + 'px'; });
  place();

  // Scroll reveal: each part fades up once as it comes into view
  const groups = ['#rooms h2', '.room', '.band.last h2', '.facts div', '.split h2', '.kit li', '.meal > *', '.plates > *', '.guests blockquote', '.scores > div', '.scores__note', '.place > *', 'footer .container > *'];
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -12% 0px' });
  const ioEnd = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('is-in'); ioEnd.unobserve(e.target); } }));
  groups.forEach((g) => document.querySelectorAll(g).forEach((el, i) => {
    el.dataset.reveal = ''; el.style.setProperty('--i', i);
    (g.startsWith('footer') ? ioEnd : io).observe(el);
  }));

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const bad = ['in', 'out'].filter((k) => !$(k).value || $(k).value < today || (k === 'out' && $('out').value <= $('in').value));
    ['in', 'out'].forEach((k) => cals[k].btn.setAttribute('aria-invalid', bad.includes(k)));
    help.classList.toggle('is-error', bad.length > 0);
    if (bad.length) { help.textContent = 'Choose a check-in date from today and a later check-out date.'; cals[bad[0]].btn.focus(); return; }
    const text = `Hello Senja Palm, I would like to book.\nCheck in: ${say($('in').value)}\nCheck out: ${say($('out').value)}\nGuests: ${$('guests').value}\nRoom: ${$('room').value}\nIs it available, and what is the rate?`;
    // Demo: shows the message here. A real site opens WhatsApp with it.
    help.textContent = 'This is a demo, so nothing is sent. On your website, WhatsApp opens with this message:\n\n' + text;
  });
})();
