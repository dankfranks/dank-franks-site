// ==========================================
// HELPERS
// ==========================================
const getCssVar = (name, fallback = 'rgba(0,0,0,0)') => {
  const val = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return val || fallback;
};

// ==========================================
// THEME PRESETS (homepage)
// ==========================================
// Glowing orbs drawn on the homepage banner. Colors come from the
// --orb-* variables of the active preset.
const ORB_FALLBACKS = {
  '--orb-1': 'rgba(235, 94, 40, 0.85)',
  '--orb-2': 'rgba(235, 120, 30, 0.65)',
  '--orb-3': 'rgba(0, 180, 216, 0.75)',
  '--orb-4': 'rgba(0, 220, 255, 0.9)',
  '--orb-5': 'rgba(0, 150, 214, 0.7)'
};

const lights = [
  { x: 0.15, y: 0.25, baseR: 160, colorVar: '--orb-1', dx: 0.0004,  dy: 0.0006,  scaleAngle: 0 },
  { x: 0.75, y: 0.2,  baseR: 240, colorVar: '--orb-2', dx: -0.0003, dy: 0.0005,  scaleAngle: 2 },
  { x: 0.5,  y: 0.75, baseR: 280, colorVar: '--orb-3', dx: 0.0005,  dy: -0.0004, scaleAngle: 4 },
  { x: 0.1,  y: 0.1,  baseR: 280, colorVar: '--orb-3', dx: 0.0005,  dy: -0.0004, scaleAngle: 4 },
  { x: 0.85, y: 0.8,  baseR: 130, colorVar: '--orb-4', dx: -0.0006, dy: -0.0003, scaleAngle: 1 },
  { x: 0.85, y: 0.3,  baseR: 50,  colorVar: '--orb-4', dx: 0.0002,  dy: -0.0003, scaleAngle: 8 },
  { x: 0.3,  y: 0.8,  baseR: 75,  colorVar: '--orb-1', dx: 0.0001,  dy: 0.0005,  scaleAngle: 5 },
  { x: 0.05, y: 0.3,  baseR: 75,  colorVar: '--orb-4', dx: -0.0001, dy: 0.0006,  scaleAngle: 7 },
  { x: 0.2,  y: 0.8,  baseR: 190, colorVar: '--orb-5', dx: 0.0003,  dy: -0.0005, scaleAngle: 3 }
];

const refreshOrbColors = () => {
  lights.forEach(light => {
    light.color = getCssVar(light.colorVar, ORB_FALLBACKS[light.colorVar]);
  });
};

function setPreset(themeName) {
  document.documentElement.setAttribute('data-theme', themeName);
  localStorage.setItem('hud-preset', themeName);

  document.querySelectorAll('.preset-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.preset === themeName);
  });

  refreshOrbColors();
}

function initPresets() {
  document.querySelectorAll('.preset-btn').forEach(btn => {
    btn.addEventListener('click', () => setPreset(btn.dataset.preset));
  });
  setPreset(localStorage.getItem('hud-preset') || 'earth');
}

// ==========================================
// HOMEPAGE BANNER ORBS
// ==========================================
function initBannerOrbs() {
  const canvas = document.getElementById('light-canvas');
  const banner = document.querySelector('.hud-header-banner');
  if (!canvas || !banner) return;

  const ctx = canvas.getContext('2d');

  const resize = () => {
    canvas.width = banner.clientWidth;
    canvas.height = banner.clientHeight;
  };
  window.addEventListener('resize', resize);
  resize();

  const animate = () => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    lights.forEach(light => {
      light.x += light.dx;
      light.y += light.dy;
      if (light.x < 0.05 || light.x > 0.95) light.dx *= -1;
      if (light.y < 0.05 || light.y > 0.95) light.dy *= -1;

      light.scaleAngle += 0.015;
      const radius = light.baseR * (1 + 0.2 * Math.sin(light.scaleAngle));
      const px = light.x * canvas.width;
      const py = light.y * canvas.height;

      const grad = ctx.createRadialGradient(px, py, 0, px, py, radius);
      grad.addColorStop(0, light.color);
      grad.addColorStop(1, 'transparent');

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(px, py, radius, 0, Math.PI * 2);
      ctx.fill();
    });

    requestAnimationFrame(animate);
  };
  animate();
}

