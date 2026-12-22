/* ASSET BOOK · Gameloop gallery and drawer */
(function () {
  'use strict';

  const lab = window.GameloopLab;
  const el = id => document.getElementById(id);
  const i18n = window.AssetBookI18n;
  const t = (key, vars) => i18n.t('gameloop.' + key, vars);
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const cards = new Map();
  const visible = new Set();
  let active = false;
  let raf = 0;
  let last = 0;
  let drawer, preview, canvas, ctx, current, simulation, origin;
  let exampleCtx;
  let paused = false;
  let phaseRows = [];
  let currentPhase = -1;

  function node(tag, className, text) {
    const item = document.createElement(tag);
    if (className) item.className = className;
    if (text) item.textContent = text;
    return item;
  }

  function buildCard(def) {
    const card = node('article', 'card gameloop-card');
    card.tabIndex = 0;
    card.setAttribute('role', 'button');
    const stage = node('div', 'card__stage');
    const art = node('canvas');
    art.width = 320;
    art.height = 180;
    art.setAttribute('aria-hidden', 'true');
    stage.append(art);
    const exampleStage = node('div', 'card__stage gameloop-card__example');
    const example = node('canvas');
    example.width = 320;
    example.height = 110;
    example.setAttribute('aria-hidden', 'true');
    exampleStage.append(example);
    const body = node('div', 'card__body');
    const content = node('div', 'card__text');
    const title = node('h3', 'card__name');
    const category = node('span');
    const timescale = node('span');
    const summary = node('p', 'gameloop-summary');
    const tags = node('p', 'card__tags');
    tags.append(category, timescale);
    content.append(title, tags, summary);
    body.append(content);
    card.append(stage, exampleStage, body);
    card.addEventListener('click', () => open(def, card));
    card.addEventListener('keydown', ev => {
      if (ev.key === 'Enter' || ev.key === ' ') {
        ev.preventDefault();
        open(def, card);
      }
    });
    function translate() {
      const localized = lab.localized(def);
      card.setAttribute('aria-label', t('explore', { name: localized.name }));
      title.textContent = localized.name;
      category.textContent = localized.category;
      timescale.textContent = localized.timescale;
      summary.textContent = localized.summary;
    }
    translate();
    cards.set(card, {
      art, ctx: art.getContext('2d'),
      exampleCtx: example.getContext('2d'),
      def, simulation: lab.create(def.id), translate
    });
    return card;
  }

  function drawCard(card, dt = 0) {
    const entry = cards.get(card);
    entry.simulation.update(dt);
    entry.simulation.draw(entry.ctx, entry.art.width, entry.art.height);
    drawExample(entry.exampleCtx, lab.localized(entry.def), entry.simulation.getState());
  }

  function drawExample(ctx, def, state) {
    window.GameloopExample.draw(ctx, def, state, t('cycle', { n: state.cycles + 1 }));
  }

  function schedule() {
    const playing = simulation ? !paused : active && !motion.matches && visible.size;
    if (playing && !raf) raf = requestAnimationFrame(tick);
    if (!playing) {
      cancelAnimationFrame(raf);
      raf = last = 0;
    }
  }

  function tick(now) {
    raf = 0;
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
    last = now;
    if (simulation && !paused) {
      simulation.update(dt);
      renderDrawer();
    } else if (active && !motion.matches) {
      visible.forEach(card => drawCard(card, dt));
    }
    schedule();
  }

  function json() {
    return JSON.stringify(simulation.serialize(), null, 2);
  }

  function showJSON() {
    if (simulation) el('gl-json').textContent = json();
  }

  function renderDrawer(refresh = false) {
    if (!simulation) return;
    const state = simulation.getState();
    const def = lab.localized(current);
    simulation.draw(ctx, canvas.width, canvas.height);
    drawExample(exampleCtx, def, state);
    if (currentPhase !== state.index || refresh) {
      if (currentPhase !== -1) phaseRows[currentPhase].removeAttribute('aria-current');
      currentPhase = state.index;
      phaseRows[currentPhase].setAttribute('aria-current', 'step');
      const decisionIndex = current.decisions.findIndex(decision => decision.label === state.action);
      el('gl-status').textContent = [
        t(paused ? 'paused' : 'playing'),
        def.phases[state.index].label,
        t('cycle', { n: state.cycles + 1 }),
        def.decisions[decisionIndex]?.label
      ].filter(Boolean).join(' · ');
      if (refresh || el('gl-json-panel').open) showJSON();
    }
  }

  function setPaused(value) {
    paused = value;
    el('gl-pause').textContent = t(paused ? 'play' : 'pause');
    renderDrawer(true);
    schedule();
  }

  function fillDrawer() {
    const def = lab.localized(current);
    el('gl-category').textContent = def.category.toLocaleUpperCase(i18n.get());
    el('gl-category').style.color = def.color;
    drawer.style.setProperty('--loop-color', def.color);
    el('gl-name').textContent = def.name;
    el('gl-timescale').textContent = def.timescale;
    el('gl-desc').textContent = def.description;
    el('gl-feedback').textContent = '';
    el('gl-tags').replaceChildren(...def.tags.map(tag => node('span', '', tag)));
    el('gl-code').textContent = simulation.snippet();

    const duration = new Intl.NumberFormat(i18n.get());
    phaseRows = def.phases.map(phase => {
      const row = node('li');
      row.append(node('strong', '', phase.label), node('span', 'mono dim', ' · ' + phase.role + ' · ' + duration.format(phase.duration) + ' s'),
        node('p', '', phase.detail));
      return row;
    });
    el('gl-phases').replaceChildren(...phaseRows);
    currentPhase = -1;
    el('gl-decisions').replaceChildren(...def.decisions.map(decision => {
      const button = node('button', 'btn btn--sm', decision.label);
      button.type = 'button';
      button.addEventListener('click', () => {
        simulation.trigger(decision.id);
        renderDrawer(true);
      });
      return button;
    }));
  }

  function refreshLanguage() {
    if (!drawer) return;
    drawer.querySelectorAll('[data-gl-label]').forEach(item => item.setAttribute('aria-label', t(item.dataset.glLabel)));
    cards.forEach((entry, card) => {
      entry.translate();
      if (visible.has(card)) drawCard(card);
    });
    if (simulation) {
      fillDrawer();
      setPaused(paused);
    }
  }

  function open(def, source) {
    if (!active) return;
    if (!simulation) origin = source;
    current = def;
    simulation = lab.create(def.id);
    fillDrawer();
    drawer.inert = false;
    drawer.classList.add('is-open');
    drawer.setAttribute('aria-hidden', 'false');
    el('glscrim').hidden = false;
    document.body.classList.add('no-scroll');
    drawer.scrollTop = 0;
    drawer.focus({ preventScroll: true });
    setPaused(motion.matches);
  }

  function close() {
    if (!simulation) return;
    simulation = null;
    drawer.classList.remove('is-open');
    drawer.setAttribute('aria-hidden', 'true');
    drawer.inert = true;
    el('glscrim').hidden = true;
    document.body.classList.remove('no-scroll');
    preview.classList.remove('is-fullscreen');
    if (document.fullscreenElement === preview) document.exitFullscreen().catch(() => {});
    if (origin) origin.focus({ preventScroll: true });
    origin = null;
    schedule();
  }

  function navigate(direction) {
    const index = lab.loops.indexOf(current);
    open(lab.loops[(index + direction + lab.loops.length) % lab.loops.length]);
  }

  function keydown(ev) {
    if (!simulation || ev.defaultPrevented) return;
    if (ev.key === 'Escape') {
      ev.preventDefault();
      if (preview.classList.contains('is-fullscreen')) preview.classList.remove('is-fullscreen');
      else if (document.fullscreenElement !== preview) close();
    } else if (ev.key === 'Tab' && document.fullscreenElement !== preview) {
      const items = [...drawer.querySelectorAll('button, summary')].filter(item => item.getClientRects().length);
      const focus = document.activeElement;
      if (ev.shiftKey ? focus === items[0] || !items.includes(focus) : focus === items.at(-1)) {
        ev.preventDefault();
        (ev.shiftKey ? items.at(-1) : items[0]).focus();
      }
    } else if (ev.key === 'ArrowLeft' || ev.key === 'ArrowRight') {
      ev.preventDefault();
      navigate(ev.key === 'ArrowLeft' ? -1 : 1);
    }
  }

  async function toggleFullscreen() {
    if (document.fullscreenElement === preview) await document.exitFullscreen();
    else if (preview.classList.contains('is-fullscreen')) preview.classList.remove('is-fullscreen');
    else if (preview.requestFullscreen) {
      try { await preview.requestFullscreen(); }
      catch { if (simulation) preview.classList.add('is-fullscreen'); }
    } else preview.classList.add('is-fullscreen');
  }

  async function copy(text) {
    const feedback = el('gl-feedback');
    try {
      await navigator.clipboard.writeText(text);
      feedback.textContent = t('copied');
    } catch {
      feedback.textContent = t('clipboard');
    }
  }

  function download() {
    const url = URL.createObjectURL(new Blob([json()], { type: 'application/json' }));
    const link = node('a');
    link.href = url;
    link.download = current.id + '.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 500);
  }

  function mount() {
    const grid = el('gameloop-grid');
    drawer = el('gldrawer');
    canvas = el('gl-canvas');
    ctx = canvas.getContext('2d');
    exampleCtx = el('gl-minigame').getContext('2d');
    preview = canvas.parentElement;
    grid.replaceChildren(...lab.loops.map(buildCard));
    if ('IntersectionObserver' in window) {
      const observer = new IntersectionObserver(entries => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            visible.add(entry.target);
            drawCard(entry.target);
          } else visible.delete(entry.target);
        }
        schedule();
      });
      cards.forEach((_, card) => observer.observe(card));
    } else {
      cards.forEach((_, card) => { visible.add(card); drawCard(card); });
    }
    motion.addEventListener('change', () => {
      if (simulation && motion.matches) setPaused(true);
      else schedule();
    });
    el('glscrim').addEventListener('click', close);
    el('gl-close').addEventListener('click', close);
    el('gl-prev').addEventListener('click', () => navigate(-1));
    el('gl-next').addEventListener('click', () => navigate(1));
    el('gl-pause').addEventListener('click', () => setPaused(!paused));
    el('gl-step').addEventListener('click', () => { simulation.step(); setPaused(true); });
    el('gl-reset').addEventListener('click', () => { simulation.reset(); renderDrawer(true); });
    el('gl-full').addEventListener('click', toggleFullscreen);
    el('gl-json-panel').addEventListener('toggle', showJSON);
    el('gl-copy-json').addEventListener('click', () => copy(json()));
    el('gl-copy-code').addEventListener('click', () => copy(simulation.snippet()));
    el('gl-download').addEventListener('click', download);
    window.addEventListener('keydown', keydown);
  }

  window.GameloopLabUI = {
    count: () => lab.loops.length,
    refreshLanguage,
    setActive(value) {
      active = value;
      if (!active) close();
      schedule();
    }
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount);
  else mount();
})();
