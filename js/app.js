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
  const plateFor = (id) => `assets/plates/${id}`;

  /* ----------------------------------------------------------------
     Render
     ---------------------------------------------------------------- */

  function renderHero() {
    // The big name is set inside the shot by the film; without WebGL the text itself shows.
    $('[data-name]').textContent = S.name;
    if (!canHover.matches) $('[data-hint]').textContent = 'Scroll to walk through the shots.';
    const roles = $('[data-roles]');
    S.roles.forEach((r) => roles.append(h('span', { class: 'role', text: r })));
    S.hiddenRoles.forEach((r) => roles.append(h('span', { class: 'role role--hidden', text: r })));
    $('[data-summary]').textContent = S.summary;
    $$('[data-cv]').forEach((a) => { a.href = S.cv; });
    $('[data-reel-full]').href = S.reel.full;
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

  // Each project is a scene in the film: a caption in the beauty view, a breakdown sheet
  // beside the point cloud in the Technical Overview.
  function renderProjects() {
    const wrap = $('[data-shots]');
    const clips = $('[data-strip-clips]');
    S.projects.forEach((p, i) => {
      const sheet = h('div', { class: 'sheet' });
      if (p.numbers.length) {
        sheet.append(
          h('dl', { class: 'numbers' },
            p.numbers.map((n) => h('div', {}, h('dt', { text: n.unit }), h('dd', { text: n.value }))))
        );
      }
      if (p.role) sheet.append(block('My part', h('p', { text: p.role })));
      sheet.append(block('Approach', h('p', { text: p.approach })));
      if (p.looks) sheet.append(block('Same scene, other light', renderLooks(p.looks)));
      if (p.tools.length) sheet.append(block('Toolchain', h('ul', { class: 'tools' }, p.tools.map((t) => h('li', { text: t })))));
      if (p.problem) sheet.append(block('Problem solved', h('p', { text: p.problem })));
      const working = p.media.map((m, ci) => ({ m, ci })).filter(({ ci }) => ci > 0);
      if (working.length) {
        sheet.append(block('Working clips',
          h('ul', { class: 'clips' }, working.map(({ m, ci }) =>
            h('li', {}, on(
              h('button', { class: 'clip', type: 'button', 'aria-label': `Play ${p.title}: ${m.label}` },
                h('img', { src: thumbFor(p.id, ci), alt: '', loading: 'lazy', decoding: 'async' }),
                h('span', { text: m.label })),
              () => openPlayer(i, ci)))))));
      }

      wrap.append(
        h('section', { class: 'scene', id: `work-${p.id}`, style: `--id:${p.crypto};--poster:url("${encodeURI(new URL(p.poster, document.baseURI).href)}")`, 'aria-labelledby': `title-${p.id}`, 'data-scene': true },
          h('div', { class: 'scene__pane shot', 'data-pane': true },
            h('header', { class: 'shot__head' },
              h('h2', { class: 'shot__title', id: `title-${p.id}`, text: p.title }),
              h('p', { class: 'shot__kind', text: p.kind })),
            sheet,
            h('div', { class: 'shot__actions' },
              on(h('button', { class: 'btn btn--solid', type: 'button', 'data-play': p.id }, h('i', { class: 'fa-solid fa-play', 'aria-hidden': 'true' }), 'Play shot'), () => openPlayer(i, 0)),
              on(h('button', { class: 'btn shot__how', type: 'button' }, 'See how it was made'), () => setMode(true)))))
      );
      clips.append(h('li', {},
        h('a', { href: `#work-${p.id}`, class: 'strip__clip', 'data-clip': i },
          h('img', { src: thumbFor(p.id, 0), alt: '', loading: 'lazy', decoding: 'async' }),
          h('span', { text: p.title }))));
    });

    // One scene under several lights: point at a frame or pick it, the large picture follows.
    function renderLooks(looks) {
      const src = (n) => `assets/derived/light/${n}.webp`;
      const names = { final: 'Final', golden: 'Golden hour', clear: 'Clear sky', overcast: 'Overcast', mist: 'Mist', mountain: 'Blue hills', pink: 'Pink dawn', olive: 'Olive haze', dusk: 'Dusk' };
      const big = looks.map((n, k) => h('img', { src: src(n), alt: '', loading: 'lazy', decoding: 'async', class: k ? '' : 'is-on' }));
      const label = h('p', { class: 'looks__name', 'aria-live': 'polite', text: names[looks[0]] });
      const picks = looks.map((n, k) => {
        const b = h('button', { type: 'button', class: 'looks__pick', 'aria-label': names[n], 'aria-pressed': String(!k) },
          h('img', { src: src(n), alt: '', loading: 'lazy', decoding: 'async' }));
        const show = () => {
          big.forEach((im, x) => im.classList.toggle('is-on', x === k));
          picks.forEach((o, x) => o.setAttribute('aria-pressed', String(x === k)));
          label.textContent = names[n];
        };
        b.addEventListener('click', show);
        b.addEventListener('focus', show);
        b.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') show(); });
        return b;
      });
      return h('div', { class: 'looks' }, h('div', { class: 'looks__view' }, ...big, label), h('div', { class: 'looks__row' }, ...picks));
    }

    function on(el, fn) { el.addEventListener('click', fn); return el; }
    function block(title, body) {
      return h('div', { class: 'sheet__block' }, h('h3', { text: title }), body);
    }
  }

  // Fan gallery from the original site: hovering a card swaps the case file below it.
  function renderMore() {
    const items = S.more || [];
    const host = $('[data-more-layers]');
    if (!items.length) { $('#more').hidden = true; return; }
    if (!canHover.matches) $('.folder__hint').textContent = 'Tap a project to explore';
    let active = Math.floor(items.length / 2);

    const select = (i) => {
      active = i;
      $$('.folder__layer', host).forEach((b, bi) => {
        b.classList.toggle('is-active', bi === i);
        b.setAttribute('aria-pressed', String(bi === i));
      });
      const it = items[i];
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
      wrap.append(h('figure', { 'data-lit': p.plate || null }, h('img', { src: p.src, alt: p.alt, loading: 'lazy', decoding: 'async' })))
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
     The film: scroll walks through the shots, the pointer holds the key light.
     ---------------------------------------------------------------- */

  const filmEl = $('[data-film]');
  const stageCanvas = $('[data-film-stage]');
  const stripEl = $('[data-strip]');
  const ball = $('.toggle__ball');
  const ballCtx = ball.getContext('2d');
  let film = null;
  let scenes = [];      // the section elements, hero first
  let view = 'points';  // what the Technical Overview shows: points, id, depth, normal, final
  let techMix = 0;      // eased 0..1, follows the mode

  // Gels for the key light.
  const gels = [
    { name: 'Tungsten, 3200 K', rgb: [255, 150, 70] },
    { name: 'Daylight, 5600 K', rgb: [255, 236, 214] },
    { name: 'Moonlight, 8000 K', rgb: [120, 165, 255] },
    { name: 'Magenta gel', rgb: [255, 70, 170] },
  ];
  let gel = 0;
  const gelNow = gels[0].rgb.map((c) => c / 255); // eases to the chosen gel

  function renderGels() {
    const host = $('[data-gels]');
    gels.forEach((g, i) => {
      const b = h('button', { type: 'button', class: 'gel', style: `--c:rgb(${g.rgb.join(' ')})`, 'aria-label': g.name, title: g.name, 'aria-pressed': String(i === 0) });
      b.addEventListener('click', () => setGel(i));
      host.append(b);
    });
  }
  function setGel(i) {
    gel = i % gels.length;
    root.style.setProperty('--gel', gels[gel].rgb.join(' '));
    $$('.gel').forEach((b, bi) => b.setAttribute('aria-pressed', String(bi === gel)));
    lastBallKey = '';
    clickSound();
    kick();
  }

  /* Sound: a relay click for the gels and wind that rises with the dust. Off until asked for. */
  let audioCtx = null;
  let wind = null;
  const soundOn = () => soundBtn.getAttribute('aria-pressed') === 'true';
  function audio() {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    return audioCtx;
  }
  function noiseBuffer(ctx, seconds, shape) {
    const len = Math.floor(ctx.sampleRate * seconds);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * shape(i / len);
    return buf;
  }
  function clickSound() {
    if (!soundOn()) return;
    try {
      const ctx = audio();
      const src = ctx.createBufferSource();
      const g = ctx.createGain();
      g.gain.value = 0.35;
      src.buffer = noiseBuffer(ctx, 0.04, (k) => Math.pow(1 - k, 6));
      src.connect(g).connect(ctx.destination);
      src.start();
    } catch (e) { /* no audio */ }
  }
  function blow(amount) {
    if (!soundOn() || (!wind && amount < 0.02)) { if (wind && !soundOn()) wind.gain.gain.value = 0; return; }
    try {
      const ctx = audio();
      if (!wind) {
        const src = ctx.createBufferSource();
        src.buffer = noiseBuffer(ctx, 3, () => 1); src.loop = true;
        const filter = ctx.createBiquadFilter(); filter.type = 'bandpass'; filter.Q.value = 0.7;
        const gain = ctx.createGain(); gain.gain.value = 0;
        src.connect(filter).connect(gain).connect(ctx.destination); src.start();
        wind = { filter, gain };
      }
      wind.gain.gain.setTargetAtTime(amount * 0.2, ctx.currentTime, 0.12);
      wind.filter.frequency.setTargetAtTime(260 + amount * 900, ctx.currentTime, 0.15);
    } catch (e) { /* no audio */ }
  }

  const light = { x: innerWidth * 0.66, y: innerHeight * 0.36, tx: innerWidth * 0.66, ty: innerHeight * 0.36, last: -1e9 };
  const cam = { x: 0, y: 0 };
  let pos = 0;        // place in the film, eased
  let posTarget = 0;
  let filmVisible = true;
  let rafId = 0;
  let lastT = 0;
  let lastBallKey = '';
  let shown = -1;

  window.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    light.tx = e.clientX;
    light.ty = e.clientY;
    light.last = performance.now();
    root.classList.add('light-moved');
    kick();
  }, { passive: true });
  window.addEventListener('scroll', () => { measure(); kick(); }, { passive: true });
  window.addEventListener('resize', () => { layoutPanes(); measure(); kick(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) film?.pause(); else kick(); });

  function kick() { if (!rafId && !document.hidden) rafId = requestAnimationFrame(tick); }

  // Turn the scroll position into a place in the film. A shot rests while its section fills the
  // screen; the last stretch before the next section is the crossing.
  function measure() {
    const vh = innerHeight;
    const cross = vh * 0.95;
    let p = 0;
    scenes.forEach((el, i) => {
      const r = el.getBoundingClientRect();
      if (i === scenes.length - 1) { if (r.top <= 0) p = Math.max(p, i); return; }
      if (r.top <= 0 || i === 0) p = Math.max(p, i + Math.min(1, Math.max(0, (cross - r.bottom) / cross)));
    });
    posTarget = p;
    const f = filmEl.getBoundingClientRect();
    filmVisible = f.bottom > 0;
    // The strip belongs to the film and leaves with it.
    root.classList.toggle('in-film', f.bottom > vh * 0.9 && p > 0.35);
  }

  // A pane taller than the screen scrolls through before it sticks at its lower edge.
  function layoutPanes() {
    $$('[data-pane]').forEach((el) => {
      el.style.setProperty('--stick', `${Math.min(0, innerHeight - el.offsetHeight)}px`);
    });
  }

  function tick(t) {
    rafId = 0;
    const dt = Math.min(100, t - lastT || 16);
    lastT = t;
    const ease = (k) => (reduceMotion.matches ? 1 : 1 - Math.pow(1 - k, dt / 16.7));

    const drifting = !reduceMotion.matches && (!canHover.matches || t - light.last > 6000);
    if (drifting) {
      // With no hand on the light it drifts in a slow figure eight.
      const k = t / 1000;
      light.tx = innerWidth * (0.55 + 0.3 * Math.sin(k * 0.42));
      light.ty = innerHeight * (0.38 + 0.18 * Math.sin(k * 0.84));
    }
    light.x += (light.tx - light.x) * ease(0.12);
    light.y += (light.ty - light.y) * ease(0.12);
    cam.x += ((light.x / innerWidth - 0.5) * 0.07 - cam.x) * ease(0.08);
    cam.y += ((light.y / innerHeight - 0.5) * 0.04 - cam.y) * ease(0.08);
    const before = pos;
    pos += (posTarget - pos) * ease(0.11);
    if (Math.abs(posTarget - pos) < 0.0005) pos = posTarget;
    techMix += ((isTech() ? 1 : 0) - techMix) * ease(0.055);
    if (Math.abs((isTech() ? 1 : 0) - techMix) < 0.002) techMix = isTech() ? 1 : 0;
    gels[gel].rgb.forEach((c, i) => { gelNow[i] += (c / 255 - gelNow[i]) * ease(0.1); });

    const settled = pos === posTarget && techMix === (isTech() ? 1 : 0);
    if (film && filmVisible) {
      const k = t / 1000;
      film.render({
        pos, plain: !isTech(), tech: techMix, view: isTech() || techMix > 0 ? view : 'final',
        light: [(light.x - innerWidth / 2) / innerHeight, light.y / innerHeight - 0.5],
        gel: gelNow.map((c) => Math.pow(c, 2.2)), power: 1.05,
        cam: reduceMotion.matches ? [0, 0] : [cam.x, cam.y],
        orbit: [0.42 + 0.1 * Math.sin(k * 0.2) + cam.x * 7, 0.2 + cam.y * 4, 0.7],
        time: k,
      });
      if (settled) film.pace(dt);
    }
    const crossing = Math.sin(Math.PI * (pos % 1));
    // the wind belongs to the dust: in Beautiful mode only the first crossing has any
    const dusty = isTech() || pos < 1;
    blow(filmVisible && dusty ? Math.min(1, crossing * 0.35 + Math.abs(pos - before) * 18) : 0);
    showScene();
    drawBall();
    drawPortraits();
    if ((filmVisible && !reduceMotion.matches) || !settled || Math.abs(light.tx - light.x) > 0.4 || portraitsVisible) kick();
    else film?.pause();
  }

  // Captions fade with the dust; the strip's playhead runs with the film.
  function showScene() {
    const i = Math.round(pos);
    scenes.forEach((el, k) => {
      const v = Math.max(0, 1 - Math.abs(pos - k) * 3.2);
      const s = v.toFixed(3);
      if (el.dataset.v !== s) { el.dataset.v = s; el.style.setProperty('--v', s); }
    });
    stripEl.style.setProperty('--head', Math.max(0, Math.min(1, (pos - 0.5) / S.projects.length)).toFixed(4));
    if (i !== shown) {
      shown = i;
      $$('.strip__clip').forEach((a, k) => (k === i - 1 ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
      film?.prefetch(i);
    }
  }

  // The toggle holds a light probe: a grey ball lit by the visitor's key light.
  // In Technical Overview it reads out as a normal map instead.
  function drawBall() {
    const tech = isTech();
    const b = ball.getBoundingClientRect();
    const L = norm([light.x - (b.left + b.width / 2), -(light.y - (b.top + b.height / 2)), 260]);
    const key = tech ? 'tech' : L.map((v) => v.toFixed(2)).join() + gel;
    // the probe is lit by the gel: half white, half gel colour
    const tint = gels[gel].rgb.map((v) => (v + 255) / 2 / 255);
    if (key === lastBallKey) return;
    lastBallKey = key;

    const size = ball.width;
    const img = ballCtx.createImageData(size, size);
    const r = size / 2 - 1;
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const nx = (x + 0.5 - size / 2) / r;
        const ny = -(y + 0.5 - size / 2) / r;
        const d2 = nx * nx + ny * ny;
        const i = (y * size + x) * 4;
        const edge = Math.min(1, Math.max(0, (1 - Math.sqrt(d2)) * r));
        if (edge <= 0) continue;
        const nz = Math.sqrt(Math.max(0, 1 - d2));
        let c;
        if (tech) {
          c = [(nx * 0.5 + 0.5) * 255, (ny * 0.5 + 0.5) * 255, (nz * 0.5 + 0.5) * 255];
        } else {
          const lam = Math.max(0, nx * L[0] + ny * L[1] + nz * L[2]);
          // half vector against a viewer straight ahead gives the specular hot spot
          const hv = norm([L[0], L[1], L[2] + 1]);
          const spec = Math.pow(Math.max(0, nx * hv[0] + ny * hv[1] + nz * hv[2]), 60) * 0.9;
          const rim = Math.pow(1 - nz, 3) * 0.25;
          c = tint.map((tc) => Math.min(255, 24 + 235 * lam * 0.9 * tc + 255 * spec + 110 * rim * tc));
        }
        img.data[i] = c[0]; img.data[i + 1] = c[1]; img.data[i + 2] = c[2];
        img.data[i + 3] = 255 * edge;
      }
    }
    ballCtx.putImageData(img, 0, 0);
  }
  function norm(v) { const l = Math.hypot(...v) || 1; return v.map((c) => c / l); }

  /* ----------------------------------------------------------------
     Bucket render: the switch re-renders the page tile by tile,
     spiralling out from the centre like Karma or Arnold.
     ---------------------------------------------------------------- */

  const veil = $('[data-veil]');
  const vctx = veil.getContext('2d');
  const hud = $('[data-hud]');
  const hudTask = $('[data-hud-task]');
  const hudBar = $('[data-hud-bar]');
  const hudPct = $('[data-hud-pct]');
  const hudBuckets = $('[data-hud-buckets]');
  const hudTime = $('[data-hud-time]');
  // The "unrendered" plate is see-through: a dim tint over the page with live film grain,
  // drifting dust and the odd scratch, recomposed every frame. Rendered buckets clear it.
  const filmstock = document.createElement('canvas');
  const fctx = filmstock.getContext('2d');
  let grains = [];
  let dust = [];
  let sprite = null;
  let filmDpr = 1;
  let hudTimer = 0;
  let clock = 0;

  function makeGrain(size) {
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const x = c.getContext('2d');
    const d = x.createImageData(size, size);
    for (let i = 0; i < d.data.length; i += 4) {
      const v = Math.random();
      const bright = v > 0.5;
      d.data[i] = bright ? 255 : 0;
      d.data[i + 1] = bright ? 236 : 0;
      d.data[i + 2] = bright ? 214 : 0;
      d.data[i + 3] = Math.pow(Math.abs(v - 0.5) * 2, 6) * (bright ? 70 : 130);
    }
    x.putImageData(d, 0, 0);
    return c;
  }

  function makeSprite() {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const x = c.getContext('2d');
    const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,236,214,1)');
    g.addColorStop(0.25, 'rgba(255,214,170,0.55)');
    g.addColorStop(1, 'rgba(255,190,140,0)');
    x.fillStyle = g;
    x.fillRect(0, 0, 64, 64);
    return c;
  }

  function sizeVeil() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    filmDpr = dpr;
    veil.width = filmstock.width = Math.round(innerWidth * dpr);
    veil.height = filmstock.height = Math.round(innerHeight * dpr);
    vctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (!grains.length) grains = [makeGrain(192), makeGrain(192), makeGrain(192)].map((g) => fctx.createPattern(g, 'repeat'));
    sprite = sprite || makeSprite();
    const count = Math.round((innerWidth * innerHeight) / 3800);
    dust = Array.from({ length: count }, () => {
      const bokeh = Math.random() < 0.22;
      return {
        x: Math.random() * innerWidth,
        y: Math.random() * innerHeight,
        r: bokeh ? 8 + Math.random() * 18 : 1 + Math.random() * 2.4,
        a: bokeh ? 0.12 + Math.random() * 0.2 : 0.3 + Math.random() * 0.6,
        vx: (Math.random() - 0.3) * 0.25,
        vy: -0.08 - Math.random() * 0.35,
        ph: Math.random() * Math.PI * 2,
      };
    });
    return dpr;
  }

  function composePlate(frameNo) {
    const w = innerWidth;
    const hgt = innerHeight;
    fctx.setTransform(filmDpr, 0, 0, filmDpr, 0, 0);
    fctx.clearRect(0, 0, w, hgt);
    // gate flicker on the tint
    fctx.fillStyle = `rgba(8,8,9,${(0.5 + (Math.random() - 0.5) * 0.06).toFixed(3)})`;
    fctx.fillRect(0, 0, w, hgt);
    // grain: a different noise plate each frame, at a random offset
    fctx.save();
    fctx.translate(-Math.random() * 192, -Math.random() * 192);
    fctx.fillStyle = grains[frameNo % grains.length];
    fctx.fillRect(0, 0, w + 192, hgt + 192);
    fctx.restore();
    // dust drifting up through the beam, twinkling as it turns
    for (const p of dust) {
      p.x += p.vx + (Math.random() - 0.5) * 0.3;
      p.y += p.vy + (Math.random() - 0.5) * 0.3;
      if (p.y < -20) { p.y = hgt + 20; p.x = Math.random() * w; }
      if (p.x < -20) p.x = w + 20; else if (p.x > w + 20) p.x = -20;
      p.ph += 0.08;
      fctx.globalAlpha = p.a * (0.55 + 0.45 * Math.sin(p.ph));
      fctx.drawImage(sprite, p.x - p.r, p.y - p.r, p.r * 2, p.r * 2);
    }
    // the odd hairline scratch
    if (Math.random() < 0.18) {
      const x = Math.random() * w;
      fctx.globalAlpha = 0.12 + Math.random() * 0.18;
      fctx.fillStyle = Math.random() < 0.5 ? '#fff4e6' : '#000';
      fctx.fillRect(x, 0, 1, hgt);
    }
    fctx.globalAlpha = 1;
  }

  function bucketOrder(size) {
    const cols = Math.ceil(innerWidth / size);
    const rows = Math.ceil(innerHeight / size);
    const cx = (cols - 1) / 2;
    const cy = (rows - 1) / 2;
    const list = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        list.push({ x: c * size, y: r * size, ring: Math.round(Math.max(Math.abs(c - cx), Math.abs(r - cy) * 1.4)), a: Math.atan2(r - cy, c - cx) });
      }
    }
    return list.sort((p, q) => p.ring - q.ring || p.a - q.a);
  }

  function hudShow(task) {
    clearTimeout(hudTimer);
    hudTask.textContent = task;
    hud.classList.add('is-on');
  }
  function hudHide(after) {
    hudTimer = setTimeout(() => hud.classList.remove('is-on'), after);
  }
  function hudSet(pct, done, total) {
    hudBar.style.transform = `scaleX(${pct / 100})`;
    hudPct.textContent = `${Math.round(pct)}%`;
    hudBuckets.textContent = `bucket ${done}/${total}`;
    const s = (performance.now() - clock) / 1000;
    hudTime.textContent = `00:${s.toFixed(2).padStart(5, '0')}`;
  }

  // cover: tiles fill with the unrendered plate; otherwise they clear to show the page.
  function bucketPass({ cover, duration, from, to }) {
    const dpr = sizeVeil();
    const size = innerWidth < 700 ? 56 : 84;
    const list = bucketOrder(size);
    const n = list.length;
    const threads = 18;
    const bucketMs = (duration * threads) / (n + threads);
    const span = duration - bucketMs;
    const arm = Math.round(size * 0.24);
    veil.classList.add('is-on');
    const t0 = performance.now();

    let frameNo = 0;
    return new Promise((resolve) => {
      function frame(t) {
        const el = t - t0;
        composePlate(frameNo++);
        vctx.clearRect(0, 0, innerWidth, innerHeight);
        let done = 0;
        const active = [];
        for (let i = 0; i < n; i++) {
          const b = list[i];
          const k = (el - (i / n) * span) / bucketMs;
          if (k >= 1) done++;
          const solid = cover ? k >= 1 : k < 0;
          if (solid) {
            vctx.drawImage(filmstock, b.x * dpr, b.y * dpr, size * dpr, size * dpr, b.x, b.y, size, size);
          } else if (k >= 0 && k < 1) {
            vctx.globalAlpha = cover ? k : 1 - k;
            vctx.drawImage(filmstock, b.x * dpr, b.y * dpr, size * dpr, size * dpr, b.x, b.y, size, size);
            vctx.globalAlpha = 1;
            active.push(b);
          }
        }
        // bucket grid on the plate, then the corner brackets of the buckets in flight
        vctx.strokeStyle = 'rgba(255,255,255,0.045)';
        vctx.lineWidth = 1;
        vctx.beginPath();
        for (let x = 0; x <= innerWidth; x += size) { vctx.moveTo(x + 0.5, 0); vctx.lineTo(x + 0.5, innerHeight); }
        for (let y = 0; y <= innerHeight; y += size) { vctx.moveTo(0, y + 0.5); vctx.lineTo(innerWidth, y + 0.5); }
        vctx.stroke();
        vctx.strokeStyle = '#ff5a1f';
        vctx.lineWidth = 2;
        vctx.beginPath();
        for (const b of active) {
          const x0 = b.x + 3; const y0 = b.y + 3; const x1 = b.x + size - 3; const y1 = b.y + size - 3;
          vctx.moveTo(x0, y0 + arm); vctx.lineTo(x0, y0); vctx.lineTo(x0 + arm, y0);
          vctx.moveTo(x1 - arm, y0); vctx.lineTo(x1, y0); vctx.lineTo(x1, y0 + arm);
          vctx.moveTo(x1, y1 - arm); vctx.lineTo(x1, y1); vctx.lineTo(x1 - arm, y1);
          vctx.moveTo(x0 + arm, y1); vctx.lineTo(x0, y1); vctx.lineTo(x0, y1 - arm);
        }
        vctx.stroke();

        const p = Math.min(1, el / duration);
        hudSet(from + (to - from) * p, cover ? done : n - (n - done), n);
        if (p < 1) requestAnimationFrame(frame);
        else {
          if (!cover) { vctx.clearRect(0, 0, innerWidth, innerHeight); veil.classList.remove('is-on'); }
          resolve();
        }
      }
      requestAnimationFrame(frame);
    });
  }

  /* ----------------------------------------------------------------
     Modes
     ---------------------------------------------------------------- */

  const toggle = $('[data-toggle]');
  const passSound = $('[data-pass-sound]');
  const soundBtn = $('[data-sound]');
  let busy = false;
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const isTech = () => root.dataset.mode === 'tech';

  // Keep the reader's place while the layout changes under the veil: the same shot at rest
  // inside the film, the same section below it.
  function captureAnchor() {
    if (window.scrollY < 8) return null;
    const f = filmEl.getBoundingClientRect();
    if (f.bottom > innerHeight * 0.5) return { el: scenes[Math.round(posTarget)], top: 0 };
    for (const el of $$('.ticker, .tech-block > section, .more, .about, .contact')) {
      if (el.getClientRects().length === 0) continue;
      const r = el.getBoundingClientRect();
      if (r.bottom > $('.bar').offsetHeight + 40) return { el, top: r.top };
    }
    return null;
  }
  function restoreAnchor(a) {
    if (!a) return;
    const d = a.el.getBoundingClientRect().top - a.top;
    if (d) window.scrollBy({ top: d, behavior: 'instant' });
  }

  function applyLayout(tech) {
    const anchor = captureAnchor();
    root.dataset.mode = tech ? 'tech' : 'calm';
    layoutPanes();
    restoreAnchor(anchor);
    measure();
    pos = posTarget;
    lastBallKey = '';
    kick();
  }

  async function setMode(tech, { animate = true } = {}) {
    if (busy || tech === isTech()) return;
    busy = true;
    toggle.setAttribute('aria-pressed', String(tech));
    history.replaceState(null, '', tech ? '#technical' : location.pathname + location.search);

    if (!animate || reduceMotion.matches) {
      applyLayout(tech);
      busy = false;
      return;
    }

    if (soundBtn.getAttribute('aria-pressed') === 'true') {
      passSound.currentTime = 0;
      passSound.volume = 0.5;
      passSound.play().catch(() => {});
    }

    clock = performance.now();
    hudShow(tech ? 'Rendering technical pass' : 'Rendering beauty pass');
    await bucketPass({ cover: true, duration: 750, from: 0, to: 46 });
    applyLayout(tech);
    if (tech) root.dataset.anim = 'open';
    await bucketPass({ cover: false, duration: 1000, from: 46, to: 100 });
    hudTask.textContent = 'Render complete';
    hudHide(1400);
    busy = false;
    await wait(1300);
    delete root.dataset.anim;
  }

  // First visit: the page itself comes out of the renderer.
  async function introRender() {
    if (!root.classList.contains('intro')) return;
    const dpr = sizeVeil();
    let idle = true;
    let n = 0;
    const hold = () => {
      if (!idle) return;
      composePlate(n++);
      vctx.clearRect(0, 0, innerWidth, innerHeight);
      vctx.drawImage(filmstock, 0, 0, filmstock.width, filmstock.height, 0, 0, innerWidth, innerHeight);
      requestAnimationFrame(hold);
    };
    hold();
    veil.classList.add('is-on');
    root.classList.remove('intro');
    clock = performance.now();
    hudShow('Rendering portfolio');
    // Hold the plate until the first shot and the fonts are in, but never for long.
    await Promise.race([Promise.all([document.fonts ? document.fonts.ready : null, film?.ready(0)]), wait(1800)]);
    idle = false;
    await bucketPass({ cover: false, duration: 1100, from: 0, to: 100 });
    hudTask.textContent = 'Render complete';
    hudHide(1200);
    try { sessionStorage.setItem('rendered', '1'); } catch (e) { /* ignore */ }
    return dpr;
  }

  toggle.addEventListener('click', () => setMode(!isTech()));

  window.addEventListener('hashchange', () => {
    // Links to shots and sections keep the mode; only #technical or an empty hash sets it.
    if (location.hash === '#technical') setMode(true);
    else if (!location.hash) setMode(false);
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
      const back = current.list === S.projects ? $(`[data-play="${id}"]`) : $(`[data-more-id="${id}"]`);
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
     Technical Overview: what the stage shows
     ---------------------------------------------------------------- */

  function renderViews() {
    const views = [['points', 'Point cloud'], ['id', 'Shot ID'], ['depth', 'Depth'], ['normal', 'Normals'], ['final', 'Final frame']];
    const host = h('div', { class: 'views', 'data-tech': true, role: 'group', 'aria-label': 'What the stage shows' },
      views.map(([id, label]) => {
        const b = h('button', { type: 'button', class: 'views__btn', 'aria-pressed': String(id === view), text: label });
        b.addEventListener('click', () => {
          view = id;
          $$('.views__btn', host).forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
          kick();
        });
        return b;
      }),
      h('p', { class: 'views__note', text: 'Depth and normals are estimated from the final frames.' }));
    stripEl.before(host);
  }

  /* The portraits take the same light. */
  let lit = null;
  let portraitsVisible = false;
  function wirePortraits() {
    const figs = $$('[data-lit]');
    if (!figs.length || !window.createLitImages) return;
    lit = window.createLitImages(figs.map((el) => ({ el, src: `${el.dataset.lit}.webp` })));
    if (!lit) return;
    new IntersectionObserver(([e]) => { portraitsVisible = e.isIntersecting; kick(); }).observe($('[data-portraits]'));
  }
  function drawPortraits() {
    if (lit && portraitsVisible) lit.render(light.x, light.y, gelNow.map((c) => Math.pow(c, 2.2)));
  }

  // The bar shows the name once the title shot has gone.
  function wireBarName() {
    new IntersectionObserver(([e]) => {
      root.classList.toggle('past-hero', !e.isIntersecting);
    }, { rootMargin: '-45% 0px 0px 0px' }).observe(scenes[0]);
  }

  function wireFilm() {
    scenes = $$('[data-scene]');
    const list = [{ id: S.hero.plate, crypto: '#8080ff', scene: S.hero.scene, key: 'name' }, ...S.projects.map((p) => ({ ...p, key: p.id }))];
    try {
      film = window.createFilm(stageCanvas, list.map((p) => ({
        plate: plateFor(p.id), id: p.crypto, amb: p.scene.amb, power: p.scene.power, focus: p.scene.focus, pan: p.scene.pan, key: p.scene.key,
        title: { path: window.TITLES[p.key], box: p.scene.box, boxP: p.scene.boxP, disp: p.scene.disp, color: p.scene.color },
      })), { still: reduceMotion.matches || !!navigator.connection?.saveData });
    } catch (e) { console.warn(e); }
    root.classList.toggle('has-film', !!film);
    // Losing the GPU drops back to posters with set type.
    stageCanvas.addEventListener('webglcontextlost', () => { film = null; root.classList.remove('has-film'); });
    // A click anywhere on a shot plays it.
    scenes.slice(1).forEach((el, i) => el.addEventListener('click', (e) => {
      if (isTech() || e.target.closest('a, button, .sheet') || String(getSelection())) return;
      openPlayer(i, 0);
    }));
    $('[data-reel-open]').addEventListener('click', openReel);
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
  renderGels();
  renderViews();
  wireFilm();
  wirePortraits();
  wireBarName();
  if (isTech()) { toggle.setAttribute('aria-pressed', 'true'); techMix = 1; }
  layoutPanes();
  measure();
  pos = posTarget;
  document.fonts?.ready.then(() => { layoutPanes(); measure(); });
  kick();
  introRender();
})();