// ==========================================
// HOMEPAGE CIRCUIT BACKGROUND
// ==========================================
// Glowing lines that travel along a grid. Controlled by the homepage
// slider (line width) and the two knobs (trail length, speed).
function initCircuitCanvas() {
  const canvas = document.getElementById('circuit-canvas');
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  const lengthInput = document.getElementById('hud-knob-length');
  const speedInput = document.getElementById('hud-knob-speed');
  const widthInput = document.getElementById('hud-line-width');

  const GRID_SIZE = 40;  // grid cell size in pixels
  const MAX_PULSES = 24; // active lines on screen

  let width, height, cols, rows;
  let pulses = [];

  const resize = () => {
    width = canvas.width = window.innerWidth;
    // Span the full scrollable height of the page
    height = canvas.height = Math.max(
      document.body.scrollHeight,
      document.documentElement.scrollHeight,
      window.innerHeight
    );
    cols = Math.floor(width / GRID_SIZE);
    rows = Math.floor(height / GRID_SIZE);
  };

  class Pulse {
    constructor() {
      this.reset();
    }

    reset() {
      this.x = Math.floor(Math.random() * cols) * GRID_SIZE;
      this.y = Math.floor(Math.random() * rows) * GRID_SIZE;
      this.dir = Math.floor(Math.random() * 4);
      this.history = [];
      this.life = 0;
      this.maxLife = Math.floor(Math.random() * 200) + 300;
      this.isDying = false; // trims its tail away before being removed
    }

    update(trailLength, speed) {
      // Speed 0 pauses all movement
      if (speed === 0) return;

      if (!this.isDying) {
        const offScreen = this.x < 0 || this.x > width || this.y < 0 || this.y > height;
        if (this.life > this.maxLife || offScreen) {
          this.isDying = true;
          if (pulses.length < MAX_PULSES * 1.5) pulses.push(new Pulse());
        }
      }

      if (this.isDying) {
        this.history.pop();
        this.history.pop();
        if (this.history.length === 0) {
          const index = pulses.indexOf(this);
          if (index > -1) pulses.splice(index, 1);
        }
        return;
      }

      this.history.unshift({ x: this.x, y: this.y });
      const maxPoints = Math.max(Math.floor(trailLength / Math.max(speed, 0.01)), 2);
      while (this.history.length > maxPoints) this.history.pop();

      if (this.dir === 0) this.x += speed;
      if (this.dir === 1) this.y += speed;
      if (this.dir === 2) this.x -= speed;
      if (this.dir === 3) this.y -= speed;

      // At a grid intersection, sometimes turn left or right
      if (Math.abs(this.x % GRID_SIZE) < speed && Math.abs(this.y % GRID_SIZE) < speed) {
        this.x = Math.round(this.x / GRID_SIZE) * GRID_SIZE;
        this.y = Math.round(this.y / GRID_SIZE) * GRID_SIZE;
        if (Math.random() < 0.4) {
          const turn = Math.random() < 0.5 ? -1 : 1;
          this.dir = (this.dir + turn + 4) % 4;
        }
      }

      this.life++;
    }

    draw(strokeWidth, strokeColor, glow) {
      if (this.history.length < 2) return;

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(this.history[0].x, this.history[0].y);
      for (let i = 1; i < this.history.length; i++) {
        ctx.lineTo(this.history[i].x, this.history[i].y);
      }

      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = strokeWidth;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      if (glow) {
        ctx.shadowColor = strokeColor;
        ctx.shadowBlur = strokeWidth * 2.5;
      }

      ctx.stroke();
      ctx.restore();
    }
  }

  const readNumber = (input, fallback) => {
    const val = input ? parseFloat(input.value) : NaN;
    return isNaN(val) ? fallback : val;
  };

  const animate = () => {
    ctx.clearRect(0, 0, width, height);

    const trailLength = readNumber(lengthInput, 100);
    const speed = Math.max(readNumber(speedInput, 0), 0);
    const strokeWidth = readNumber(widthInput, 0);
    const strokeColor = getCssVar('--stroke-color', '#00F0FF');
    // The Earth preset draws flat lines with no glow
    const glow = document.documentElement.getAttribute('data-theme') !== 'earth';

    // Copy the list: pulses add and remove themselves while updating
    [...pulses].forEach(pulse => {
      pulse.update(trailLength, speed);
      // Line width 0 hides the lines
      if (strokeWidth > 0) pulse.draw(strokeWidth, strokeColor, glow);
    });

    requestAnimationFrame(animate);
  };

  window.addEventListener('resize', resize);
  resize();
  for (let i = 0; i < MAX_PULSES; i++) pulses.push(new Pulse());
  animate();
}

