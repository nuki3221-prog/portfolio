(() => {
  'use strict';

  const S = window.SITE;
  const root = document.documentElement;
  const $ = (sel, el = document) => el.querySelector(sel);
  const $$ = (sel, el = document) => [...el.querySelectorAll(sel)];
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const canHover = matchMedia('(hover: hover) and (pointer: fine)');

  const h = (tag, attrs = {}, ...kids) => {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (v == null || v === false) continue;
      if (k === 'class') el.className = v;
      else if (k === 'text') el.textContent = v;
      else if (k === 'style') el.setAttribute('style', v);
      else el.setAttribute(k, v === true ? '' : v);
    }
    for (const kid of kids.flat()) if (kid != null) el.append(kid);
    return el;
  };

  const thumbFor = (projectId, index) => `assets/derived/thumbs/${projectId}-${index}.webp`;
  const loopFor = (projectId) => `assets/derived/loops/${projectId}.mp4`;

  /* ----------------------------------------------------------------
     Render
     ---------------------------------------------------------------- */

  function renderHero() {
    $('[data-name]').textContent = S.name;
    const roles = $('[data-roles]');
    S.roles.forEach((r) => roles.append(h('span', { class: 'role', text: r })));
    S.hiddenRoles.forEach((r) => roles.append(h('span', { class: 'role role--hidden', text: r })));
    $('[data-summary]').textContent = S.summary;

    const video = $('[data-reel-video]');
    video.poster = S.reel.poster;
    video.src = S.reel.src;
    const full = $('[data-reel-full]');
    full.href = S.reel.full;
  }

  function renderPipeline() {
    const graph = $('[data-pipeline]');
    S.pipeline.forEach((stage, i) => {
      graph.append(
        h('li', { class: 'node', style: `--i:${i}` },
          h('p', { class: 'node__head', text: stage.stage }),
          h('ul', {}, stage.tools.map((t) => h('li', { text: t }))))
      );
    });
    const hw = $('[data-hardware]');
    hw.append(h('strong', { text: 'Outside the pipeline: ' }), S.hardware.join(', ') + '.');
  }

  function renderCV() {
    const list = $('[data-experience]');
    S.experience.forEach((e) => {
      list.append(
        h('li', {},
          h('p', { class: 'timeline__when', text: e.when }),
          h('div', {},
            h('h3', {}, e.role + ', ', h('span', { text: e.where })),
            h('p', { text: e.text })))
      );
    });

    const ed = S.education;
    $('[data-education]').append(
      h('div', {},
        h('h3', { text: ed.degree }),
        h('p', { text: `${ed.school}, ${ed.year}.` }),
        h('p', { text: `Thesis: ${ed.thesis}. Supervisor: ${ed.supervisor}.` })),
      h('div', {},
        h('h3', { text: `${ed.courses.school} courses, completed` }),
        h('ul', {}, ed.courses.list.map((c) => h('li', { text: c }))))
    );
  }

  function renderProjects() {
    const wrap = $('[data-projects]');
    S.projects.forEach((p, i) => {
      const poster = h('img', {
        class: 'frame__poster', src: p.poster, alt: '', loading: i < 3 ? 'eager' : 'lazy', decoding: 'async',
      });
      const loop = h('video', { class: 'frame__loop', muted: true, loop: true, playsinline: true, preload: 'none' });
      loop.muted = true;

      const frame = h('button', { class: 'frame', type: 'button', 'aria-label': `Play ${p.title}` },
        poster, loop,
        p.tag ? h('span', { class: 'frame__tag', text: p.tag }) : null,
        h('span', { class: 'frame__depth' }),
        h('span', { class: 'frame__normal' }),
        h('span', { class: 'frame__crypto' }));

      frame.addEventListener('click', () => openPlayer(i, 0));
      frame.addEventListener('pointerenter', () => {
        if (!canHover.matches || reduceMotion.matches) return;
        if (!loop.src) loop.src = loopFor(p.id);
        frame.classList.add('is-playing');
        loop.play().catch(() => {});
      });
      frame.addEventListener('pointerleave', () => {
        frame.classList.remove('is-playing');
        loop.pause();
      });

      const sheet = h('div', { class: 'sheet' });

      if (p.numbers.length) {
        sheet.append(
          h('dl', { class: 'numbers' },
            p.numbers.map((n) => h('div', {}, h('dt', { text: n.unit }), h('dd', { text: n.value }))))
        );
      }
      sheet.append(block('Approach', h('p', { text: p.approach })));
      if (p.tools.length) sheet.append(block('Toolchain', h('ul', { class: 'tools' }, p.tools.map((t) => h('li', { text: t })))));
      sheet.append(block('Problem solved', h('p', { text: p.problem })));

      const clips = p.media.map((m, ci) => ({ m, ci })).filter(({ ci }) => ci > 0);
      if (clips.length) {
        sheet.append(block('Passes',
          h('ul', { class: 'clips' }, clips.map(({ m, ci }) =>
            h('li', {},
              Object.assign(
                h('button', { class: 'clip', type: 'button', 'aria-label': `Play ${p.title}: ${m.label}` },
                  h('img', { src: m.type === 'image' ? m.src : thumbFor(p.id, ci), alt: '', loading: 'lazy', decoding: 'async' }),
                  h('span', { text: m.label })),
                { onclick: () => openPlayer(i, ci) })
            )))));
      }

      wrap.append(
        h('article', { class: 'project', id: `work-${p.id}`, style: `--id:${p.crypto};--i:${i}` },
          frame,
          h('div', { class: 'project__caption' }, h('h3', { text: p.title }), h('p', { text: p.kind })),
          sheet)
      );
    });

    function block(title, body) {
      return h('div', { class: 'sheet__block' }, h('h4', { text: title }), body);
    }
  }

  // Fan gallery from the original site: hovering a card swaps the case file below it.
  function renderMore() {
    const items = S.more || [];
    const host = $('[data-more-layers]');
    if (!items.length) { $('#more').hidden = true; return; }
    $('[data-more-stamp]').textContent = `More works / ${String(items.length).padStart(2, '0')}`;
    if (!canHover.matches) $('.folder__hint').textContent = 'Tap a project to explore';
    let active = Math.floor(items.length / 2);

    const select = (i) => {
      active = i;
      $$('.folder__layer', host).forEach((b, bi) => {
        b.classList.toggle('is-active', bi === i);
        b.setAttribute('aria-pressed', String(bi === i));
      });
      const it = items[i];
      $('[data-more-kicker]').textContent = `Case file / ${it.tag}`;
      $('[data-more-title]').textContent = it.title;
      $('[data-more-text]').textContent = it.text;
      $('[data-more-tags]').replaceChildren(...it.tools.map((t) => h('li', { text: t })));
    };

    items.forEach((it, i) => {
      const b = h('button', { type: 'button', class: 'folder__layer', 'data-more-id': it.id, 'aria-pressed': 'false', 'aria-label': `Show ${it.title}` },
        h('img', { src: it.poster, alt: '', loading: 'lazy', decoding: 'async' }),
        h('span', { class: 'folder__label', text: it.title }));
      b.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') select(i); });
      b.addEventListener('focus', () => select(i));
      // First tap picks a card, a tap on the picked card opens it.
      b.addEventListener('click', () => (active === i ? openPlayer(i, 0, items) : select(i)));
      host.append(b);
    });
    select(active);
    $('[data-more-open]').addEventListener('click', () => openPlayer(active, 0, items));
  }

  function renderAbout() {
    const wrap = $('[data-portraits]');
    S.portraits.forEach((p) =>
      wrap.append(h('figure', {}, h('img', { src: p.src, alt: p.alt, loading: 'lazy', decoding: 'async' })))
    );
  }

  function renderContact() {
    $('[data-contact-text]').textContent = S.contactText;
    const email = $('[data-email]');
    email.href = `mailto:${S.email}`;
    $('[data-email-text]').textContent = S.email;

    const icons = $('[data-links]');
    const foot = $('[data-foot-links]');
    S.links.forEach((l) => {
      icons.append(h('li', {},
        h('a', { href: l.url, target: '_blank', rel: 'noopener', 'aria-label': l.label, title: l.label },
          h('i', { class: l.icon, 'aria-hidden': 'true' }))));
      foot.append(h('li', {}, h('a', { href: l.url, target: '_blank', rel: 'noopener', text: l.label })));
    });

    if (S.telegram?.qr) {
      $('[data-links]').after(
        h('a', { class: 'contact__qr', href: S.telegram.url, target: '_blank', rel: 'noopener' },
          h('img', { src: S.telegram.qr, alt: `Telegram QR code for ${S.telegram.handle}`, loading: 'lazy', decoding: 'async' }),
          h('span', {}, h('i', { class: 'fa-brands fa-telegram', 'aria-hidden': 'true' }), ' Open in Telegram')));
    }

    // The form opens a draft in the visitor's mail app, as on the original site.
    const form = $('[data-contact-form]');
    const status = $('[data-contact-status]');
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const f = new FormData(form);
      const body = `${f.get('message')}\n\n${f.get('name')}\n${f.get('email')}`;
      window.location.href = `mailto:${S.email}?subject=${encodeURIComponent(f.get('subject'))}&body=${encodeURIComponent(body)}`;
      status.textContent = `Email draft opened. If nothing happened, write to ${S.email}.`;
    });

    $('[data-year]').textContent = '2026';
  }

  function renderExtras() {
    $('[data-availability]').textContent = S.availability;

    const stats = $('[data-stats]');
    S.stats.forEach((st) => stats.append(h('li', { class: 'stat' }, h('b', { text: st.value }), h('span', { text: st.label }))));

    // Two identical groups so the tape loops without a seam; the copy is hidden from screen readers.
    const tape = $('[data-ticker]');
    const group = (hidden) => h('ul', { class: 'ticker__group', 'aria-hidden': hidden ? 'true' : null },
      S.ticker.map((t) => h('li', { class: 'ticker__item' },
        t.logo ? h('img', { src: `assets/logos/${t.logo}`, alt: '' }) : null,
        h('span', { text: t.name }))));
    tape.append(group(false), group(true));

    const marq = $('[data-marquee]');
    for (let i = 0; i < 4; i++) marq.append(h('span', { text: S.marquee }));
  }

  /* ----------------------------------------------------------------
     Toggle ball: a tiny sphere rendered in the current pass
     ---------------------------------------------------------------- */

  const ball = $('.toggle__ball');
  const ballCtx = ball.getContext('2d');
  const cryptoColors = S.projects.slice(0, 3).map((p) => hexToRgb(p.crypto));

  function hexToRgb(hex) {
    const n = parseInt(hex.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }

  function drawBall(pass = root.dataset.pass) {
    const size = ball.width;
    const img = ballCtx.createImageData(size, size);
    const r = size / 2 - 1;
    const L = norm([-0.55, 0.6, 0.6]);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const nx = (x + 0.5 - size / 2) / r;
        const ny = -(y + 0.5 - size / 2) / r;
        const d2 = nx * nx + ny * ny;
        const i = (y * size + x) * 4;
        const edge = Math.min(1, Math.max(0, (1 - Math.sqrt(d2)) * r)); // anti-aliased rim
        if (edge <= 0) continue;
        const nz = Math.sqrt(Math.max(0, 1 - d2));
        let c;
        if (pass === 'depth') {
          const v = 255 * Math.pow(nz, 0.8);
          c = [v, v, v];
        } else if (pass === 'normal') {
          c = [(nx * 0.5 + 0.5) * 255, (ny * 0.5 + 0.5) * 255, (nz * 0.5 + 0.5) * 255];
        } else if (pass === 'crypto') {
          const a = Math.atan2(ny, nx);
          c = cryptoColors[a < -Math.PI / 3 ? 0 : a < Math.PI * 0.55 ? 1 : 2];
        } else {
          // 18% grey ball, Lambert plus a soft highlight
          const lam = Math.max(0, nx * L[0] + ny * L[1] + nz * L[2]);
          const spec = Math.pow(Math.max(0, nz * 0.75 + lam * 0.25), 40) * 0.6;
          const v = Math.min(255, 38 + 200 * lam * 0.85 + 255 * spec);
          c = [v, v, v];
        }
        img.data[i] = c[0]; img.data[i + 1] = c[1]; img.data[i + 2] = c[2];
        img.data[i + 3] = 255 * edge;
      }
    }
    ballCtx.putImageData(img, 0, 0);
  }
  function norm(v) { const l = Math.hypot(...v); return v.map((c) => c / l); }

  /* ----------------------------------------------------------------
     Modes and passes
     ---------------------------------------------------------------- */

  const toggle = $('[data-toggle]');
  const passSound = $('[data-pass-sound]');
  const soundBtn = $('[data-sound]');
  let busy = false;
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const isTech = () => root.dataset.mode === 'tech';

  function setPass(p) {
    root.dataset.pass = p;
    drawBall(p);
  }

  // Keep the section the reader is looking at in place while the layout changes above it.
  function captureAnchor() {
    if (window.scrollY < 8) return null;
    const barH = $('.bar').offsetHeight;
    const candidates = $$('.hero, .tech-block > section, .project, .about, .contact');
    for (const el of candidates) {
      if (!el.offsetParent && el.getClientRects().length === 0) continue;
      const r = el.getBoundingClientRect();
      if (r.bottom > barH + 40) return { el, top: r.top };
    }
    return null;
  }
  function restoreAnchor(a) {
    if (!a) return;
    const d = a.el.getBoundingClientRect().top - a.top;
    if (d) window.scrollBy({ top: d, behavior: 'instant' });
  }

  function applyLayout(tech, { flip = true } = {}) {
    const frames = $$('.frame');
    const anchor = captureAnchor();
    const before = flip ? frames.map((f) => f.getBoundingClientRect()) : [];

    root.dataset.mode = tech ? 'tech' : 'calm';
    restoreAnchor(anchor);
    if (!flip) return;

    const vh = window.innerHeight;
    const visible = (r) => r.bottom > -100 && r.top < vh + 100;
    frames.forEach((f, i) => {
      const a = before[i];
      const b = f.getBoundingClientRect();
      if (!b.width || (!visible(a) && !visible(b))) return;
      const dx = a.left - b.left;
      const dy = a.top - b.top;
      const s = a.width / b.width;
      if (Math.abs(dx) < 1 && Math.abs(dy) < 1 && Math.abs(s - 1) < 0.01) return;
      f.animate(
        [
          { transformOrigin: '0 0', transform: `translate(${dx}px, ${dy}px) scale(${s})` },
          { transformOrigin: '0 0', transform: 'none' },
        ],
        { duration: 820, easing: 'cubic-bezier(.2,.7,.1,1)' }
      );
    });
  }

  async function setMode(tech, { animate = true } = {}) {
    if (busy || tech === isTech()) return;
    busy = true;
    toggle.setAttribute('aria-pressed', String(tech));
    history.replaceState(null, '', tech ? '#technical' : location.pathname + location.search);

    if (!animate || reduceMotion.matches) {
      applyLayout(tech, { flip: false });
      setPass(tech ? 'crypto' : 'beauty');
      busy = false;
      return;
    }

    if (soundBtn.getAttribute('aria-pressed') === 'true') {
      passSound.currentTime = 0;
      passSound.volume = 0.5;
      passSound.play().catch(() => {});
    }

    if (tech) {
      root.dataset.anim = 'open';
      setPass('depth');
      await wait(440);
      setPass('normal');
      await wait(440);
      setPass('crypto');
      applyLayout(true);
      await wait(1500);
    } else {
      root.dataset.anim = 'close';
      setPass('normal');
      await wait(320);
      setPass('depth');
      applyLayout(false);
      await wait(760);
      setPass('beauty');
      await wait(440);
    }
    delete root.dataset.anim;
    busy = false;
  }

  toggle.addEventListener('click', () => setMode(!isTech()));

  window.addEventListener('hashchange', () => {
    const want = location.hash === '#technical';
    if (want !== isTech()) setMode(want);
  });

  // Sound preference
  try {
    if (localStorage.getItem('sound') === 'on') soundBtn.setAttribute('aria-pressed', 'true');
  } catch (e) { /* storage blocked */ }
  soundBtn.addEventListener('click', () => {
    const on = soundBtn.getAttribute('aria-pressed') !== 'true';
    soundBtn.setAttribute('aria-pressed', String(on));
    try { localStorage.setItem('sound', on ? 'on' : 'off'); } catch (e) { /* ignore */ }
  });

  /* ----------------------------------------------------------------
     Player
     ---------------------------------------------------------------- */

  const player = $('[data-player]');
  const stage = $('[data-player-stage]');
  const clipList = $('[data-player-clips]');
  const prevBtn = $('[data-player-prev]');
  const nextBtn = $('[data-player-next]');
  let current = null; // { list, project, clip } or { reel: true }

  // list is S.projects for the Work grid, S.more for the fan gallery.
  function openPlayer(pi, ci = 0, list = S.projects) {
    $('[data-reel-video]').pause();
    current = { list, project: pi, clip: ci };
    const p = list[pi];
    $('[data-player-title]').textContent = p.title;
    $('[data-player-kind]').textContent = p.kind;
    prevBtn.hidden = nextBtn.hidden = false;
    showMedia(p.media[ci], p.poster);

    clipList.replaceChildren(
      ...p.media.map((m, i) =>
        h('li', {},
          Object.assign(h('button', { type: 'button', 'aria-current': i === ci ? 'true' : 'false', text: m.label }), {
            onclick: () => openPlayer(pi, i, list),
          })))
    );
    if (!player.open) player.showModal();
  }

  function openReel() {
    $('[data-reel-video]').pause();
    current = { reel: true };
    $('[data-player-title]').textContent = 'Showreel';
    $('[data-player-kind]').textContent = S.name;
    prevBtn.hidden = nextBtn.hidden = true;
    clipList.replaceChildren();
    showMedia({ type: 'video', src: S.reel.src }, S.reel.poster);
    if (!player.open) player.showModal();
  }

  function showMedia(m, poster) {
    stopStage();
    if (m.type === 'image') {
      stage.replaceChildren(h('img', { src: m.src, alt: m.label || '' }));
      return;
    }
    const v = h('video', { src: m.src, controls: true, autoplay: true, playsinline: true, poster: poster || null });
    stage.replaceChildren(v);
    v.play().catch(() => {});
  }

  function stopStage() {
    const v = $('video', stage);
    if (v) { v.pause(); v.removeAttribute('src'); v.load(); }
  }

  function step(dir) {
    if (!current || current.reel) return;
    const n = current.list.length;
    openPlayer((current.project + dir + n) % n, 0, current.list);
  }

  prevBtn.addEventListener('click', () => step(-1));
  nextBtn.addEventListener('click', () => step(1));
  $('[data-player-close]').addEventListener('click', () => player.close());
  player.addEventListener('close', () => {
    stopStage();
    stage.replaceChildren();
    if (current && !current.reel) {
      const id = current.list[current.project].id;
      const back = current.list === S.projects ? $(`#work-${id} .frame`) : $(`[data-more-id="${id}"]`);
      back?.focus({ preventScroll: true });
    }
    current = null;
  });
  player.addEventListener('keydown', (e) => {
    if (e.target.tagName === 'VIDEO') return;
    if (e.key === 'ArrowRight') step(1);
    if (e.key === 'ArrowLeft') step(-1);
  });

  /* ----------------------------------------------------------------
     Reel: autoplay muted while on screen, open with sound on click
     ---------------------------------------------------------------- */

  function wireReel() {
    const video = $('[data-reel-video]');
    $('[data-reel]').addEventListener('click', openReel);
    $('[data-reel-open]').addEventListener('click', openReel);
    if (reduceMotion.matches) return;
    const io = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && !player.open) video.play().catch(() => {});
      else video.pause();
    }, { threshold: 0.25 });
    io.observe(video);
    player.addEventListener('close', () => {
      const r = video.getBoundingClientRect();
      if (r.bottom > 0 && r.top < innerHeight) video.play().catch(() => {});
    });
  }

  // The bar shows the name only once the hero's own name has scrolled away.
  function wireBarName() {
    new IntersectionObserver(([e]) => {
      root.classList.toggle('past-hero', !e.isIntersecting);
    }, { rootMargin: '-64px 0px 0px 0px' }).observe($('[data-name]'));
  }

  /* ---------------------------------------------------------------- */

  renderHero();
  renderPipeline();
  renderCV();
  renderProjects();
  renderMore();
  renderAbout();
  renderContact();
  renderExtras();
  wireReel();
  wireBarName();
  drawBall();
  if (isTech()) toggle.setAttribute('aria-pressed', 'true');
})();
