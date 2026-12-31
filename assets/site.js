import { hoursBack, missedCallLeak } from './calc.js';
import { bootForms } from './forms.js';

export function facetState(progress) {
  const p = Math.min(1, Math.max(0, Number(progress) || 0));
  const lit = p >= 1 ? 6 : Math.floor(p * 6);
  return { lit, swoosh: p >= 1, motto: p >= 1 };
}

function money(n) {
  const v = Math.round(Number(n) || 0);
  const body = String(Math.abs(v)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return `${v < 0 ? '-' : ''}$${body}`;
}

function numText(n) {
  const v = Number(n) || 0;
  return Number.isInteger(v) ? String(v) : String(Math.round(v * 10) / 10);
}

export function bootNav(doc) {
  const toggle = doc.querySelector('.nav-toggle');
  const menu = doc.querySelector('#nav-menu');
  const sysBtn = doc.querySelector('.nav-systems-btn');
  const sysList = doc.querySelector('#nav-systems-list');
  const closeSys = () => {
    if (!sysBtn || !sysList) return;
    sysBtn.setAttribute('aria-expanded', 'false');
    sysList.classList.remove('is-open');
  };
  const closeMenu = () => {
    if (!toggle || !menu) return;
    toggle.setAttribute('aria-expanded', 'false');
    menu.classList.remove('is-open');
  };
  if (toggle && menu) {
    toggle.addEventListener('click', () => {
      const open = toggle.getAttribute('aria-expanded') === 'true';
      toggle.setAttribute('aria-expanded', open ? 'false' : 'true');
      menu.classList.toggle('is-open', !open);
    });
  }
  if (sysBtn && sysList) {
    sysBtn.addEventListener('click', () => {
      const open = sysBtn.getAttribute('aria-expanded') === 'true';
      sysBtn.setAttribute('aria-expanded', open ? 'false' : 'true');
      sysList.classList.toggle('is-open', !open);
    });
  }
  doc.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      closeSys();
      closeMenu();
    }
  });
  // A click, tap or Tab anywhere outside closes an open menu. Inside it nothing moves, so a link never slips from under a finger.
  const leave = (event) => {
    if ([toggle, menu].some((box) => box && box.contains(event.target))) return;
    closeSys();
    closeMenu();
  };
  doc.addEventListener('pointerdown', leave);
  doc.addEventListener('focusin', leave);
}

const NAMES = { start: 'Start', grow: 'Grow', scale: 'Scale' };

export function bootStages(doc) {
  const picker = doc.querySelector('[data-stage-picker]');
  if (!picker) return;
  const buttons = [...picker.querySelectorAll('[data-stage]')];
  const cards = [...doc.querySelectorAll('[data-stages]')];
  const apply = (stage) => {
    buttons.forEach((button) => {
      button.setAttribute('aria-pressed', button.getAttribute('data-stage') === stage ? 'true' : 'false');
    });
    cards.forEach((card) => {
      const list = (card.getAttribute('data-stages') || '').split(/\s+/);
      const fits = list.includes(stage);
      card.classList.toggle('is-match', fits);
      const tag = card.querySelector('[data-card-stage]');
      if (tag) tag.textContent = fits ? `Fits ${NAMES[stage]}` : `Add at ${NAMES[list[0]]}`;
    });
  };
  buttons.forEach((button) => {
    button.addEventListener('click', () => apply(button.getAttribute('data-stage')));
  });
  const current = buttons.find((button) => button.getAttribute('aria-pressed') === 'true');
  if (current) apply(current.getAttribute('data-stage'));
}

