/* =========================================================
   SHEBIN & ANSU — interaction layer (vanilla JS, no build step)
   ========================================================= */
(function () {
  'use strict';

  const $ = (selector, root) => (root || document).querySelector(selector);
  const $$ = (selector, root) => Array.from((root || document).querySelectorAll(selector));
  const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const SESSION_MUSIC_KEY = 'shebin-ansu-music';

  /* ---------------------------------------------------------
     Background music: one local <audio> element that loops the
     wedding song. It is never autoplayed with sound — playback
     begins only from a real gesture (the wax seal or the music
     button) and keeps running across navigation and scrolling.
     The guest's choice still lives in sessionStorage.
     --------------------------------------------------------- */
  function createMusic() {
    const button = $('#music-toggle');
    const label = $('.music-label', button);
    let choice = null;
    try { choice = sessionStorage.getItem(SESSION_MUSIC_KEY); } catch (_) { /* storage blocked */ }

    const audio = new Audio('audio/wedding%20song.mp3');
    audio.loop = true;
    audio.preload = 'auto';
    audio.setAttribute('aria-hidden', 'true');

    let playing = false;

    function updateButton() {
      button.setAttribute('aria-pressed', String(playing));
      button.setAttribute('aria-label', playing ? 'Turn background music off' : 'Turn background music on');
      label.textContent = playing ? 'Music on' : 'Music off';
    }

    function setPlaying(value) {
      playing = value;
      updateButton();
    }

    async function start() {
      if (playing) return true;
      try {
        // Called directly from a user gesture, so autoplay rules are respected.
        await audio.play();
        setPlaying(true);
        return true;
      } catch (_) {
        // Playback blocked or file unavailable: stay paused, no sound.
        setPlaying(false);
        return false;
      }
    }

    function stop() {
      audio.pause();
      setPlaying(false);
    }

    audio.addEventListener('play', function () { setPlaying(true); });
    audio.addEventListener('pause', function () { setPlaying(false); });
    audio.addEventListener('ended', function () { setPlaying(false); });
    audio.addEventListener('error', function () {
      setPlaying(false);
      button.classList.add('is-unavailable');
      button.title = 'Background music is unavailable in this browser';
    });

    async function toggle() {
      if (playing) {
        choice = 'off';
        stop();
      } else {
        const started = await start();
        if (started) choice = 'on';
      }
      try { sessionStorage.setItem(SESSION_MUSIC_KEY, choice || 'off'); } catch (_) { /* ignore */ }
    }

    function startIfAllowed() {
      if (choice === 'off') return;
      start().then(function (started) {
        if (started) {
          choice = 'on';
          try { sessionStorage.setItem(SESSION_MUSIC_KEY, 'on'); } catch (_) { /* ignore */ }
        }
      });
    }

    button.addEventListener('click', toggle);
    updateButton();
    return { startIfAllowed: startIfAllowed, toggle: toggle };
  }

  /* ---------------------------------------------------------
     Opening: press the wax seal in the artwork → refined reveal
     Only the circular wax seal opens the invitation.
     --------------------------------------------------------- */
  function initOpening(music) {
    const opening = $('#opening');
    const seal = $('#seal-button');
    const header = $('#site-header');
    const main = $('#main');
    const body = document.body;
    let opened = false;

    header.inert = true;
    main.inert = true;
    seal.focus({ preventScroll: true });

    function revealMain() {
      body.classList.add('is-open');
      header.inert = false;
      main.inert = false;
      opening.setAttribute('aria-hidden', 'true');
      opening.inert = true;
      window.dispatchEvent(new Event('resize'));
    }

    function openInvitation(event) {
      if (opened) return;
      if (event) {
        event.preventDefault();
        event.stopPropagation();
      }
      opened = true;
      seal.disabled = true;
      seal.setAttribute('aria-disabled', 'true');
      seal.classList.add('is-breaking');
      music.startIfAllowed();
      const pressDelay = motionQuery.matches ? 0 : 170;
      window.setTimeout(function () {
        opening.classList.add('is-open');
        const delay = motionQuery.matches ? 120 : 1100;
        window.setTimeout(function () {
          opening.classList.add('is-leaving');
          revealMain();
        }, delay);
      }, pressDelay);
    }

    // The seal is the only trigger. Clicks anywhere else on the opening do nothing.
    seal.addEventListener('click', openInvitation);
    seal.addEventListener('keydown', function (event) {
      if (event.key === 'Enter' || event.key === ' ') {
        openInvitation(event);
      }
    });
  }

  /* ---------------------------------------------------------
     Navigation
     --------------------------------------------------------- */
  function initNavigation() {
    const header = $('#site-header');
    const toggle = $('#nav-toggle');
    const menu = $('#nav-menu');

    function closeMenu() {
      header.classList.remove('menu-open');
      toggle.setAttribute('aria-expanded', 'false');
    }

    toggle.addEventListener('click', function () {
      const willOpen = !header.classList.contains('menu-open');
      header.classList.toggle('menu-open', willOpen);
      toggle.setAttribute('aria-expanded', String(willOpen));
    });

    $$('a', menu).forEach(function (link) {
      link.addEventListener('click', closeMenu);
    });

    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape') closeMenu();
    });

    document.addEventListener('click', function (event) {
      if (header.classList.contains('menu-open') && !header.contains(event.target)) closeMenu();
    });

    const onScroll = function () {
      header.classList.toggle('is-scrolled', window.scrollY > 40);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    if ('IntersectionObserver' in window) {
      const links = $$('a', menu);
      const byId = {};
      links.forEach(function (link) { byId[link.getAttribute('href').slice(1)] = link; });
      const observer = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          links.forEach(function (link) { link.removeAttribute('aria-current'); });
          const active = byId[entry.target.id];
          if (active) active.setAttribute('aria-current', 'true');
        });
      }, { rootMargin: '-28% 0px -58% 0px', threshold: 0 });
      $$('main section[id]').forEach(function (section) { observer.observe(section); });
    }
  }

  /* ---------------------------------------------------------
     Falling petals, drifting buds and swaying blossoms.
     One fixed layer, three shape variants, staggered so the
     loop is already in motion on the first frame.
     --------------------------------------------------------- */
  function initPetals() {
    const layer = $('#petal-layer');
    if (!layer) return;

    function build() {
      layer.textContent = '';
      if (motionQuery.matches) return;

      const isCompact = window.innerWidth < 600;
      const count = isCompact ? 12 : 22;
      const shapes = ['petal', 'petal', 'flower', 'bud', 'petal', 'flower', 'bud', 'petal'];
      const fragment = document.createDocumentFragment();

      for (let i = 0; i < count; i += 1) {
        const shape = shapes[i % shapes.length];
        const petal = document.createElement('span');
        petal.className = 'petal' + (shape === 'petal' ? '' : ' petal--' + shape);

        const size = shape === 'flower'
          ? 10 + Math.random() * 9
          : shape === 'bud'
            ? 6 + Math.random() * 5
            : 8 + Math.random() * 7;
        const duration = 16 + Math.random() * 16;
        const direction = (i % 2 === 0 ? 1 : -1) * (20 + Math.random() * 100);

        petal.style.left = (2 + Math.random() * 94).toFixed(1) + '%';
        petal.style.setProperty('--size', size.toFixed(1) + 'px');
        petal.style.setProperty('--duration', duration.toFixed(1) + 's');
        /* Negative delays scatter the petals through the viewport immediately. */
        petal.style.setProperty('--delay', (-Math.random() * duration).toFixed(1) + 's');
        petal.style.setProperty('--drift', direction.toFixed(0) + 'px');
        petal.style.setProperty('--alpha', (0.2 + Math.random() * 0.34).toFixed(2));
        fragment.appendChild(petal);
      }
      layer.appendChild(fragment);
    }

    build();

    /* Rebuild only when a resize actually crosses the compact breakpoint, so
       the same single layer is reused and phones never carry desktop counts. */
    let compact = window.innerWidth < 600;
    let resizeTimer = 0;
    window.addEventListener('resize', function () {
      const next = window.innerWidth < 600;
      if (next === compact) return;
      compact = next;
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(build, 250);
    }, { passive: true });

    if (motionQuery.addEventListener) motionQuery.addEventListener('change', build);
    else if (motionQuery.addListener) motionQuery.addListener(build);
  }

  /* ---------------------------------------------------------
     Scroll reveals, staggered decoration and gentle parallax
     --------------------------------------------------------- */
  function initFamilyWindow() {
    const win = document.querySelector('.family-window');
    const tracks = $$('[data-family-track]');
    if (!win || !tracks.length) return;

    // Reduced motion / no-JS-safe fallback: keep all stages visible (CSS default).
    if (motionQuery.matches) return;

    const handle = win.querySelector('.family-window-monogram');
    const stagesWrap = win.querySelector('.family-stages');
    const stageStep = function () {
      return Math.max(190, Math.min(340, Math.round(window.innerHeight * 0.36)));
    };
    // Give the final (bride) stage 1.5x an ordinary stage's scroll interval.
    const lastStageFactor = 1.5;
    let opened = false;
    const onOpenCallbacks = [];
    const openWindow = function () {
      if (opened) return;
      opened = true;
      if (handle) handle.disabled = true;
      win.classList.add('is-opening');
      onOpenCallbacks.forEach(function (cb) { cb(); });
      // Let the S&A "handle pull" read before shutters swing open.
      window.setTimeout(function () {
        win.classList.add('is-open');
        if (stagesWrap) stagesWrap.removeAttribute('aria-hidden');
      }, 850);
    };

    win.classList.add('window-animate'); // starts closed (shutters cover content)
    if (stagesWrap) stagesWrap.setAttribute('aria-hidden', 'true');
    if (handle) {
      handle.addEventListener('click', function (e) {
        e.preventDefault();
        openWindow();
      });
    }

    // Open automatically once when the visitor scrolls to the window.
    if ('IntersectionObserver' in window) {
      const openObserver = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          openWindow();
          openObserver.unobserve(entry.target);
        });
      }, { threshold: 0.35, rootMargin: '0px 0px -8% 0px' });
      const frame = win.querySelector('.family-window-frame');
      openObserver.observe(frame || win);
    }

    tracks.forEach(function (track) {
      const stages = $$('.family-stage', track);
      const dots = $$('.family-dot', track);
      if (stages.length < 2) return;

      track.style.setProperty('--family-stage-count', String(stages.length));
      track.classList.add('has-scroll-stages');

      const sticky = track.querySelector('.family-scroll-sticky');
      const stickyTop = function () {
        return sticky ? (parseFloat(window.getComputedStyle(sticky).top) || 0) : 0;
      };
      // Scroll progress starts where the visitor was when they opened the window,
      // so opening always reveals Stage 1 without moving the page.
      let origin = 0;
      const sizeTrack = function () {
        if (!sticky) return;
        const step = stageStep();
        const baseTravel = (stages.length - 1) * step;
        // The uniform stage split already gives the final stage step / 2 of scroll;
        // add the remaining dwell so it lasts lastStageFactor * step.
        const extra = Math.max(0, (lastStageFactor - 0.5) * step);
        track.style.minHeight = (sticky.offsetHeight + stickyTop() + origin + baseTravel + extra) + 'px';
      };

      let current = -1;
      const setActive = function (index) {
        if (index === current) return;
        current = index;
        stages.forEach(function (stage, i) {
          stage.classList.toggle('is-active', i === index);
          stage.classList.toggle('is-past', i < index);
        });
        dots.forEach(function (dot, i) {
          dot.classList.toggle('is-active', i === index);
        });
      };

      const update = function () {
        if (!opened) { setActive(0); return; }
        const rect = track.getBoundingClientRect();
        const stickyHeight = sticky ? sticky.offsetHeight : rect.height;
        const offset = stickyTop();
        const step = stageStep();
        const travel = Math.max(1, rect.height - stickyHeight - offset - origin);
        const scrolled = Math.min(Math.max(-rect.top - origin, 0), travel);
        let index = 0;
        for (let i = 1; i < stages.length; i++) {
          if (scrolled >= (i - 0.5) * step) index = i;
        }
        setActive(index);
      };

      onOpenCallbacks.push(function () {
        const rect = track.getBoundingClientRect();
        const stickyHeight = sticky ? sticky.offsetHeight : rect.height;
        origin = Math.min(Math.max(-rect.top, 0), Math.max(0, rect.height - stickyHeight - stickyTop()));
        sizeTrack();
        setActive(0);
        update();
      });

      sizeTrack();
      setActive(0);
      let ticking = false;
      const onScroll = function () {
        if (ticking) return;
        ticking = true;
        window.requestAnimationFrame(function () {
          update();
          ticking = false;
        });
      };
      const onResize = function () {
        sizeTrack();
        onScroll();
      };

      window.addEventListener('scroll', onScroll, { passive: true });
      window.addEventListener('resize', onResize, { passive: true });
      if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(onResize).catch(function () {});
      }
      update();
    });
  }

  function initScrollEffects() {
    const reveals = $$('[data-reveal]');
    if (motionQuery.matches || !('IntersectionObserver' in window)) {
      reveals.forEach(function (el) { el.classList.add('is-visible'); });
    } else {
      const observer = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        });
      }, { threshold: 0.12, rootMargin: '0px 0px -5% 0px' });
      reveals.forEach(function (el) { observer.observe(el); });
    }

    if (motionQuery.matches) return;
    const layers = $$('[data-parallax]');
    if (!layers.length) return;
    let ticking = false;

    function update() {
      const middle = window.innerHeight / 2;
      layers.forEach(function (el) {
        const rect = el.getBoundingClientRect();
        const speed = parseFloat(el.dataset.parallax || '0');
        const offset = (rect.top + rect.height / 2 - middle) * speed;
        el.style.transform = 'translate3d(0,' + offset.toFixed(1) + 'px,0)';
      });
      ticking = false;
    }

    window.addEventListener('scroll', function () {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(update);
    }, { passive: true });
    window.addEventListener('resize', update);
    update();
  }

  /* ---------------------------------------------------------
     Scratchable heart (Canvas, pointer + touch + fallback)
     --------------------------------------------------------- */
  function initScratchHeart() {
    const canvas = $('#scratch-canvas');
    const fallback = $('#reveal-fallback');
    const status = $('#scratch-status');
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let width = 0;
    let height = 0;
    let maskData = null;
    let initialized = false;
    let scratching = false;
    let lastPoint = null;
    let strokeCount = 0;
    let lastCheck = 0;
    let revealed = false;

    function heartPath(context, w, h) {
      const cx = w / 2;
      const cy = h * 0.46;
      const sx = w / 33;
      const sy = h / 34;
      context.beginPath();
      for (let i = 0; i <= 160; i += 1) {
        const t = (i / 160) * Math.PI * 2;
        const x = 16 * Math.pow(Math.sin(t), 3);
        const y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
        const px = cx + x * sx;
        const py = cy - y * sy;
        if (i === 0) context.moveTo(px, py);
        else context.lineTo(px, py);
      }
      context.closePath();
    }

    function drawSurface() {
      ctx.clearRect(0, 0, width, height);
      ctx.save();
      heartPath(ctx, width, height);
      ctx.clip();

      const metal = ctx.createLinearGradient(0, 0, width, height);
      metal.addColorStop(0, '#F3DACF');
      metal.addColorStop(0.26, '#E8A99F');
      metal.addColorStop(0.5, '#F1D2C9');
      metal.addColorStop(0.74, '#D9A28F');
      metal.addColorStop(1, '#79504D');
      ctx.fillStyle = metal;
      ctx.fillRect(0, 0, width, height);

      ctx.save();
      ctx.translate(width * 0.12, 0);
      ctx.rotate(-0.32);
      const sheen = ctx.createLinearGradient(0, 0, width * 0.45, 0);
      sheen.addColorStop(0, 'rgba(255,253,252,0)');
      sheen.addColorStop(0.5, 'rgba(255,253,252,.34)');
      sheen.addColorStop(1, 'rgba(255,253,252,0)');
      ctx.fillStyle = sheen;
      ctx.fillRect(-width, -height, width * 3, height * 3);
      ctx.restore();

      // Deterministic paper/metal flecks so redraws stay consistent.
      let seed = 42;
      const random = function () {
        seed = (seed * 16807) % 2147483647;
        return seed / 2147483647;
      };
      for (let i = 0; i < 420; i += 1) {
        const x = random() * width;
        const y = random() * height;
        const size = 0.7 + random() * 1.6;
        ctx.fillStyle = 'rgba(121,80,77,' + (0.02 + random() * 0.06).toFixed(3) + ')';
        ctx.fillRect(x, y, size, size);
      }
      ctx.restore();

      heartPath(ctx, width, height);
      ctx.lineWidth = 2;
      ctx.strokeStyle = 'rgba(121,80,77,.7)';
      ctx.stroke();

      ctx.save();
      ctx.translate(width / 2, height * 0.46);
      ctx.scale(0.87, 0.87);
      ctx.translate(-width / 2, -height * 0.46);
      heartPath(ctx, width, height);
      ctx.setLineDash([3, 6]);
      ctx.lineWidth = 1;
      ctx.strokeStyle = 'rgba(121,80,77,.45)';
      ctx.stroke();
      ctx.restore();

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#79504D';
      ctx.shadowColor = 'rgba(255,253,252,.7)';
      ctx.shadowBlur = 4;
      ctx.font = Math.round(width * 0.052) + "px 'Cormorant Garamond', Georgia, serif";
      ctx.fillText('Scratch to', width / 2, height * 0.4);
      ctx.font = "italic " + Math.round(width * 0.072) + "px 'Cormorant Garamond', Georgia, serif";
      ctx.fillText('discover our', width / 2, height * 0.49);
      ctx.font = Math.round(width * 0.052) + "px 'Cormorant Garamond', Georgia, serif";
      ctx.fillText('special day', width / 2, height * 0.58);
      ctx.shadowBlur = 0;
    }

    function buildMask() {
      const mask = document.createElement('canvas');
      mask.width = canvas.width;
      mask.height = canvas.height;
      const maskCtx = mask.getContext('2d');
      maskCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      heartPath(maskCtx, width, height);
      maskCtx.fillStyle = '#fff';
      maskCtx.fill();
      maskData = maskCtx.getImageData(0, 0, mask.width, mask.height).data;
    }

    function resize() {
      if (revealed) return;
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      width = rect.width;
      height = rect.height;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (initialized) {
        // Preserve scratches across orientation changes.
        ctx.clearRect(0, 0, width, height);
        ctx.drawImage(snapshot, 0, 0, snapshot.width, snapshot.height, 0, 0, width, height);
      } else {
        drawSurface();
        initialized = true;
      }
      buildMask();
      snapshot.width = canvas.width;
      snapshot.height = canvas.height;
      snapshot.getContext('2d').drawImage(canvas, 0, 0);
    }

    const snapshot = document.createElement('canvas');

    function pointFromEvent(event) {
      const rect = canvas.getBoundingClientRect();
      return { x: event.clientX - rect.left, y: event.clientY - rect.top };
    }

    function erase(from, to) {
      const brush = Math.max(22, width * 0.075);
      ctx.save();
      ctx.globalCompositeOperation = 'destination-out';
      ctx.fillStyle = '#000';
      ctx.strokeStyle = '#000';
      ctx.lineWidth = brush;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(from.x, from.y);
      ctx.lineTo(to.x, to.y);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(to.x, to.y, brush / 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    function checkProgress(force) {
      if (revealed || !maskData) return;
      const now = performance.now();
      if (!force && now - lastCheck < 140) return;
      lastCheck = now;

      const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
      let inside = 0;
      let cleared = 0;
      const step = 6;
      for (let y = 0; y < canvas.height; y += step) {
        for (let x = 0; x < canvas.width; x += step) {
          const index = (y * canvas.width + x) * 4;
          if (maskData[index + 3] < 100) continue;
          inside += 1;
          if (pixels[index + 3] < 60) cleared += 1;
        }
      }
      if (inside > 0 && cleared / inside > 0.34) reveal();
    }

    function reveal() {
      if (revealed) return;
      revealed = true;
      canvas.classList.add('is-revealed');
      fallback.hidden = true;
      status.textContent = 'The date has been revealed: 3rd May.';
    }

    canvas.addEventListener('pointerdown', function (event) {
      if (revealed) return;
      event.preventDefault();
      scratching = true;
      lastPoint = pointFromEvent(event);
      try { canvas.setPointerCapture(event.pointerId); } catch (_) { /* ignore */ }
      erase(lastPoint, lastPoint);
      strokeCount = 1;
    });

    canvas.addEventListener('pointermove', function (event) {
      if (!scratching || revealed) return;
      event.preventDefault();
      const events = typeof event.getCoalescedEvents === 'function' ? event.getCoalescedEvents() : [event];
      events.forEach(function (item) {
        const point = pointFromEvent(item);
        erase(lastPoint, point);
        lastPoint = point;
      });
      strokeCount += 1;
      if (strokeCount % 6 === 0) checkProgress(false);
    });

    function endStroke() {
      if (!scratching) return;
      scratching = false;
      lastPoint = null;
      checkProgress(true);
    }
    canvas.addEventListener('pointerup', endStroke);
    canvas.addEventListener('pointercancel', endStroke);
    canvas.addEventListener('lostpointercapture', endStroke);

    fallback.addEventListener('click', reveal);

    let resizeTimer = null;
    window.addEventListener('resize', function () {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(resize, 180);
    });

    resize();
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(function () {
        if (!initialized || revealed || strokeCount > 0) return;
        drawSurface();
        snapshot.getContext('2d').clearRect(0, 0, snapshot.width, snapshot.height);
        snapshot.getContext('2d').drawImage(canvas, 0, 0);
      });
    }
  }

  /* ---------------------------------------------------------
     Continuous elliptical memory carousel + 3D photo flips
     --------------------------------------------------------- */
  function initCarousel() {
    const orbit = $('#memory-orbit');
    const items = $$('.orbit-item', orbit);
    const cards = $$('.flip-card', orbit);
    const toggle = $('#carousel-toggle');
    if (!orbit || !items.length) return;

    let playing = !motionQuery.matches;
    let angle = -0.4;
    let dragOffset = 0;
    let dragging = false;
    let moved = false;
    let startX = 0;
    let lastX = 0;
    let suppressClick = false;
    let lastFrame = performance.now();
    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

    function updateToggle() {
      toggle.setAttribute('aria-pressed', String(playing));
      toggle.textContent = playing ? 'Pause the memory wheel' : 'Play the memory wheel';
    }

    function layout() {
      const rect = orbit.getBoundingClientRect();
      if (!rect.width) return;
      const mobile = rect.width < 620;
      const count = items.length;
      /* A fuller wheel needs a slightly larger ellipse so the extra
         photographs stay legible instead of stacking on top of each other. */
      const dense = count > 6;
      const radiusX = Math.min(rect.width * (mobile ? (dense ? 0.38 : 0.35) : 0.34), mobile ? (dense ? 160 : 150) : 330);
      const radiusY = mobile ? (dense ? 150 : 88) : (dense ? (rect.width < 900 ? 130 : 185) : 128);

      items.forEach(function (item, index) {
        const theta = angle + dragOffset + (index * Math.PI * 2) / count;
        const x = Math.sin(theta) * radiusX;
        const y = Math.cos(theta) * radiusY;
        const depth = (Math.cos(theta) + 1) / 2;
        const scale = 0.63 + 0.4 * depth;

        item.style.transform = 'translate3d(calc(-50% + ' + x.toFixed(1) + 'px), calc(-50% + ' + y.toFixed(1) + 'px), 0)';
        item.style.zIndex = String(Math.round(depth * 100));
        const scaler = item.firstElementChild;
        scaler.style.transform = 'scale(' + scale.toFixed(3) + ')';
        scaler.style.opacity = (0.3 + 0.7 * depth).toFixed(3);
        scaler.style.filter = 'blur(' + ((1 - depth) * 1.1).toFixed(2) + 'px)';
      });
    }

    function frame(now) {
      const delta = Math.min(60, now - lastFrame);
      lastFrame = now;
      const pausedByHover = finePointer && orbit.matches(':hover');
      const pausedByFocus = !!orbit.querySelector(':focus-visible');
      if (playing && !dragging && !pausedByHover && !pausedByFocus && document.visibilityState === 'visible') {
        angle += delta * 0.00017;
      }
      layout();
      window.requestAnimationFrame(frame);
    }

    orbit.addEventListener('pointerdown', function (event) {
      if (event.pointerType === 'mouse' && event.button !== 0) return;
      dragging = true;
      moved = false;
      startX = lastX = event.clientX;
      orbit.classList.add('is-dragging');
      const captureTarget = event.target.closest && event.target.closest('.flip-card');
      try { (captureTarget || orbit).setPointerCapture(event.pointerId); } catch (_) { /* ignore */ }
    });

    orbit.addEventListener('pointermove', function (event) {
      if (!dragging) return;
      const dx = event.clientX - lastX;
      lastX = event.clientX;
      dragOffset += dx * 0.008;
      if (Math.abs(event.clientX - startX) > 7) moved = true;
    });

    function endDrag() {
      if (!dragging) return;
      dragging = false;
      orbit.classList.remove('is-dragging');
      suppressClick = moved;
      if (moved) window.setTimeout(function () { suppressClick = false; }, 120);
    }
    orbit.addEventListener('pointerup', endDrag);
    orbit.addEventListener('pointercancel', endDrag);
    orbit.addEventListener('lostpointercapture', endDrag);

    orbit.addEventListener('click', function (event) {
      if (!suppressClick) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      suppressClick = false;
    }, true);

    cards.forEach(function (card) {
      card.addEventListener('click', function () {
        const flipped = card.classList.toggle('is-flipped');
        card.setAttribute('aria-pressed', String(flipped));
      });
    });

    toggle.addEventListener('click', function () {
      playing = !playing;
      updateToggle();
    });

    motionQuery.addEventListener('change', function (event) {
      if (event.matches) {
        playing = false;
        updateToggle();
      }
    });

    updateToggle();
    layout();
    window.requestAnimationFrame(frame);
  }

  /* ---------------------------------------------------------
     Countdown — live from the visitor's current time to the confirmed
     instant. data-wedding-date may be an ISO date/time with an explicit
     offset (e.g. "2027-05-03T15:30:00+05:30" for Jabalpur) so all visitors
     share the same target, or a plain local "YYYY-MM-DDTHH:mm" value.
     --------------------------------------------------------- */
  function parseWeddingDate(value) {
    const zoned = /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})(?::(\d{2}))?([+-])(\d{2}):?(\d{2})$/.exec(value);
    if (zoned) {
      const offsetMinutes = (zoned[7] === '-' ? -1 : 1) * (Number(zoned[8]) * 60 + Number(zoned[9]));
      const utc = Date.UTC(
        Number(zoned[1]), Number(zoned[2]) - 1, Number(zoned[3]),
        Number(zoned[4]), Number(zoned[5]), Number(zoned[6] || 0)
      );
      return new Date(utc - offsetMinutes * 60000);
    }
    const local = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2}))?)?$/.exec(value);
    if (!local) return new Date(value);
    return new Date(
      Number(local[1]),
      Number(local[2]) - 1,
      Number(local[3]),
      Number(local[4] || 0),
      Number(local[5] || 0),
      Number(local[6] || 0)
    );
  }

  function initCountdown() {
    const section = $('#countdown');
    if (!section) return;

    const raw = (section.dataset.weddingDate || '').trim();
    const status = $('#countdown-status');
    if (!raw) return;

    const target = parseWeddingDate(raw);
    if (!Number.isFinite(target.getTime())) {
      if (status) status.textContent = 'Use a date like YYYY-MM-DDTHH:mm to start the countdown.';
      return;
    }

    const values = {
      days: $('[data-unit="days"]', section),
      hours: $('[data-unit="hours"]', section),
      minutes: $('[data-unit="minutes"]', section),
      seconds: $('[data-unit="seconds"]', section)
    };

    const two = (number) => String(number).padStart(2, '0');
    let lastMessage = '';

    function setStatus(message) {
      if (!status || lastMessage === message) return;
      status.textContent = message;
      lastMessage = message;
    }

    function tick() {
      const remaining = target.getTime() - Date.now();

      if (remaining <= 0) {
        Object.keys(values).forEach(function (key) {
          if (values[key]) values[key].textContent = '00';
        });
        setStatus('Today we celebrate together.');
        return;
      }

      const totalSeconds = Math.floor(remaining / 1000);
      const units = {
        days: Math.floor(totalSeconds / 86400),
        hours: Math.floor((totalSeconds % 86400) / 3600),
        minutes: Math.floor((totalSeconds % 3600) / 60),
        seconds: totalSeconds % 60
      };

      Object.keys(units).forEach(function (key) {
        if (values[key]) values[key].textContent = two(units[key]);
      });
      setStatus('Our wedding day is drawing near.');
    }

    tick();
    window.setInterval(tick, 1000);
  }

  /* ---------------------------------------------------------
     Flowing scripture stream with an explicit pause control.
     --------------------------------------------------------- */
  function initVerseStream() {
    const stream = $('#verse-stream');
    const toggle = $('#verse-stream-toggle');
    if (!stream || !toggle) return;

    let playing = !motionQuery.matches;

    function updateToggle() {
      stream.classList.toggle('is-paused', !playing);
      toggle.setAttribute('aria-pressed', String(playing));
      toggle.textContent = playing ? 'Pause the verses' : 'Play the verses';
    }

    toggle.addEventListener('click', function () {
      playing = !playing;
      updateToggle();
    });

    motionQuery.addEventListener('change', function (event) {
      if (!event.matches) return;
      playing = false;
      updateToggle();
    });

    updateToggle();
  }

  /* --------------------------------------------------------- */
  function initImageFallbacks() {
    $$('img').forEach(function (image) {
      image.addEventListener('error', function () {
        if (image.dataset.fallbackApplied) return;
        image.dataset.fallbackApplied = 'true';
        image.src = image.dataset.fallback || 'assets/photo-placeholder.svg';
      });
    });
  }

  /* ---------------------------------------------------------
     Decorative light-pink heart cursor.
     Fine-pointer + no-reduced-motion only; never blocks input.
     --------------------------------------------------------- */
  function initHeartCursor() {
    if (motionQuery.matches) return;
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    if (window.matchMedia('(pointer: coarse)').matches) return;

    const cursor = $('#heart-cursor');
    const trail = $('#heart-trail');
    if (!cursor || !trail) return;

    const heartSvg = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>';
    const maxParticles = 18;
    let targetX = -100;
    let targetY = -100;
    let x = -100;
    let y = -100;
    let frame = null;
    let visible = false;
    let lastX = 0;
    let lastY = 0;
    let travelled = 0;
    let lastTrailAt = 0;
    let state = '';
    let pointerType = 'mouse';

    document.body.classList.add('has-heart-cursor');

    function draw() {
      x += (targetX - x) * .28;
      y += (targetY - y) * .28;
      cursor.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0)';
      if (Math.abs(targetX - x) > .3 || Math.abs(targetY - y) > .3) {
        frame = window.requestAnimationFrame(draw);
      } else {
        cursor.style.transform = 'translate3d(' + targetX + 'px,' + targetY + 'px,0)';
        frame = null;
      }
    }

    function schedule() {
      if (frame === null) frame = window.requestAnimationFrame(draw);
    }

    function stateFor(element) {
      if (!element || !element.closest) return '';
      if (element.closest('input, textarea, select, [contenteditable="true"]')) return 'text';
      if (element.closest('button, .wax-seal, [role="button"], .nav-toggle, .music-toggle')) return 'button';
      if (element.closest('a')) return 'link';
      if (element.closest('img, .flip-card, .hero-photo-frame, .vintage-frame, .reception-photo')) return 'image';
      return '';
    }

    function setState(next) {
      if (next === state) return;
      cursor.classList.remove('is-button', 'is-link', 'is-image', 'is-text');
      if (next) cursor.classList.add('is-' + next);
      state = next;
    }

    function addParticle(kind, px, py, variables) {
      const particle = document.createElement('span');
      particle.className = 'heart-particle heart-particle--' + kind;
      particle.innerHTML = heartSvg;
      particle.style.setProperty('--x', px + 'px');
      particle.style.setProperty('--y', py + 'px');
      Object.keys(variables).forEach(function (key) {
        particle.style.setProperty(key, variables[key]);
      });
      particle.addEventListener('animationend', function () { particle.remove(); });
      trail.appendChild(particle);
      while (trail.childElementCount > maxParticles) trail.firstElementChild.remove();
    }

    document.addEventListener('pointerdown', function (event) {
      pointerType = event.pointerType || 'mouse';
    }, { passive: true });

    document.addEventListener('mousemove', function (event) {
      targetX = event.clientX;
      targetY = event.clientY;
      if (!visible) {
        visible = true;
        x = targetX;
        y = targetY;
        cursor.classList.add('is-visible');
      }
      schedule();
      setState(stateFor(event.target));

      const dx = event.clientX - lastX;
      const dy = event.clientY - lastY;
      travelled += Math.sqrt(dx * dx + dy * dy);
      lastX = event.clientX;
      lastY = event.clientY;

      const now = performance.now();
      if (travelled > 95 && now - lastTrailAt > 85) {
        travelled = 0;
        lastTrailAt = now;
        addParticle('trail', event.clientX, event.clientY, {
          '--drift': (Math.random() * 16 - 8).toFixed(1) + 'px'
        });
      }
    }, { passive: true });

    document.addEventListener('mouseleave', function () {
      visible = false;
      cursor.classList.remove('is-visible');
    });
    window.addEventListener('blur', function () {
      visible = false;
      cursor.classList.remove('is-visible');
    });

    document.addEventListener('click', function (event) {
      if (pointerType !== 'mouse' || event.detail === 0) return;
      for (let i = 0; i < 5; i += 1) {
        const angle = (Math.PI * 2 * i) / 5 + Math.random() * .35;
        const distance = 26 + Math.random() * 18;
        addParticle('burst', event.clientX, event.clientY, {
          '--dx': (Math.cos(angle) * distance).toFixed(1) + 'px',
          '--dy': (Math.sin(angle) * distance).toFixed(1) + 'px',
          '--spin': (Math.random() * 50 - 25).toFixed(1) + 'deg'
        });
      }
    });
  }

  function init() {
    const music = createMusic();
    initImageFallbacks();
    initOpening(music);
    initNavigation();
    initPetals();
    initScrollEffects();
    initFamilyWindow();
    initCountdown();
    initVerseStream();
    initScratchHeart();
    initCarousel();
    initHeartCursor();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
