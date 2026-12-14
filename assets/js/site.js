/* Energy for Resilience MPTF — site interactions. No dependencies. */
{
  'use strict';
  const d = document, root = d.documentElement, body = d.body;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(pointer: fine)').matches;
  const $ = (s, c = d) => c.querySelector(s);
  const $$ = (s, c = d) => Array.from(c.querySelectorAll(s));
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const esc = s => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  window.EFR_READY = true;
  const picker = $('[data-language]');
  if (picker) {
    window.addEventListener('pageshow', () => { picker.value = root.lang; });
    picker.addEventListener('change', () => {
      const target = new URL(picker.selectedOptions[0].dataset.href, location.origin);
      if (target.origin !== location.origin) return;
      target.search = location.search;
      target.hash = location.hash;
      location.assign(target.href);
    });
  }
  // Text in the page's language (set by the layout); English if missing.
  const T = Object.assign({
    dragHint: 'Drag across the photo to light it', photo: 'Photo: ', error: 'That did not go through. Please try again in a moment.',
    openMenu: 'Open menu', closeMenu: 'Close menu', seat: 'Seat {n}', seats: 'Seats {list}', and: ' and ',
    about: { un: 'One of two seats for UN Participating Organizations.', co: 'One of two seats for contributors to the Fund.', ngo: 'The seat for an NGO or civil society organization.', gov: 'The seat for a regional or national entity or government.' },
    typeName: { un: 'UN organizations', co: 'Contributors', ngo: 'Civil society', gov: 'Governments' },
    outTitle: 'Stepping out of a decision', outText: "When a member's own organization proposes a project, it steps out of the decision on that project. The other members decide by consensus.", outSeat: 'Seat 2: stepping out of this decision'
  }, window.EFR_T || {});
  const lang = root.lang || 'en', rtl = root.dir === 'rtl';
  const numLocale = lang === 'fr' ? 'fr-FR' : lang === 'ar' ? 'ar-u-nu-latn' : 'en-US';
  const fill = (str, v) => str.replace(/\{(\w+)\}/g, (m, k) => (k in v ? v[k] : m));
  root.classList.remove('reveal-all');

  /* ---------- word-by-word headings ---------- */
  $$('[data-split]').forEach(el => {
    // Split on ordinary spaces only: a no-break space (French punctuation) keeps its words together.
    const words = el.textContent.trim().split(/[ \t\n\r]+/);
    el.innerHTML = words.map((w, i) => `<span class="wd"><span style="--i:${i}">${esc(w)}</span></span>`).join(' ');
  });

  /* ---------- reveal on scroll ---------- */
  const revealSel = '[data-reveal],[data-split],[data-reveal-self],[data-wheel],.cap-bar';
  const onReveal = new Map();
  const revealer = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      e.target.classList.add('in');
      revealer.unobserve(e.target);
      const fn = onReveal.get(e.target);
      if (fn) fn();
    });
  }, { threshold: 0.14, rootMargin: '0px 0px -6% 0px' });
  $$(revealSel).forEach(el => revealer.observe(el));

  /* ---------- counters ---------- */
  const fmt = (v, dec) => v.toLocaleString(numLocale, { minimumFractionDigits: dec, maximumFractionDigits: dec, useGrouping: false });
  const countUp = el => {
    const end = parseFloat(el.dataset.count), end2 = el.dataset.to2 ? parseFloat(el.dataset.to2) : null;
    const dec = parseInt(el.dataset.dec || '0', 10), pre = el.dataset.pre || '', suf = el.dataset.suf || '';
    // A figure with its words set apart (.n holds the number) counts only the number.
    const target = el.querySelector('.n') || el, whole = target === el;
    const final = target.textContent;
    if (reduce) return;
    const t0 = performance.now(), dur = 1700;
    const tick = now => {
      const p = clamp((now - t0) / dur, 0, 1), k = 1 - Math.pow(2, -10 * p);
      const num = end2 !== null ? `${fmt(end * k, dec)}–${fmt(end2 * k, dec)}` : fmt(end * k, dec);
      target.textContent = whole ? `${pre}${num}${suf}` : num;
      if (p < 1) requestAnimationFrame(tick); else target.textContent = final;
    };
    requestAnimationFrame(tick);
  };
  const counterObs = new IntersectionObserver(entries => {
    entries.forEach(e => { if (e.isIntersecting) { countUp(e.target); counterObs.unobserve(e.target); } });
  }, { threshold: 0.6 });
  $$('[data-count]').forEach(el => counterObs.observe(el));

  /* ---------- header, progress, menu ---------- */
  const hdr = $('[data-header]'), prog = $('.progress'), hero = $('.hero');
  const overMode = hdr && hdr.hasAttribute('data-over');
  let lastY = scrollY, menuOpen = false, ticking = false;
  const chips = $('[data-chips]');
  let updateChips = () => {};
  if (chips) root.style.scrollPaddingTop = '170px';

  const parallaxEls = reduce ? [] : $$('[data-parallax]');
  const journey = $('[data-journey]');
  const steps = journey ? $$('[data-step]', journey) : [];

  function frame() {
    ticking = false;
    const y = scrollY, vh = innerHeight;
    if (hdr) {
      if (overMode) {
        const past = y > (hero ? hero.offsetHeight - 110 : 400);
        hdr.classList.toggle('over', !past);
        hdr.classList.toggle('solid', past);
      }
      const hide = y > lastY + 2 && y > 240 && !menuOpen;
      const show = y < lastY - 2 || y <= 240;
      if (hide) hdr.classList.add('hide');
      else if (show) hdr.classList.remove('hide');
      body.classList.toggle('hdr-shown', !hdr.classList.contains('hide'));
    }
    lastY = y;
    if (prog) prog.style.setProperty('--p', clamp(y / Math.max(1, root.scrollHeight - vh), 0, 1).toFixed(4));
    parallaxEls.forEach(el => {
      const r = el.getBoundingClientRect();
      if (r.bottom < -200 || r.top > vh + 200) return;
      const lim = r.height * 0.09;
      el.style.setProperty('--py', clamp((r.top + r.height / 2 - vh / 2) * -0.12, -lim, lim).toFixed(1) + 'px');
    });
    if (journey) {
      const r = journey.getBoundingClientRect();
      const p = clamp((vh * 0.78 - r.top) / (r.height + vh * 0.3), 0, 1);
      journey.style.setProperty('--jp', p.toFixed(3));
      steps.forEach((s, i) => s.classList.toggle('lit', p >= (i + 0.35) / steps.length));
    }
    if (chips) updateChips();
  }
  const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(frame); } };
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll);
  frame();

  const menuBtn = $('.menu-btn'), panel = $('#menu');
  const setMenu = open => {
    menuOpen = open;
    root.classList.toggle('menu-open', open);
    if (menuBtn) { menuBtn.setAttribute('aria-expanded', open); menuBtn.setAttribute('aria-label', open ? T.closeMenu : T.openMenu); }
    if (panel) panel.setAttribute('aria-hidden', !open);
    body.style.overflow = open ? 'hidden' : '';
    if (open && hdr) hdr.classList.remove('hide');
  };
  if (menuBtn) menuBtn.addEventListener('click', () => setMenu(!menuOpen));
  if (panel) $$('a', panel).forEach(a => a.addEventListener('click', () => setMenu(false)));
  addEventListener('keydown', e => { if (e.key === 'Escape' && menuOpen) { setMenu(false); menuBtn.focus(); } });

  /* ---------- magnetic buttons and card spotlights ---------- */
  if (fine && !reduce) {
    $$('[data-magnetic]').forEach(b => {
      b.addEventListener('pointermove', e => {
        const r = b.getBoundingClientRect();
        b.style.setProperty('--bx', ((e.clientX - r.left - r.width / 2) * 0.22).toFixed(1) + 'px');
        b.style.setProperty('--by', ((e.clientY - r.top - r.height / 2) * 0.32).toFixed(1) + 'px');
      });
      b.addEventListener('pointerleave', () => { b.style.setProperty('--bx', '0px'); b.style.setProperty('--by', '0px'); });
    });
    $$('.spot').forEach(s => s.addEventListener('pointermove', e => {
      const r = s.getBoundingClientRect();
      s.style.setProperty('--mx', (e.clientX - r.left) + 'px');
      s.style.setProperty('--my', (e.clientY - r.top) + 'px');
    }));
  }

  /* ---------- flagship 1: light the scene ---------- */
  const lit = $('[data-light]');
  if (lit) {
    const im = $('img', lit), hint = $('[data-hint]', lit);
    if (hint && !fine) hint.textContent = T.dragHint;
    const bulb = { fx: 0.215, fy: 0.31 };
    let bx = 0, by = 0, cx = 0, cy = 0, tx = 0, ty = 0, follow = false, visible = true, t = 0, raf = 0;
    const place = () => {
      const W = lit.clientWidth, H = lit.clientHeight;
      const nw = im.naturalWidth || 2600, nh = im.naturalHeight || 1463;
      const s = Math.max(W / nw, H / nh), dw = nw * s, dh = nh * s;
      bx = (W - dw) * 0.12 + bulb.fx * dw;
      by = (H - dh) * 0.40 + bulb.fy * dh;
      lit.style.setProperty('--lr', Math.round(clamp(W * 0.36, 260, 560)) + 'px');
      if (!follow) { tx = bx; ty = by; }
      if (!cx) { cx = bx; cy = by; }
      paint();
    };
    const paint = () => { lit.style.setProperty('--lx', cx.toFixed(1) + 'px'); lit.style.setProperty('--ly', cy.toFixed(1) + 'px'); };
    const loop = () => {
      raf = 0;
      if (!visible) return;
      t += 0.016;
      const ix = follow ? tx : bx + Math.sin(t * 0.7) * 34;
      const iy = follow ? ty : by + Math.cos(t * 0.53) * 22;
      cx += (ix - cx) * 0.1; cy += (iy - cy) * 0.1;
      paint();
      raf = requestAnimationFrame(loop);
    };
    const start = () => { if (!raf && !reduce) raf = requestAnimationFrame(loop); };
    const point = e => {
      const r = lit.getBoundingClientRect();
      tx = e.clientX - r.left; ty = e.clientY - r.top; follow = true;
      lit.classList.add('touched');
      if (reduce) { cx = tx; cy = ty; paint(); }
    };
    lit.addEventListener('pointermove', point);
    lit.addEventListener('pointerdown', point);
    lit.addEventListener('pointerleave', () => { follow = false; if (reduce) { cx = bx; cy = by; paint(); } });
    new IntersectionObserver(es => { visible = es[0].isIntersecting; if (visible) start(); }).observe(lit);
    if (im.complete) place(); else im.addEventListener('load', place);
    addEventListener('resize', place);
    requestAnimationFrame(() => lit.style.setProperty('--hs', '1'));
    start();
  }

  /* ---------- flagship 2: outcome wheel ---------- */
  const ww = $('[data-wheel-wrap]');
  if (ww) {
    const wheel = $('[data-wheel]', ww), quarters = $$('.wq', ww), rows = $$('.olist button', ww);
    let cur = null, timer = 0, auto = !reduce;
    const set = k => {
      cur = k;
      wheel.classList.toggle('has-active', k !== null);
      quarters.forEach(b => { const on = +b.dataset.k === k; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
      rows.forEach(b => b.setAttribute('aria-pressed', +b.dataset.k === k));
    };
    const stop = () => { auto = false; clearInterval(timer); };
    const pick = k => { stop(); set(k); };
    quarters.forEach(b => {
      b.addEventListener('click', () => pick(+b.dataset.k));
      if (fine) b.addEventListener('pointerenter', () => pick(+b.dataset.k));
    });
    rows.forEach(b => b.addEventListener('click', () => pick(+b.dataset.k)));
    onReveal.set(wheel, () => {
      setTimeout(() => {
        set(0);
        if (auto) timer = setInterval(() => { if (auto) set((cur + 1) % 4); }, 3400);
      }, reduce ? 0 : 1100);
    });
  }

  /* ---------- flagship 3: photo viewer ---------- */
  const gallery = $('[data-gallery]'), lb = $('[data-lightbox]');
  if (gallery && lb) {
    const tiles = $$('.tile', gallery), lbImg = $('[data-lb-img]', lb), cap = $('[data-lb-cap]', lb), cred = $('[data-lb-credit]', lb);
    const closeBtn = $('[data-lb-close]', lb);
    let i = 0, opener = null, sx = null;
    const show = n => {
      i = (n + tiles.length) % tiles.length;
      const t = tiles[i], src = $('img', t);
      lbImg.classList.remove('ready');
      lbImg.onload = () => lbImg.classList.add('ready');
      lbImg.src = src.currentSrc || src.src; lbImg.alt = src.alt;
      cap.textContent = $('.cap', t).textContent;
      cred.textContent = T.photo + (t.dataset.credit || '');
      if (lbImg.complete) requestAnimationFrame(() => lbImg.classList.add('ready'));
    };
    const open = n => { opener = tiles[n]; show(n); lb.classList.add('open'); lb.setAttribute('aria-hidden', 'false'); body.style.overflow = 'hidden'; closeBtn.focus(); };
    const close = () => { lb.classList.remove('open'); lb.setAttribute('aria-hidden', 'true'); body.style.overflow = ''; if (opener) opener.focus(); };
    tiles.forEach((t, n) => t.addEventListener('click', () => open(n)));
    closeBtn.addEventListener('click', close);
    $('[data-lb-prev]', lb).addEventListener('click', () => show(i - 1));
    $('[data-lb-next]', lb).addEventListener('click', () => show(i + 1));
    lb.addEventListener('click', e => { if (e.target === lb || e.target.tagName === 'FIGURE') close(); });
    lb.addEventListener('pointerdown', e => { sx = e.clientX; });
    lb.addEventListener('pointerup', e => { if (sx !== null && Math.abs(e.clientX - sx) > 50) show(i + ((e.clientX < sx) !== rtl ? 1 : -1)); sx = null; });
    addEventListener('keydown', e => {
      if (!lb.classList.contains('open')) return;
      if (e.key === 'Escape') close();
      if (e.key === 'ArrowRight') show(i + (rtl ? -1 : 1));
      if (e.key === 'ArrowLeft') show(i + (rtl ? 1 : -1));
      if (e.key === 'Tab') {
        const f = $$('button', lb), first = f[0], last = f[f.length - 1];
        if (e.shiftKey && d.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && d.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
  }

  /* ---------- call page: section chips ---------- */
  if (chips) {
    const links = $$('a', chips), ind = $('.ind', chips), strip = $('.w', chips);
    const secs = links.map(a => $(a.hash));
    let active = null;
    updateChips = () => {
      let on = null;
      secs.forEach((s, n) => { if (s && s.getBoundingClientRect().top <= 200) on = n; });
      if (on === active) return;
      active = on;
      links.forEach((a, n) => a.classList.toggle('on', n === on));
      if (on === null) { ind.style.opacity = 0; return; }
      const a = links[on];
      ind.style.opacity = 1;
      ind.style.width = a.offsetWidth + 'px';
      ind.style.transform = `translateX(${a.offsetLeft}px)`;
      const left = a.offsetLeft - strip.clientWidth / 2 + a.offsetWidth / 2;
      strip.scrollTo({ left, behavior: reduce ? 'auto' : 'smooth' });
    };
    updateChips();
  }

  /* ---------- flagship 4: can we apply? ---------- */
  const ck = $('[data-checker]');
  if (ck) {
    const qs = $$('.cq', ck), bars = $$('.steps-bar i', ck);
    const back = $('[data-back]', ck), restart = $('[data-restart]', ck), cta = $('[data-cta]', ck);
    // trail holds each question shown and the answer that led to it; answers decide the result and which notes it shows
    let trail = [{ id: 'po', set: null }];
    const answers = () => Object.fromEntries(trail.filter(t => t.set).map(t => t.set.split('=')));
    const show = id => {
      const a = answers();
      if (id === '@result') id = 'res-' + a.route;
      qs.forEach(q => q.classList.toggle('on', q.dataset.q === id));
      const q = qs.find(x => x.dataset.q === id);
      const isRes = id.startsWith('res');
      const done = isRes ? bars.length : Number(q.dataset.stage || 0);
      bars.forEach((b, n) => b.classList.toggle('done', n < done));
      back.hidden = trail.length <= 1;
      restart.hidden = !isRes; cta.hidden = !isRes;
      if (isRes) {
        let i = 0;
        $$('li', q).forEach(li => {
          const cond = li.dataset.if;
          const on = !cond || (([k, v]) => v.split('|').includes(a[k]))(cond.split('='));
          li.hidden = !on;
          if (on) li.style.setProperty('--i', i++);
        });
      }
      $$('.opt', q).forEach(o => o.classList.remove('pick'));
      const focusEl = isRes ? $('.qt', q) : $('.opt', q);
      if (focusEl) { if (isRes) focusEl.setAttribute('tabindex', '-1'); focusEl.focus({ preventScroll: true }); }
    };
    $$('.opt', ck).forEach(o => o.addEventListener('click', () => {
      o.classList.add('pick');
      setTimeout(() => { trail.push({ id: o.dataset.go, set: o.dataset.set || null }); show(o.dataset.go); }, reduce ? 0 : 260);
    }));
    back.addEventListener('click', () => { if (trail.length > 1) trail.pop(); show(trail[trail.length - 1].id); });
    restart.addEventListener('click', () => { trail = [{ id: 'po', set: null }]; show('po'); });
  }

  /* ---------- questions: smooth accordion ---------- */
  $$('[data-faq] details').forEach(det => {
    const sum = $('summary', det), bodyEl = $('.body', det);
    sum.addEventListener('click', e => {
      if (reduce || !bodyEl.animate) return;
      e.preventDefault();
      if (det.open) {
        const a = bodyEl.animate([{ height: bodyEl.offsetHeight + 'px', opacity: 1 }, { height: '0px', opacity: 0 }], { duration: 420, easing: 'cubic-bezier(.16,1,.3,1)' });
        a.onfinish = () => { det.open = false; };
      } else {
        det.open = true;
        const h = bodyEl.offsetHeight;
        bodyEl.animate([{ height: '0px', opacity: 0 }, { height: h + 'px', opacity: 1 }], { duration: 520, easing: 'cubic-bezier(.16,1,.3,1)' });
      }
    });
  });

  /* ---------- forms ---------- */
  $$('[data-form]').forEach(f => f.addEventListener('submit', e => {
    e.preventDefault();
    if (!f.checkValidity()) { f.reportValidity(); return; }
    const done = () => f.classList.add('done');
    const url = f.dataset.endpoint;
    if (!url) { done(); return; }
    // Live sign-up: the Worker answers 200 when the address is stored.
    const btn = f.querySelector('button[type="submit"]');
    let err = f.querySelector('.err');
    if (err) err.remove();
    if (btn) btn.disabled = true;
    fetch(url, { method: 'POST', body: new FormData(f), headers: { Accept: 'application/json' } })
      .then(r => { if (!r.ok) throw new Error(String(r.status)); done(); })
      .catch(() => {
        err = document.createElement('p');
        err.className = 'err'; err.setAttribute('role', 'alert');
        err.textContent = T.error;
        f.appendChild(err);
      })
      .finally(() => { if (btn) btn.disabled = false; });
  }));

  /* ---------- flagship 5: Steering Committee table ---------- */
  const tb = $('[data-table]');
  if (tb) {
    const ring = $('.ring', tb), seats = $$('.seat', tb), filters = $$('[data-filter]', tb), recuse = $('[data-recuse]', tb);
    const title = $('[data-si-title]', tb), text = $('[data-si-text]', tb);
    const base = [title.textContent, text.textContent];
    const about = T.about, typeName = T.typeName;
    let sel = null, flt = null;
    const info = (a, b) => { title.textContent = a; text.textContent = b; };
    const render = () => {
      seats.forEach(s => s.classList.toggle('on', sel !== null ? +s.dataset.seat === sel : flt !== null && s.dataset.type === flt));
      ring.classList.toggle('focus', sel !== null || flt !== null);
      filters.forEach(f => f.setAttribute('aria-pressed', f.dataset.filter === flt));
      if (sel !== null) {
        const s = seats[sel];
        info(`${fill(T.seat, { n: sel + 1 })}: ${s.dataset.label}`, about[s.dataset.type]);
      } else if (flt !== null) {
        const n = seats.filter(s => s.dataset.type === flt).map(s => +s.dataset.seat + 1);
        info(typeName[flt], `${n.length > 1 ? fill(T.seats, { list: n.join(T.and) }) : fill(T.seat, { n: n[0] })}. ${about[flt]}`);
      } else if (recuse.getAttribute('aria-pressed') === 'true') {
        info(T.outTitle, T.outText);
      } else info(base[0], base[1]);
    };
    seats.forEach(s => {
      s.addEventListener('click', () => { const n = +s.dataset.seat; if (s.dataset.hover) { delete s.dataset.hover; sel = n; } else { sel = sel === n ? null : n; } flt = null; render(); });
      if (fine) {
        s.addEventListener('pointerenter', () => { if (sel === null && flt === null) { sel = +s.dataset.seat; render(); s.dataset.hover = '1'; } });
        s.addEventListener('pointerleave', () => { if (s.dataset.hover) { delete s.dataset.hover; sel = null; render(); } });
      }
    });
    filters.forEach(f => f.addEventListener('click', () => { flt = flt === f.dataset.filter ? null : f.dataset.filter; sel = null; seats.forEach(s => delete s.dataset.hover); render(); }));
    recuse.addEventListener('click', () => {
      const on = recuse.getAttribute('aria-pressed') !== 'true';
      recuse.setAttribute('aria-pressed', on);
      seats[1].classList.toggle('out', on);
      seats[1].setAttribute('aria-label', on ? T.outSeat : `${fill(T.seat, { n: 2 })}: ${seats[1].dataset.label}`);
      sel = null; flt = null; render();
    });
  }
}