// ==========================================
// HOMEPAGE KNOBS & SLIDERS
// ==========================================
function updateKnobSVG(knobWrapper) {
  const input = knobWrapper.querySelector('input');
  const path = knobWrapper.querySelector('.knob-wedge');
  if (!input || !path) return;

  const min = parseFloat(input.min);
  const max = parseFloat(input.max);
  const val = parseFloat(input.value);

  const pct = Math.max(0, Math.min(1, (val - min) / (max - min)));
  // Cap below 360 so the SVG arc doesn't collapse
  const angleDeg = Math.min(pct * 360, 359.99);

  if (angleDeg <= 0) {
    path.setAttribute('d', 'M 0 0 L 0 -20');
    return;
  }

  const rad = (angleDeg - 90) * (Math.PI / 180);
  const x = Math.cos(rad) * 20;
  const y = Math.sin(rad) * 20;
  const largeArcFlag = angleDeg > 180 ? 1 : 0;
  path.setAttribute('d', `M 0 0 L 0 -20 A 20 20 0 ${largeArcFlag} 1 ${x} ${y} Z`);
}

// Double-click puts a slider or knob back to the value set in the HTML
const resetToDefault = (input) => {
  input.value = input.getAttribute('value') ?? input.min ?? 0;
  input.dispatchEvent(new Event('input'));
};

function initKnobs() {
  // Plain range sliders (knob inputs are handled by their wrapper below)
  document.querySelectorAll('input[type="range"]').forEach(slider => {
    if (slider.closest('.svg-knob')) return;
    slider.addEventListener('dblclick', (e) => {
      e.preventDefault();
      resetToDefault(slider);
    });
  });

  let activeInput = null;
  let startY = 0;
  let startVal = 0;

  document.querySelectorAll('.svg-knob').forEach(knobWrapper => {
    const input = knobWrapper.querySelector('input');
    if (!input) return;

    const sync = () => updateKnobSVG(knobWrapper);
    input.addEventListener('input', sync);
    sync();

    // Drag up/down to turn
    knobWrapper.addEventListener('mousedown', (e) => {
      e.preventDefault();
      activeInput = input;
      startY = e.clientY;
      startVal = parseFloat(input.value) || 0;
      document.body.style.cursor = 'ns-resize';
    });

    knobWrapper.addEventListener('dblclick', (e) => {
      e.preventDefault();
      resetToDefault(input);
    });

    // Scroll wheel nudges the knob one step
    knobWrapper.addEventListener('wheel', (e) => {
      e.preventDefault();
      const min = parseFloat(input.min);
      const max = parseFloat(input.max);
      const step = parseFloat(input.step) || 0.1;
      const delta = e.deltaY < 0 ? step : -step;
      input.value = Math.max(min, Math.min(max, parseFloat(input.value) + delta));
      input.dispatchEvent(new Event('input'));
    }, { passive: false });
  });

  window.addEventListener('mousemove', (e) => {
    if (!activeInput) return;
    e.preventDefault();

    const min = parseFloat(activeInput.min);
    const max = parseFloat(activeInput.max);
    const totalDragPixels = 600; // pixels of drag for the full range
    const deltaY = startY - e.clientY;

    const newVal = startVal + (deltaY / totalDragPixels) * (max - min);
    activeInput.value = Math.max(min, Math.min(max, newVal));
    activeInput.dispatchEvent(new Event('input'));
  });

  window.addEventListener('mouseup', () => {
    if (!activeInput) return;
    activeInput = null;
    document.body.style.cursor = 'default';
  });
}

