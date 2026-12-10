/* ASSET BOOK · UX screens
   DOM/CSS game-interface mockups: title screens, inventory, loot grid and RPG combat. */
(function (global) {
  'use strict';

  var THEMES = [
    { id: 'retro', label: 'FF retro' },
    { id: 'persona', label: 'Persona-like' },
    { id: 'cyber', label: 'Cyberpunk' },
    { id: 'cozy', label: 'Cozy fantasy' },
    { id: 'minimal', label: 'Modern minimal' }
  ];

  var TITLES = [
    {
      cls: 'jrpg',
      badge: '16-bit JRPG',
      title: 'Aether Chronicles',
      subtitle: 'A crystal fantasy adventure',
      layout: 'Centre logo · vertical command menu',
      menu: ['New Game', 'Continue', 'Options']
    },
    {
      cls: 'souls',
      badge: 'Cinematic dark fantasy',
      title: 'Ashen Oath',
      subtitle: 'The fire fades. The oath remains.',
      layout: 'Huge negative space · low-end press start',
      menu: ['Press any key']
    },
    {
      cls: 'persona',
      badge: 'Bold graphic novel',
      title: 'Neon Rebellion',
      subtitle: 'Steal the night back',
      layout: 'Diagonal collage · oversized type',
      menu: ['Start', 'Load', 'Settings']
    },
    {
      cls: 'scifi',
      badge: 'Holographic sci-fi',
      title: 'Starfall Odyssey',
      subtitle: 'Mission protocol 7.42',
      layout: 'Left terminal UI · planet scan',
      menu: ['Launch', 'Crew', 'Database']
    },
    {
      cls: 'pixel',
      badge: 'Cozy pixel adventure',
      title: 'Pixel Vale',
      subtitle: 'Grow something impossible',
      layout: 'Readable logo · bottom wooden menu',
      menu: ['Play', 'Farm', 'Codex']
    },
    {
      cls: 'ink',
      badge: 'Hand-painted tactics',
      title: 'Inkbound Tactics',
      subtitle: 'Every battle is a brush stroke',
      layout: 'Asymmetric ink splash · paper card menu',
      menu: ['Campaign', 'Skirmish', 'Atelier']
    }
  ];

  var ITEMS = {
    'iron-sword': { name: 'Iron Sword', icon: 'SW', type: 'Weapon', rarity: 'common', stat: '+12 ATK', desc: 'Reliable, balanced and easy to repair.', qty: 1 },
    'oak-shield': { name: 'Oak Shield', icon: 'SH', type: 'Shield', rarity: 'common', stat: '+8 DEF', desc: 'A sturdy shield cut from ancient oak.', qty: 1 },
    'ember-blade': { name: 'Ember Blade', icon: 'EB', type: 'Weapon', rarity: 'rare', stat: '+18 ATK · burn', desc: 'A warm blade that glows near danger.', qty: 1 },
    'moon-helm': { name: 'Moon Helm', icon: 'MH', type: 'Helm', rarity: 'magic', stat: '+6 DEF · +4 MP', desc: 'Silvered steel marked with a crescent.', qty: 1 },
    'potion': { name: 'Potion', icon: 'PO', type: 'Consumable', rarity: 'common', stat: 'Restores 50 HP', desc: 'A red tonic with a bright herbal bite.', qty: 12 },
    'elixir': { name: 'Elixir', icon: 'EL', type: 'Consumable', rarity: 'legendary', stat: 'Full HP + MP', desc: 'A tiny bottle containing impossible light.', qty: 2 },
    'hunter-bow': { name: 'Hunter Bow', icon: 'BO', type: 'Weapon', rarity: 'magic', stat: '+11 ATK · ranged', desc: 'Yew, leather and a whispering string.', qty: 1 },
    'traveler-boots': { name: 'Traveler Boots', icon: 'BT', type: 'Boots', rarity: 'common', stat: '+3 DEF · +5 SPD', desc: 'Soft boots made for very long roads.', qty: 1 },
    'ruby-ring': { name: 'Ruby Ring', icon: 'RI', type: 'Accessory', rarity: 'rare', stat: '+10% fire resist', desc: 'The stone pulses like a small heart.', qty: 1 },
    'wizard-robe': { name: 'Wizard Robe', icon: 'RO', type: 'Armor', rarity: 'magic', stat: '+7 DEF · +12 MP', desc: 'Deep blue cloth embroidered with stars.', qty: 1 }
  };

  var GRID_ITEMS = [
    { id: 'ember-blade', x: 1, y: 1, w: 2, h: 3 },
    { id: 'oak-shield', x: 4, y: 1, w: 2, h: 2 },
    { id: 'moon-helm', x: 7, y: 1, w: 2, h: 2 },
    { id: 'potion', x: 9, y: 1, w: 1, h: 1 },
    { id: 'potion', x: 10, y: 1, w: 1, h: 1 },
    { id: 'hunter-bow', x: 4, y: 4, w: 2, h: 2 },
    { id: 'elixir', x: 9, y: 3, w: 1, h: 2 },
    { id: 'wizard-robe', x: 1, y: 4, w: 2, h: 2 },
    { id: 'ruby-ring', x: 7, y: 4, w: 1, h: 1 },
    { id: 'traveler-boots', x: 7, y: 5, w: 2, h: 1 }
  ];

  function esc(str) {
    return String(str).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function stylePicker(panel, active) {
    return '<div class="ux-style-picker" role="group" aria-label="Graphic style">' + THEMES.map(function (theme) {
      return '<button type="button" class="ux-style-btn' + (theme.id === active ? ' is-active' : '') + '" data-ux-panel-target="' + panel + '" data-ux-style="' + theme.id + '">' + esc(theme.label) + '</button>';
    }).join('') + '</div>';
  }

  function titleCard(item) {
    return '<article class="ux-title-card ux-title--' + item.cls + '">' +
      '<div class="ux-title-screen">' +
        '<div class="ux-title-art" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div>' +
        '<div class="ux-title-copy">' +
          '<span class="ux-title-badge">' + esc(item.badge) + '</span>' +
          '<h3>' + esc(item.title) + '</h3>' +
          '<p>' + esc(item.subtitle) + '</p>' +
        '</div>' +
        '<nav class="ux-title-menu" aria-label="Title menu">' + item.menu.map(function (entry, i) {
          return '<span class="' + (i === 0 ? 'is-selected' : '') + '">' + esc(entry) + '</span>';
        }).join('') + '</nav>' +
      '</div>' +
      '<div class="ux-card-caption"><strong>' + esc(item.title) + '</strong><span>' + esc(item.layout) + '</span></div>' +
    '</article>';
  }

  function itemButton(id, extra) {
    var item = ITEMS[id];
    return '<button type="button" class="ux-item ux-item--' + item.rarity + '" data-item="' + id + '" ' + (extra || '') + '>' +
      '<span class="ux-item__icon">' + esc(item.icon) + '</span>' +
      (item.qty > 1 ? '<b>' + item.qty + '</b>' : '') +
    '</button>';
  }

  function itemDetail(id) {
    var item = ITEMS[id];
    return '<div class="ux-detail__icon ux-item--' + item.rarity + '">' + esc(item.icon) + '</div>' +
      '<div><span class="mono dim">' + esc(item.type) + ' · ' + esc(item.rarity) + '</span>' +
      '<h4>' + esc(item.name) + '</h4>' +
      '<strong>' + esc(item.stat) + '</strong>' +
      '<p>' + esc(item.desc) + '</p></div>';
  }

  function equipmentSlot(label, itemId, cls) {
    return '<div class="ux-equip-slot ' + cls + '"><span>' + esc(label) + '</span>' + (itemId ? itemButton(itemId) : '<em>—</em>') + '</div>';
  }

  function inventoryPanel() {
    var inventoryIds = ['iron-sword', 'oak-shield', 'ember-blade', 'moon-helm', 'potion', 'elixir', 'hunter-bow', 'traveler-boots', 'ruby-ring', 'wizard-robe'];
    return '<section class="ux-panel ux-theme-retro" data-ux-panel="inventory">' +
      '<div class="ux-panel__head">' +
        '<div><span class="mono dim">Inventory · classic RPG</span><h3>Inventory + equipped character</h3><p>A readable grid inventory beside a simple paper doll, ready to be re-skinned.</p></div>' +
        stylePicker('inventory', 'retro') +
      '</div>' +
      '<div class="ux-screen ux-screen--inventory">' +
        '<div class="ux-window ux-window--equipment">' +
          '<div class="ux-window__title"><span>Equipment</span><b>LV 12</b></div>' +
          '<div class="ux-equipment-layout">' +
            equipmentSlot('Weapon', 'iron-sword', 'ux-equip-slot--weapon') +
            equipmentSlot('Shield', 'oak-shield', 'ux-equip-slot--shield') +
            equipmentSlot('Helm', 'moon-helm', 'ux-equip-slot--helm') +
            equipmentSlot('Armor', 'wizard-robe', 'ux-equip-slot--armor') +
            equipmentSlot('Boots', 'traveler-boots', 'ux-equip-slot--boots') +
            equipmentSlot('Ring', 'ruby-ring', 'ux-equip-slot--ring') +
            '<div class="ux-doll" aria-label="Basic equipped character">' +
              '<i class="ux-doll__head"></i><i class="ux-doll__body"></i><i class="ux-doll__arm ux-doll__arm--l"></i><i class="ux-doll__arm ux-doll__arm--r"></i><i class="ux-doll__leg ux-doll__leg--l"></i><i class="ux-doll__leg ux-doll__leg--r"></i>' +
            '</div>' +
          '</div>' +
          '<div class="ux-character-stats"><span>HP <b>184/210</b></span><span>MP <b>66/80</b></span><span>ATK <b>42</b></span><span>DEF <b>31</b></span></div>' +
        '</div>' +
        '<div class="ux-window ux-window--bag">' +
          '<div class="ux-window__title"><span>Items</span><b>10/20</b></div>' +
          '<div class="ux-inventory-grid">' + inventoryIds.map(function (id) { return itemButton(id); }).join('') + '</div>' +
          '<div class="ux-item-detail" data-detail>' + itemDetail('iron-sword') + '</div>' +
        '</div>' +
      '</div>' +
    '</section>';
  }

  function diabloPanel() {
    return '<section class="ux-panel ux-theme-persona" data-ux-panel="diablo">' +
      '<div class="ux-panel__head">' +
        '<div><span class="mono dim">Inventory · loot grid</span><h3>Diablo-like spatial inventory</h3><p>Items occupy meaningful rectangles, with rarity colors, compact density and equipment on the side.</p></div>' +
        stylePicker('diablo', 'persona') +
      '</div>' +
      '<div class="ux-screen ux-screen--diablo">' +
        '<div class="ux-window ux-window--paperdoll">' +
          '<div class="ux-window__title"><span>Hero</span><b>Barbarian</b></div>' +
          '<div class="ux-diablo-slots">' +
            equipmentSlot('Weapon', 'ember-blade', 'ux-equip-slot--wide') +
            equipmentSlot('Head', 'moon-helm', 'ux-equip-slot--wide') +
            equipmentSlot('Body', 'wizard-robe', 'ux-equip-slot--wide') +
            equipmentSlot('Feet', 'traveler-boots', 'ux-equip-slot--wide') +
          '</div>' +
        '</div>' +
        '<div class="ux-window ux-window--loot">' +
          '<div class="ux-window__title"><span>Stash</span><b>10 × 5</b></div>' +
          '<div class="ux-diablo-grid">' + GRID_ITEMS.map(function (entry) {
            return itemButton(entry.id, 'style="grid-column:' + entry.x + ' / span ' + entry.w + ';grid-row:' + entry.y + ' / span ' + entry.h + ';"');
          }).join('') + '</div>' +
          '<div class="ux-item-detail ux-item-detail--compact" data-detail>' + itemDetail('ember-blade') + '</div>' +
        '</div>' +
      '</div>' +
    '</section>';
  }

  function combatant(name, hp, mp, cls) {
    return '<div class="ux-combatant ' + cls + '"><i></i><div><strong>' + esc(name) + '</strong><span class="ux-bar"><b style="width:' + hp + '%"></b></span><small>HP ' + hp + '% · MP ' + mp + '</small></div></div>';
  }

  function combatPanel() {
    return '<section class="ux-panel ux-theme-retro" data-ux-panel="combat">' +
      '<div class="ux-panel__head">' +
        '<div><span class="mono dim">Battle · turn-based RPG</span><h3>Retro RPG combat screen</h3><p>A side-view battle composition with party status, command menu and dramatically different UI skins.</p></div>' +
        stylePicker('combat', 'retro') +
      '</div>' +
      '<div class="ux-screen ux-screen--combat">' +
        '<div class="ux-battlefield">' +
          '<div class="ux-battle-bg" aria-hidden="true"></div>' +
          '<div class="ux-enemy ux-enemy--dragon"><i></i><b>Obsidian Drake</b><span class="ux-enemy-hp"><i style="width:72%"></i></span></div>' +
          '<div class="ux-party-line">' +
            combatant('Mira', 82, '41 MP', 'ux-combatant--mage') +
            combatant('Bram', 67, '18 MP', 'ux-combatant--knight') +
            combatant('Lio', 91, '27 MP', 'ux-combatant--rogue') +
          '</div>' +
        '</div>' +
        '<div class="ux-battle-ui">' +
          '<div class="ux-command-menu"><span class="mono dim">Command</span><button class="is-selected">Attack</button><button>Magic</button><button>Items</button><button>Defend</button></div>' +
          '<div class="ux-turn-order"><span class="mono dim">Turn order</span><b>Mira</b><b>Drake</b><b>Lio</b><b>Bram</b></div>' +
        '</div>' +
      '</div>' +
    '</section>';
  }

  function render(root) {
    root.innerHTML =
      '<section class="ux-section">' +
        '<div class="theme-head"><h3><i class="theme-head__dot" style="--c:#ff6f9f"></i>Title screens <span class="theme-head__count">6</span></h3><p>Six layout directions inspired by iconic game graphic charters — no copyrighted assets, only reusable composition language.</p></div>' +
        '<div class="ux-title-grid">' + TITLES.map(titleCard).join('') + '</div>' +
      '</section>' +
      '<section class="ux-section">' +
        '<div class="theme-head"><h3><i class="theme-head__dot" style="--c:#e7c37d"></i>Inventory systems <span class="theme-head__count">2 × 5 styles</span></h3><p>Classic equipment inventory plus a denser Diablo-like spatial loot grid. Use the style buttons to re-skin each screen.</p></div>' +
        inventoryPanel() + diabloPanel() +
      '</section>' +
      '<section class="ux-section">' +
        '<div class="theme-head"><h3><i class="theme-head__dot" style="--c:#ff4b55"></i>RPG combat <span class="theme-head__count">5 styles</span></h3><p>A turn-based battle screen that can swing from blue-window 16-bit JRPG to high-contrast graphic-novel UI.</p></div>' +
        combatPanel() +
      '</section>';
  }

  function setTheme(panel, theme) {
    panel.classList.remove.apply(panel.classList, THEMES.map(function (entry) { return 'ux-theme-' + entry.id; }));
    panel.classList.add('ux-theme-' + theme);
    panel.querySelectorAll('[data-ux-style]').forEach(function (btn) {
      btn.classList.toggle('is-active', btn.dataset.uxStyle === theme);
    });
  }

  function selectItem(btn) {
    var panel = btn.closest('.ux-panel');
    if (!panel) return;
    var id = btn.dataset.item;
    panel.querySelectorAll('.ux-item').forEach(function (item) { item.classList.toggle('is-selected', item === btn); });
    var detail = panel.querySelector('[data-detail]');
    if (detail && ITEMS[id]) detail.innerHTML = itemDetail(id);
  }

  function init() {
    var root = document.getElementById('ux-grid');
    if (!root) return;
    render(root);
    root.addEventListener('click', function (ev) {
      var styleBtn = ev.target.closest('[data-ux-style]');
      if (styleBtn) {
        var panel = styleBtn.closest('.ux-panel');
        if (panel) setTheme(panel, styleBtn.dataset.uxStyle);
        return;
      }
      var item = ev.target.closest('.ux-item');
      if (item) selectItem(item);
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  global.UXLab = {
    count: function () { return TITLES.length + THEMES.length * 3; },
    setActive: function () {}
  };
})(window);
