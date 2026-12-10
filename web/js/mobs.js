/* ASSET BOOK · Mobs tab */
(function () {
  'use strict';
  var el = function (id) { return document.getElementById(id); };
  var mounted = false;
  var drawer = null;
  var data = [];
  var current = null;

  function base() {
    return location.pathname.indexOf('/web/') >= 0 ? '../' : '';
  }

  function card(m) {
    var c = document.createElement('article');
    c.className = 'card mob-card' + (m.kind === 'boss' ? ' is-boss' : '');
    c.tabIndex = 0;
    c.setAttribute('role', 'button');
    c.setAttribute('aria-label', 'Open ' + m.name);
    c.innerHTML =
      '<div class="mob-card__art"><img src="' + base() + m.file + '" alt="' + m.name + '" loading="lazy"></div>' +
      '<div class="card__body"><div class="card__text">' +
      '<h3 class="card__name">' + m.name + '</h3>' +
      '<p class="card__id">' + m.id + '</p>' +
      '<p class="card__tags">' + m.tags.map(function (t) { return '<span>' + t + '</span>'; }).join('') + '</p>' +
      '</div></div>';
    c.addEventListener('click', function () { open(m); });
    c.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(m); }
    });
    return c;
  }

  function build() {
    data = (window.MOB_MANIFEST && window.MOB_MANIFEST.mobs) || [];
    var grid = el('mobs-grid');
    if (!grid) return;
    grid.innerHTML = '';
    var groups = [
      { key: 'mob', label: 'Mobs', color: '#e0715c' },
      { key: 'boss', label: 'Bosses', color: '#e7c37d' }
    ];
    groups.forEach(function (g) {
      var list = data.filter(function (m) { return m.kind === g.key; });
      if (!list.length) return;
      var head = document.createElement('div');
      head.className = 'theme-head';
      head.innerHTML = '<span class="theme-head__dot" style="--c:' + g.color + '"></span>' +
        '<h3>' + g.label + '</h3><span class="theme-head__count">' + list.length + '</span>';
      grid.appendChild(head);
      var row = document.createElement('div');
      row.className = 'mobs-row';
      list.forEach(function (m) { row.appendChild(card(m)); });
      grid.appendChild(row);
    });
    var count = el('mobs-count');
    if (count) count.textContent = data.length + ' mobs · transparent PNG';
    var rail = el('nav-mobs-count');
    if (rail) rail.textContent = String(data.length);
  }

  function open(m) {
    if (!drawer) return;
    current = m;
    el('m-name').textContent = m.name;
    el('m-id').textContent = m.id;
    el('m-tags').innerHTML = m.tags.map(function (t) { return '<span>' + t + '</span>'; }).join('');
    el('m-desc').textContent = m.description || '';
    var preview = el('m-img').parentNode;
    preview.className = 'mob-preview' + (m.kind === 'boss' ? ' is-boss' : '');
    preview.style.backgroundImage = "linear-gradient(rgba(8,12,18,0.08), rgba(8,12,18,0.30)), url('" + base() + "assets/mobs/plains-bg.png')";
    preview.style.backgroundSize = 'cover';
    preview.style.backgroundPosition = 'center 40%';
    el('m-img').src = base() + m.file;
    el('m-img').alt = m.name;
    var dl = el('m-dl');
    dl.href = base() + m.file;
    dl.setAttribute('download', m.id + '.png');
    drawer.classList.add('is-open');
    drawer.setAttribute('aria-hidden', 'false');
    el('mscrim').hidden = false;
    document.body.classList.add('no-scroll');
  }

  function step(dir) {
    if (!current || !data.length) return;
    var idx = -1;
    for (var i = 0; i < data.length; i++) if (data[i].id === current.id) idx = i;
    if (idx < 0) return;
    open(data[(idx + dir + data.length) % data.length]);
  }

  function close() {
    if (!drawer) return;
    drawer.classList.remove('is-open');
    drawer.setAttribute('aria-hidden', 'true');
    el('mscrim').hidden = true;
    document.body.classList.remove('no-scroll');
  }

  function mount() {
    if (mounted) return;
    mounted = true;
    build();
    drawer = el('mdrawer');
    if (!drawer) return;
    el('m-close').addEventListener('click', close);
    el('m-prev').addEventListener('click', function () { step(-1); });
    el('m-next').addEventListener('click', function () { step(1); });
    document.addEventListener('keydown', function (e) {
      if (!drawer.classList.contains('is-open')) return;
      if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
      if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
    });
    el('mscrim').addEventListener('click', close);
    document.addEventListener('keydown', function (e) {
      if (drawer.classList.contains('is-open') && e.key === 'Escape') close();
    });
  }

  window.MobsLab = {
    mount: mount,
    setActive: function (on) { if (on) mount(); },
    count: function () { return (window.MOB_MANIFEST && MOB_MANIFEST.mobs) ? MOB_MANIFEST.mobs.length : 0; }
  };
})();