// ==========================================
// LIGHTBOX (enlarged image viewer)
// ==========================================
// One viewer per page. open() takes a list of { src, caption } and the
// index to show; the arrows and arrow keys step through that list.
const lightbox = {
  el: null,
  img: null,
  caption: null,
  items: [],
  index: 0,
  onChange: null,

  init() {
    this.el = document.getElementById('hud-lightbox');
    if (!this.el) return;
    this.img = document.getElementById('lightboxImg');
    this.caption = document.getElementById('lightboxCaption');

    document.getElementById('lightboxPrev')?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.show(this.index - 1);
    });
    document.getElementById('lightboxNext')?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.show(this.index + 1);
    });
    document.getElementById('lightboxClose')?.addEventListener('click', () => this.close());

    // Clicking the dark backdrop closes it
    this.el.addEventListener('click', (e) => {
      if (e.target === this.el) this.close();
    });

    document.addEventListener('keydown', (e) => {
      if (!this.isOpen()) return;
      if (e.key === 'ArrowLeft') this.show(this.index - 1);
      if (e.key === 'ArrowRight') this.show(this.index + 1);
      if (e.key === 'Escape') this.close();
    });
  },

  isOpen() {
    return this.el?.classList.contains('active');
  },

  open(items, index, onChange = null) {
    if (!this.el || !items.length) return;
    this.items = items;
    this.onChange = onChange;
    this.show(index);
    this.el.classList.add('active');
    this.el.setAttribute('aria-hidden', 'false');
  },

  show(index) {
    if (!this.items.length) return;
    // Loop around at either end
    this.index = (index + this.items.length) % this.items.length;
    const item = this.items[this.index];
    if (this.img && item.src) this.img.src = item.src;
    if (this.caption) this.caption.textContent = item.caption;
    this.onChange?.(this.index);
  },

  close() {
    if (!this.el) return;
    this.el.classList.remove('active');
    this.el.setAttribute('aria-hidden', 'true');
    if (this.img) this.img.src = '';
  }
};

// Any element with .lightbox-trigger opens the viewer. Triggers that share
// a data-gallery value are stepped through together; others stand alone.
function initLightboxTriggers() {
  const triggers = Array.from(document.querySelectorAll('.lightbox-trigger'))
    .filter(t => !t.closest('#galleryContainer')); // the gallery handles its own

  const toItem = (t) => ({
    src: t.getAttribute('href') || t.getAttribute('data-fullsrc') || t.querySelector('img')?.src,
    caption: t.getAttribute('data-caption') || ''
  });

  triggers.forEach(trigger => {
    trigger.addEventListener('click', (e) => {
      e.preventDefault();
      const key = trigger.getAttribute('data-gallery');
      const group = key ? triggers.filter(t => t.getAttribute('data-gallery') === key) : [trigger];
      lightbox.open(group.map(toItem), group.indexOf(trigger));
    });
  });
}

