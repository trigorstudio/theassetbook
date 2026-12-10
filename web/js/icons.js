/* ASSET BOOK · Icons tab */
(function () {
  'use strict';

  var CATS = [
    { key: 'attack', label: 'Attack', color: '#e0715c' },
    { key: 'elemental', label: 'Elemental', color: '#e8a54b' },
    { key: 'support', label: 'Support', color: '#7fc98a' },
    { key: 'item', label: 'Items', color: '#d5b66f' }
  ];

  var el = function (id) { return document.getElementById(id); };
  var manifest = null;
  var mounted = false;
  var drawer = null;
  var current = null;

  function base() {
    return location.pathname.indexOf('/web/') >= 0 ? '../' : '';
  }

  function color(cat) {
    for (var i = 0; i < CATS.length; i++) if (CATS[i].key === cat) return CATS[i].color;
    return '#9aa3b2';
  }

  function card(icon) {
    var art = document.createElement('article');
    art.className = 'card icon-card';
    art.tabIndex = 0;
    art.setAttribute('role', 'button');
    art.setAttribute('aria-label', 'Open ' + icon.name);
    art.innerHTML =
      '<div class="icon-card__art"><img src="' + base() + icon.file + '" alt="' + icon.name + '" loading="lazy"></div>' +
      '<div class="card__body"><div class="card__text">' +
      '<h3 class="card__name">' + icon.name + '</h3>' +
      '<p class="card__id">' + icon.id + '</p>' +
      '<p class="card__tags">' + icon.tags.map(function (t) { return '<span>' + t + '</span>'; }).join('') + '</p>' +
      '</div></div>';
    art.addEventListener('click', function () { open(icon); });
    art.addEventListener('keydown', function (ev) {
      if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); open(icon); }
    });
    return art;
  }

  function build() {
    var grid = el('icons-grid');
    if (!grid) return;
    manifest = (window.ICON_MANIFEST && window.ICON_MANIFEST.icons) || [];
    grid.innerHTML = '';

    CATS.forEach(function (cat) {
      var list = manifest.filter(function (i) { return i.category === cat.key; });
      if (!list.length) return;
      var head = document.createElement('div');
      head.className = 'theme-head';
      head.innerHTML = '<span class="theme-head__dot" style="--c:' + cat.color + '"></span>' +
        '<h3>' + cat.label + '</h3><span class="theme-head__count">' + list.length + '</span>';
      grid.appendChild(head);

      var row = document.createElement('div');
      row.className = 'icons-row';
      list.forEach(function (icon) { row.appendChild(card(icon)); });
      grid.appendChild(row);
    });

    // anything with an unknown category
    var rest = manifest.filter(function (i) {
      return !CATS.some(function (c) { return c.key === i.category; });
    });
    if (rest.length) {
      var row2 = document.createElement('div');
      row2.className = 'icons-row';
      rest.forEach(function (icon) { row2.appendChild(card(icon)); });
      grid.appendChild(row2);
    }

    var count = el('icons-count');
    if (count) count.textContent = manifest.length + ' icons · 512×512 PNG · Muse Image';
    var rail = el('nav-icons-count');
    if (rail) rail.textContent = String(manifest.length);
  }

  function open(icon) {
    if (!drawer) return;
    current = icon;
    el('i-name').textContent = icon.name;
    el('i-id').textContent = icon.id;
    el('i-desc').textContent = icon.description || '';
    el('i-tags').innerHTML = icon.tags.map(function (t) { return '<span>' + t + '</span>'; }).join('');
    var img = el('i-img');
    img.src = base() + icon.file;
    img.alt = icon.name;
    var dl = el('i-dl');
    dl.href = base() + icon.file;
    dl.setAttribute('download', icon.id + '.png');
    var op = el('i-open');
    op.href = base() + icon.file;
    el('i-cat').textContent = (icon.category || 'misc').toUpperCase();
    el('i-cat').style.color = color(icon.category);
    drawer.classList.add('is-open');
    drawer.setAttribute('aria-hidden', 'false');
    el('iscrim').hidden = false;
    document.body.classList.add('no-scroll');
  }

  function step(dir) {
    if (!current || !manifest.length) return;
    var idx = -1;
    for (var i = 0; i < manifest.length; i++) if (manifest[i].id === current.id) idx = i;
    if (idx < 0) return;
    open(manifest[(idx + dir + manifest.length) % manifest.length]);
  }

  function close() {
    if (!drawer) return;
    drawer.classList.remove('is-open');
    drawer.setAttribute('aria-hidden', 'true');
    el('iscrim').hidden = true;
    document.body.classList.remove('no-scroll');
  }

  function wire() {
    drawer = el('idrawer');
    if (!drawer) return;
    el('i-close').addEventListener('click', close);
    el('i-prev').addEventListener('click', function () { step(-1); });
    el('i-next').addEventListener('click', function () { step(1); });
    document.addEventListener('keydown', function (e) {
      if (!drawer.classList.contains('is-open')) return;
      if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
      if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
    });
    el('iscrim').addEventListener('click', close);
    document.addEventListener('keydown', function (ev) {
      if (!drawer.classList.contains('is-open')) return;
      if (ev.key === 'Escape') close();
    });
  }

  function mount() {
    if (mounted) return;
    mounted = true;
    build();
    wire();
  }

  function setActive(on) {
    if (on) mount();
  }

  window.IconsLab = {
    mount: mount,
    setActive: setActive,
    count: function () { return (window.ICON_MANIFEST && ICON_MANIFEST.icons) ? ICON_MANIFEST.icons.length : 0; }
  };
})();
