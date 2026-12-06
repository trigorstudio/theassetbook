/* ASSET BOOK · External resources tab */
(function () {
  'use strict';

  var GROUPS = [
    {
      key: 'icons', label: 'Icons & sprites', color: '#e7c37d',
      blurb: 'Icon sets, pixel packs and sprite sheets for RPGs.',
      items: [
        { name: 'Game-icons.net', url: 'https://game-icons.net/', mark: 'GI',
          desc: '4,180+ free SVG game icons by Lorc, Delapouite and friends — recolor them in the browser.',
          tags: ['CC BY 3.0', 'SVG'] },
        { name: 'Kenney', url: 'https://kenney.nl/assets', mark: 'K',
          desc: 'Huge CC0 packs: UI, platformer, RPG sprites, 3D kits, fonts and audio.',
          tags: ['CC0', '2D + 3D'] },
        { name: 'OpenGameArt', url: 'https://opengameart.org/', mark: 'OGA',
          desc: 'Community library of sprites, tilesets, music and sound effects, mostly CC licensed.',
          tags: ['mixed CC', 'community'] },
        { name: 'itch.io · free assets', url: 'https://itch.io/game-assets/free', mark: 'itch',
          desc: 'Thousands of free indie asset packs, filters by tag, engine and style.',
          tags: ['mixed', 'indie'] },
        { name: 'Lospec', url: 'https://lospec.com/palette-list', mark: 'LP',
          desc: 'Curated pixel-art palettes and tutorials — perfect for retro sprites.',
          tags: ['palettes', 'pixel art'] }
      ]
    },
    {
      key: 'three-d', label: '3D & textures', color: '#8fd6ff',
      blurb: 'Models, PBR materials and HDRIs for the 3D side of the book.',
      items: [
        { name: 'Poly Haven', url: 'https://polyhaven.com/', mark: 'PH',
          desc: 'CC0 HDRIs, photoscanned PBR textures and hyperreal models — no signup.',
          tags: ['CC0', 'HDRI · PBR'] },
        { name: 'ambientCG', url: 'https://ambientcg.com/', mark: 'aCG',
          desc: 'Huge CC0 library of seamless PBR materials, decals and 3D assets.',
          tags: ['CC0', 'PBR'] },
        { name: 'Poly Pizza', url: 'https://poly.pizza/', mark: 'PZ',
          desc: 'Searchable low-poly models from Google Poly and independent creators.',
          tags: ['CC0 / CC-BY', 'low poly'] },
        { name: 'Quaternius', url: 'https://quaternius.com/', mark: 'Q',
          desc: 'Free low-poly characters, creatures, nature and modular kits.',
          tags: ['CC0', 'low poly'] },
        { name: 'KayKit', url: 'https://kaylousberg.com/', mark: 'KK',
          desc: 'Charming CC0 low-poly packs: dungeons, forests, city builders.',
          tags: ['CC0', 'modular'] },
        { name: 'Fab', url: 'https://www.fab.com/', mark: 'FAB',
          desc: 'Epic marketplace — free Megascans, limited-time free packs and paid bundles.',
          tags: ['free + paid', 'marketplace'] },
        { name: 'Sketchfab', url: 'https://sketchfab.com/3d-models?features=downloadable&sort_by=-likeCount', mark: 'SF',
          desc: 'Downloadable community 3D models, filterable by license and format.',
          tags: ['mixed', 'glTF'] }
      ]
    },
    {
      key: 'audio', label: 'Audio', color: '#9dd6a8',
      blurb: 'SFX, ambience and music beds.',
      items: [
        { name: 'Freesound', url: 'https://freesound.org/', mark: 'FS',
          desc: 'Massive CC sound-effect database with advanced search and previews.',
          tags: ['CC0 / CC-BY', 'SFX'] },
        { name: 'Sonniss · GDC packs', url: 'https://sonniss.com/gameaudiogdc', mark: 'S',
          desc: 'Multi-GB royalty-free sound bundles released every GDC.',
          tags: ['royalty-free', 'bundle'] },
        { name: 'Pixabay Audio', url: 'https://pixabay.com/sound-effects/', mark: 'PB',
          desc: 'Quick free SFX and music loops under the Pixabay license.',
          tags: ['free', 'music'] }
      ]
    },
    {
      key: 'tools', label: 'Tools & references', color: '#c9a7ff',
      blurb: 'Editors, shader references and pipeline helpers.',
      items: [
        { name: 'The Book of Shaders', url: 'https://thebookofshaders.com/', mark: 'BoS',
          desc: 'Gentle, interactive introduction to fragment shaders and noise.',
          tags: ['learning', 'GLSL'] },
        { name: 'Shadertoy', url: 'https://www.shadertoy.com/', mark: 'ST',
          desc: 'Thousands of live fragment-shader experiments to study and port.',
          tags: ['inspiration', 'GLSL'] },
        { name: 'Tiled', url: 'https://www.mapeditor.org/', mark: 'T',
          desc: 'Free tilemap editor with JSON export, ideal for the voxel/sprite work here.',
          tags: ['editor', 'tilemaps'] },
        { name: 'LDtk', url: 'https://ldtk.io/', mark: 'LD',
          desc: 'Modern 2D level designer with auto-layers and entity definitions.',
          tags: ['editor', '2D'] },
        { name: 'LibreSprite', url: 'https://libresprite.github.io/', mark: 'LS',
          desc: 'Free fork of Aseprite for pixel-art sprites and animations.',
          tags: ['editor', 'pixel art'] },
        { name: 'Material Maker', url: 'https://www.materialmaker.org/', mark: 'MM',
          desc: 'Node-based procedural PBR material authoring, free and open source.',
          tags: ['PBR', 'procedural'] }
      ]
    }
  ];

  var el = function (id) { return document.getElementById(id); };
  var mounted = false;

  function count() {
    return GROUPS.reduce(function (n, g) { return n + g.items.length; }, 0);
  }

  function card(item, color) {
    var a = document.createElement('a');
    a.className = 'ext-card';
    a.href = item.url;
    a.target = '_blank';
    a.rel = 'noopener';
    a.innerHTML =
      '<span class="ext-card__mark" style="--c:' + color + '">' + item.mark + '</span>' +
      '<span class="ext-card__body">' +
        '<span class="ext-card__name">' + item.name + ' <i aria-hidden="true">↗</i></span>' +
        '<span class="ext-card__desc">' + item.desc + '</span>' +
        '<span class="ext-card__tags">' + item.tags.map(function (t) { return '<span>' + t + '</span>'; }).join('') + '</span>' +
      '</span>';
    return a;
  }

  function build() {
    var grid = el('external-grid');
    if (!grid) return;
    grid.innerHTML = '';
    GROUPS.forEach(function (g) {
      var head = document.createElement('div');
      head.className = 'theme-head';
      head.innerHTML = '<span class="theme-head__dot" style="--c:' + g.color + '"></span>' +
        '<h3>' + g.label + '</h3><span class="theme-head__count">' + g.items.length + '</span>' +
        '<p>' + g.blurb + '</p>';
      grid.appendChild(head);

      var row = document.createElement('div');
      row.className = 'ext-grid';
      g.items.forEach(function (item) { row.appendChild(card(item, g.color)); });
      grid.appendChild(row);
    });

    var countEl = el('external-count');
    if (countEl) countEl.textContent = count() + ' curated sites · free & open assets';
    var rail = el('nav-external-count');
    if (rail) rail.textContent = String(count());
  }

  function mount() {
    if (mounted) return;
    mounted = true;
    build();
  }

  function setActive(on) { if (on) mount(); }

  window.ExternalLab = { mount: mount, setActive: setActive, count: count };
})();