// The five system tabs on the homepage. Links become real tabs: arrow keys move, Home and End jump.
export function bootTabs(doc) {
  const root = doc.querySelector('[data-five]');
  if (!root) return;
  const list = root.querySelector('[data-tabs]');
  const tabs = [...list.querySelectorAll('[data-tab]')];
  const panels = [...root.querySelectorAll('[data-panel]')];
  list.setAttribute('role', 'tablist');
  const pick = (id, focus) => {
    tabs.forEach((tab) => {
      const on = tab.getAttribute('data-tab') === id;
      tab.classList.toggle('is-on', on);
      tab.setAttribute('aria-selected', on ? 'true' : 'false');
      tab.setAttribute('tabindex', on ? '0' : '-1');
      if (on && focus) tab.focus();
    });
    panels.forEach((panel) => panel.classList.toggle('is-on', panel.getAttribute('data-panel') === id));
  };
  panels.forEach((panel) => {
    panel.setAttribute('role', 'tabpanel');
    panel.setAttribute('aria-labelledby', `tab-${panel.getAttribute('data-panel')}`);
  });
  tabs.forEach((tab, i) => {
    const id = tab.getAttribute('data-tab');
    tab.setAttribute('role', 'tab');
    tab.setAttribute('aria-controls', `five-${id}`);
    tab.addEventListener('click', (event) => {
      event.preventDefault();
      pick(id);
    });
    tab.addEventListener('keydown', (event) => {
      const last = tabs.length - 1;
      const to = { ArrowRight: i === last ? 0 : i + 1, ArrowLeft: i ? i - 1 : last, Home: 0, End: last }[event.key];
      if (to === undefined) {
        if (event.key === ' ') { event.preventDefault(); pick(id); }
        return;
      }
      event.preventDefault();
      pick(tabs[to].getAttribute('data-tab'), true);
    });
  });
  const hash = String((doc.defaultView && doc.defaultView.location && doc.defaultView.location.hash) || '').replace('#five-', '');
  pick(tabs.some((tab) => tab.getAttribute('data-tab') === hash) ? hash : tabs[0].getAttribute('data-tab'));
}

function bootReveals(doc) {
  const nodes = [...doc.querySelectorAll('.reveal')];
  const motion = doc.documentElement.classList.contains('js-motion');
  if (!motion || typeof IntersectionObserver !== 'function') {
    nodes.forEach((node) => node.classList.add('is-in'));
    return;
  }
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-in');
      observer.unobserve(entry.target);
    });
  }, { threshold: 0.15 });
  nodes.forEach((node) => observer.observe(node));
}

function bootCounts(doc) {
  const nodes = [...doc.querySelectorAll('[data-count]')];
  const motion = doc.documentElement.classList.contains('js-motion');
  if (!motion || typeof IntersectionObserver !== 'function') return;
  const tick = (node) => {
    const target = Number(node.getAttribute('data-count'));
    const decimals = Number(node.getAttribute('data-decimals') || 0);
    const suffix = node.getAttribute('data-suffix') || '';
    const start = performance.now();
    const frame = (now) => {
      const t = Math.min(1, (now - start) / 700);
      const value = target * (1 - (1 - t) ** 3);
      const shown = decimals ? value.toFixed(decimals) : String(Math.round(value));
      node.textContent = `${shown}${suffix}`;
      if (t < 1) requestAnimationFrame(frame);
    };
    node.textContent = `0${suffix}`;
    requestAnimationFrame(frame);
  };
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting || entry.target.dataset.counted) return;
      entry.target.dataset.counted = '1';
      tick(entry.target);
      observer.unobserve(entry.target);
    });
  }, { threshold: 0.6 });
  nodes.forEach((node) => observer.observe(node));
}

function applyFacets(hero, state) {
  hero.querySelectorAll('[data-facet]').forEach((facet) => {
    facet.classList.toggle('is-on', Number(facet.getAttribute('data-facet')) < state.lit);
  });
  hero.querySelectorAll('[data-chip]').forEach((chip) => {
    chip.classList.toggle('is-on', Number(chip.getAttribute('data-chip')) < state.lit);
  });
  const swoosh = hero.querySelector('.gem-swoosh');
  const motto = hero.querySelector('.hero-motto');
  if (swoosh) swoosh.classList.toggle('is-on', state.swoosh);
  if (motto) motto.classList.toggle('is-on', state.motto);
}

// One gentle follow for every scroll scene on a computer. A mouse wheel or the Page Down key moves the page in steps;
// the pictures glide to the new place instead of snapping. draw(lag) gets how far the scenes still trail, in px.
// Phones already scroll smoothly under a finger, so there the lag is always 0.
export function nextLag(lag, ms, view) {
  if (Math.abs(lag) > view * 3) return 0; // a jump link or the End key: go straight there
  const left = lag * Math.exp(-Math.min(ms, 50) / 110);
  return Math.abs(left) < 0.5 ? 0 : left;
}

