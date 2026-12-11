/* ASSET BOOK · FullGameLab
   Seeded full-game story quest generator projected onto WorldLab maps. */
(function (global) {
  'use strict';

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function rng(seed) {
    var t = seed >>> 0;
    return function () {
      t += 0x6D2B79F5;
      var r = Math.imul(t ^ (t >>> 15), 1 | t);
      r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
      return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
    };
  }
  function hash01(seed, x, y) {
    var h = (seed >>> 0) ^ Math.imul(x + 313, 374761393) ^ Math.imul(y + 719, 668265263);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }
  function pick(rand, arr) { return arr[Math.floor(rand() * arr.length) % arr.length]; }
  function shuffle(rand, arr) {
    var out = arr.slice();
    for (var i = out.length - 1; i > 0; i--) {
      var j = Math.floor(rand() * (i + 1));
      var t = out[i]; out[i] = out[j]; out[j] = t;
    }
    return out;
  }
  function fill(text, data) {
    return String(text).replace(/\{(\w+)\}/g, function (_, key) { return data[key] || key; });
  }

  var GENRES = [
    {
      id: 'fantasy', label: 'Fantasy', color: '#f2cf73',
      titles: ['The {relic} of {place}', 'The Last {creature}', 'Crowns of {place}', 'The Oath of the {relic}'],
      places: ['Aurelia', 'the Emerald Vale', 'Highmere', 'the Shattered Isles', 'Elderhollow'],
      allies: ['a wandering oracle', 'the exiled prince', 'a silver-tongued bard', 'the last runesmith'],
      villains: ['the Usurper King', 'a fallen archmage', 'the Ashen Court', 'a dragon cult'],
      creatures: ['moon unicorn', 'ancient griffin', 'emerald dragon', 'star stag'],
      relics: ['Sun Crystal', 'Crown of Roots', 'Phoenix Feather', 'Orb of Dawn'],
      threats: ['the broken celestial seal', 'a curse spreading through the rivers', 'the awakening of the old gods', 'a war between the royal houses'],
      openings: [
        { type: 'call', title: 'Answer the omen', objective: 'Leave home after witnessing {threat}.' },
        { type: 'meet', title: 'Meet {ally}', objective: 'Find {ally}, who knows the first safe road.' }
      ],
      middles: [
        { type: 'legendary-creature', title: 'Find the {creature}', objective: 'Track the {creature} and earn its trust.' },
        { type: 'activate-crystal', title: 'Activate the {relic}', objective: 'Restore the {relic} at an ancient shrine.' },
        { type: 'ally', title: 'Win over {ally}', objective: 'Complete a trial to convince {ally} to join the cause.' },
        { type: 'relic', title: 'Recover the {relic}', objective: 'Steal back the {relic} before {villain} can use it.' },
        { type: 'revelation', title: 'Read the old prophecy', objective: 'Decipher the prophecy hidden in {place}.' },
        { type: 'sacrifice', title: 'Protect the pilgrim road', objective: 'Escort refugees through dangerous wilds.' }
      ],
      finales: [
        { type: 'final', title: 'Break the siege of {place}', objective: 'Defeat {villain} and seal {threat}.' },
        { type: 'final', title: 'The coronation of dawn', objective: 'Use the {relic} to end the reign of {villain}.' }
      ],
      sides: [
        { type: 'fetch', title: 'Herbs for the healer', objective: 'Gather rare moon herbs for a village healer.' },
        { type: 'escort', title: 'The lost caravan', objective: 'Find the missing caravan and guide it home.' },
        { type: 'hunt', title: 'Wolves in the wheat', objective: 'Drive away the beasts attacking the farms.' },
        { type: 'mystery', title: 'The singing stones', objective: 'Investigate stones that sing at dusk.' },
        { type: 'delivery', title: 'A sealed letter', objective: 'Deliver a sealed letter without opening it.' }
      ]
    },
    {
      id: 'dark-fantasy', label: 'Dark Fantasy', color: '#b989ff',
      titles: ['Ashes over {place}', 'The {relic} Beneath', 'No Light in {place}', 'The Black Oath'],
      places: ['Mournvale', 'the Hollow City', 'Grimwater', 'the Bone Marches', 'Nightspire'],
      allies: ['a repentant inquisitor', 'the plague doctor', 'a disgraced knight', 'the blind bell-ringer'],
      villains: ['the Pale Regent', 'a cannibal saint', 'the Hollow Choir', 'the Wolf-King'],
      creatures: ['crowned basilisk', 'grave wyvern', 'black hydra', 'weeping revenant'],
      relics: ['Nail of the Martyr', 'Black Sun Lens', 'Heart of Echoes', 'Crown of Worms'],
      threats: ['the plague of hollow dreams', 'the dead refusing to stay buried', 'a moon that bleeds over the capital', 'the spreading corruption of the old forest'],
      openings: [
        { type: 'call', title: 'Survive the first night', objective: 'Escape the massacre and understand why the dead rose.' },
        { type: 'meet', title: 'Follow {ally}', objective: 'Trust {ally}, the only witness willing to speak.' }
      ],
      middles: [
        { type: 'hunt-creature', title: 'Hunt the {creature}', objective: 'Track and slay the {creature} before it reaches another village.' },
        { type: 'rescue', title: 'Free the imprisoned witness', objective: 'Rescue a prisoner who knows the true name of {villain}.' },
        { type: 'cleanse', title: 'Cleanse the cursed altar', objective: 'Break the altar feeding {threat}.' },
        { type: 'relic', title: 'Steal the {relic}', objective: 'Take the {relic} from the catacombs beneath {place}.' },
        { type: 'revelation', title: 'Confess the buried sin', objective: 'Expose the crime that created {villain}.' },
        { type: 'ally', title: 'Bargain with {ally}', objective: 'Pay a morally heavy price to gain the help of {ally}.' }
      ],
      finales: [
        { type: 'final', title: 'Kill the {villain}', objective: 'Enter {place} and end the rule of {villain}.' },
        { type: 'final', title: 'Let the dead rest', objective: 'Use the {relic} to sever {threat} at its source.' }
      ],
      sides: [
        { type: 'hunt', title: 'The thing in the well', objective: 'Investigate the village well and destroy what answers back.' },
        { type: 'rescue', title: 'The missing gravedigger', objective: 'Find the gravedigger before the next bell toll.' },
        { type: 'fetch', title: 'Wolfsbane before moonrise', objective: 'Gather wolfsbane for a frightened apothecary.' },
        { type: 'mystery', title: 'Three candles, no flame', objective: 'Learn why the chapel candles will not burn.' },
        { type: 'escort', title: 'The plague cart', objective: 'Escort a plague cart safely beyond the walls.' }
      ]
    },
    {
      id: 'sci-fi', label: 'Science Fiction', color: '#74d7ff',
      titles: ['Signal from {place}', 'The {relic} Protocol', 'Terraforming {place}', 'Echoes in Orbit'],
      places: ['Nereid Station', 'the Helios Belt', 'New Krakatoa', 'Eos Colony', 'the Kestrel Expanse'],
      allies: ['an outlawed AI cartographer', 'the station engineer', 'a retired xenoarchaeologist', 'the smuggler captain'],
      villains: ['the Helix Directorate', 'a rogue fleet admiral', 'the Ascended Machine', 'a corporate blacksite'],
      creatures: ['void leviathan', 'silicon swarm', 'crystalline alien', 'ancient machine-mind'],
      relics: ['Quantum Seed', 'Terraformer Core', 'Cypher Key', 'Stellar Compass'],
      threats: ['a failing planetary shield', 'an alien signal rewriting human memories', 'a runaway terraforming engine', 'a fleet-wide AI mutiny'],
      openings: [
        { type: 'call', title: 'Decode the impossible signal', objective: 'Trace a signal that predicts the player\'s arrival.' },
        { type: 'meet', title: 'Contact {ally}', objective: 'Meet {ally} before the authorities close the port.' }
      ],
      middles: [
        { type: 'hack', title: 'Hack the orbital relay', objective: 'Breach the relay network without alerting {villain}.' },
        { type: 'terraform', title: 'Restart the terraformer', objective: 'Stabilize the terraform engine before the atmosphere collapses.' },
        { type: 'first-contact', title: 'Contact the {creature}', objective: 'Communicate with the {creature} instead of destroying it.' },
        { type: 'relic', title: 'Recover the {relic}', objective: 'Extract the {relic} from a derelict megaship.' },
        { type: 'revelation', title: 'Expose the simulation layer', objective: 'Prove what {villain} hid inside the colony records.' },
        { type: 'ally', title: 'Recruit {ally}', objective: 'Complete a dangerous proof of trust for {ally}.' }
      ],
      finales: [
        { type: 'final', title: 'Shutdown at {place}', objective: 'Reach {place}, stop {villain}, and choose the colony\'s future.' },
        { type: 'final', title: 'Launch the {relic}', objective: 'Use the {relic} to end {threat} before the fleet arrives.' }
      ],
      sides: [
        { type: 'hack', title: 'A door that remembers', objective: 'Hack a door AI that refuses to forget its dead crew.' },
        { type: 'repair', title: 'Oxygen for dock seven', objective: 'Repair a leaking oxygen line before the workers riot.' },
        { type: 'scan', title: 'Mineral rights', objective: 'Scan a disputed asteroid and uncover who forged the claim.' },
        { type: 'escort', title: 'The cold-sleep convoy', objective: 'Escort colonists in cold sleep through pirate space.' },
        { type: 'mystery', title: 'Nine missing seconds', objective: 'Investigate why every camera lost the same nine seconds.' }
      ]
    },
    {
      id: 'polar', label: 'Polar / Noir', color: '#ef8f6b',
      titles: ['The {place} File', 'Blood on the {relic}', 'A Witness in {place}', 'The Last Confession'],
      places: ['Port Haze', 'the Old Quarter', 'Marengo City', 'the Docks', 'Bellmore'],
      allies: ['a disillusioned reporter', 'the coroner', 'an informant in a jazz club', 'the victim\'s sibling'],
      villains: ['the Commissioner', 'a shipping magnate', 'the Red Room syndicate', 'a beloved mayor'],
      creatures: ['the night stalker', 'the smiling killer', 'the phantom courier', 'the dockside butcher'],
      relics: ['Missing Ledger', 'Silver Lighter', 'Frozen Negative', 'Blackmail Tape'],
      threats: ['a corruption ring reaching city hall', 'a serial case everyone wants buried', 'a witness-protection leak', 'a dockworkers\' cover-up'],
      openings: [
        { type: 'call', title: 'Take the impossible case', objective: 'Accept a case the police refuse to file.' },
        { type: 'meet', title: 'Question {ally}', objective: 'Find {ally} before someone pays for their silence.' }
      ],
      middles: [
        { type: 'investigate', title: 'Follow the money', objective: 'Trace payments hidden inside a charity gala.' },
        { type: 'rescue', title: 'Protect the witness', objective: 'Move a witness before {villain} finds them.' },
        { type: 'relic', title: 'Recover the {relic}', objective: 'Steal back the {relic} from a locked evidence room.' },
        { type: 'tail', title: 'Tail the courier', objective: 'Follow the courier through {place} without being seen.' },
        { type: 'revelation', title: 'Break the alibi', objective: 'Find the contradiction in the perfect alibi.' },
        { type: 'ally', title: 'Convince {ally}', objective: 'Earn the trust of {ally} with evidence only they understand.' }
      ],
      finales: [
        { type: 'final', title: 'The deposition', objective: 'Force {villain} into the open before the evidence disappears.' },
        { type: 'final', title: 'Midnight at {place}', objective: 'Expose {threat} and survive the final ambush.' }
      ],
      sides: [
        { type: 'investigate', title: 'The pawnshop receipt', objective: 'Identify who pawned a victim\'s missing watch.' },
        { type: 'rescue', title: 'A debtor in room 9', objective: 'Get a frightened debtor out of a mob-controlled hotel.' },
        { type: 'delivery', title: 'The envelope job', objective: 'Deliver evidence to a judge who may be compromised.' },
        { type: 'tail', title: 'Blue car, no plates', objective: 'Follow a blue car through the rain without losing it.' },
        { type: 'mystery', title: 'The wrong body', objective: 'Discover why the corpse in the morgue is not the victim.' }
      ]
    }
  ];

  function defaults() {
    return {
      genre: 'fantasy',
      worldSize: 160,
      mainSteps: 6,
      sideQuests: 3,
      sideSteps: 2,
      dungeonMode: 'integrated',
      regionScale: 3.2,
      noiseA: 'fbm-noise',
      noiseB: 'voronoi-cells',
      noiseMix: 24,
      poi: 12,
      pathWidth: 2,
      enclosure: 65,
      water: 45,
      dungeonCount: 3,
      villageCount: 2,
      weights: { plains: 32, desert: 18, forest: 25, snow: 12, swamp: 13 }
    };
  }
  function paramsIn(params) {
    var d = defaults();
    var p = params || {};
    var weights = {};
    Object.keys(d.weights).forEach(function (key) {
      weights[key] = clamp(Math.round(p.weights && p.weights[key] != null ? p.weights[key] : d.weights[key]), 0, 100);
    });
    return {
      genre: GENRES.some(function (g) { return g.id === p.genre; }) ? p.genre : d.genre,
      worldSize: clamp(Math.round(p.worldSize || d.worldSize), 128, 256),
      mainSteps: clamp(Math.round(p.mainSteps || d.mainSteps), 4, 8),
      sideQuests: clamp(Math.round(p.sideQuests == null ? d.sideQuests : p.sideQuests), 1, 4),
      sideSteps: clamp(Math.round(p.sideSteps || d.sideSteps), 2, 3),
      dungeonMode: p.dungeonMode === 'integrated' ? 'integrated' : 'entrances',
      regionScale: clamp(Number(p.regionScale || d.regionScale), 1.5, 7),
      noiseA: p.noiseA || d.noiseA,
      noiseB: p.noiseB || d.noiseB,
      noiseMix: clamp(Math.round(p.noiseMix == null ? d.noiseMix : p.noiseMix), 0, 100),
      poi: clamp(Math.round(p.poi || d.poi), 4, 12),
      pathWidth: clamp(Math.round(p.pathWidth || d.pathWidth), 1, 3),
      enclosure: clamp(Math.round(p.enclosure == null ? d.enclosure : p.enclosure), 0, 100),
      water: clamp(Math.round(p.water == null ? d.water : p.water), 0, 100),
      dungeonCount: clamp(Math.round(p.dungeonCount || d.dungeonCount), 1, 4),
      villageCount: clamp(Math.round(p.villageCount == null ? d.villageCount : p.villageCount), 1, 3),
      weights: weights
    };
  }
  function genreById(id) {
    return GENRES.filter(function (g) { return g.id === id; })[0] || GENRES[0];
  }

  function generateStory(seed, params) {
    var p = paramsIn(params);
    var g = genreById(p.genre);
    var rand = rng(seed + 101);
    var data = {
      place: pick(rand, g.places),
      ally: pick(rand, g.allies),
      villain: pick(rand, g.villains),
      creature: pick(rand, g.creatures),
      relic: pick(rand, g.relics),
      threat: pick(rand, g.threats)
    };
    var opening = fill(pick(rand, g.openings).objective, data);
    var middleTemplates = shuffle(rand, g.middles).slice(0, p.mainSteps - 2);
    var finaleTemplate = pick(rand, g.finales);
    var mainSteps = [];
    var first = pick(rand, g.openings);
    mainSteps.push({ index: 1, type: first.type, title: fill(first.title, data), objective: fill(first.objective, data) });
    middleTemplates.forEach(function (tpl, i) {
      mainSteps.push({ index: i + 2, type: tpl.type, title: fill(tpl.title, data), objective: fill(tpl.objective, data) });
    });
    mainSteps.push({ index: p.mainSteps, type: finaleTemplate.type, title: fill(finaleTemplate.title, data), objective: fill(finaleTemplate.objective, data) });

    var sideTemplates = shuffle(rand, g.sides);
    var letters = 'ABCD';
    var sides = [];
    for (var qi = 0; qi < p.sideQuests; qi++) {
      var base = sideTemplates[qi % sideTemplates.length];
      var steps = [];
      for (var si = 0; si < p.sideSteps; si++) {
        var stage = si === 0
          ? { type: 'receive', title: 'Receive: ' + fill(base.title, data), objective: 'Meet the quest giver and learn the job.' }
          : si === p.sideSteps - 1
            ? { type: base.type, title: fill(base.title, data), objective: fill(base.objective, data) }
            : { type: 'travel', title: 'Follow the trail', objective: 'Follow the clue or escort toward the objective.' };
        stage.index = si + 1;
        steps.push(stage);
      }
      sides.push({
        id: 'side-' + letters[qi].toLowerCase(),
        letter: letters[qi],
        title: fill(base.title, data),
        summary: fill(base.objective, data),
        reward: pick(rand, ['gold and local reputation', 'a rare item', 'a useful ally', 'a hidden map fragment', 'access to a safehouse']),
        steps: steps
      });
    }
    var title = fill(pick(rand, g.titles), data);
    return {
      genre: g.id,
      genreLabel: g.label,
      color: g.color,
      title: title,
      logline: fill('When {threat} reaches {place}, the player must oppose {villain} with the help of {ally}.', data),
      cast: data,
      mainQuest: {
        id: 'main',
        title: title,
        steps: mainSteps
      },
      sideQuests: sides
    };
  }

  function poiList(world) {
    return (world.pois || []).map(function (poi) {
      return { id: poi.id, x: poi.x, y: poi.y, label: poi.type || poi.id };
    });
  }
  function dist(a, b) {
    var dx = a.x - b.x;
    var dy = a.y - b.y;
    return Math.sqrt(dx * dx + dy * dy);
  }
  function pickStart(points, seed) {
    return points.slice().sort(function (a, b) {
      return (a.x + hash01(seed, a.x, a.y) * 24) - (b.x + hash01(seed, b.x, b.y) * 24);
    })[0];
  }
  function reserve(points, used, fallbackSeed) {
    for (var i = 0; i < points.length; i++) {
      if (!used[points[i].id]) {
        used[points[i].id] = true;
        return points[i];
      }
    }
    var p = points[Math.floor(hash01(fallbackSeed, points.length, 91) * points.length) % points.length];
    var h = hash01(fallbackSeed, p.x, p.y);
    var angle = h * Math.PI * 2;
    var radius = 3 + Math.floor(hash01(fallbackSeed + 7, p.x, p.y) * 6);
    return {
      id: p.id + '-near-' + Math.round(h * 1000),
      x: Math.round(p.x + Math.cos(angle) * radius),
      y: Math.round(p.y + Math.sin(angle) * radius),
      label: p.label
    };
  }

  function placeStory(world, story, seed) {
    var points = poiList(world);
    var used = {};
    if (!points.length) {
      points = [{ id: 'center', x: world.width >> 1, y: world.height >> 1, label: 'center' }];
    }
    var start = pickStart(points, seed);
    used[start.id] = true;
    var end = points.filter(function (p) { return p.id !== start.id; }).sort(function (a, b) { return dist(b, start) - dist(a, start); })[0] || start;
    used[end.id] = true;

    var dx = end.x - start.x;
    var dy = end.y - start.y;
    var len2 = Math.max(1, dx * dx + dy * dy);
    var pool = points.filter(function (p) { return !used[p.id]; }).sort(function (a, b) {
      var pa = ((a.x - start.x) * dx + (a.y - start.y) * dy) / len2 + hash01(seed, a.x, a.y) * 0.18;
      var pb = ((b.x - start.x) * dx + (b.y - start.y) * dy) / len2 + hash01(seed, b.x, b.y) * 0.18;
      return pa - pb;
    });
    var need = Math.max(0, story.mainQuest.steps.length - 2);
    var mainPositions = [start];
    for (var i = 0; i < need; i++) {
      var pi = Math.floor((i + 1) / (need + 1) * Math.max(1, pool.length - 1));
      var point = pool[pi] || pool[pool.length - 1] || end;
      if (!used[point.id]) used[point.id] = true;
      else point = reserve(points, used, seed + i * 17);
      mainPositions.push(point);
    }
    mainPositions.push(end);

    var placements = {
      playerStart: { x: start.x, y: start.y, poi: start.id, label: 'Player start' },
      endGame: { x: end.x, y: end.y, poi: end.id, label: 'Endgame' },
      main: story.mainQuest.steps.map(function (step, i) {
        var pos = mainPositions[i] || end;
        return { quest: 'main', index: step.index, x: pos.x, y: pos.y, poi: pos.id, title: step.title };
      }),
      sides: []
    };

    story.sideQuests.forEach(function (quest, qi) {
      var giver = reserve(points, used, seed + 200 + qi * 31);
      var q = { id: quest.id, letter: quest.letter, giver: { x: giver.x, y: giver.y, poi: giver.id }, steps: [] };
      quest.steps.forEach(function (step, si) {
        var target = si === 0 ? giver : reserve(points, used, seed + 500 + qi * 47 + si * 13);
        q.steps.push({ quest: quest.id, letter: quest.letter, index: step.index, x: target.x, y: target.y, poi: target.id, title: step.title });
      });
      placements.sides.push(q);
    });

    function inside(pos) {
      pos.x = clamp(Math.round(pos.x), 2, world.width - 3);
      pos.y = clamp(Math.round(pos.y), 2, world.height - 3);
    }
    inside(placements.playerStart);
    inside(placements.endGame);
    placements.main.forEach(inside);
    placements.sides.forEach(function (side) {
      inside(side.giver);
      side.steps.forEach(inside);
    });
    return placements;
  }

  function generate(seed, params) {
    if (!global.WorldLab) throw new Error('WorldLab is not loaded');
    var p = paramsIn(params);
    var actualSeed = seed == null ? 42001 : seed;
    var worldParams = global.WorldLab.defaults();
    worldParams.size = p.worldSize;
    worldParams.poi = p.poi;
    worldParams.pathWidth = p.pathWidth;
    worldParams.enclosure = p.enclosure;
    worldParams.water = p.water;
    worldParams.regionScale = p.regionScale;
    worldParams.noiseA = p.noiseA;
    worldParams.noiseB = p.noiseB;
    worldParams.noiseMix = p.noiseMix;
    worldParams.weights = p.weights;
    worldParams.dungeonCount = p.dungeonCount;
    worldParams.villageCount = p.villageCount;
    worldParams.dungeonMode = p.dungeonMode;
    var world = global.WorldLab.generate(actualSeed + 17, worldParams);
    var story = generateStory(actualSeed, p);
    var placements = placeStory(world, story, actualSeed);
    return {
      version: '1.0',
      seed: actualSeed,
      params: p,
      world: world,
      story: story,
      placements: placements
    };
  }


  var GENRE_GRADES = {
    fantasy: { saturation: 1.42, brightness: 1.1, contrast: 1.05, r: 5, g: 10, b: 2 },
    'dark-fantasy': { saturation: 0.48, brightness: 0.68, contrast: 1.13, r: 8, g: -8, b: 20 },
    'sci-fi': { saturation: 0.82, brightness: 0.92, contrast: 1.12, r: -16, g: 12, b: 34 },
    polar: { saturation: 0.54, brightness: 0.86, contrast: 1.24, r: 24, g: 4, b: -20 }
  };


  var GENRE_BIOME_TINTS = {
    fantasy: {
      plains: [72, 205, 68, 0.2], desert: [255, 190, 55, 0.18], forest: [18, 165, 78, 0.23],
      snow: [135, 220, 255, 0.16], swamp: [20, 178, 132, 0.19]
    },
    'dark-fantasy': {
      plains: [68, 63, 92, 0.28], desert: [108, 67, 66, 0.25], forest: [18, 75, 61, 0.31],
      snow: [127, 113, 178, 0.22], swamp: [27, 91, 80, 0.3]
    },
    'sci-fi': {
      plains: [0, 166, 154, 0.2], desert: [42, 151, 197, 0.18], forest: [0, 122, 174, 0.22],
      snow: [86, 220, 255, 0.17], swamp: [0, 190, 128, 0.22]
    },
    polar: {
      plains: [164, 107, 47, 0.22], desert: [197, 116, 49, 0.18], forest: [103, 84, 39, 0.25],
      snow: [172, 160, 136, 0.16], swamp: [88, 111, 69, 0.24]
    }
  };

  function gradeCanvas(ctx, W, H, genre, world) {
    var grade = GENRE_GRADES[genre] || GENRE_GRADES.fantasy;
    var tints = GENRE_BIOME_TINTS[genre] || GENRE_BIOME_TINTS.fantasy;
    var scale = world ? Math.min((W - 16) / world.width, (H - 16) / world.height) : 0;
    var ox = world ? (W - world.width * scale) / 2 : 0;
    var oy = world ? (H - world.height * scale) / 2 : 0;
    var biomeKeys = global.WorldLab ? global.WorldLab.biomes.map(function (b) { return b.key; }) : [];
    var img = ctx.getImageData(0, 0, W, H);
    var d = img.data;
    for (var i = 0; i < d.length; i += 4) {
      var r = d[i];
      var g = d[i + 1];
      var b = d[i + 2];
      var lum = r * 0.2126 + g * 0.7152 + b * 0.0722;
      r = lum + (r - lum) * grade.saturation;
      g = lum + (g - lum) * grade.saturation;
      b = lum + (b - lum) * grade.saturation;
      r = (r - 128) * grade.contrast + 128;
      g = (g - 128) * grade.contrast + 128;
      b = (b - 128) * grade.contrast + 128;
      r = clamp(r * grade.brightness + grade.r, 0, 255);
      g = clamp(g * grade.brightness + grade.g, 0, 255);
      b = clamp(b * grade.brightness + grade.b, 0, 255);
      if (world && world.regions) {
        var px = (i / 4) % W;
        var py = Math.floor((i / 4) / W);
        var tx = Math.floor((px - ox) / scale);
        var ty = Math.floor((py - oy) / scale);
        if (tx >= 0 && ty >= 0 && tx < world.width && ty < world.height) {
          var key = biomeKeys[world.regions[ty * world.width + tx]];
          if (key) {
            var base = biomeColor(key);
            var cohesion = genre === 'dark-fantasy' ? 0.28 : genre === 'sci-fi' ? 0.24 : genre === 'polar' ? 0.26 : 0.22;
            r = r * (1 - cohesion) + base[0] * cohesion;
            g = g * (1 - cohesion) + base[1] * cohesion;
            b = b * (1 - cohesion) + base[2] * cohesion;
          }
          var tint = tints[key];
          if (tint) {
            var a = tint[3];
            r = r * (1 - a) + tint[0] * a;
            g = g * (1 - a) + tint[1] * a;
            b = b * (1 - a) + tint[2] * a;
          }
        }
      }
      d[i] = r;
      d[i + 1] = g;
      d[i + 2] = b;
    }
    ctx.putImageData(img, 0, 0);
  }

  function posToScreen(world, pos, W, H) {
    var scale = Math.min((W - 16) / world.width, (H - 16) / world.height);
    var ox = (W - world.width * scale) / 2;
    var oy = (H - world.height * scale) / 2;
    return { x: ox + (pos.x + 0.5) * scale, y: oy + (pos.y + 0.5) * scale, scale: scale };
  }
  function marker(ctx, x, y, color, label) {
    ctx.save();
    ctx.fillStyle = 'rgba(3,5,9,.9)';
    ctx.beginPath();
    ctx.arc(x + 1, y + 1, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = color;
    ctx.strokeStyle = 'rgba(255,255,255,.92)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(x, y, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#061018';
    ctx.font = 'bold ' + (label.length > 1 ? 6 : 8) + 'px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, x, y + 0.5);
    ctx.restore();
  }
  function line(ctx, pts, color, dashed) {
    if (pts.length < 2) return;
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.globalAlpha = 0.88;
    if (dashed) ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (var i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
    ctx.stroke();
    ctx.restore();
  }

  function cohesionCanvas(ctx, W, H, world, strength) {
    if (!world || !world.regions) return;
    var scale = Math.min((W - 16) / world.width, (H - 16) / world.height);
    var ox = (W - world.width * scale) / 2;
    var oy = (H - world.height * scale) / 2;
    var biomeKeys = global.WorldLab ? global.WorldLab.biomes.map(function (b) { return b.key; }) : [];
    var img = ctx.getImageData(0, 0, W, H);
    var d = img.data;
    for (var i = 0; i < d.length; i += 4) {
      var px = (i / 4) % W;
      var py = Math.floor((i / 4) / W);
      var tx = Math.floor((px - ox) / scale);
      var ty = Math.floor((py - oy) / scale);
      if (tx < 0 || ty < 0 || tx >= world.width || ty >= world.height) continue;
      var key = biomeKeys[world.regions[ty * world.width + tx]];
      if (!key) continue;
      var base = biomeColor(key);
      d[i] = d[i] * (1 - strength) + base[0] * strength;
      d[i + 1] = d[i + 1] * (1 - strength) + base[1] * strength;
      d[i + 2] = d[i + 2] * (1 - strength) + base[2] * strength;
    }
    ctx.putImageData(img, 0, 0);
  }

  function renderWorld(ctx, W, H, game) {
    global.WorldLab.renderMap(ctx, W, H, game.world);
    cohesionCanvas(ctx, W, H, game.world, 0.24);
    drawBiomeEdges(ctx, W, H, game.world, null);
  }

  function renderGame(ctx, W, H, game) {
    global.WorldLab.renderMap(ctx, W, H, game.world);
    gradeCanvas(ctx, W, H, game.story.genre, game.world);
    drawBiomeEdges(ctx, W, H, game.world, null);
    var world = game.world;
    var mainPts = game.placements.main.map(function (p) { return posToScreen(world, p, W, H); });
    line(ctx, mainPts, '#f2cf73', false);
    game.placements.sides.forEach(function (side) {
      var pts = side.steps.map(function (p) { return posToScreen(world, p, W, H); });
      line(ctx, pts, side.letter === 'A' ? '#74d7ff' : side.letter === 'B' ? '#ff83c7' : side.letter === 'C' ? '#8fe3a7' : '#ef8f6b', true);
    });
    game.placements.main.forEach(function (p, i) {
      var s = posToScreen(world, p, W, H);
      var isStart = i === 0;
      var isEnd = i === game.placements.main.length - 1;
      marker(ctx, s.x, s.y, isStart ? '#71dc91' : isEnd ? '#ef5b51' : '#f2cf73', isStart ? 'S' : isEnd ? 'F' : String(p.index));
    });
    game.placements.sides.forEach(function (side) {
      var color = side.letter === 'A' ? '#74d7ff' : side.letter === 'B' ? '#ff83c7' : side.letter === 'C' ? '#8fe3a7' : '#ef8f6b';
      side.steps.forEach(function (p) {
        var s = posToScreen(world, p, W, H);
        marker(ctx, s.x, s.y, color, side.letter + p.index);
      });
    });
  }



  function hexRgb(hex) {
    var n = parseInt(String(hex).replace('#', ''), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function biomeColor(key) {
    var list = global.WorldLab ? global.WorldLab.biomes : [];
    for (var i = 0; i < list.length; i++) if (list[i].key === key) return hexRgb(list[i].color);
    return [242, 207, 115];
  }
  function drawBiomeEdges(ctx, W, H, world, camera) {
    if (!world || !world.regions) return;
    var scale, ox, oy, x0, y0, x1, y1;
    if (camera) {
      scale = camera.tilePx;
      ox = -camera.camX * scale;
      oy = -camera.camY * scale;
      x0 = Math.max(0, Math.floor(camera.camX) - 1);
      y0 = Math.max(0, Math.floor(camera.camY) - 1);
      x1 = Math.min(world.width - 1, Math.ceil(camera.camX + W / scale) + 1);
      y1 = Math.min(world.height - 1, Math.ceil(camera.camY + H / scale) + 1);
    } else {
      scale = Math.min((W - 16) / world.width, (H - 16) / world.height);
      ox = (W - world.width * scale) / 2;
      oy = (H - world.height * scale) / 2;
      x0 = 0;
      y0 = 0;
      x1 = world.width - 1;
      y1 = world.height - 1;
    }
    var width = Math.max(0.65, scale * (camera ? 0.075 : 0.3));
    var biomeKeys = global.WorldLab ? global.WorldLab.biomes.map(function (b) { return b.key; }) : [];
    var segments = {};
    function add(color, ax, ay, bx, by) {
      if (!segments[color]) segments[color] = [];
      segments[color].push([ax, ay, bx, by]);
    }
    for (var y = y0; y <= y1; y++) {
      for (var x = x0; x <= x1; x++) {
        var idx = y * world.width + x;
        var key = biomeKeys[world.regions[idx]];
        if (!key) continue;
        var color = 'rgba(' + biomeColor(key).join(',') + ',.52)';
        if (x + 1 < world.width && world.regions[idx + 1] !== world.regions[idx]) {
          var ex = ox + (x + 1) * scale;
          add(color, ex, oy + y * scale, ex, oy + (y + 1) * scale);
        }
        if (y + 1 < world.height && world.regions[idx + world.width] !== world.regions[idx]) {
          var ey = oy + (y + 1) * scale;
          add(color, ox + x * scale, ey, ox + (x + 1) * scale, ey);
        }
      }
    }
    ctx.save();
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    Object.keys(segments).forEach(function (color) {
      ctx.strokeStyle = color;
      ctx.beginPath();
      segments[color].forEach(function (seg) {
        ctx.moveTo(seg[0], seg[1]);
        ctx.lineTo(seg[2], seg[3]);
      });
      ctx.stroke();
    });
    ctx.restore();
  }

  function screenPosForCamera(pos, camX, camY, tilePx) {
    return { x: (pos.x - camX) * tilePx, y: (pos.y - camY) * tilePx };
  }
  function worldMarker(ctx, x, y, tilePx, color, label) {
    var r = Math.max(6, tilePx * 0.34);
    ctx.save();
    ctx.fillStyle = 'rgba(3,5,9,.88)';
    ctx.beginPath();
    ctx.arc(x + 1, y + 1, r + 1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = color;
    ctx.strokeStyle = 'rgba(255,255,255,.92)';
    ctx.lineWidth = Math.max(1, tilePx * 0.055);
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#061018';
    ctx.font = 'bold ' + Math.max(6, tilePx * (label.length > 1 ? 0.24 : 0.34)) + 'px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, x, y + 0.5);
    ctx.restore();
  }
  function rgba(rgb, alpha) {
    return 'rgba(' + rgb[0] + ',' + rgb[1] + ',' + rgb[2] + ',' + alpha + ')';
  }

  function renderPlay(ctx, W, H, game, state) {
    var world = game.world;
    var tilePx = state.tilePx || 22;
    var viewW = W / tilePx;
    var viewH = H / tilePx;
    var camX = clamp(state.camX == null ? state.x - viewW / 2 : state.camX, 0, Math.max(0, world.width - viewW));
    var camY = clamp(state.camY == null ? state.y - viewH / 2 : state.camY, 0, Math.max(0, world.height - viewH));
    state.camX = camX;
    state.camY = camY;
    var x0 = Math.max(0, Math.floor(camX) - 1);
    var y0 = Math.max(0, Math.floor(camY) - 1);
    var x1 = Math.min(world.width - 1, Math.ceil(camX + viewW) + 1);
    var y1 = Math.min(world.height - 1, Math.ceil(camY + viewH) + 1);
    var rawWorld = !!(state && state.hideQuests);
    var tints = rawWorld ? {} : GENRE_BIOME_TINTS[game.story.genre] || GENRE_BIOME_TINTS.fantasy;
    var biomeKeys = global.WorldLab ? global.WorldLab.biomes.map(function (b) { return b.key; }) : [];

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = '#05070c';
    ctx.fillRect(0, 0, W, H);
    for (var y = y0; y <= y1; y++) {
      for (var x = x0; x <= x1; x++) {
        var idx = y * world.width + x;
        var sx = Math.floor((x - camX) * tilePx);
        var sy = Math.floor((y - camY) * tilePx);
        var tex = global.BiomeLab.textureFor(world, world.terrain[idx], x, y);
        ctx.drawImage(tex, sx, sy, Math.ceil(tilePx) + 1, Math.ceil(tilePx) + 1);
        var key = biomeKeys[world.regions[idx]];
        var tint = tints[key];
        if (tint) {
          ctx.fillStyle = rgba(tint, tint[3] * 0.72);
          ctx.fillRect(sx, sy, Math.ceil(tilePx) + 1, Math.ceil(tilePx) + 1);
        }
        if (key) {
          ctx.fillStyle = rgba(biomeColor(key), 0.22);
          ctx.fillRect(sx, sy, Math.ceil(tilePx) + 1, Math.ceil(tilePx) + 1);
        }
      }
    }
    var wash = game.story.genre === 'dark-fantasy' ? 'rgba(30,16,54,.16)' :
      game.story.genre === 'sci-fi' ? 'rgba(0,120,170,.09)' :
      game.story.genre === 'polar' ? 'rgba(125,75,22,.1)' : 'rgba(70,190,80,.045)';
    if (!rawWorld) {
      ctx.fillStyle = wash;
      ctx.fillRect(0, 0, W, H);
    }
    drawBiomeEdges(ctx, W, H, world, { camX: camX, camY: camY, tilePx: tilePx });

    function spos(pos) { return screenPosForCamera(pos, camX, camY, tilePx); }
    if (!rawWorld) {
      var mainPts = game.placements.main.map(spos);
      line(ctx, mainPts, '#f2cf73', false);
      game.placements.sides.forEach(function (side) {
        var pts = side.steps.map(spos);
        line(ctx, pts, side.letter === 'A' ? '#74d7ff' : side.letter === 'B' ? '#ff83c7' : side.letter === 'C' ? '#8fe3a7' : '#ef8f6b', true);
      });
      game.placements.main.forEach(function (pos, i) {
        var q = spos(pos);
        if (q.x < -tilePx || q.y < -tilePx || q.x > W + tilePx || q.y > H + tilePx) return;
        var isStart = i === 0;
        var isEnd = i === game.placements.main.length - 1;
        worldMarker(ctx, q.x, q.y, tilePx, isStart ? '#71dc91' : isEnd ? '#ef5b51' : '#f2cf73', isStart ? 'S' : isEnd ? 'F' : String(pos.index));
      });
      game.placements.sides.forEach(function (side) {
        var color = side.letter === 'A' ? '#74d7ff' : side.letter === 'B' ? '#ff83c7' : side.letter === 'C' ? '#8fe3a7' : '#ef8f6b';
        side.steps.forEach(function (pos) {
          var q = spos(pos);
          if (q.x < -tilePx || q.y < -tilePx || q.x > W + tilePx || q.y > H + tilePx) return;
          worldMarker(ctx, q.x, q.y, tilePx, color, side.letter + pos.index);
        });
      });
    }

    var px = (state.x - camX) * tilePx;
    var py = (state.y - camY) * tilePx;
    var bob = Math.sin((state.walkTime || 0) * 12) * tilePx * 0.035;
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,.34)';
    ctx.beginPath();
    ctx.ellipse(px, py + tilePx * 0.27, tilePx * 0.24, tilePx * 0.09, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.translate(px, py + bob);
    ctx.fillStyle = state.outfit || '#f2cf73';
    ctx.strokeStyle = '#071018';
    ctx.lineWidth = Math.max(1, tilePx * 0.055);
    ctx.beginPath();
    ctx.roundRect(-tilePx * 0.2, -tilePx * 0.12, tilePx * 0.4, tilePx * 0.42, tilePx * 0.08);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f2c99d';
    ctx.beginPath();
    ctx.arc(0, -tilePx * 0.27, tilePx * 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#151820';
    var eyeX = state.dirX ? state.dirX * tilePx * 0.055 : 0;
    var eyeY = state.dirY > 0 ? tilePx * 0.025 : 0;
    ctx.fillRect(-tilePx * 0.075 + eyeX, -tilePx * 0.3 + eyeY, tilePx * 0.04, tilePx * 0.04);
    ctx.fillRect(tilePx * 0.04 + eyeX, -tilePx * 0.3 + eyeY, tilePx * 0.04, tilePx * 0.04);
    ctx.restore();

    ctx.fillStyle = 'rgba(4,7,12,.68)';
    ctx.fillRect(10, 10, 232, 27);
    ctx.fillStyle = '#f2cf73';
    ctx.font = '11px monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('PLAYTEST · WASD / arrows / drag · ' + Math.round(state.x) + ',' + Math.round(state.y), 18, 24);
    ctx.restore();
  }

  function serialize(game) {
    return {
      version: game.version,
      seed: game.seed,
      params: game.params,
      story: game.story,
      placements: game.placements,
      world: global.WorldLab.serialize(game.world)
    };
  }

  global.FullGameLab = {
    genres: GENRES.map(function (g) { return { id: g.id, label: g.label, color: g.color }; }),
    defaults: defaults,
    paramsIn: paramsIn,
    generateStory: generateStory,
    generate: generate,
    genreGrades: GENRE_GRADES,
    biomeTints: GENRE_BIOME_TINTS,
    biomeColor: biomeColor,
    drawBiomeEdges: drawBiomeEdges,
    gradeCanvas: gradeCanvas,
    cohesionCanvas: cohesionCanvas,
    renderWorld: renderWorld,
    renderGame: renderGame,
    renderPlay: renderPlay,
    serialize: serialize,
    version: '1.0'
  };
})(window);
