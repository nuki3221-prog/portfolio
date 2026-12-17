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
    // The name is drawn twice: a shadow layer (transparent glyphs carrying the cast shadow)
    // and the lit layer on top, shaded by a gradient centred on the key light.
    const words = S.name.split(' ');
    const layer = (cls) => h('span', { class: cls, 'aria-hidden': 'true' }, words.map((w) => h('span', { class: 'hero__line', text: w })));
    $('[data-name]').append(h('span', { class: 'visually-hidden', text: S.name }), layer('hero__shadow'), layer('hero__lit'));
    if (!canHover.matches) $('[data-hint]').textContent = 'The key light drifts on its own. Open the Technical Overview to see the rig.';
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
        h('span', { class: 'frame__tc', 'aria-hidden': 'true', text: '00:00:00:00' }));
      const tc = $('.frame__tc', frame);
      let tcRaf = 0;
      const tcTick = () => {
        const t = loop.currentTime || 0;
        const pad = (v) => String(v).padStart(2, '0');
        tc.textContent = `00:00:${pad(Math.floor(t))}:${pad(Math.floor((t % 1) * 25))}`;
        tcRaf = requestAnimationFrame(tcTick);
      };
      // a sheen that follows the pointer, as if the visitor's light grazed the print
      frame.addEventListener('pointermove', (e) => {
        const r = frame.getBoundingClientRect();
        frame.style.setProperty('--fx', `${e.clientX - r.left}px`);
        frame.style.setProperty('--fy', `${e.clientY - r.top}px`);
      });

      frame.addEventListener('click', () => openPlayer(i, 0));
      frame.addEventListener('pointerenter', () => {
        if (!canHover.matches || reduceMotion.matches) return;
        if (!loop.src) loop.src = loopFor(p.id);
        frame.classList.add('is-playing');
        loop.play().catch(() => {});
        cancelAnimationFrame(tcRaf);
        tcRaf = requestAnimationFrame(tcTick);
      });
      frame.addEventListener('pointerleave', () => {
        frame.classList.remove('is-playing');
        loop.pause();
        cancelAnimationFrame(tcRaf);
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
          h('div', { class: 'project__caption' },
            h('span', { class: 'project__no', 'aria-hidden': 'true', text: String(i + 1).padStart(2, '0') }),
            h('div', {},
              h('p', { class: 'project__slate', 'aria-hidden': 'true', text: `Shot ${String(i + 1).padStart(2, '0')} / ${String(S.projects.length).padStart(2, '0')} · ${p.tag}` }),
              h('h3', { text: p.title }),
              h('p', { class: 'project__kind', text: p.kind }))),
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
     Key light: the visitor holds it. It lights the reel on the stage,
     casts the name's shadow and shades the light probe in the toggle.
     ---------------------------------------------------------------- */

  const stageEl = $('[data-stage]');
  const nameEl = $('.hero__name');
  let shadowEl = null; // created by renderHero
  const gizmo = $('[data-gizmo]');
  const gizmoLabel = $('[data-gizmo-label]');
  const timecode = $('[data-timecode]');
  const reelVideo = $('[data-reel-video]');
  const ball = $('.toggle__ball');
  const ballCtx = ball.getContext('2d');

  // Gels for the key light. Click the stage (or the gel chip in the slate) to swap.
  const gels = [
    { k: 3200, name: 'Tungsten', rgb: [255, 140, 60], hi: [255, 246, 232] },
    { k: 5600, name: 'Daylight', rgb: [255, 224, 186], hi: [255, 252, 248] },
    { k: 8000, name: 'Moonlight', rgb: [110, 160, 255], hi: [232, 240, 255] },
    { k: 0, name: 'Magenta gel', rgb: [255, 60, 170], hi: [255, 232, 246] },
  ];
  let gel = 0;
  const gelChip = $('[data-gel]');
  const gelLabel = (g) => (g.k ? `${g.k} K ${g.name}` : g.name);

  function setGel(i, { flick = true } = {}) {
    gel = (i + gels.length) % gels.length;
    const g = gels[gel];
    root.style.setProperty('--gel', g.rgb.join(' '));
    root.style.setProperty('--gel-hi', g.hi.join(' '));
    gelChip.textContent = gelLabel(g);
    lastBallKey = '';
    if (flick && !reduceMotion.matches) {
      stageEl.classList.remove('gel-swap');
      void stageEl.offsetWidth; // restart the blink
      stageEl.classList.add('gel-swap');
    }
    if (flick) clickSound();
    kick();
  }

  // A soft relay click from WebAudio, only when the visitor turned sound on.
  let audioCtx = null;
  function clickSound() {
    if (soundBtn.getAttribute('aria-pressed') !== 'true') return;
    try {
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      const len = Math.floor(audioCtx.sampleRate * 0.04);
      const buf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 6);
      const src = audioCtx.createBufferSource();
      const gain = audioCtx.createGain();
      gain.gain.value = 0.35;
      src.buffer = buf;
      src.connect(gain).connect(audioCtx.destination);
      src.start();
    } catch (e) { /* no audio */ }
  }

  gelChip.addEventListener('click', () => setGel(gel + 1));
  stageEl.addEventListener('click', (e) => {
    if (e.target.closest('a, button, input')) return;
    setGel(gel + 1);
  });

  const light = { x: innerWidth * 0.7, y: innerHeight * 0.3, tx: innerWidth * 0.7, ty: innerHeight * 0.3, last: -1e9 };
  let stageVisible = true;
  let rafId = 0;
  let lastShadow = '';
  let lastBallKey = '';
  let frameN = 0;

  window.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    light.tx = e.clientX;
    light.ty = e.clientY;
    light.last = performance.now();
    root.classList.add('light-moved');
    kick();
  }, { passive: true });
  window.addEventListener('scroll', kick, { passive: true });
  window.addEventListener('resize', kick);

  new IntersectionObserver(([e]) => { stageVisible = e.isIntersecting; kick(); }).observe(stageEl);

  function kick() { if (!rafId) rafId = requestAnimationFrame(tick); }

  function tick(t) {
    rafId = 0;
    const drifting = !reduceMotion.matches && (!canHover.matches || t - light.last > 5000);
    // The drifting light is slow, so it only needs every other frame.
    if (drifting && t - light.last > 5000 && (frameN++ & 1)) { kick(); return; }
    if (drifting && stageVisible) {
      // With no hand on the light it drifts over the stage in a slow figure eight.
      const r = stageEl.getBoundingClientRect();
      const k = t / 1000;
      light.tx = r.left + r.width * (0.6 + 0.27 * Math.sin(k * 0.42));
      light.ty = r.top + r.height * (0.36 + 0.2 * Math.sin(k * 0.84));
    }
    const dx = light.tx - light.x;
    const dy = light.ty - light.y;
    const settling = Math.abs(dx) > 0.4 || Math.abs(dy) > 0.4;
    light.x += dx * 0.14;
    light.y += dy * 0.14;
    applyLight();
    if (stageVisible && !reelVideo.paused) updateTimecode();
    if ((stageVisible && (drifting || !reelVideo.paused)) || settling) kick();
  }

  function applyLight() {
    const r = stageEl.getBoundingClientRect();
    const sx = light.x - r.left;
    const sy = light.y - r.top;
    stageEl.style.setProperty('--sx', `${sx.toFixed(1)}px`);
    stageEl.style.setProperty('--sy', `${sy.toFixed(1)}px`);
    gizmo.style.transform = `translate(${sx.toFixed(1)}px, ${sy.toFixed(1)}px)`;
    if (isTech()) gizmoLabel.textContent = `key_light1   x ${Math.round(sx)}   y ${Math.round(sy)}   ${gelLabel(gels[gel])}`;

    shadowEl = shadowEl || $('.hero__shadow', nameEl);
    if (stageVisible && shadowEl) {
      const n = nameEl.getBoundingClientRect();
      nameEl.style.setProperty('--nx', `${(light.x - n.left).toFixed(1)}px`);
      nameEl.style.setProperty('--ny', `${(light.y - n.top).toFixed(1)}px`);
      let vx = n.left + n.width / 2 - light.x;
      let vy = n.top + n.height / 2 - light.y;
      const dist = Math.hypot(vx, vy) || 1;
      vx /= dist; vy /= dist;
      // Long, stepped shadow away from the light: the closer the light, the shorter and harder.
      const len = Math.min(190, 26 + dist * 0.2);
      const steps = 22;
      const parts = [];
      for (let i = 1; i <= steps; i++) {
        const f = i / steps;
        parts.push(`${(vx * len * f).toFixed(1)}px ${(vy * len * f).toFixed(1)}px 0 rgba(0,0,0,${(0.62 * (1 - f) + 0.06).toFixed(3)})`);
      }
      parts.push(`${(vx * len).toFixed(1)}px ${(vy * len).toFixed(1)}px 28px rgba(0,0,0,0.55)`);
      const css = parts.join(',');
      if (css !== lastShadow) { shadowEl.style.textShadow = css; lastShadow = css; }
    }
    drawBall();
  }

  function updateTimecode() {
    const t = reelVideo.currentTime || 0;
    const f = Math.floor((t % 1) * 25);
    const s = Math.floor(t);
    const pad = (v) => String(v).padStart(2, '0');
    timecode.textContent = `00:${pad(Math.floor(s / 60))}:${pad(s % 60)}:${pad(f)}`;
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
  const film = document.createElement('canvas');
  const fctx = film.getContext('2d');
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
    veil.width = film.width = Math.round(innerWidth * dpr);
    veil.height = film.height = Math.round(innerHeight * dpr);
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
            vctx.drawImage(film, b.x * dpr, b.y * dpr, size * dpr, size * dpr, b.x, b.y, size, size);
          } else if (k >= 0 && k < 1) {
            vctx.globalAlpha = cover ? k : 1 - k;
            vctx.drawImage(film, b.x * dpr, b.y * dpr, size * dpr, size * dpr, b.x, b.y, size, size);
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

  // Keep the section the reader is looking at in place while the layout changes under the veil.
  function captureAnchor() {
    if (window.scrollY < 8) return null;
    const barH = $('.bar').offsetHeight;
    const candidates = $$('.stage, .intro, .tech-block > section, .project, .more, .about, .contact');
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

  function applyLayout(tech) {
    const anchor = captureAnchor();
    root.dataset.mode = tech ? 'tech' : 'calm';
    restoreAnchor(anchor);
    lastBallKey = '';
    applyLight();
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
      vctx.drawImage(film, 0, 0, film.width, film.height, 0, 0, innerWidth, innerHeight);
      requestAnimationFrame(hold);
    };
    hold();
    veil.classList.add('is-on');
    root.classList.remove('intro');
    clock = performance.now();
    hudShow('Rendering portfolio');
    await Promise.race([document.fonts ? document.fonts.ready : Promise.resolve(), wait(700)]);
    idle = false;
    await bucketPass({ cover: false, duration: 1100, from: 0, to: 100 });
    hudTask.textContent = 'Render complete';
    hudHide(1200);
    try { sessionStorage.setItem('rendered', '1'); } catch (e) { /* ignore */ }
    return dpr;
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
    $('[data-reel-open]').addEventListener('click', openReel);
    video.addEventListener('play', kick);
    if (reduceMotion.matches) return;
    const io = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && !player.open) video.play().catch(() => {});
      else video.pause();
    }, { threshold: 0.1 });
    io.observe(video);
    player.addEventListener('close', () => {
      const r = video.getBoundingClientRect();
      if (r.bottom > 0 && r.top < innerHeight) video.play().catch(() => {});
    });
  }

  // Follow spot: the shot crossing the middle of the screen is the lit one.
  function wireFollowSpot() {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => e.target.classList.toggle('is-lit', e.isIntersecting));
    }, { rootMargin: '-38% 0px -38% 0px' });
    $$('.project').forEach((p) => io.observe(p));
    $('[data-shot-count]').textContent = String(S.projects.length).padStart(2, '0');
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
  wireFollowSpot();
  setGel(0, { flick: false });
  if (isTech()) toggle.setAttribute('aria-pressed', 'true');
  applyLight();
  kick();
  introRender();
})();