let glider = null;
function glide(view, draw) {
  if (!glider || glider.view !== view) {
    const g = glider = { view, draws: [], lag: 0, y: view.scrollY || 0, then: 0, frame: 0 };
    const run = (now) => {
      g.frame = 0;
      const y = view.scrollY || 0;
      g.lag = view.innerWidth < 900 ? 0 : nextLag(g.lag + y - g.y, g.then ? now - g.then : 16, view.innerHeight);
      g.y = y;
      g.then = g.lag ? now : 0;
      g.draws.forEach((fn) => fn(g.lag));
      if (g.lag) g.ask();
    };
    g.ask = () => { if (!g.frame) g.frame = view.requestAnimationFrame(run); };
    view.addEventListener('scroll', g.ask, { passive: true });
    view.addEventListener('resize', g.ask);
  }
  glider.draws.push(draw);
  return glider.ask;
}

// The valley on a computer is painted as one picture per frame. As separate zooming layers, Chrome drew each one in square
// tiles and some arrived late: blocks of trees and grass went missing while the page moved (Thomas, 2026-12-31).
export const layerScale = (p, d) => 1 + p * (0.03 + d * 0.52); // the same sum as .hero-layer in site.css
export function coverBox(w, h, picW, picH, s) {
  const k = Math.max(w / picW, h / picH);
  const pw = picW * k, ph = picH * k;
  const x = (w - pw) / 2, y = (h - ph) * 0.6; // object-position: center 60%
  return [w / 2 + (x - w / 2) * s, h + (y - h) * s, pw * s, ph * s]; // zoom from the middle of the bottom edge
}

function bootValley(view, media) {
  let pieces = null, loading = false, canvas = null, pen = null, w = 0, h = 0, p = 0;
  const paint = () => {
    if (!pieces || view.innerWidth < 900) return;
    pieces.forEach(({ pic, d }) => pen.drawImage(pic, ...coverBox(w, h, pic.width, pic.height, layerScale(p, d))));
  };
  const size = () => {
    if (!pieces || view.innerWidth < 900 || !media.clientWidth) return;
    w = Math.min(1920, Math.round(media.clientWidth * (view.devicePixelRatio || 1))); // the pictures are 1920 wide
    h = Math.round(w * media.clientHeight / media.clientWidth);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
      pen.imageSmoothingQuality = 'high';
    }
    paint();
  };
  const load = async () => {
    if (loading || view.innerWidth < 900 || typeof view.createImageBitmap !== 'function') return;
    loading = true;
    try {
      const layers = [...media.querySelectorAll('.hero-layer:not(.valley-right)')];
      pieces = await Promise.all(layers.map(async (img) => {
        await img.decode();
        return { pic: await view.createImageBitmap(img), d: Number(img.style.getPropertyValue('--d')) || 0 };
      }));
      canvas = media.ownerDocument.createElement('canvas');
      canvas.className = 'hero-canvas';
      canvas.setAttribute('aria-hidden', 'true');
      pen = canvas.getContext('2d', { alpha: false });
      if (!pen) throw new Error('no canvas');
      media.append(canvas);
      size();
      media.classList.add('is-painted');
    } catch {
      pieces = null; // the plain pictures underneath keep working
    }
  };
  view.addEventListener('resize', () => { load(); size(); });
  load();
  return (next) => { p = next; paint(); };
}

