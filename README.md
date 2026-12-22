# the Asset Book

**Canvas 2D VFX for vibe-coded games — and for the agents writing them.**

![The catalogue](docs/preview.png)

the Asset Book is a zero-dependency effects library plus a local gallery. Every effect is one folder,
one `meta.json`, and one JS file that draws itself on a 320×180 stage. Browse them with live
previews, retune the two colours, inspect the impact timeline, then drop the file into your game.

**[Open the live gallery →](https://theassetbook.vercel.app/)** · **[Source on GitHub](https://github.com/trigorstudio/theassetbook)**

## Why

- **81 effects, 12 categories** — sword slashes, impacts, weapons, fire, ice, lightning, holy,
  dark, nature, chaos, status auras (debuffs and buffs), legendary weapons and utility feedback.
- **Agent-readable** — a JSON manifest and an effect contract an LLM can follow without opening
  a canvas.
- **Playable parameters** — two hex colours per effect, hit count, random spread *and* starting
  rotation, an optional damage-text preview, synthesized SFX.
- **Engine-friendly events** — every effect publishes its impact times and positions
  (`onImpact`, `impacts()`), so the game can spawn damage numbers, hitstop or audio on the exact
  frame.

## Quick start

```bash
npm run build   # validate effects, write manifest + catalog, bundle public/
npm start       # http://localhost:5173
```

There is no install step: no runtime dependencies. Any static server works, and the gallery also
runs from `file://` as long as the folder layout is preserved.

## Gallery

- English by default; the interface switches between EN, FR, 中文, 日本語 and ES. Effect descriptions
  are available in English and French; names, IDs and tags stay English.
- Search, favourites (kept for the browser session).
- Progression slider (OFF by default): shuffles skills into LV tiers of N−2…N skills (LV 4 gives
  2–4 per tier). Drag cards to reorder or move them between tiers; the dice rerolls and the download
  icon exports the arrangement as `assetbook-levels.json`.
- Live canvas previews driven by a single rAF; only visible cards animate.
- Tabs: **2D effects**, **Transitions**, **Particles**, **Level design**, **Voxels & sprites**, **Basic Assets**,
  **Algorithms**, **Noise**, **Sounds**, **Gameplay**, **Shaders** and **Icons**.
- Detail drawer: speed, two-colour palette, background, loop, hit count, spread, damage text,
  SFX toggle, integration snippet, deep link `#/fx/<id>`. Status effects add a Full / Start / Loop /
  End preview picker.
- `web/qa.html?cat=combat&t=0.2,0.45,0.7` renders a contact sheet of every effect at three
  frames — useful when tuning a batch.

## Section Index

The License column refers to the repository’s [MIT license](LICENSE). Check the provenance of
individual assets before redistribution; the repository license is not a separate rights clearance.

| Section | Content | Formats/Downloads | License |
| --- | --- | --- | --- |
| [2D effects](#runtime) | RPG effects and three-phase statuses | [Catalog](assets/effects/2d/CATALOG.md), Canvas 2D JS, JSON metadata | MIT |
| [Transitions](#screen-transitions) | Scene and interface changes | Canvas 2D JS, integration snippets | MIT |
| [Particles](#particles) | Burst and continuous emitter presets | Canvas 2D JS, JSON configs | MIT |
| [Level design](#level-design) | Dungeons, biomes, a level composer, [full worlds](#full-world) and [procedural 3D kits](#procedural-3d) | Seeded layouts, JSON exports, GLB modules | MIT |
| [Gameplay](#gameplay-prototypes) | Playable game prototypes | Browser demos, JSON configs, WebM/MP4 previews | MIT |
| [Voxels & sprites](#voxels--sprites) | Block textures, sprite views and block assembly | [Catalog](assets/voxels/CATALOG.md), JSON metadata, PNG exports | MIT |
| Basic Assets | [2D mobs and bosses](#mobs) or [3D props](#3d-props) | PNG downloads, JSON metadata, [3D catalog](3d/CATALOG.md), GLB downloads, Blender sources | MIT |
| [Algorithms](#algorithms) | Seeded generation, navigation and sampling | JS source downloads | MIT |
| [Noise](#noise) | Noise fields, patterns and recipes | JS sampler, JSON configs | MIT |
| [Sounds](#sounds) | Attack and interface cues | WebAudio JS and cue IDs; no audio files needed | MIT |
| [Shaders](#shaders) | WebGL materials and 2D sprite treatments | JS/GLSL source downloads; vendored Three.js is also MIT | MIT |
| [Icons](#icons) | Skill and item art | PNG downloads, JSON metadata | MIT |

For machine-readable entry points, see [llms.txt](llms.txt).

## Minimal Assembly Example

Save this as `arena.html` at the repository root and open `/arena.html` through `npm start`.
It draws a tile map with a cave troll and a skill icon. Click **Slash** to play the effect and its
matching sound. The click also unlocks browser audio.

```html
<canvas id="arena" width="320" height="180"></canvas>
<button id="slash" disabled>Slash</button>
<script src="web/js/core.js"></script>
<script src="web/js/sfx.js"></script>
<script src="assets/effects/2d/combat/slash-arc/slash-arc.js"></script>
<script type="module">
  const canvas = document.querySelector('#arena');
  const ctx = canvas.getContext('2d');
  const button = document.querySelector('#slash');
  async function load(path) {
    const image = new Image();
    image.src = path;
    await image.decode();
    return image;
  }
  const [troll, icon] = await Promise.all([
    load('assets/mobs/transparent/cave-troll.png'),
    load('assets/icons/sword-slash.png')
  ]);
  const duration = 0.45;
  const effect = EffectLab.player(canvas, { id: 'slash-arc', duration }).instance;
  const map = ['########', '#......#', '#..##..#', '#......#', '########'];
  function scene() {
    map.forEach((row, y) => [...row].forEach((tile, x) => {
      ctx.fillStyle = tile === '#' ? '#343b4e' : '#222b31';
      ctx.fillRect(x * 40, y * 36, 40, 36);
    }));
    ctx.drawImage(troll, 119, 52, 82, 76);
    ctx.drawImage(icon, 8, 8, 28, 28);
  }
  scene();
  button.disabled = false;
  button.onclick = () => {
    button.disabled = true;
    EffectLabSFX.play('slash');
    const start = performance.now();
    function frame(now) {
      const t = Math.min(1, (now - start) / (duration * 1000));
      scene();
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      effect.draw(ctx, t);
      ctx.restore();
      if (t < 1) requestAnimationFrame(frame);
      else button.disabled = false;
    }
    requestAnimationFrame(frame);
  };
</script>
```

## Gameplay prototypes

The **Gameplay** tab turns the library into a playable design laboratory: nine prototypes cover platformer physics with ground/air dash, arcade racing with drift and a follow camera, a Three.js 3D racer with chase cam, two-hero turn-based RPG combat with target selection, projectile-based raycast FPS rendering, a Three.js 3D first-person shooter, twin-stick arena survival, a Vampire-Survivors-style auto-shooter with stacking level-up power-ups and grid puzzle rules. Cards loop video previews; opening one boots the live prototype with keyboard, mouse and touch controls, restart/pause, fullscreen, a copyable integration snippet and agent-readable JSON metadata.

## Repository layout

```
assets/effects/2d/
  categories.json          # category order, labels, colours
  CATALOG.md               # generated table: colours, impact times, sfx, file paths
  <category>/<slug>/
    meta.json              # card + parameters
    <slug>.js              # implementation
web/js/particles/           # JSON-driven particle engine, procedural sprites and UI
web/js/dungeons/            # themed 2D dungeon tilemaps, built on the dungeon graph algorithm
web/js/biomes/              # full-map biome generation: Perlin terrain, Voronoi zones, connected POIs
web/js/algos/              # algorithm playground (noise, maze, dungeon, WFC)
web/js/noise/               # seeded noise field library: Perlin, Simplex, fBm, Voronoi and UI
web/js/sounds/              # sound library UI: attack-effect and UX WebAudio cards
web/js/world/               # global multi-biome world generator: noise climate regions + dungeon/village modes
web/js/gameplay/            # playable genre prototypes: platformer, racing, RPG, FPS, arena and puzzle loops
web/js/villages/            # seeded village/town tilemaps used as world entrances or open-world stamps
web/                       # the gallery (static, no framework)
  js/core.js               # stage, palette, player, impact schedule
  js/app.js                # UI
  js/sfx.js                # WebAudio synth bank
3d/blender/                # editable Blender sources, one .blend per prop
3d/glb/                    # exported GLB props (embedded retro pixel textures)
3d/props.json              # generated index: theme, tags, palette, glb/blend paths
tools/build.mjs            # validate + manifest + catalog + public/ bundle
tools/build_props.py       # Blender generator: meshes + textures + GLB export
tools/serve.mjs            # local server
```

## Effect contract

`meta.json`:

```json
{
  "id": "slash-arc",
  "name": "Slash Arc",
  "category": "combat",
  "tags": ["slash", "sword", "melee"],
  "description": "…",
  "duration": 0.45,
  "blend": "lighter",
  "colors": { "primary": "#ff7a2a", "secondary": "#ffe6c2" },
  "impact": { "times": [{ "t": 0.34, "x": 0.78, "y": 0.56 }], "count": 1, "spread": 0 },
  "sfx": "slash"
}
```

`<slug>.js`:

```js
EffectLab.register('slash-arc', function (w, h, fx) {
  var cx = w / 2, cy = h * 1.18;
  return {
    draw: function (ctx, t) {
      fx.bladeArc(ctx, cx, cy, 140, -2.3, -0.85, 14, 1.2, '#ff9c4a', 0.8);
    }
  };
});
```

Rules:

- The stage is always 320×180; `w`/`h` are those values.
- `t` is normalized 0→1 over `duration`.
- `draw` is a pure function of `t` — no per-frame state — so previews can loop, scrub and freeze.
- Colours go through the `fx.*` helpers so the palette can repaint them.

### Parameters

| Field | Type | Meaning |
| --- | --- | --- |
| `colors.primary` | hex | Main hue. Re-tints every drawing call while keeping relative luminance. |
| `colors.secondary` | hex | Highlights and accents (brightest layers). |
| `impact.times` | `number[] \| {t,x,y}[]` | Impact moments. A plain `0.34` hits the stage centre; `{ "t": 0.28, "x": 0.22, "y": 0.84 }` pins the hit to the actual visual impact (stage-local coordinates 0–1). Several entries = several hits. Total impacts = entries × `hits`. |
| `impact.count` | 1–16 | Default number of repetitions ("hits"). |
| `impact.spread` | 0–120 | Max positional scatter (px) and starting rotation of each hit. |
| `status` | `{start, loop, end}` | Status effects only: seconds for each state. `duration` must be ≥ start + 3 × loop + end. |
| `sfx` | enum | `slash`, `impact`, `weapon`, `fire`, `ice`, `thunder`, `holy`, `heal`, `dark`, `nature`, `utility`, `ambient`. |

## Runtime

```js
const fx = EffectLab.player(canvas, meta, {
  colors: ['#ff7a2a', '#ffe6c2'],
  hits: 9,        // nine-hit flurry
  spread: 62,     // scattered positions and rotation
  damage: false,  // the engine owns damage numbers
  loop: true,
  bg: 'night'
});

fx.onImpact(({ index, time, x, y, angle, value }) => {
  // time in seconds, x/y in stage coordinates
  spawnDamageText(x, y, value);
  playSfx('hit');
  hitstop(40);
});

fx.play();
fx.impacts(); // full schedule: [{ index, time, x, y, angle, value }]

fx.setColors('#38ff7a', '#eaffd0');
fx.setHits(3);
fx.setSpread(40);
```

`damage: true` draws sample damage numbers at each impact (gallery preview only). For engine
use, keep it `false` and react to `onImpact`.

## Status effects

Status effects have three states — `start`, `loop`, `end` — and no impact schedule. The gallery
preview plays start → three loops → end. In a game you only say "begin" and "finish":

```js
const stun = EffectLab.status(canvas, meta);

stun.onEnd(() => removeFromScene(stun));
stun.begin();     // appearance, then it loops forever
// …later, when the debuff expires:
stun.finish();    // waits for the current loop to end, then plays the end state
```

`finish()` never cuts a loop mid-way: the state machine flips to `end` at the next loop boundary,
then fires `onEnd`. Each effect exposes `start(ctx,t)`, `loop(ctx,t)`, `end(ctx,t)`, all pure
functions of a 0→1 progress.

## Screen transitions

The **Transitions** tab ships 27 Canvas 2D transitions: four directional black swooshes
(left→right, right→left, top→bottom, bottom→top), ten pixelated patterns (dissolve,
checkerboard, diamond, spiral, blinds, iris, stripes, diagonal, curtains and cascade), four
shape mosaics (circle, diamond, square and triangle cells) and four creative scene effects
(blur, pixelate, spinning pinwheel and glitch slices), plus Fade Black, Fade White, Crossfade,
Slide Push and UI Crossfade.

Renderers take normalized time `t` (`0→1`). For wipes and fades through a solid color, swap
scenes at the covered midpoint. Crossfade, Slide Push and UI Crossfade instead take
`opts.from(ctx, width, height)` and `opts.to(ctx, width, height)` callbacks that draw the two
scenes. Pass `reducedMotion: true` to UI Crossfade to show the destination immediately.

```js
const type = TransitionLab.byId('swoosh-left-right');

function drawTransition(ctx, startedAt, now) {
  const t = Math.min(1, (now - startedAt) / 1200);
  drawScene(ctx, t < 0.5 ? 'before' : 'after');
  TransitionLab.render(type, ctx, canvas.width, canvas.height, t, {
    color: '#050508',
    pixel: 10
  });
}
```

## Particles

The **Particles** tab (`#/particles`) exposes one reusable Canvas 2D particle engine with
**24 presets** grouped as Weather & atmosphere, Magic & support, Combat bursts and Nature &
ambient: explosion, magic explosion, rain, snow, fog, tornado, fire fountain, smoke plume,
healing wisps, arcane vortex, ember burst, ice shard burst, poison bubbles, leaf swirl,
spark nova, confetti burst, dust motes, fireflies, Water Splash, Underwater Bubbles,
Projectile Trail, Footstep Dust, Stone & Wood Debris and Pollen Drift.

The engine is data-first JSON: every preset can be copied from the drawer, edited live and
reused in a game. Each preset combines separately timed layers, such as an ignition flash,
flames, rolling smoke and cooling ember trails. The drawer's **Edit layer** control selects
which layer's emission, motion and appearance to edit; the JSON includes the whole effect.

```js
const config = ParticleLab.preset('explosion').config;
const emitter = ParticleLab.create(config);

function frame(dt) {
  emitter.update(dt, canvas.width, canvas.height);
  emitter.draw(ctx, canvas.width, canvas.height);
}
```

Coordinates and sizes are normalized to the canvas (`0–1` or fractions of its smallest side),
so a preset scales from a small card to a full game scene. Copy
`web/js/particles/particles.js` into a project, create an emitter with a JSON config and call
`update`/`draw` once per frame. The drawer also exposes copyable JSON config and an integration
snippet. Existing single-layer configs still work. The root config is the main layer and
provides the shared `origin`, `duration` and `loop`; entries in `layers` can set a relative
`offset`, `delay` and `emitFor` in seconds, and `order` (negative draws behind the main layer).
Set `trail` to the length of the particle's visible motion history in seconds. An optional
`colorOverLife` list extends the two `colors` into a gradient from birth to death.
Run the engine tests with `node --test tools/particles.test.mjs`.

## Level design

The **Level design** tab (`#/level-design`, legacy `#/dungeons`) groups seeded square-tile
maps for game levels. **Donjon 2D** contains six dungeon themes rendered with the voxel
sprites already present in the library — **Ice Dungeon**, **Lava Dungeon**, **Forest Dungeon**,
**Desert Dungeon**, **Ancient Crypt** and **Swamp Dungeon**. Every dungeon theme reuses the
graph-based dungeon algorithm and always contains exactly one entrance, one boss room and
one treasure room, each marked with an icon.

```js
const dungeon = DungeonLab.generate('lava-dungeon', 4202, {
  rooms: 10,
  corridor: 1
});

// dungeon.tiles[y][x]:
// 0 void · 1 floor · 2 corridor · 3 door · 4 entrance · 5 boss · 6 treasure · 7 wall
```

`DungeonLab.serialize(dungeon)` returns `width`, `height`, `tiles`, room rectangles/types
and door coordinates. `web/js/dungeons/dungeons.js` owns dungeon themes, rendering and
serialization; `web/js/algos/dungeon.js` owns the underlying room/corridor graph.

The **Biomes** category contains eight complete 256×256 default maps — **Plains Biome**,
**Desert Biome**, **Forest Biome**, **Snow Biome**, **Swamp Biome**, **Coastal / Islands**,
**Mountain** and **Volcanic**. The new themes focus on linking harbors across channels,
finding passes through alpine ridges, and routing paths around lava vents, respectively. Terrain elevation
and moisture come from Perlin/FBM noise; points of interest define Voronoi zones and are
connected by cost-based paths. Local POI stamps create groves, ruins, camps, villages,
stone circles and desert oases. POIs can also be half- or almost fully enclosed by trees
or rocks and seeded near small ponds; enclosure and water proximity are adjustable. Size,
POI count, path width and seed are adjustable.

**Seeded Examples** includes **Key & Lock Dungeon** (4817), **Branching & Shortcut Dungeon**
(4921), and **Multi-Biome River Crossing** (7913). Each drawer lists the fixed layout
parameters and tile legend and lets you copy or download its JSON. To import a downloaded map,
resolve its tile IDs against your tileset using the exported legend:

```js
const map = await (await fetch('./river-bridge-crossing-seed-7913.json')).json();
const tilemap = Array.from({ length: map.height }, (_, y) =>
  Array.from({ length: map.width }, (_, x) => map.legend[map.tiles[y * map.width + x]])
);
// Dungeon exports are already row-based: use map.legend[map.tiles[y][x]] instead.
// In the crossing, use map.regionLegend[map.regions[y * map.width + x]] for the biome.
```

A **2D / 3D** toggle in the Level design bar switches drawer previews between flat tilemaps
and an orbitable three.js voxel rendering for both dungeons and biomes. The **Composer**
button (2D mode) opens a paintable 128×128 region canvas: paint biome regions with
mouse/touch, then press **Generate** to create a seeded
multi-biome map. Painted cells keep their biome, unpainted cells are filled from the
nearest painted region, and terrain/POI/paths remain seed-driven.

```js
const biome = BiomeLab.generate('plains-biome', 7101, {
  size: 256,
  poi: 7,
  pathWidth: 2,
  enclosure: 65,
  water: 45
});

// biome.tiles[y * biome.width + x]:
// 0 water · 1 grass · 2 dirt · 3 path · 4 vegetation · 5 stone
// 6 sand · 7 snow · 8 mud · 9 poi · 10 ice · 11 clay
// biome.zones uses the same indexing for the nearest-POI Voronoi zone.
```

`BiomeLab.serialize(biome)` returns the flat tile grid, terrain labels, POI positions/types,
graph edges, path cells and Voronoi zone indices. Composite maps also include `regions` and
`regionLegend`. `BiomeLab.compose(paintedRegions, themeIds, seed, params)` is the composer
entry point. `web/js/biomes/biomes.js` owns biome themes, generation, rendering and
serialization; `web/js/leveldesign3d.js` owns the orbitable voxel preview.

## Voxels & sprites

A second tab in the gallery shows **63 Minecraft-style blocks**. Textures are generated procedurally
at 16×16 (no images at all). A **Voxel / Sprite** toggle in the topbar switches the whole tab:
in Voxel mode blocks render as isometric cubes with per-face shading; in Sprite mode they render as
flat pixel sprites. Clicking a block opens a drawer with a small **Perlin-noise side-view biome**
built entirely from that block, with a reroll button.

The **Preview** button mixes several blocks into one scene. Each block gets a *Presence* slider
(how much of it appears) and a *Low / High* slider that pushes it toward the bottom layers or the
top of the terrain. The first row builds the terrain, the rows below **add patches on top of it**
(drag rows to restack). In Voxel mode the scene is isometric; in Sprite mode it is a **2D side-view
level** (Terraria-style). The mix is saved in localStorage.

Each block is one folder:

```
assets/voxels/<slug>/meta.json   # id, name, pattern, palette, tags
```

Patterns: `grass`, `flower-grass`, `noise`, `cobble`, `sand`, `gravel`, `planks`, `log`, `ore`, `snow`, `ice`,
`liquid`, `obsidian`, `glow`, `mossy`, `bricks`, `tnt`, `leaves`, `metal`, `gem`, `books`, `table`,
`furnace`, `chest`, `wool`, `glass`, `terracotta`, `wavy`, `column`. The machine-readable list is
generated at `web/data/voxels.js` (`window.VOXEL_MANIFEST`) and the human table at
`assets/voxels/CATALOG.md`.

### Helper reference

`glow`, `blob`, `ring`, `spark`, `star`, `shine`, `crescent`, `wedge`, `poly`, `bladeArc`,
`streak`, `bolt`, `motion`, `streakPoint` — all take the canvas context first. They accept hex
colours and are palette-aware.

## 3D props

Choose **3D** in **Basic Assets** (`#/basic-assets/3d`) to browse the props.

A second library of **28** low-poly props, exported as **GLB** with embedded retro pixel textures
(32×32 nearest-filtered images generated per palette material). One folder per prop:

```
3d/blender/<slug>.blend   # editable source
3d/glb/<slug>.glb         # runtime asset (embedded textures, ~10-30 KB)
3d/props.json             # generated index
```

| Theme | Props |
| --- | --- |
| Nature (9) | tree, dead tree, bush, fern, cactus, flowers, mushroom, stone, stump |
| Medieval (9) | crate, barrel, cart, campfire, well, haystack, fence, signpost, anvil |
| Town (10) | house, townhouse, shop, car, street lamp, bench, fountain, mailbox, traffic light, planter |

Regenerate the set (Blender 5.x headless):

```bash
blender --background --python tools/build_props.py
node tools/build.mjs
```

`tools/build_props.py` builds each prop from primitives, cube-projects UVs, bakes a 32×32
pixel-art texture per material, saves the `.blend`, then exports the GLB. `tools/build.mjs`
validates `3d/props.json` and inlines every GLB as base64 in `web/data/props3d.js`, so the
gallery also works from `file://`. `tools/build.mjs` also copies the raw GLBs to
`public/3d/glb/` for downloads.

The site renders the props with `web/js/glb.js`: a ~350-line GLB parser plus a
perspective-correct, texture-mapped, z-buffered software rasterizer on Canvas 2D — no WebGL,
no three.js, no dependency. Cards show a three-quarter render; the drawer adds orbit, zoom, turntable and fullscreen,
plus a **Download .glb** button (built from the embedded GLB, so it also works offline).

## Procedural 3D

The **Procedural** tab in **Level design** (`#/level-design/procedural`) contains modular kits designed to be assembled by
generation algorithms. Four themed tilesets are included on the same 2-unit grid —
**temple**, **castle**, **cave** and **forest** — each with straight walls,
corners, floor and ornate floor tiles, roof edges/corners/fill plates, doors, pillars,
broken pillars, stairs and altars. The main view has one assembled card per theme; opening
a card shows the generated scene and the complete list of kit pieces inside the drawer.
Temple and castle assemble graph dungeons, while cave and forest assemble organic
biome-style maps rather than room-and-corridor dungeons.

`tools/build_temple_tiles.py` writes the GLB modules directly (no Blender dependency) and
`tools/build.mjs` embeds them in `web/data/temple3d.js` as `window.TEMPLE3D_MANIFEST`.

```bash
python3 tools/build_temple_tiles.py
node tools/build.mjs
```

Temple and castle cards reuse `ALGO.dungeonGenerate` (`web/js/algos/dungeon.js`) and convert
the generated grid into GLB placements: floor modules on carved cells, wall modules on floor/void
boundaries, corner and roof modules on room outlines, door frames at corridor crossings, plus
pillars, stairs and altars in special rooms. Cave uses cellular noise plus random walkers for an
organic cave network, then caps enclosed non-walkable rock masses with continuous `roof-fill`
plates so the full map stays filled with rock; forest downsamples the existing seeded forest biome
generator, then converts dense vegetation into large closed canopy masses instead of individual trees.
Terrain tints turn each floor module into grass, paths,
water, dirt, farms, snow, cave floor or rock while preserving the same modular GLB kit.
**Random** rolls a new seed; sliders control room/landmark count, corridor/path width,
pillar/rock density, roof edges and ornate accents. Ornate slabs stay inside room interiors,
clear of walls, doors and pillars; pillars also keep one tile of clearance around doorways.

Agent-facing API:

```js
await Proc3DLab.load();
const scene = Proc3DLab.generate(seed, { rooms: 9, corridor: 1, pillars: 78, roof: 100, ornate: 28 }, 'temple');
const model = Proc3DLab.composeModels(scene.placements); // renderable by GLB.render
const data = Proc3DLab.serialize(scene);                 // grid + world-space placements
```

Each placement is `{ asset, position: [x,y,z], rotationY, role, tint? }`; asset ids are prefixed by
theme (`temple-floor`, `chateau-wall`, `grotte-door`, `foret-pillar`, …).
Assets are downloadable GLBs and
can also be instanced in three.js, Unity, Godot or Unreal.

## Full World

The **Full World** tab in **Level design** (`#/level-design/full-world`) contains three reproducible scenarios and a custom
procedural generator. The custom generator has two display modes. **World** shows the raw multi-biome tilemap; **Lore** overlays a seeded story with a
randomized multi-step main quest, shorter side quests, player start, endgame location and every
quest-step position. **Generate** keeps the current seed, while **Generate + seed** rolls a new one.

| Scenario | Genre | Canonical seed | Variant seeds |
| --- | --- | ---: | --- |
| Frontière d'Aurelia | Fantasy | 42117 | 42131, 42159 |
| Marais de la crypte | Dark Fantasy | 43109 | 43127, 43151 |
| Avant-poste orbital | Science Fiction | 44119 | 44137, 44161 |

Open a scenario to see its map, quest steps and POIs, switch between seeds, or export
the selected version as JSON. In code, use `FullGameLab.generateScenario('aurelia-frontier')`
for the canonical world, or pass a seed as the second argument for a variant.

The world region mask is painted algorithmically by climate noise, then filled with matching biome
terrain, POIs, paths, dungeons and villages. Biome presence sliders are percentages and are
renormalized so the total stays 100%.

```js
const params = FullGameLab.defaults();
params.weights = { plains: 32, desert: 18, forest: 25, snow: 12, swamp: 13 }; // always 100%
params.noiseA = 'fbm-noise';
params.noiseB = 'voronoi-cells';
params.noiseMix = 24; // 0 = noiseA only, 100 = noiseB only, between = combo
params.dungeonMode = 'entrances'; // or 'integrated'
params.dungeonCount = 3;
params.villageCount = 2;
params.genre = 'sci-fi';
params.mainSteps = 6;
params.sideQuests = 3;
params.sideSteps = 2;

const game = FullGameLab.generate(42001, params);
```

`game.world.regions` is the biome-region mask and `game.world.world.coverage` the effective biome
percentages. In `entrances` mode dungeon/village placements are small portal structures whose
`target` points to separate seeded maps, like classic Diablo teleport entrances. In `integrated`
mode compact dungeon layouts and generated villages are stamped directly into the open-world
tilemap.

Lore mode supports **Fantasy**, **Dark Fantasy** and **Science Fiction**, each
with its own quest grammar and world colour grade. The main route is gold; side quests use dashed
coloured lines and lettered markers (`A1`, `B2`…).

```js
game.story.mainQuest.steps;      // titles, objectives, step types
game.story.sideQuests;           // shorter jobs with rewards
game.placements.playerStart;     // x/y + nearest POI id
game.placements.endGame;         // final location
game.placements.main;            // every main-step position
game.placements.sides;           // giver + objective positions
game.world;                      // generated WorldLab map
```

**Playtest** is a free-movement exploration preview with a zoomed player-scale camera: hold WASD/arrow
keys or drag/hold a direction on touch to walk the small character through the much larger tilemap,
with no terrain collision. Nearby quest markers reveal their objective in Lore mode, but Playtest
does not simulate quest completion or track quest progress.

Dependencies for data generation: `web/js/algos/core.js`, `web/js/algos/dungeon.js`,
`web/js/dungeons/dungeons.js`, `web/js/biomes/biomes.js`, `web/js/noise/noise.js`,
`web/js/villages/villages.js`, `web/js/world/world.js` and `web/js/fullgame/fullgame.js`.

## Noise

The **Noise** tab (`#/noise`) has three tiers: **12 fundamental noises**, **7 patterns**,
and **8 Noise × Noise recipes**. The fundamentals include Perlin, Simplex, value noise,
fractal Brownian motion, billow, ridged multifractal, Worley F1, Voronoi cells,
Voronoi F2−F1 cracks, domain-warped fBm, curl noise and white noise.
Cards render deterministic previews; the drawer edits scale, octaves, gain, lacunarity,
contrast, posterization, palette, inversion and seed, then copies/downloads a serializable
JSON config.

Runtime contract:

```js
const value = NoiseLab.sample('fbm-noise', u, v, config.params, config.seed); // [0,1]
const flow = NoiseLab.curl(u, v, config.params, config.seed); // { x, y } divergence-free velocity
NoiseLab.render(ctx, width, height, NoiseLab.byId('fbm-noise'), config.params, config.seed);
```

`web/js/noise/noise.js` is dependency-free; `web/js/noise/ui.js` only powers the gallery.

## Algorithms

Ten building blocks for game generation and navigation, each with a live, seeded preview:

| Algorithm | Technique | Reference |
| --- | --- | --- |
| **Perlin 2D** | fBm heightmap + island falloff, 26×26 columns | classic Perlin / value noise |
| **Perlin 3D** | 3D fBm volume rasterised as a real voxel mesh (perspective projection + z-buffer), orbit/zoom | 3D noise |
| **Maze** | recursive backtracker, optional braiding, shortest path drawn in red | — |
| **Dungeon** | graph of rooms + L-shaped corridors + doors, room types | [Edgar](https://github.com/OndrejNepozitek/Edgar-DotNet) |
| **WFC 2D (overlap)** | learns 3×3 patterns from a sample bitmap, then grows a larger result — input shown next to the output | [mxgmn/WaveFunctionCollapse](https://github.com/mxgmn/WaveFunctionCollapse) |
| **WFC Terrain 3D** | same terrain collapse, extruded into voxel columns | [marian42/wavefunctioncollapse](https://github.com/marian42/wavefunctioncollapse) |
| **A* / Dijkstra** | weighted grid search over four terrains, with expansion heat and a highlighted route | — |
| **Poisson Disk** | Bridson's blue-noise sampling for prop placement, with exclusion rings and nearest-neighbor links | [Fast Poisson Disk Sampling](https://www.cs.ubc.ca/~rbridson/docs/bridson-siggraph07-poissondisk.pdf) |
| **BSP Dungeon** | binary space partitioning, rooms and connecting corridors, with optional split lines | — |
| **Cellular Caves** | cellular automata smoothing and flood fill to count and highlight connected caverns | — |

Every card opens a drawer with live parameters (scale, octaves, density, room count…) plus a
seed, a reroll button, fullscreen, and **Open .js / Download** links to the algorithm source
file, just like the 2D effects drawer. Sliders regenerate immediately; the seed drives every
layout so a result is reproducible.

In `web/js/algos/`, `core.js` provides noise, texture access, and isometric helpers;
`wfc-core.js` is shared by `wfc2d.js` and `wfc3d.js`. The other demos are in
`perlin2d.js`, `perlin3d.js`, `maze.js`, `dungeon.js`, `pathfinding.js`, `poisson.js`,
`bsp.js`, and `cellular.js`. `ui.js` builds the cards and drawer. Demos that use block
textures read them through `window.VoxelLab.face(id, side)`.

## Shaders

Eight **real 3D shaders** running on WebGL with a vendored three.js (`web/vendor/three.module.js`,
MIT). Each card opens an animated drawer you can orbit, with live uniforms, play/pause,
fullscreen and **Open .js / Download** links.

| Shader | Technique |
| --- | --- |
| **Water** | displaced vertex waves, analytic normals, fresnel, sun specular, crest foam |
| **Clouds** | raymarched fBm volume, 40 steps, sun shadowing, fullscreen quad |
| **Terrain** | displaced mesh, normals in the vertex shader, biome colours, fog |
| **Toon** | quantised diffuse on a torus knot, back-face outline shell |
| **Cel shading** | banded sphere lighting, hard specular, rim light, ink outline |
| **PBR** | GGX + Smith + Schlick fresnel, metallic albedo, fake env reflection, tone mapping |
| **Lava** | displaced noise sphere with emissive cracked veins |
| **Hologram** | additive fresnel sphere, latitude bands, scanlines, wireframe overlay |

The **2D** mode offers 12 WebGL sprite demos, including three-tone Palette Swap,
animated Heat Distortion, a radial Vignette and Sprite Normal Light derived from sprite
brightness and alpha. These use the same live-controls drawer as the 3D previews.

Files: `web/js/shaders3d/` — `core3d.js` (viewer, orbit, GLSL noise) plus one module per shader
and `ui.js` (cards use one offscreen renderer; the drawer owns a single WebGL context).

## Icons

**96 icons** (512×512 PNG): 26 base skill icons, 15 basic item icons and 55 effect-specific icons, grouped as
**Attack**, **Elemental** (fire, ice, lightning, holy, nature and dark spells), **Support** and **Items**: sword slash, sword strike, hammer slam, axe cleave, bow shot, dagger throw, spear thrust, arcane
staff, tornado, fireball, ice shard, lightning, holy light, poison, earth spike, shadow bolt, meteor,
frost nova, chain lightning, divine smite, entangling roots, life drain, heal, shield, regeneration,
barrier, red potion, blue potion, phoenix feather, antidote, ether, bomb, torch, rope, iron key,
lockpick, old map, bread, healing herb, small ruby and iron sword.

![Icon set](docs/icons.png)

Skill icons are generated **one at a time** with Meta **Muse Image** (`meta/muse-image`, ~$0.01 per
icon) through OpenRouter's `/api/v1/images` endpoint, with a prompt that specifies the radial
gradient (colour per skill). Item icons reuse the same painted prompt style. Pages and metadata live
in `assets/icons/`:

```bash
python tools/gen_icons_single.py                # regenerate all 26 skills (~$0.26, OpenRouter)
python tools/gen_icons_single.py fireball heal  # regenerate selected skill icons
python tools/gen_item_icons.py                  # regenerate missing item icons (ImageRouter)
python tools/gen_item_icons.py red-potion bomb  # regenerate selected item icons
```

`assets/icons/icons.json` is compiled into `web/data/icons.js` by `tools/build.mjs`. Item icons use
the same Muse Image model through ImageRouter's OpenAI-compatible endpoint. The **Icons**
tab groups cards by category; clicking one opens a drawer with a large preview plus
**Download .png** and **Open .png**.

Every 2D effect card also shows an icon thumbnail to the left of its name, id and tags, and
**no two effects share an icon**. The 26 skill icons are used by the effects with the same id;
the other 55 effects have their own icon in `assets/icons/effects/<id>.png`. These include 50
painted icons (`python tools/gen_effect_icons.py`, ~$0.01 per icon) and five locally drawn Utility
icons. `tools/build.mjs` fails if an icon path
would be reused by two effects.

## Mobs

**20 enemies** for a fantasy bestiary, split into **10 mobs** and **10 bosses**:

- **Mobs** — slime, goblin, werewolf (on all fours), skeleton archer, orc, imp, toxic mushroom,
  giant spider, wraith, cave troll
- **Bosses** — dragon, lich, demon lord, stone giant, hydra, black knight, necromancer, beholder,
  vampire lord, treant colossus

![Mob set](docs/mobs-facing.png)

They share a dark-fantasy stylized look: thick black outlines, flat colours with simple cel
shadows, teen/adult proportions for humanoids (no chibi), full body facing the viewer.

Each creature is generated one at a time with Meta **Muse Image** (`meta/muse-image`,
~$0.01 per creature), then background-removed into a **transparent PNG**. Sprites live in
`assets/mobs/transparent/<id>.png`; the white-background sources stay out of git
(`assets/mobs/raw/`, ignored) and can be regenerated:

```bash
python tools/gen_mobs.py                 # all 20 (~$0.20)
python tools/gen_mobs.py dragon slime    # reroll selected creatures
```

`assets/mobs/mobs.json` is compiled into `web/data/mobs.js` by `tools/build.mjs`. The **2D** view
in **Basic Assets** (`#/basic-assets/2d`) groups the cards as Mobs / Bosses; clicking one opens a
drawer with a plains backdrop, **← / →** navigation (buttons and arrow keys) and a
**Download .png** button.

## Sounds

The **Sounds** tab (`#/sounds`) exposes the procedural WebAudio bank as browsable cards:
12 attack layers matching the 2D effect `sfx` types (`slash`, `impact`, `weapon`, `fire`, `ice`,
`thunder`, `holy`, `heal`, `dark`, `nature`, `utility`, `ambient`) plus 15 UX/interface cues
(`ui-click`, `ui-confirm`, `ui-error`, `ui-open`, `ui-equip`, `ui-coin`, `ui-levelup`, …),
and three stereo environment loops: Rain (12 s), Forest (18 s) and Dungeon (16 s).

`web/js/sfx.js` synthesizes one-shots with oscillators, melodies, filtered noise and generated
reverb, and generates seamless loop buffers in the browser. This library is WebAudio-only;
it does not distribute WAV or OGG files. Use `EffectLabSFX.play(type)` for one-shots.
From a user gesture, call `const stop = EffectLabSFX.playAmbience('rain')` to start a loop
(`'forest'` and `'dungeon'` also work); call `stop()` to fade it out and release the source.
The gallery previews one loop at a time and stops it when you leave Sounds. Use
`EffectLabSFX.setVolume(0…1)` for master volume and `EffectLabSFX.setMuted(true)` to mute
everywhere. The default master level is 32%. The gallery's per-effect SFX toggle remains off by default.

## Deploy

`vercel.json` sets `buildCommand: npm run build` and `outputDirectory: public`. The build
assembles a self-contained bundle in `public/` (gallery at the root, assets next to it), so no
rewrite rules are needed.

Any static host works too: publish `public/`.

## Adding an effect

1. Create `assets/effects/2d/<category>/<slug>/meta.json` (the folder name is the id).
2. Add `<slug>.js` calling `EffectLab.register('<slug>', …)`.
3. Run `npm run build` — validation, manifest, catalog, script tags and the public bundle.

The build fails on an unknown category or sfx, invalid hex colours, impact times outside 0–1,
missing files, or a JS file that does not register its own id.

## License

MIT — see [LICENSE](LICENSE).