// ==========================================
// IMAGE GALLERY (main image + thumbnail strip)
// ==========================================
function initGallery() {
  const gallery = document.getElementById('galleryContainer');
  if (!gallery) return;

  const thumbs = Array.from(gallery.querySelectorAll('.gallery-thumb-strip .thumb-item'));
  const mainImg = gallery.querySelector('#galleryMainImg');
  const mainLink = gallery.querySelector('#galleryMainLink');
  if (!thumbs.length) return;

  const items = thumbs.map(t => ({
    src: t.getAttribute('data-full') || t.getAttribute('src'),
    caption: t.getAttribute('data-caption') || ''
  }));

  let activeIndex = 0;

  const select = (index) => {
    activeIndex = (index + thumbs.length) % thumbs.length;
    const item = items[activeIndex];
    if (mainImg) {
      mainImg.src = item.src;
      mainImg.alt = item.caption || 'Gallery Image';
    }
    thumbs.forEach((t, i) => t.classList.toggle('active', i === activeIndex));

    // Keep the active thumbnail in view when the strip scrolls (phones)
    const strip = thumbs[activeIndex].parentElement;
    if (strip && strip.scrollWidth > strip.clientWidth) {
      const t = thumbs[activeIndex];
      const left = t.offsetLeft - strip.offsetLeft;
      if (left < strip.scrollLeft || left + t.offsetWidth > strip.scrollLeft + strip.clientWidth) {
        strip.scrollTo({ left: left, behavior: 'smooth' });
      }
    }
  };

  thumbs.forEach((thumb, i) => {
    thumb.addEventListener('click', (e) => {
      e.stopPropagation();
      select(i);
    });
  });

  gallery.querySelector('#galleryPrevBtn')?.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    select(activeIndex - 1);
  });

  gallery.querySelector('#galleryNextBtn')?.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    select(activeIndex + 1);
  });

  // Clicking the main image enlarges it. Stepping through the enlarged
  // view keeps the gallery underneath in step.
  (mainLink || mainImg)?.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    lightbox.open(items, activeIndex, select);
  });
}

// ==========================================
// SCROLL-TO-TOP BUTTON
// ==========================================
function initScrollTop() {
  const btn = document.getElementById('scrollTopBtn');
  if (!btn) return;

  window.addEventListener('scroll', () => {
    btn.classList.toggle('visible', window.scrollY > 300);
  });

  btn.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
}

// ==========================================
// ILLUSTRATION PAGE: HOVER ZOOM & BEFORE/AFTER SLIDER
// ==========================================
function initZoomFrames() {
  document.querySelectorAll('.frame-zoom').forEach(container => {
    const img = container.querySelector('.zoom-img');
    if (!img) return;

    // Zoom in on the point under the cursor (CSS handles the scale)
    container.addEventListener('mousemove', (e) => {
      const rect = container.getBoundingClientRect();
      const x = Math.min(100, Math.max(0, ((e.clientX - rect.left) / rect.width) * 100));
      const y = Math.min(100, Math.max(0, ((e.clientY - rect.top) / rect.height) * 100));
      img.style.transformOrigin = `${x}% ${y}%`;
    });

    container.addEventListener('mouseleave', () => {
      img.style.transformOrigin = '50% 50%';
    });
  });
}

function initCompareSliders() {
  document.querySelectorAll('.compare-slider').forEach(slider => {
    const viewport = slider.querySelector('.compare-viewport');
    const range = slider.querySelector('.compare-range');
    if (!viewport || !range) return;

    const setPosition = () => viewport.style.setProperty('--compare-pos', `${range.value}%`);
    range.addEventListener('input', setPosition);
    range.addEventListener('change', setPosition);
    setPosition();
  });
}

// ==========================================
// MOTION PAGE: DARK / LIGHT MODE TOGGLE
// ==========================================
function initThemeToggle() {
  const toggle = document.getElementById('themeToggleBtn');
  if (!toggle) return;

  const players = document.querySelectorAll('.lottie-3x3-grid lottie-player');

  const apply = (isLight) => {
    document.body.classList.toggle('light-mode', isLight);

    // Each animation has a dark and a light version
    players.forEach(player => {
      const src = player.getAttribute(isLight ? 'data-light' : 'data-dark');
      if (!src) return;
      player.setAttribute('src', src);
      if (typeof player.load === 'function') player.load(src);
    });
  };

  apply(toggle.checked);
  toggle.addEventListener('change', () => apply(toggle.checked));
}

// ==========================================
// YOUTUBE EMBEDS: CLICK TO PLAY / PAUSE
// ==========================================
// Each embed has an iframe (ytVideoIframe1, 2, ...) and a matching
// click overlay (ytVideoOverlay1, 2, ...). Videos autoplay muted.
const ytPlayers = {}; // iframe id -> { player, isPlaying }