export function bootGem(doc) {
  const hero = doc.querySelector('[data-hero-slot="v1-gem"]');
  if (!hero) return;
  const motion = doc.documentElement.classList.contains('js-motion');
  const services = [...hero.querySelectorAll('[data-svc]')];
  const media = hero.querySelector('[data-hero-media]') || hero;
  let lastP, valley = () => {};
  const depth = (p) => {
    media.style.setProperty('--p', p.toFixed(4));
    valley(p);
    // Picture alone, then one service at a time in the centre, then everything clears for the headline and gem.
    const start = 0.05, step = 0.16, end = start + step * services.length;
    services.forEach((li, i) => li.classList.toggle('is-on', p >= start + i * step && p < start + (i + 1) * step));
    hero.classList.toggle('is-final', p >= end);
  };
  if (!motion) {
    hero.classList.add('is-complete');
    services.forEach((li) => li.classList.add('is-on'));
    applyFacets(hero, { lit: 6, swoosh: true, motto: true });
    return;
  }
  // The pinned structure is already in the HTML: building it here moved the page after it had shown.
  const track = hero.querySelector('.valley-track');
  const pin = hero.querySelector('.valley-pin');
  const gem = hero.querySelector('.hero-gem');
  const gemTrack = hero.querySelector('.gem-track');
  const native = CSS.supports('animation-timeline:scroll(root)') && CSS.supports('animation-range:0px 262svh');
  const view = doc.defaultView || window;
  valley = bootValley(view, media);
  let lastService, lastLit, mobile = false;
  const update = (lag = 0) => {
    const phone = view.innerWidth < 900;
    if (phone !== mobile) {
      mobile = phone;
      lastService = lastLit = undefined;
      if (phone) {
        hero.classList.remove('is-final');
      }
      lastP = undefined;
    }
    if (phone) {
      if (view.visualViewport?.scale > 1.01) return;
      const span = Math.max(1, track.offsetHeight - pin.offsetHeight);
      const p = Math.min(1, Math.max(0, view.scrollY / span));
      // 24svh of scenery, then 44svh per message. Keep zooming through release.
      if (!native) media.style.setProperty('--p', Math.min(1, Math.max(0, view.scrollY / span * 244 / 262)).toFixed(5));
      const active = Math.min(services.length - 1, Math.floor((p * 244 - 24) / 44));
      const run = gemTrack.offsetHeight - gem.offsetHeight;
      const top = doc.querySelector('.site-header').offsetHeight;
      const progress = run > 1 ? (top - gemTrack.getBoundingClientRect().top) / run : 1;
      const state = facetState(progress / .8);
      if (state.lit !== lastLit) {
        applyFacets(hero, state);
        lastLit = state.lit;
      }
      if (active !== lastService) {
        services.forEach((li, i) => li.classList.toggle('is-on', i === active));
        lastService = active;
      }
      return;
    }
    const rect = hero.getBoundingClientRect();
    const scrollable = Math.max(1, hero.offsetHeight - (doc.defaultView || window).innerHeight);
    const passed = Math.min(Math.max(-rect.top - lag, 0), scrollable);
    const p = passed / scrollable;
    if (p === lastP) return; // off screen: nothing to redraw
    lastP = p;
    applyFacets(hero, facetState(Math.min(1, Math.max(0, (p - 0.85) / 0.07))));
    depth(p);
  };
  const request = glide(view, update);
  // Never pin a scene whose content would be trapped under the phone action bar.
  if (view.ResizeObserver) {
    const observer = new view.ResizeObserver(entries => {
      for (const {target} of entries) {
        const available = parseFloat(getComputedStyle(target).minHeight);
        target.parentElement.classList.toggle('read-through', view.innerWidth < 900 && target.offsetHeight > available + 1);
        request();
      }
    });
    doc.querySelectorAll('.story-media,.clip-stage,.hero-gem').forEach(el => observer.observe(el));
  }
  view.visualViewport?.addEventListener('resize', request);
  update();
}

// Section clips. Each plays once at its own speed while it is on screen, on every device. Moving a film frame by frame
// with the scroll looked like glitching (Thomas, 2026-12-31). Reduced motion keeps the still poster.
function bootClips(doc) {
  const view = doc.defaultView || window;
  const clips = [...doc.querySelectorAll('video[data-clip]')];
  if (!clips.length || !doc.documentElement.classList.contains('js-motion')) return;
  if (typeof view.IntersectionObserver !== 'function') return;
  // Fetch each clip about two screens early, so it is ready before the visitor reaches it.
  const near = new view.IntersectionObserver((entries) => entries.forEach((entry) => {
    if (!entry.isIntersecting) return;
    entry.target.preload = 'auto';
    near.unobserve(entry.target);
  }), { rootMargin: '200% 0px' });
  const seen = new view.IntersectionObserver((entries) => entries.forEach(({ target, isIntersecting }) => {
    if (!isIntersecting) { if (!target.paused) target.pause(); return; }
    // Battery saver can refuse to play; the still picture stays, which is fine.
    if (!target.ended) { const go = target.play(); if (go) go.catch(() => {}); }
  }), { threshold: 0.35 });
  clips.forEach((v) => { near.observe(v); seen.observe(v); });
}

