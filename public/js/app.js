/* ============================================================================
   Rakin & Nadia · The Candlelit Estate — app.js
   ----------------------------------------------------------------------------
    1. helpers                     8. photo booth strip printer
    2. content from config.js      9. palette switcher + FAQ accordion
    3. live countdown             10. lightbox + .ics calendar file
    4. our song (vinyl + nav)     11. RSVP form, keepsake pass, confetti
    5. envelope gate              12. nav (anchors, drawer, active link)
    6. scroll world + suite fade  13. scroll reveal
    7. movie postcard
   No build step, no dependencies. Every asset path is relative (./assets/…) so the
   page works the same on localhost and on a GitHub Pages sub-path.
   ========================================================================== */
(() => {
  'use strict';

  /* ---------- 1. helpers ---------- */
  const W = window.WEDDING;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const root = document.documentElement;
  const body = document.body;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const pad = (n, l = 2) => String(n).padStart(l, '0');
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const NAV_H = 60;

  let toastTimer;
  function toast(msg) {
    const t = $('[data-toast]');
    t.textContent = msg;
    t.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('is-on'), 2600);
  }
  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = filename; a.rel = 'noopener';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }
  function scrollToY(y, smooth = true) {
    window.scrollTo({ top: Math.max(0, y), behavior: smooth && !reduce ? 'smooth' : 'auto' });
  }
  function scrollToId(id, smooth = true) {
    if (id === 'top') return scrollToY(0, smooth);
    const el = document.getElementById(id);
    if (!el) return;
    const off = id === 'suite' ? 0 : NAV_H - 1;
    scrollToY(el.getBoundingClientRect().top + window.scrollY - off, smooth);
  }

  /* ---------- 2. content from config.js ---------- */
  function renderContent() {
    const v = W.venue;
    $('[data-gmaps]').href = v.googleMaps;
    $('[data-amaps]').href = v.appleMaps;
    $('[data-venue-addr]').innerHTML = `${esc(v.street)}<br>${esc(v.city)}`;
    $('[data-parking]').textContent = v.parking;
    $('[data-dresscode]').textContent = W.dressCode;
    $('[data-rsvp-by]').textContent = W.rsvpBy;

    $('[data-schedule]').innerHTML = W.schedule.map(s => `
      <li class="tl-item">
        <p class="tl-time">${esc(s.time)}</p>
        <h3 class="tl-title">${esc(s.title)}</h3>
        <p class="tl-note">${esc(s.note)}</p>
      </li>`).join('');

    $('[data-decor]').innerHTML = W.decor.map(d => `
      <figure class="decor__card reveal">
        <img src="${esc(d.img)}" alt="${esc(d.title)}" loading="lazy">
        <figcaption><b>${esc(d.title)}</b><span>${esc(d.note)}</span></figcaption>
      </figure>`).join('');

    $('[data-hotels]').innerHTML = W.hotels.map((h, i) => `
      <article class="hotel reveal${h.url ? '' : ' hotel--alt'}">
        <p class="hotel__num">${pad(i + 1)}</p>
        <h3 class="hotel__name">${esc(h.name)}</h3>
        <p class="hotel__addr">${esc(h.address)}</p>
        <p class="hotel__dist">${h.url ? esc(h.distance) : h.distance.split(' · ').map(esc).join('<br>')}</p>
        ${h.url ? `<a class="btn btn--outline" href="${esc(h.url)}" target="_blank" rel="noopener">${esc(h.cta || 'Visit Website')}</a>` : ''}
      </article>`).join('');

    if (W.rsvpWebhookUrl) $('[data-webhook-note]').textContent = ' and sent to Rakin & Nadia';
  }

  /* ---------- 3. live countdown ---------- */
  const target = new Date(W.start).getTime();
  function tickCountdown() {
    let diff = Math.max(0, target - Date.now());
    const d = Math.floor(diff / 864e5); diff -= d * 864e5;
    const h = Math.floor(diff / 36e5); diff -= h * 36e5;
    const m = Math.floor(diff / 6e4); diff -= m * 6e4;
    const s = Math.floor(diff / 1e3);
    const vals = { d: String(d), h: pad(h), m: pad(m), s: pad(s) };
    $$('[data-cd]').forEach(el => {
      const v = vals[el.dataset.cd];
      if (el.textContent !== v) el.textContent = v;
    });
    if (target <= Date.now()) {
      $$('.cd-script, .cd-ribbon__label').forEach(el => { el.textContent = 'Our forever has begun'; });
    }
  }

  /* ---------- 4. our song ---------- */
  const audio = $('#our-song');
  const music = (() => {
    let userVol = W.music.volume;
    let fadeRaf = 0;
    let wantPlaying = false;
    // iOS ignores element volume (hardware buttons only): detect and hide the slider there.
    const volumeWorks = (() => { try { const a = document.createElement('audio'); a.volume = 0.5; return Math.abs(a.volume - 0.5) < 0.01; } catch (e) { return false; } })();
    if (!volumeWorks) { const vl = $('.player__vol'); if (vl) vl.hidden = true; }

    function ensureSrc() {
      if (!audio.getAttribute('src')) { audio.src = W.music.src; audio.preload = 'auto'; }
    }
    function fadeTo(to, ms, done) {
      cancelAnimationFrame(fadeRaf);
      if (!volumeWorks || reduce || ms <= 0) { try { audio.volume = to; } catch (e) {} if (done) done(); return; }
      const from = audio.volume, t0 = performance.now();
      const step = now => {
        const k = clamp((now - t0) / ms);
        audio.volume = from + (to - from) * (k * k * (3 - 2 * k));
        if (k < 1) fadeRaf = requestAnimationFrame(step); else if (done) done();
      };
      fadeRaf = requestAnimationFrame(step);
    }
    function play(fadeMs = 1500) {
      ensureSrc();
      wantPlaying = true;
      if (volumeWorks) audio.volume = 0;
      const p = audio.play();
      const onOk = () => fadeTo(userVol, fadeMs);
      if (p && p.then) p.then(onOk).catch(() => { wantPlaying = false; sync(); });
      else onOk();
    }
    function pause() {
      wantPlaying = false;
      fadeTo(0, 450, () => { if (!wantPlaying) audio.pause(); });
    }
    function toggle() { (audio.paused || !wantPlaying) ? play(600) : pause(); }
    function sync() {
      const on = !audio.paused && wantPlaying;
      body.classList.toggle('is-playing', on);
      $$('[data-music-toggle]').forEach(b => {
        b.setAttribute('aria-pressed', String(on));
        b.setAttribute('aria-label', on ? 'Pause our song' : 'Play our song');
      });
      const lbl = $('.music-pill__label'); if (lbl) lbl.textContent = on ? 'Pause' : 'Play';
    }
    const fmt = t => (isFinite(t) && t > 0) ? `${Math.floor(t / 60)}:${pad(Math.floor(t % 60))}` : '0:00';
    const seek = $('[data-seek]');
    const setFill = (inp, pct) => inp.style.setProperty('--p', pct.toFixed(2) + '%');
    audio.addEventListener('play', sync);
    audio.addEventListener('pause', sync);
    audio.addEventListener('loadedmetadata', () => { $('[data-total]').textContent = fmt(audio.duration); });
    audio.addEventListener('timeupdate', () => {
      if (!audio.duration) return;
      const pct = audio.currentTime / audio.duration * 100;
      if (!seek.matches(':active')) { seek.value = Math.round(pct * 10); setFill(seek, pct); }
      $('[data-elapsed]').textContent = fmt(audio.currentTime);
    });
    seek.addEventListener('input', () => {
      ensureSrc();
      const pct = seek.value / 10;
      setFill(seek, pct);
      if (audio.duration) audio.currentTime = audio.duration * pct / 100;
      else audio.addEventListener('loadedmetadata', () => { audio.currentTime = audio.duration * pct / 100; }, { once: true });
    });
    const vol = $('[data-volume]');
    setFill(vol, userVol * 100);
    vol.value = Math.round(userVol * 100);
    vol.addEventListener('input', () => {
      userVol = vol.value / 100;
      setFill(vol, userVol * 100);
      cancelAnimationFrame(fadeRaf);
      if (wantPlaying) audio.volume = userVol;
      if (userVol > 0 && audio.muted) toggleMute(false);
    });
    const muteBtn = $('[data-mute]');
    function toggleMute(force) {
      audio.muted = typeof force === 'boolean' ? force : !audio.muted;
      muteBtn.setAttribute('aria-pressed', String(audio.muted));
      muteBtn.setAttribute('aria-label', audio.muted ? 'Unmute' : 'Mute');
    }
    muteBtn.addEventListener('click', () => toggleMute());
    $$('[data-music-toggle]').forEach(b => b.addEventListener('click', toggle));

    if ('mediaSession' in navigator) {
      try {
        navigator.mediaSession.metadata = new MediaMetadata({
          title: W.music.title, artist: 'Rakin & Nadia', album: 'The Candlelit Estate · April 17, 2027',
          artwork: [{ src: new URL('./og-preview.jpg', location.href).href, sizes: '1200x630', type: 'image/jpeg' }],
        });
        navigator.mediaSession.setActionHandler('play', () => play(400));
        navigator.mediaSession.setActionHandler('pause', pause);
      } catch (e) { /* optional */ }
    }
    return { play, pause, toggle, get playing() { return wantPlaying && !audio.paused; } };
  })();

  /* ---------- 5. envelope gate ---------- */
  const gate = $('#envelope-gate');
  const seal = $('.seal', gate);
  const behindGate = [$('#site-nav'), $('#world'), $('#suite')];
  let gateState = 'closed';   // closed | opening | open
  const gateTimers = [];

  function seedMotes() {
    const host = $('.gate__motes', gate);
    if (reduce || host.childElementCount) return;
    const n = window.innerWidth < 700 ? 16 : 28;
    for (let i = 0; i < n; i++) {
      const m = document.createElement('span');
      m.className = 'mote';
      const r = k => ((Math.sin((i + 1) * 12.9898 * k) * 43758.5453) % 1 + 1) % 1;
      m.style.left = (r(1) * 100).toFixed(2) + '%';
      m.style.top = (30 + r(2) * 70).toFixed(2) + '%';
      m.style.setProperty('--s', (2 + r(3) * 3.5).toFixed(1) + 'px');
      m.style.setProperty('--d', (11 + r(4) * 12).toFixed(1) + 's');
      m.style.setProperty('--delay', (-r(5) * 20).toFixed(1) + 's');
      m.style.setProperty('--dx', ((r(6) - 0.5) * 8).toFixed(1) + 'vw');
      m.style.setProperty('--o', (0.35 + r(7) * 0.5).toFixed(2));
      host.appendChild(m);
    }
  }
  function setInert(on) {
    behindGate.forEach(el => { if (el) { if (on) el.setAttribute('inert', ''); else el.removeAttribute('inert'); } });
  }
  function openGate({ withMusic = true, instant = false, then } = {}) {
    if (gateState !== 'closed') return;
    gateState = 'opening';
    if (withMusic) music.play(1500);
    if (world && typeof world.prime === 'function') world.prime();
    const fast = instant || reduce;
    if (fast) gate.classList.add('is-instant');
    const T = fast ? [0, 0, 60, 120] : [0, 1550, 2350, 3150];
    const at = (ms, fn) => gateTimers.push(setTimeout(fn, ms));
    at(T[0], () => gate.classList.add('is-opening'));
    at(T[1], () => gate.classList.add('is-revealed'));
    at(T[2], () => {
      gate.classList.add('is-done');
      root.classList.remove('is-locked');
      body.classList.remove('is-gated');
      setInert(false);
      if (world) world.layout();
      syncChrome();
      if (then) then();
    });
    at(T[3], () => {
      gate.hidden = true;
      gateState = 'open';
      if (document.activeElement && gate.contains(document.activeElement)) document.activeElement.blur();
    });
  }
  function replayGate() {
    gateTimers.splice(0).forEach(clearTimeout);
    window.scrollTo({ top: 0, behavior: 'auto' });
    gate.className = '';
    gate.hidden = false;
    root.classList.add('is-locked');
    body.classList.add('is-gated');
    setInert(true);
    closeDrawer();
    void gate.offsetWidth;   // restart the choreography from a clean frame
    gateState = 'closed';
    setTimeout(() => seal.focus({ preventScroll: true }), 60);
  }
  function skipToInvitation(e) {
    if (e) e.preventDefault();
    if (gateState === 'closed') openGate({ withMusic: false, instant: true, then: () => setTimeout(() => scrollToId('invitation', false), 30) });
    else scrollToId('invitation');
  }
  function initGate() {
    seedMotes();
    setInert(true);
    seal.addEventListener('click', () => openGate({ withMusic: true }));
    $$('[data-skip]').forEach(a => a.addEventListener('click', skipToInvitation));
    document.addEventListener('keydown', e => {
      if (gateState !== 'closed' || gate.hidden) return;
      // Escape can't unlock audio (not a user activation), so it opens quietly.
      if (e.key === 'Escape') { e.preventDefault(); openGate({ withMusic: false }); }
      else if (e.key === 'Enter' && document.activeElement === body) { e.preventDefault(); openGate({ withMusic: true }); }
    });
    $('[data-replay]').addEventListener('click', replayGate);

    // Deep link straight to a suite section (e.g. …/#rsvp): open quietly and go there.
    const id = decodeURIComponent(location.hash.slice(1));
    if (id && id !== 'top' && document.getElementById(id) && $('#suite').contains(document.getElementById(id))) {
      openGate({ withMusic: false, instant: true, then: () => setTimeout(() => scrollToId(id, false), 60) });
    } else {
      setTimeout(() => { if (gateState === 'closed') seal.focus({ preventScroll: true }); }, 400);
    }
  }

  /* ---------- 6. scroll world + suite fade ---------- */
  let world = null;
  const worldEl = $('#world');
  const suite = $('#suite');
  const nav = $('#site-nav');
  let clips = { legs: false, postcard: false };

  async function loadClipManifest() {
    // The Veo legs may still be rendering. tools/encode.sh flips this manifest to true
    // once the clips exist, so the page never requests a missing video (no 404s).
    try {
      const r = await fetch('./assets/vid/veo/clips.json', { cache: 'no-store' });
      if (r.ok) clips = Object.assign(clips, await r.json());
    } catch (e) { /* stills only */ }
  }

  function chapters() {
    const legs = !!clips.legs;
    const still = i => legs ? `./assets/stills/veo/leg-${i}-first.jpg` : ['./assets/stills/01-archway.jpg', './assets/stills/02-ballroom.jpg', './assets/stills/03-sweetheart.jpg'][i];
    const stillM = i => legs ? `./assets/stills/veo/leg-${i}-m-first.jpg` : ['./assets/stills/01-archway-m.jpg', './assets/stills/02-ballroom-m.jpg', './assets/stills/03-sweetheart-m.jpg'][i];
    const clip = i => legs ? `./assets/vid/veo/leg-${i}.mp4` : null;
    const clipM = i => legs ? `./assets/vid/veo/leg-${i}-m.mp4` : null;
    return [
      { id: 'estate', label: 'The Estate', still: still(0), stillMobile: stillM(0), clip: clip(0), clipMobile: clipM(0), accent: '#CFA96E', mode: 'dark',
        scroll: 1.5, linger: 0.35,
        eyebrow: 'Together with their families',
        titleHtml: '<span class="sw-script">Rakin <i>&amp;</i> Nadia</span>',
        body: 'Saturday, April 17, 2027 · Crest Hollow Country Club · Woodbury, NY' },
      { id: 'ballroom', label: 'The Grand Ballroom', still: still(1), stillMobile: stillM(1), clip: clip(1), clipMobile: clipM(1), accent: '#CFA96E', mode: 'dark',
        scroll: 1.6, linger: 0.4,
        eyebrow: 'The Candlelit Estate · Grand Ballroom',
        titleHtml: 'Midnight <em>Elegance</em>',
        body: 'An intimate, candlelit evening of timeless romance beneath crystal chandeliers, draped champagne silk, and deep burgundy florals.' },
      { id: 'romance', label: 'Timeless Romance', still: still(2), stillMobile: stillM(2), clip: clip(2), clipMobile: clipM(2), accent: '#CFA96E', mode: 'dark',
        scroll: 1.5, linger: 0,
        eyebrow: 'A Celebration in Timeless Style',
        titleHtml: 'Forever <em>Begins Here</em>',
        body: 'We cannot wait to welcome our beloved family and friends for an unforgettable night of love, warmth, and celebration.',
        cta: { primary: { label: 'Open Invitation & RSVP', href: '#suite' } } },
    ];
  }

  function syncChrome() {
    const vh = window.innerHeight;
    const top = suite.getBoundingClientRect().top;
    // 1 while the suite is below the fold, 0 once it covers the lower 80% of the screen.
    const fade = clamp((top - 0.2 * vh) / (0.6 * vh));
    worldEl.style.setProperty('--world-fade', fade.toFixed(3));
    worldEl.classList.toggle('is-leaving', fade < 0.6);
    worldEl.classList.toggle('is-past', top <= 0);
    nav.classList.toggle('is-solid', top <= NAV_H + 1);
    if (top > vh * 0.5) setActiveLink('top');
  }

  async function initWorld() {
    await loadClipManifest();
    if (typeof window.mountScrollWorld !== 'function') { worldEl.style.minHeight = '100vh'; return; }
    try {
      world = window.mountScrollWorld(worldEl, {
        nav: false, atmosphere: false, crossfade: 0.1, connectors: [],
        hint: 'Scroll to enter the estate',
        sections: chapters(),
        onFrame: syncChrome,
      });
    } catch (e) {
      worldEl.style.minHeight = '100vh';
      return;
    }
    // Countdown ribbon inside chapter 02's copy.
    const copies = $$('.sw-copy', worldEl);
    if (copies[1]) {
      const rib = document.createElement('div');
      rib.className = 'cd-ribbon';
      rib.innerHTML = `<p class="cd-ribbon__label">Our Next Chapter Begins In</p>
        <div class="countdown" aria-label="Countdown to April 17, 2027">
          <div><b data-cd="d">0</b><span>Days</span></div><i aria-hidden="true"></i>
          <div><b data-cd="h">00</b><span>Hours</span></div><i aria-hidden="true"></i>
          <div><b data-cd="m">00</b><span>Minutes</span></div><i aria-hidden="true"></i>
          <div><b data-cd="s">00</b><span>Seconds</span></div>
        </div>`;
      copies[1].appendChild(rib);
      tickCountdown();
    }
    if (copies[0]) copies[0].querySelector('.sw-copy__title')?.setAttribute('aria-label', 'Rakin & Nadia');
  }

  /* ---------- 7. movie postcard ---------- */
  function initPostcard() {
    if (!clips.postcard || reduce) return;
    const media = $('.postcard__media');
    let vid = null;
    const attach = () => {
      if (vid) return;
      const v = document.createElement('video');
      v.className = 'postcard__video';
      v.muted = true; v.loop = true; v.playsInline = true; v.autoplay = true;
      v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.setAttribute('aria-hidden', 'true');
      v.preload = 'auto';
      v.poster = './assets/images/02-ballroom.webp';
      v.addEventListener('playing', () => v.classList.add('is-ready'), { once: true });
      v.addEventListener('error', () => { v.remove(); vid = null; }, { once: true });
      v.src = './assets/vid/veo/postcard-loop.mp4';
      media.insertBefore(v, media.querySelector('.postcard__overlay'));
      vid = v;
      const p = v.play(); if (p && p.catch) p.catch(() => {});
    };
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver(es => {
        const visible = es.some(e => e.isIntersecting);
        if (visible) {
          if (!vid) attach();
          else if (vid.paused) { const p = vid.play(); if (p && p.catch) p.catch(() => {}); }
        } else if (vid && !vid.paused) {
          try { vid.pause(); } catch (e) {}
        }
      }, { rootMargin: '240px 0px' });
      io.observe(media);
    } else attach();
  }

  /* ---------- 8. photo booth ---------- */
  function initBooth() {
    const booth = $('[data-booth]');
    const out = $('.booth__out', booth);
    const tools = $('[data-booth-tools]', booth);
    const strip = $('[data-strip]', booth);
    let busy = false;
    async function print() {
      if (busy) return;
      busy = true;
      if (booth.classList.contains('is-printed')) {
        out.style.transitionDuration = '.5s';
        booth.classList.remove('is-printed');
        tools.hidden = true;
        await wait(560);
        out.style.transitionDuration = '';
      }
      booth.classList.remove('is-flashing'); void booth.offsetWidth;
      booth.classList.add('is-flashing');
      await wait(reduce ? 0 : 420);
      booth.classList.add('is-printed');
      await wait(reduce ? 0 : 2200);
      booth.classList.remove('is-flashing');
      tools.hidden = false;
      busy = false;
    }
    $$('[data-print]', booth).forEach(b => b.addEventListener('click', print));
    const view = () => {
      if (!booth.classList.contains('is-printed')) return;
      const c = strip.cloneNode(true);
      c.removeAttribute('data-strip');
      openLightbox(c);
    };
    strip.addEventListener('click', view);
    $('[data-strip-view]', booth).addEventListener('click', view);
    $('[data-strip-save]', booth).addEventListener('click', () => saveStrip(strip).catch(() => toast('Could not save the strip — try a long-press on it instead.')));
  }

  async function saveStrip(strip) {
    const imgs = $$('img', strip);
    const caps = $$('figcaption', strip).map(f => f.textContent);
    await Promise.all(imgs.map(i => (i.decode ? i.decode().catch(() => {}) : Promise.resolve())));
    try { await document.fonts.load('600 22px Cinzel'); } catch (e) {}
    const S = 2, FW = 300 * S, FH = 375 * S, P = 22 * S, GAP = 18 * S, CAP = 26 * S, FOOT = 54 * S;
    const cw = FW + P * 2, ch = P * 1.4 + imgs.length * (FH + CAP + GAP) + FOOT;
    const cv = document.createElement('canvas');
    cv.width = cw; cv.height = ch;
    const g = cv.getContext('2d');
    g.fillStyle = '#F8F3EA'; g.fillRect(0, 0, cw, ch);
    let y = P * 1.4;
    imgs.forEach((img, k) => {
      const iw = img.naturalWidth, ih = img.naturalHeight, r = FW / FH;
      let sw = iw, sh = iw / r; if (sh > ih) { sh = ih; sw = ih * r; }
      g.drawImage(img, (iw - sw) / 2, (ih - sh) / 2, sw, sh, P, y, FW, FH);
      // warm sepia tone, by hand so it works where canvas filters don't
      const d = g.getImageData(P, y, FW, FH), px = d.data;
      for (let i = 0; i < px.length; i += 4) {
        const l = px[i] * 0.299 + px[i + 1] * 0.587 + px[i + 2] * 0.114;
        const m = 0.62;
        px[i] = px[i] * (1 - m) + Math.min(255, l * 1.07 + 18) * m;
        px[i + 1] = px[i + 1] * (1 - m) + Math.min(255, l * 0.93 + 8) * m;
        px[i + 2] = px[i + 2] * (1 - m) + Math.min(255, l * 0.74) * m;
      }
      g.putImageData(d, P, y);
      g.fillStyle = '#5E5664';
      g.font = `500 ${10 * S}px Cinzel, Georgia, serif`;
      g.textAlign = 'center';
      g.fillText((caps[k] || '').toUpperCase().split('').join(String.fromCharCode(8202)), cw / 2, y + FH + CAP * 0.72);
      y += FH + CAP + GAP;
    });
    g.fillStyle = '#722D40';
    g.font = `600 ${12 * S}px Cinzel, Georgia, serif`;
    g.fillText('RAKIN & NADIA · 04.17.27'.split('').join(String.fromCharCode(8202)), cw / 2, y + FOOT * 0.35);
    const blob = await new Promise((res, rej) => cv.toBlob(b => (b ? res(b) : rej(new Error('blob'))), 'image/png'));
    downloadBlob(blob, 'rakin-nadia-photo-strip.png');
    toast('Your keepsake strip is saved');
  }

  /* ---------- 9. palette + FAQ ---------- */
  function initPalette() {
    const host = $('[data-swatches]');
    host.innerHTML = W.palette.map((p, i) => `
      <button class="swatch" type="button" style="--c:${esc(p.hex)}" aria-pressed="false" data-i="${i}" aria-label="${esc(p.name)} ${esc(p.hex)}">
        <span class="swatch__chip"></span>
        <span class="swatch__name">${esc(p.name)}</span>
        <span class="swatch__share">${esc(p.share)}</span>
      </button>`).join('');
    const note = $('.palette__note');
    const select = (i, animate) => {
      const p = W.palette[i];
      $$('.swatch', host).forEach((b, k) => b.setAttribute('aria-pressed', String(k === i)));
      $('[data-sw-name]').textContent = p.name;
      $('[data-sw-hex]').textContent = `${p.hex.toUpperCase()} · ${p.share} of the palette`;
      $('[data-sw-note]').textContent = p.note;
      if (animate) { note.classList.remove('is-swap'); void note.offsetWidth; note.classList.add('is-swap'); }
    };
    host.addEventListener('click', e => { const b = e.target.closest('.swatch'); if (b) select(+b.dataset.i, true); });
    host.addEventListener('keydown', e => {
      if (!['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
      const btns = $$('.swatch', host), i = btns.indexOf(document.activeElement);
      if (i < 0) return;
      const n = (i + (e.key === 'ArrowRight' ? 1 : -1) + btns.length) % btns.length;
      btns[n].focus(); select(n, true);
    });
    select(0, false);
  }

  function initFaq() {
    const host = $('[data-faq]');
    host.innerHTML = W.faq.map((f, i) => `
      <div class="faq__item">
        <h3 style="margin:0"><button class="faq__q" type="button" aria-expanded="false" aria-controls="faq-a-${i}" id="faq-q-${i}">
          <span>${esc(f.q)}</span><span class="faq__icon" aria-hidden="true"></span></button></h3>
        <div class="faq__a" id="faq-a-${i}" role="region" aria-labelledby="faq-q-${i}"><div><p>${esc(f.a)}</p></div></div>
      </div>`).join('');
    host.addEventListener('click', e => {
      const q = e.target.closest('.faq__q'); if (!q) return;
      const item = q.closest('.faq__item');
      const open = !item.classList.contains('is-open');
      $$('.faq__item', host).forEach(it => { it.classList.remove('is-open'); $('.faq__q', it).setAttribute('aria-expanded', 'false'); });
      if (open) { item.classList.add('is-open'); q.setAttribute('aria-expanded', 'true'); }
    });
  }

  /* ---------- 10. lightbox + .ics ---------- */
  const lb = $('[data-lightbox]');
  let lbReturn = null;
  function openLightbox(node) {
    const host = $('[data-lightbox-body]');
    host.innerHTML = '';
    host.appendChild(node);
    lbReturn = document.activeElement;
    lb.hidden = false;
    root.classList.add('is-locked');
    $('[data-lightbox-close]').focus();
  }
  function closeLightbox() {
    if (lb.hidden) return;
    lb.hidden = true;
    $('[data-lightbox-body]').innerHTML = '';
    if (gateState !== 'closed') root.classList.remove('is-locked');
    if (lbReturn) lbReturn.focus({ preventScroll: true });
  }
  function initLightbox() {
    $$('[data-lightbox-img]').forEach(b => b.addEventListener('click', () => {
      const img = new Image();
      img.src = b.dataset.lightboxImg; img.alt = b.dataset.lightboxAlt || '';
      openLightbox(img);
    }));
    $('[data-lightbox-close]').addEventListener('click', closeLightbox);
    lb.addEventListener('click', e => { if (e.target === lb || e.target === $('[data-lightbox-body]')) closeLightbox(); });
    document.addEventListener('keydown', e => {
      if (lb.hidden) return;
      if (e.key === 'Escape') closeLightbox();
      if (e.key === 'Tab') { e.preventDefault(); $('[data-lightbox-close]').focus(); }
    });

    // Gentle 3D tilt on the keepsake card (mouse only).
    const card = $('.keepsake__card');
    if (card && !reduce) {
      card.addEventListener('pointermove', e => {
        if (e.pointerType !== 'mouse') return;
        const r = card.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
        card.classList.add('is-tilting');
        card.style.setProperty('--ry', (x * 9).toFixed(2) + 'deg');
        card.style.setProperty('--rx', (-y * 7).toFixed(2) + 'deg');
      });
      card.addEventListener('pointerleave', () => {
        card.classList.remove('is-tilting');
        card.style.setProperty('--rx', '0deg'); card.style.setProperty('--ry', '0deg');
      });
    }
  }

  function icsDate(d) { return d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, ''); }
  function icsEscape(s) { return String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n'); }
  function icsFold(line) {
    const out = []; let cur = '';
    for (const ch of line) {
      if (new TextEncoder().encode(cur + ch).length > 73) { out.push(cur); cur = ' ' + ch; } else cur += ch;
    }
    out.push(cur);
    return out.join('\r\n');
  }
  function downloadICS() {
    const v = W.venue;
    const url = location.href.split('#')[0];
    const location_ = `${v.name} — ${v.room}, ${v.street}, ${v.city}`;
    const desc = `Together with their families, Rakin & Nadia request the pleasure of your company at a reception celebrating their marriage.\n\n6:00 PM Arrival & Candlelit Cocktail Hour\n7:30 PM Grand Ballroom Doors Open\n8:00 PM Dinner & Toasts\n9:30 PM Cake Cutting & Dancing\n\nDress code: ${W.dressCode}\n${url}`;
    const lines = [
      'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Rakin & Nadia//The Candlelit Estate//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
      'BEGIN:VEVENT',
      'UID:rakin-nadia-reception-20270417@rakin-and-nadia',
      `DTSTAMP:${icsDate(new Date())}`,
      `DTSTART:${icsDate(new Date(W.start))}`,
      `DTEND:${icsDate(new Date(W.end))}`,
      `SUMMARY:${icsEscape("Rakin & Nadia's Wedding Reception")}`,
      `LOCATION:${icsEscape(location_)}`,
      `DESCRIPTION:${icsEscape(desc)}`,
      `URL:${url}`,
      'STATUS:CONFIRMED', 'TRANSP:OPAQUE',
      'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${icsEscape("Rakin & Nadia's Wedding Reception is tomorrow")}`, 'TRIGGER:-P1D', 'END:VALARM',
      'END:VEVENT', 'END:VCALENDAR',
    ];
    const text = lines.map(icsFold).join('\r\n') + '\r\n';
    downloadBlob(new Blob([text], { type: 'text/calendar;charset=utf-8' }), 'rakin-nadia-reception.ics');
    toast('Calendar invite downloaded — see you on April 17!');
  }

  /* ---------- 11. RSVP ---------- */
  const STORE = 'rn-rsvp-2027';
  function makeCode() {
    const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    const buf = new Uint32Array(4);
    (window.crypto || {}).getRandomValues ? crypto.getRandomValues(buf) : buf.forEach((_, i) => { buf[i] = Math.random() * 1e9; });
    return 'RN-2027-' + Array.from(buf, n => A[n % A.length]).join('');
  }
  function readStore() { try { return JSON.parse(localStorage.getItem(STORE) || 'null'); } catch (e) { return null; } }
  function writeStore(d) { try { localStorage.setItem(STORE, JSON.stringify(d)); } catch (e) {} }

  function initRsvp() {
    const form = $('[data-rsvp-form]');
    const pass = $('[data-pass]');
    const yes = $('[data-when="yes"]');
    const no = $('[data-when="no"]');
    const fieldOf = name => form.elements[name] && (form.elements[name].closest ? form.elements[name].closest('.field') : form.elements[name][0].closest('.field'));

    function syncAttend() {
      const a = form.elements.attending.value;
      yes.classList.toggle('is-collapsed', a === 'no');
      yes.setAttribute('aria-hidden', String(a === 'no'));
      no.hidden = a !== 'no';
    }
    form.addEventListener('change', e => {
      if (e.target.name === 'attending') { syncAttend(); fieldOf('attending').classList.remove('has-error'); }
    });
    form.elements.name.addEventListener('input', () => fieldOf('name').classList.remove('has-error'));

    function fill(d) {
      form.elements.name.value = d.name || '';
      form.elements.contact.value = d.contact || '';
      $$('input[name="attending"]', form).forEach(r => { r.checked = r.value === d.attending; });
      $$('input[name="guests"]', form).forEach(r => { r.checked = r.value === (d.guests || '1'); });
      $$('input[name="diet"]', form).forEach(c => { c.checked = (d.diet || []).includes(c.value); });
      form.elements.dietNotes.value = d.dietNotes || '';
      form.elements.song.value = d.song || '';
      form.elements.note.value = d.note || '';
      syncAttend();
    }
    function showPass(d, celebrate) {
      const going = d.attending === 'yes';
      $('[data-pass-title]').textContent = going ? 'We can’t wait to see you' : 'You’ll be dearly missed';
      $('[data-pass-name]').textContent = d.name;
      $('[data-pass-size]').textContent = going ? `${d.guests} ${d.guests === '1' ? 'Guest' : 'Guests'}` : 'Regretfully declines';
      $('[data-pass-code]').textContent = d.code;
      $('[data-pass-song]').textContent = going && d.song ? d.song : '—';
      form.hidden = true;
      pass.hidden = false;
      if (celebrate) {
        pass.focus({ preventScroll: true });
        const r = pass.getBoundingClientRect();
        if (r.top < NAV_H || r.top > window.innerHeight * 0.6) scrollToY(window.scrollY + r.top - NAV_H - 40);
        if (going) confetti(r);
      }
    }
    form.addEventListener('submit', e => {
      e.preventDefault();
      const name = form.elements.name.value.trim();
      const attending = form.elements.attending.value;
      let firstBad = null;
      if (!name) { fieldOf('name').classList.add('has-error'); firstBad = firstBad || form.elements.name; }
      if (!attending) { fieldOf('attending').classList.add('has-error'); firstBad = firstBad || $('input[name="attending"]', form); }
      if (firstBad) { firstBad.focus(); return; }
      const prev = readStore();
      const d = {
        name, contact: form.elements.contact.value.trim(), attending,
        guests: attending === 'yes' ? form.elements.guests.value : '0',
        diet: attending === 'yes' ? $$('input[name="diet"]:checked', form).map(c => c.value) : [],
        dietNotes: attending === 'yes' ? form.elements.dietNotes.value.trim() : '',
        song: attending === 'yes' ? form.elements.song.value.trim() : '',
        note: form.elements.note.value.trim(),
        code: (prev && prev.code) || makeCode(),
        savedAt: new Date().toISOString(),
      };
      writeStore(d);
      if (W.rsvpWebhookUrl) {
        fetch(W.rsvpWebhookUrl, {
          method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify(Object.assign({ event: "Rakin & Nadia's Wedding Reception · 2027-04-17" }, d)),
        }).catch(() => {});
      }
      showPass(d, true);
    });
    $('[data-edit]', pass).addEventListener('click', () => {
      const d = readStore(); if (d) fill(d);
      pass.hidden = true; form.hidden = false;
      form.elements.name.focus();
    });
    $('[data-copy]', pass).addEventListener('click', async () => {
      const d = readStore() || {};
      const text = `Rakin & Nadia · Saturday, April 17, 2027 · RSVP ${d.code} — ${d.name} (${d.attending === 'yes' ? `${d.guests} attending` : 'declines'})`;
      try { await navigator.clipboard.writeText(text); toast(`Copied ${d.code}`); }
      catch (e) {
        const ta = document.createElement('textarea'); ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
        document.body.appendChild(ta); ta.select();
        try { document.execCommand('copy'); toast(`Copied ${d.code}`); } catch (er) { toast(d.code); }
        ta.remove();
      }
    });
    const saved = readStore();
    if (saved && saved.code) { fill(saved); showPass(saved, false); }
    else syncAttend();
  }

  function confetti(rect) {
    if (reduce) return;
    const cv = $('[data-confetti]');
    const g = cv.getContext('2d');
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = innerWidth * dpr; cv.height = innerHeight * dpr;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const colors = ['#CFA96E', '#E9D3A5', '#B08A54', '#F6F0E6', '#F1DBA8', '#722D40'];
    const ox = rect ? rect.left + rect.width / 2 : innerWidth / 2;
    const oy = rect ? Math.max(80, rect.top + 40) : innerHeight / 3;
    const parts = Array.from({ length: innerWidth < 700 ? 110 : 170 }, (_, i) => {
      const a = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.1;
      const sp = 5 + Math.random() * 9;
      return {
        x: ox + (Math.random() - 0.5) * 60, y: oy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
        w: 4 + Math.random() * 6, h: 2 + Math.random() * 4, r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.3,
        c: colors[i % colors.length], spark: Math.random() < 0.25, life: 0,
      };
    });
    const t0 = performance.now();
    (function frame(now) {
      const t = now - t0;
      g.clearRect(0, 0, innerWidth, innerHeight);
      let alive = 0;
      parts.forEach(p => {
        p.vy += 0.22; p.vx *= 0.985; p.vy *= 0.985; p.x += p.vx; p.y += p.vy; p.r += p.vr;
        if (p.y > innerHeight + 20) return;
        alive++;
        const fade = clamp(1 - (t - 2200) / 1200);
        g.globalAlpha = fade;
        g.save(); g.translate(p.x, p.y); g.rotate(p.r);
        if (p.spark) {
          g.fillStyle = p.c; g.beginPath();
          for (let k = 0; k < 4; k++) { g.rotate(Math.PI / 2); g.lineTo(0, -p.w); g.lineTo(p.w * 0.22, -p.w * 0.22); }
          g.fill();
        } else { g.fillStyle = p.c; g.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * Math.abs(Math.cos(p.r * 2))); }
        g.restore();
      });
      g.globalAlpha = 1;
      if (alive && t < 3500) requestAnimationFrame(frame); else g.clearRect(0, 0, innerWidth, innerHeight);
    })(t0);
  }

  /* ---------- 12. nav ---------- */
  const burger = $('.nav__burger');
  const drawer = $('#nav-drawer');
  function closeDrawer() {
    drawer.classList.remove('is-open');
    burger.setAttribute('aria-expanded', 'false');
    burger.setAttribute('aria-label', 'Open menu');
  }
  function setActiveLink(id) {
    $$('.nav__links a').forEach(a => a.classList.toggle('is-active', a.getAttribute('href') === '#' + id));
  }
  function initNav() {
    burger.addEventListener('click', () => {
      const open = !drawer.classList.contains('is-open');
      drawer.classList.toggle('is-open', open);
      burger.setAttribute('aria-expanded', String(open));
      burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && drawer.classList.contains('is-open')) { closeDrawer(); burger.focus(); } });
    document.addEventListener('click', e => {
      if (drawer.classList.contains('is-open') && !e.target.closest('#site-nav')) closeDrawer();
      const a = e.target.closest('a[href^="#"]');
      if (!a || a.hasAttribute('data-skip')) return;
      const id = a.getAttribute('href').slice(1);
      if (!id || (id !== 'top' && !document.getElementById(id))) return;
      e.preventDefault();
      closeDrawer();
      scrollToId(id);
      if (id !== 'top' && id !== 'suite') history.replaceState(null, '', '#' + id);
      else history.replaceState(null, '', location.pathname + location.search);
    });
    window.addEventListener('resize', () => { if (window.innerWidth >= 1100) closeDrawer(); });
    window.addEventListener('scroll', () => { if (drawer.classList.contains('is-open')) closeDrawer(); }, { passive: true });

    if ('IntersectionObserver' in window) {
      const ids = ['invitation', 'details', 'attire', 'stay', 'faq'];
      const io = new IntersectionObserver(es => {
        es.forEach(e => { if (e.isIntersecting) setActiveLink(e.target.id); });
      }, { rootMargin: '-45% 0px -50% 0px' });
      ids.forEach(id => { const el = document.getElementById(id); if (el) io.observe(el); });
      // Sections without a nav link clear the highlight.
      const quiet = new IntersectionObserver(es => { es.forEach(e => { if (e.isIntersecting) setActiveLink(''); }); }, { rootMargin: '-45% 0px -50% 0px' });
      ['keepsakes', 'rsvp'].forEach(id => { const el = document.getElementById(id); if (el) quiet.observe(el); });
      const cd = $('.countdown-band'); if (cd) quiet.observe(cd);
    }
    // Fallback when the world engine isn't driving onFrame.
    window.addEventListener('scroll', () => { if (!world) syncChrome(); }, { passive: true });
  }

  /* ---------- 13. scroll reveal ---------- */
  function initReveal() {
    const els = $$('.reveal, .tl-item');
    if (reduce || !('IntersectionObserver' in window)) { els.forEach(el => el.classList.add('is-in')); return; }
    const io = new IntersectionObserver(es => {
      es.forEach(e => {
        if (!e.isIntersecting) return;
        const el = e.target;
        const sibs = el.parentElement ? $$(':scope > .reveal, :scope > .tl-item', el.parentElement) : [];
        const k = Math.max(0, sibs.indexOf(el));
        el.style.transitionDelay = (Math.min(k, 4) * 0.12).toFixed(2) + 's';
        el.classList.add('is-in');
        io.unobserve(el);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    els.forEach(el => io.observe(el));
  }

  /* ---------- 14. scroll-linked suite dynamics (phone + desktop) ---------- */
  function initSuiteMotion() {
    const timeline = $('[data-schedule]');
    const parallaxImgs = [...$$('.venue__img img, .decor__card img')];
    if (reduce) {
      if (timeline) timeline.style.setProperty('--tl-p', '1');
      return;
    }
    let pending = false;
    const update = () => {
      pending = false;
      const vh = window.innerHeight || 800;
      if (timeline) {
        const r = timeline.getBoundingClientRect();
        const p = clamp((vh * 0.68 - r.top) / Math.max(r.height, 1), 0, 1);
        timeline.style.setProperty('--tl-p', p.toFixed(3));
      }
      for (const img of parallaxImgs) {
        const box = img.parentElement.getBoundingClientRect();
        if (box.bottom < -40 || box.top > vh + 40) continue;
        const norm = clamp((box.top + box.height * 0.5) / vh, 0, 1) - 0.5;
        img.style.setProperty('--py', (norm * -22).toFixed(1) + 'px');
      }
    };
    const onScroll = () => { if (!pending) { pending = true; requestAnimationFrame(update); } };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    update();
  }

  /* ---------- boot ---------- */
  function boot() {
    renderContent();
    initPalette();
    initFaq();
    initLightbox();
    initBooth();
    initRsvp();
    initNav();
    initReveal();
    initSuiteMotion();
    $$('[data-ics]').forEach(b => b.addEventListener('click', downloadICS));
    tickCountdown();
    setInterval(tickCountdown, 1000);
    initGate();
    initWorld().then(initPostcard);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