// Called by the YouTube API once it loads, so it must stay global
function onYouTubeIframeAPIReady() {
  document.querySelectorAll('iframe[id^="ytVideoIframe"]').forEach(iframe => {
    const id = iframe.id;
    ytPlayers[id] = { player: null, isPlaying: true };
    ytPlayers[id].player = new YT.Player(id, {
      events: { onReady: (event) => onPlayerReady(event, id) }
    });
  });
}

function onPlayerReady(event, iframeId) {
  event.target.mute();
  event.target.playVideo();

  const suffix = iframeId.replace('ytVideoIframe', '');
  const overlay = document.getElementById('ytVideoOverlay' + suffix);
  if (!overlay) return;

  overlay.addEventListener('click', () => {
    const state = ytPlayers[iframeId];
    if (state.isPlaying) {
      state.player.pauseVideo();
    } else {
      state.player.playVideo();
    }
    state.isPlaying = !state.isPlaying;
    overlay.classList.toggle('is-paused', !state.isPlaying);
  });
}

function loadYouTubeApi() {
  // Only pages with videos need the YouTube library
  if (!document.querySelector('iframe[id^="ytVideoIframe"]')) return;
  const tag = document.createElement('script');
  tag.src = 'https://www.youtube.com/iframe_api';
  document.head.appendChild(tag);
}

// ==========================================
// START
// ==========================================
document.addEventListener('DOMContentLoaded', () => {
  initPresets();
  initBannerOrbs();
  initCircuitCanvas();
  initKnobs();
  lightbox.init();
  initLightboxTriggers();
  initGallery();
  initScrollTop();
  initZoomFrames();
  initCompareSliders();
  initThemeToggle();
  loadYouTubeApi();
});

/* Shrink case-study titles that are too wide for the screen
   (e.g. "Strawberries." or "Headquarters." on phones) */
(function () {
  function fitTitles() {
    document.querySelectorAll('.header-title-zone h2').forEach(function (h) {
      h.style.fontSize = '';
      var zone = h.closest('.header-title-zone') || h.parentElement;
      var avail = zone.clientWidth;
      if (!avail) return;
      var range = document.createRange();
      range.selectNodeContents(h);
      var size = parseFloat(getComputedStyle(h).fontSize);
      var guard = 0;
      while (range.getBoundingClientRect().width > avail + 1 && size > 16 && guard++ < 80) {
        size -= 1;
        h.style.setProperty('font-size', size + 'px', 'important');
      }
    });
  }
  window.addEventListener('load', fitTitles);
  window.addEventListener('resize', fitTitles);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitTitles);
  fitTitles();
})();

/* Mark the current page in the top nav and, on phones, scroll the
   side-scrolling nav row so that page's link is in view */
(function () {
  var strip = document.querySelector('.nav-index-links');
  if (!strip) return;
  var norm = function (p) {
    p = p.split('/').pop().split('?')[0].split('#')[0].replace(/\.html$/i, '').toLowerCase();
    return p || 'index';
  };
  var here = norm(location.pathname);
  strip.querySelectorAll('a.index-btn').forEach(function (a) {
    if (norm(a.getAttribute('href') || '') === here) {
      a.classList.add('is-current');
      a.setAttribute('aria-current', 'page');
      if (strip.scrollWidth > strip.clientWidth) {
        // Centre the current page's link so neighbours show on both sides
        strip.scrollLeft = Math.max(0, a.offsetLeft - strip.offsetLeft - (strip.clientWidth - a.offsetWidth) / 2);
      }
    }
  });
  var updateFades = function () {
    var max = strip.scrollWidth - strip.clientWidth;
    strip.classList.toggle('more-left', strip.scrollLeft > 4);
    strip.classList.toggle('more-right', strip.scrollLeft < max - 4);
  };
  strip.addEventListener('scroll', updateFades, { passive: true });
  window.addEventListener('resize', updateFades);
  updateFades();
})();