// Your own brain: the graph grows and brightens as it scrolls into view, and the feeds light up in turn.
export function brainProgress(top, height) {
  if (!(height > 0)) return 1;
  const p = (height - top) / (height * 0.7);
  return Math.min(1, Math.max(0, p));
}

function bootBrain(doc) {
  const figures = [...doc.querySelectorAll('[data-brain]')];
  if (!figures.length) return;
  const view = doc.defaultView || window;
  const paint = (fig, grow) => {
    fig.style.setProperty('--grow', grow.toFixed(3));
    fig.querySelectorAll('[data-feed]').forEach((li) => {
      li.classList.toggle('is-on', grow >= Number(li.getAttribute('data-feed')) / 4);
    });
  };
  if (!doc.documentElement.classList.contains('js-motion')) {
    figures.forEach((fig) => paint(fig, 1));
    return;
  }
  let frame = 0;
  const update = () => {
    frame = 0;
    figures.forEach((fig) => paint(fig, brainProgress(fig.getBoundingClientRect().top, view.innerHeight)));
  };
  const request = () => {
    if (!frame) frame = requestAnimationFrame(update);
  };
  view.addEventListener('scroll', request, { passive: true });
  view.addEventListener('resize', request);
  update();
}

function bootTuesday(doc) {
  const root = doc.querySelector('[data-tuesday]');
  if (!root || typeof IntersectionObserver !== 'function') return;
  const clock = root.querySelector('[data-tuesday-clock]');
  const rows = [...root.querySelectorAll('[data-hour]')];
  if (!doc.documentElement.classList.contains('js-motion')) {
    if (clock && rows[0]) clock.textContent = rows[0].getAttribute('data-hour');
    return;
  }
  const observer = new IntersectionObserver((entries) => {
    const visible = entries
      .filter((entry) => entry.isIntersecting)
      .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
    if (visible && clock) clock.textContent = visible.target.getAttribute('data-hour');
  }, { threshold: [0.45, 0.7] });
  rows.forEach((row) => observer.observe(row));
}

function bootRail(doc) {
  const rail = doc.querySelector('[data-rail]');
  if (!rail) return;
  const items = [...doc.querySelectorAll('[data-source]')];
  const countEl = rail.querySelector('[data-rail-count]');
  const totalEl = rail.querySelector('[data-rail-total]');
  if (totalEl) totalEl.textContent = String(items.length);
  if (!doc.documentElement.classList.contains('js-motion') || typeof IntersectionObserver !== 'function') {
    if (countEl) countEl.textContent = String(items.length);
    return;
  }
  const seen = new Set();
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) seen.add(entry.target);
    });
    if (countEl) countEl.textContent = String(seen.size);
  }, { threshold: 0.45 });
  items.forEach((item) => observer.observe(item));
}

function readField(root, name) {
  const el = root.querySelector(`[data-field="${name}"]`);
  return el ? el.value : '';
}

export function bootCalcs(doc) {
  const paintLive = (root, name) => {
    const el = root.querySelector(`[data-field="${name}"]`);
    const live = root.querySelector(`[data-live="${name}"]`);
    if (el && live) live.textContent = el.value;
  };

  doc.querySelectorAll('[data-calc="leak"]').forEach((root) => {
    const render = () => {
      ['calls', 'miss', 'book', 'value'].forEach((name) => paintLive(root, name));
      const result = missedCallLeak({
        callsPerWeek: readField(root, 'calls'),
        missPercent: readField(root, 'miss'),
        bookPercent: readField(root, 'book'),
        jobValue: readField(root, 'value'),
      });
      const yearly = root.querySelector('[data-out="yearly"]');
      const monthly = root.querySelector('[data-out="monthly"]');
      const hint = root.querySelector('[data-hint]');
      const link = root.querySelector('[data-plan]');
      if (yearly) yearly.textContent = money(result.yearly);
      if (monthly) monthly.textContent = money(result.monthly);
      if (hint) {
        hint.hidden = !result.hint;
        hint.textContent = result.hint || '';
      }
      if (link) {
        const base = root.getAttribute('data-base') || '';
        link.setAttribute('href', `${base}free-audit/?need=missed-calls&leak=${result.yearly}`);
      }
    };
    root.addEventListener('input', render);
    render();
  });

  doc.querySelectorAll('[data-calc="hours"]').forEach((root) => {
    const render = () => {
      const names = ['calls', 'follow', 'schedule', 'quotes', 'paper', 'take', 'rate'];
      names.forEach((name) => paintLive(root, name));
      const result = hoursBack({
        parts: ['calls', 'follow', 'schedule', 'quotes', 'paper'].map((name) => readField(root, name)),
        takeoverPercent: readField(root, 'take'),
        hourlyValue: readField(root, 'rate'),
      });
      const weekly = root.querySelector('[data-out="weekly"]');
      const yearly = root.querySelector('[data-out="yearly"]');
      const dollars = root.querySelector('[data-out="dollars"]');
      const hint = root.querySelector('[data-hint]');
      const link = root.querySelector('[data-plan]');
      if (weekly) weekly.textContent = numText(result.weekly);
      if (yearly) yearly.textContent = numText(result.yearly);
      if (dollars) dollars.textContent = money(result.dollars);
      if (hint) {
        hint.hidden = !result.hint;
        hint.textContent = result.hint || '';
      }
      if (link) {
        const base = root.getAttribute('data-base') || '';
        link.setAttribute('href', `${base}free-audit/?need=hours&hours=${result.yearly}`);
      }
    };
    root.addEventListener('input', render);
    render();
  });
}

// Scroll story: each pinned scene gets its own progress (--p), the words fade in and out (--copy),
// and scene 1's phone buzzes while it is on screen.
export function storyState(p) {
  const copy = p < 0.12 ? p / 0.12 : p > 0.88 ? (1 - p) / 0.12 : 1;
  return { p, copy: Math.min(1, Math.max(0, copy)), ringing: p > 0.04 && p < 0.8 };
}

function bootStory(doc) {
  const scenes = Array.from(doc.querySelectorAll('[data-story-scene]'));
  if (!scenes.length) return;
  const view = doc.defaultView || window;
  const motion = doc.documentElement.classList.contains('js-motion');
  if (!motion) return;
  const update = (lag = 0) => {
    scenes.forEach((scene) => {
      const rect = scene.getBoundingClientRect();
      const top = rect.top + lag;
      // Scenes well off screen keep their last state.
      if (scene.dataset.drawn && (rect.bottom < -view.innerHeight || rect.top > view.innerHeight * 2)) return;
      scene.dataset.drawn = '1';
      const phone = view.innerWidth < 900;
      const scrollable = Math.max(1, scene.offsetHeight - (phone ? scene.firstElementChild.offsetHeight : view.innerHeight));
      const progress = phone && scene.classList.contains('read-through')
        ? (view.innerHeight - top) / (view.innerHeight + rect.height)
        : ((phone ? 73 : 0) - top) / scrollable;
      const s = storyState(Math.min(1, Math.max(0, progress)));
      scene.style.setProperty('--p', s.p.toFixed(4));
      scene.style.setProperty('--copy', s.copy.toFixed(3));
      scene.classList.toggle('is-ringing', s.ringing && rect.bottom > 0 && rect.top < view.innerHeight);
    });
  };
  glide(view, update);
  update();
}

export function boot(doc, config) {
  const view = doc.defaultView || (typeof window !== 'undefined' ? window : null);
  if (view) view.__fgaiReady = true;
  bootNav(doc);
  bootStages(doc);
  bootTabs(doc);
  bootReveals(doc);
  bootCounts(doc);
  bootGem(doc);
  bootStory(doc);
  bootBrain(doc);
  bootClips(doc);
  bootTuesday(doc);
  bootRail(doc);
  bootCalcs(doc);
  bootForms(doc, config || (view && view.FGAI_CONFIG) || {});
}

const hasDocument = typeof document !== 'undefined' && document.documentElement;
if (hasDocument && !globalThis.__FGAI_TEST) {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => boot(document));
  else boot(document);
}
