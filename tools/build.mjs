/* ----------------------------------------------------------------------------
   ASSET BOOK catalog builder
   Scans assets/effects/2d/<category>/<slug>/ (meta.json + <slug>.js), validates
   every entry, then generates:
     - web/data/manifest.js   (catalog consumed by the site)
     - assets/effects/2d/CATALOG.md
     - script tags inside web/index.html between EFFECTS:START / EFFECTS:END
   Usage: node tools/build.mjs
   -------------------------------------------------------------------------- */
import fs from 'node:fs';
import path from 'node:path';
import url from 'node:url';

const ROOT = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), '..');
const EFF_ROOT = path.join(ROOT, 'assets', 'effects', '2d');
const WEB = path.join(ROOT, 'web');
const INDEX = path.join(WEB, 'index.html');
const MANIFEST = path.join(WEB, 'data', 'manifest.js');
const CATALOG = path.join(EFF_ROOT, 'CATALOG.md');

const errors = [];
const warnings = [];
const fail = (msg) => errors.push(msg);

function readJSON(file) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (err) {
    fail(`JSON invalide: ${path.relative(ROOT, file)} — ${err.message}`);
    return null;
  }
}

const categories = readJSON(path.join(EFF_ROOT, 'categories.json'));
if (!Array.isArray(categories) || !categories.length) {
  console.error('categories.json manquant ou vide');
  process.exit(1);
}
const catKeys = new Set(categories.map((c) => c.key));

const ICON_SET_JSON = path.join(ROOT, 'assets', 'icons', 'icons.json');
const ICON_ID_SET = new Set(
  (fs.existsSync(ICON_SET_JSON) ? (readJSON(ICON_SET_JSON) || {}).icons || [] : []).map((i) => i.id)
);
function iconFor(id) {
  if (ICON_ID_SET.has(id)) return `assets/icons/${id}.png`;
  const fx = `assets/icons/effects/${id}.png`;
  if (fs.existsSync(path.join(ROOT, fx))) return fx;
  return null;
}

const effects = [];
const seen = new Set();
const iconUsage = new Map();

for (const cat of categories) {
  const catDir = path.join(EFF_ROOT, cat.key);
  if (!fs.existsSync(catDir)) {
    warnings.push(`catégorie vide (dossier absent): ${cat.key}`);
    continue;
  }
  const slugs = fs.readdirSync(catDir, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name).sort();
  for (const slug of slugs) {
    const dir = path.join(catDir, slug);
    const metaPath = path.join(dir, 'meta.json');
    const jsPath = path.join(dir, `${slug}.js`);
    const rel = path.relative(ROOT, dir).split(path.sep).join('/');

    if (!fs.existsSync(metaPath)) { fail(`${rel}: meta.json manquant`); continue; }
    if (!fs.existsSync(jsPath)) { fail(`${rel}: ${slug}.js manquant`); continue; }

    const meta = readJSON(metaPath);
    if (!meta) continue;

    const where = `${cat.key}/${slug}`;
    if (meta.id !== slug) fail(`${where}: id "${meta.id}" doit être identique au dossier "${slug}"`);
    if (typeof meta.name !== 'string' || !meta.name.trim()) fail(`${where}: name requis`);
    if (meta.category !== cat.key) fail(`${where}: category "${meta.category}" != dossier "${cat.key}"`);
    if (!catKeys.has(meta.category)) fail(`${where}: catégorie inconnue`);
    if (typeof meta.description !== 'string' || meta.description.length < 12) fail(`${where}: description trop courte`);
    if (!Array.isArray(meta.tags) || !meta.tags.length) fail(`${where}: tags[] requis`);
    if (typeof meta.duration !== 'number' || meta.duration < 0.12 || meta.duration > 8) fail(`${where}: duration hors bornes (0.12–8 s)`);
    if (meta.blend && !['lighter', 'source-over'].includes(meta.blend)) fail(`${where}: blend invalide`);
    if (meta.order !== undefined && typeof meta.order !== 'number') fail(`${where}: order doit être un nombre`);
    if (meta.colors) {
      const isHex = (v) => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v);
      if (!isHex(meta.colors.primary)) fail(`${where}: colors.primary doit être un hex #rrggbb`);
      if (meta.colors.secondary && !isHex(meta.colors.secondary)) fail(`${where}: colors.secondary doit être un hex #rrggbb`);
    }
    if (meta.impact) {
      const times = meta.impact.times;
      const okTime = (t) => typeof t === 'number'
        ? t >= 0 && t <= 1
        : (t && typeof t === 'object' && typeof t.t === 'number' && t.t >= 0 && t.t <= 1
          && (t.x === undefined || (typeof t.x === 'number' && t.x >= 0 && t.x <= 1))
          && (t.y === undefined || (typeof t.y === 'number' && t.y >= 0 && t.y <= 1)));
      if (!Array.isArray(times) || times.some((t) => !okTime(t))) {
        fail(`${where}: impact.times doit être une liste de nombres 0..1 ou d'objets {t,x,y}`);
      }
      if (meta.impact.count !== undefined && (meta.impact.count < 1 || meta.impact.count > 16)) fail(`${where}: impact.count hors bornes (1–16)`);
      if (meta.impact.spread !== undefined && (meta.impact.spread < 0 || meta.impact.spread > 120)) fail(`${where}: impact.spread hors bornes (0–120)`);
    }
    if (meta.status) {
      for (const k of ['start', 'loop', 'end']) {
        const v = meta.status[k];
        if (typeof v !== 'number' || v <= 0 || v > 4) fail(`${where}: status.${k} doit être un nombre > 0 (≤ 4 s)`);
      }
      if (typeof meta.duration !== 'number' || meta.duration <= 0) fail(`${where}: duration est requise pour un statut`);
    }
    if (meta.sfx && !['slash', 'impact', 'weapon', 'fire', 'ice', 'thunder', 'holy', 'heal', 'dark', 'nature', 'utility', 'ambient'].includes(meta.sfx)) {
      fail(`${where}: sfx inconnu "${meta.sfx}"`);
    }
    const iconPath = iconFor(meta.id);
    if (iconPath) {
      if (iconUsage.has(iconPath)) fail(`${where}: icône déjà utilisée par ${iconUsage.get(iconPath)} (${iconPath})`);
      else iconUsage.set(iconPath, meta.id);
    }
    if (seen.has(meta.id)) fail(`${where}: id dupliqué`);
    seen.add(meta.id);

    const src = fs.readFileSync(jsPath, 'utf8');
    if (!new RegExp(`register\\(\\s*['"]${meta.id}['"]`).test(src)) {
      fail(`${where}: le fichier JS n'appelle pas register('${meta.id}', ...)`);
    }
    if (/\bTODO\b|<placeholder>/i.test(src)) warnings.push(`${where}: marqueur TODO dans le code`);

    effects.push({
      id: meta.id,
      name: meta.name,
      category: meta.category,
      tags: meta.tags,
      description: meta.description,
      descriptionFr: meta.description_fr || null,
      duration: meta.duration,
      blend: meta.blend || 'lighter',
      order: meta.order ?? 100,
      loopable: meta.loopable !== false,
      colors: meta.colors || { primary: '#ffb35c', secondary: '#ffe9c4' },
      impact: meta.impact || { times: [], count: 1, spread: 0 },
      status: meta.status || null,
      sfx: meta.sfx || 'impact',
      engine: meta.engine || 'canvas2d',
      stage: meta.stage || '320x180',
      path: `assets/effects/2d/${meta.category}/${slug}`,
      file: `assets/effects/2d/${meta.category}/${slug}/${slug}.js`,
      metaFile: `assets/effects/2d/${meta.category}/${slug}/meta.json`,
      icon: iconPath
    });
  }
}

/* --------------------------------- voxels --------------------------------- */
const VOX_ROOT = path.join(ROOT, 'assets', 'voxels');
const VOX_MANIFEST = path.join(WEB, 'data', 'voxels.js');
const VOX_CATALOG = path.join(VOX_ROOT, 'CATALOG.md');
const VOX_PATTERNS = new Set(['grass', 'flower-grass', 'noise', 'cobble', 'sand', 'gravel', 'planks', 'log', 'ore', 'snow', 'ice', 'liquid', 'obsidian', 'glow', 'mossy', 'bricks', 'tnt', 'leaves', 'metal', 'gem', 'books', 'table', 'furnace', 'chest', 'wool', 'glass', 'terracotta', 'wavy', 'column']);
const blocks = [];
if (fs.existsSync(VOX_ROOT)) {
  for (const dir of fs.readdirSync(VOX_ROOT, { withFileTypes: true })) {
    if (!dir.isDirectory()) continue;
    const slug = dir.name;
    const meta = readJSON(path.join(VOX_ROOT, slug, 'meta.json'));
    if (!meta) continue;
    if (meta.id !== slug) fail(`voxels/${slug}: id doit égaler le dossier`);
    if (!meta.name) fail(`voxels/${slug}: name manquant`);
    if (!VOX_PATTERNS.has(meta.pattern)) fail(`voxels/${slug}: pattern inconnu "${meta.pattern}"`);
    const pal = meta.palette || {};
    for (const k of ['base', 'shade', 'light']) {
      if (typeof pal[k] !== 'string' || !/^#[0-9a-f]{6}$/i.test(pal[k])) fail(`voxels/${slug}: palette.${k} doit être un hex #rrggbb`);
    }
    if (pal.accent && !/^#[0-9a-f]{6}$/i.test(pal.accent)) fail(`voxels/${slug}: palette.accent doit être un hex #rrggbb`);
    blocks.push({
      id: meta.id,
      name: meta.name,
      pattern: meta.pattern,
      tags: meta.tags || [],
      description: meta.description || '',
      palette: pal,
      stage: '320x180',
      texture: '16x16',
      path: `assets/voxels/${slug}`,
      metaFile: `assets/voxels/${slug}/meta.json`
    });
  }
}
blocks.sort((a, b) => a.name.localeCompare(b.name));

if (errors.length) {
  console.error('\n✗ Catalogue invalide :\n');
  for (const e of errors) console.error('  - ' + e);
  process.exit(1);
}

const weights = new Map(categories.map((c, i) => [c.key, i]));
effects.sort((a, b) => (weights.get(a.category) - weights.get(b.category)) || (a.order - b.order) || a.name.localeCompare(b.name));

const stats = {
  effects: effects.length,
  categories: categories.length,
  totalDuration: Number(effects.reduce((s, e) => s + e.duration, 0).toFixed(2))
};

const manifest = {
  name: 'ASSET BOOK',
  version: '1.0.0',
  generatedAt: new Date().toISOString(),
  stage: { width: 320, height: 180 },
  stats,
  categories,
  effects
};

fs.mkdirSync(path.dirname(MANIFEST), { recursive: true });
fs.writeFileSync(
  MANIFEST,
  '/* AUTO-GÉNÉRÉ par tools/build.mjs — ne pas éditer à la main. */\n' +
  'window.EFFECT_MANIFEST = ' + JSON.stringify(manifest, null, 2) + ';\n'
);

/* ------------------------------ voxel manifest ---------------------------- */
const voxelManifest = {
  name: 'ASSET BOOK',
  kind: 'voxel',
  stage: { width: 320, height: 180 },
  texture: '16x16',
  stats: { blocks: blocks.length },
  blocks
};
fs.writeFileSync(
  VOX_MANIFEST,
  '/* AUTO-GÉNÉRÉ par tools/build.mjs — ne pas éditer à la main. */\n' +
  'window.VOXEL_MANIFEST = ' + JSON.stringify(voxelManifest, null, 2) + ';\n'
);

const vlines = [];
vlines.push('# Catalogue — Voxel blocks');
vlines.push('');
vlines.push(`> Généré par \`tools/build.mjs\` le ${new Date().toISOString().slice(0, 10)} · ${blocks.length} blocs · textures 16×16 procédurales.`);
vlines.push('');
vlines.push('| Bloc | id | Motif | Palette | Tags | Fichier |');
vlines.push('| --- | --- | --- | --- | --- | --- |');
for (const b of blocks) {
  vlines.push(`| **${b.name}** — ${b.description} | \`${b.id}\` | ${b.pattern} | \`${b.palette.base}\` \`${b.palette.shade}\` \`${b.palette.light}\` | ${b.tags.join(', ')} | \`${b.metaFile}\` |`);
}
vlines.push('');
fs.writeFileSync(VOX_CATALOG, vlines.join('\n'));

/* --------------------------- 3D props manifest ---------------------------- */
const PROPS_JSON = path.join(ROOT, '3d', 'props.json');
const PROPS_MANIFEST = path.join(WEB, 'data', 'props3d.js');
const PROP_THEMES = new Set(['nature', 'medieval', 'town']);
let props3d = [];

if (fs.existsSync(PROPS_JSON)) {
  const raw = readJSON(PROPS_JSON) || [];
  for (const p of raw) {
    if (!p.id) { fail('3d/props.json: entrée sans id'); continue; }
    if (!PROP_THEMES.has(p.theme)) fail(`3d/${p.id}: thème inconnu "${p.theme}"`);
    if (!p.name) fail(`3d/${p.id}: name manquant`);
    const glbPath = path.join(ROOT, p.glb || '');
    if (!fs.existsSync(glbPath)) { fail(`3d/${p.id}: GLB introuvable (${p.glb})`); continue; }
    const bytes = fs.readFileSync(glbPath);
    props3d.push({
      id: p.id,
      name: p.name,
      theme: p.theme,
      tags: p.tags || [],
      description: p.description || '',
      colors: p.colors || {},
      glbPath: p.glb,
      blend: p.blend || '',
      bytes: bytes.length,
      glb: bytes.toString('base64')
    });
  }
  fs.writeFileSync(
    PROPS_MANIFEST,
    '/* AUTO-GÉNÉRÉ par tools/build.mjs — ne pas éditer à la main. */\n' +
    'window.PROP3D_MANIFEST = ' + JSON.stringify({
      name: 'ASSET BOOK',
      kind: 'prop3d',
      themes: ['nature', 'medieval', 'town'],
      stats: { props: props3d.length },
      props: props3d
    }, null, 2) + ';\n'
  );

  const propLines = [];
  propLines.push('# Catalogue — Props 3D');
  propLines.push('');
  propLines.push(`> Généré par \`tools/build.mjs\` · ${props3d.length} props · GLB + textures pixel 32×32.`);
  propLines.push('');
  propLines.push('| Prop | id | Thème | Tags | Palette | GLB | Blend |');
  propLines.push('| --- | --- | --- | --- | --- | --- | --- |');
  for (const p of props3d) {
    const pal = Object.values(p.colors || {}).map((c) => `\`${c}\``).join(' ');
    propLines.push(`| **${p.name}** — ${p.description} | \`${p.id}\` | ${p.theme} | ${(p.tags || []).join(', ')} | ${pal} | \`${p.glbPath}\` | \`${p.blend}\` |`);
  }
  propLines.push('');
  fs.writeFileSync(path.join(ROOT, '3d', 'CATALOG.md'), propLines.join('\n'));
}


/* ------------------------- procedural 3D modular kits -------------------- */
const PROC3D_JSON = path.join(ROOT, '3d', 'procedural', 'tiles.json');
const PROC3D_MANIFEST = path.join(WEB, 'data', 'temple3d.js');
let procTiles = [];
let procThemes = [];
if (fs.existsSync(PROC3D_JSON)) {
  const rawProc = readJSON(PROC3D_JSON) || [];
  const themeMap = new Map();
  for (const tile of rawProc) {
    const glbPath = path.join(ROOT, tile.glb || '');
    if (!tile.id || !tile.name) { fail('3d/procedural/tiles.json: entrée sans id/nom'); continue; }
    if (!fs.existsSync(glbPath)) { fail(`3d/procedural/${tile.id}: GLB introuvable (${tile.glb})`); continue; }
    const bytes = fs.readFileSync(glbPath);
    const packed = {
      id: tile.id,
      name: tile.name,
      kind: tile.kind || 'module',
      theme: tile.theme || 'temple',
      themeLabel: tile.themeLabel || tile.theme || 'temple',
      themeColor: tile.themeColor || '#e7c37d',
      tags: tile.tags || [],
      description: tile.description || '',
      glbPath: tile.glb,
      bytes: bytes.length,
      glb: bytes.toString('base64')
    };
    procTiles.push(packed);
    if (!themeMap.has(packed.theme)) {
      themeMap.set(packed.theme, {
        id: packed.theme,
        label: packed.themeLabel,
        color: packed.themeColor,
        description: packed.description,
        tiles: []
      });
    }
    themeMap.get(packed.theme).tiles.push(packed);
  }
  procThemes = Array.from(themeMap.values());
  fs.writeFileSync(
    PROC3D_MANIFEST,
    '/* AUTO-GÉNÉRÉ par tools/build.mjs — ne pas éditer à la main. */\n' +
    'window.TEMPLE3D_MANIFEST = ' + JSON.stringify({
      name: 'ASSET BOOK',
      kind: 'procedural3d',
      stats: { tiles: procTiles.length, themes: procThemes.length },
      themes: procThemes
    }, null, 2) + ';\n'
  );
}

/* ------------------------------ icons manifest ---------------------------- */
const ICONS_JSON = path.join(ROOT, 'assets', 'icons', 'icons.json');
const ICONS_MANIFEST = path.join(WEB, 'data', 'icons.js');
let iconList = [];
if (fs.existsSync(ICONS_JSON)) {
  const rawIcons = readJSON(ICONS_JSON) || {};
  for (const ic of (rawIcons.icons || [])) {
    if (!ic.id || !ic.name) { fail('assets/icons/icons.json: icône sans id/nom'); continue; }
    const file = ic.file || `assets/icons/${ic.id}.png`;
    if (!fs.existsSync(path.join(ROOT, file))) { fail(`assets/icons: PNG introuvable pour ${ic.id}`); continue; }
    iconList.push({
      id: ic.id,
      name: ic.name,
      category: ic.category || 'misc',
      tags: ic.tags || [],
      description: ic.description || '',
      file
    });
  }
  // effect-specific icons also belong to the Icons tab
  const ICON_GROUP = {
    combat: 'attack', weapons: 'attack', legendary: 'attack',
    fire: 'elemental', ice: 'elemental', lightning: 'elemental', holy: 'elemental',
    dark: 'elemental', nature: 'elemental', chaos: 'elemental',
    status: 'support', utility: 'support'
  };
  for (const e of effects) {
    if (!e.icon || !e.icon.startsWith('assets/icons/effects/')) continue;
    iconList.push({
      id: e.id,
      name: e.name,
      category: ICON_GROUP[e.category] || 'elemental',
      tags: e.tags || [],
      description: e.description || '',
      file: e.icon,
      source: 'effect'
    });
  }
  fs.writeFileSync(
    ICONS_MANIFEST,
    '/* AUTO-GÉNÉRÉ par tools/build.mjs — ne pas éditer à la main. */\n' +
    'window.ICON_MANIFEST = ' + JSON.stringify({ name: 'ASSET BOOK', kind: 'icons', stats: { icons: iconList.length }, icons: iconList }, null, 2) + ';\n'
  );
  console.log(`  icons UI : ${iconList.length} icônes (skills + effets)`);
}

/* ------------------------------ mobs manifest ----------------------------- */
const MOBS_JSON = path.join(ROOT, 'assets', 'mobs', 'mobs.json');
if (fs.existsSync(MOBS_JSON)) {
  const rawMobs = readJSON(MOBS_JSON) || {};
  const mobs = [];
  for (const m of (rawMobs.mobs || [])) {
    if (!m.id || !m.name) { fail('assets/mobs/mobs.json: mob sans id/nom'); continue; }
    if (!fs.existsSync(path.join(ROOT, m.file))) { fail(`assets/mobs: PNG introuvable pour ${m.id}`); continue; }
    mobs.push({
      id: m.id, name: m.name, kind: m.kind || 'mob', tags: m.tags || [],
      description: m.description || '', file: m.file
    });
  }
  fs.writeFileSync(
    path.join(WEB, 'data', 'mobs.js'),
    '/* AUTO-GÉNÉRÉ par tools/build.mjs — ne pas éditer à la main. */\n' +
    'window.MOB_MANIFEST = ' + JSON.stringify({ name: 'ASSET BOOK', kind: 'mobs', stats: { mobs: mobs.length }, mobs }, null, 2) + ';\n'
  );
  console.log(`  mobs     : ${mobs.length} mobs — web/data/mobs.js`);
}

/* ------------------------------- CATALOG.md ------------------------------- */
const lines = [];
lines.push('# Catalogue — Effets 2D');
lines.push('');
lines.push(`> Généré par \`tools/build.mjs\` le ${new Date().toISOString().slice(0, 10)} · ${stats.effects} effets · ${stats.categories} catégories · ${stats.totalDuration} s cumulées.`);
lines.push('');
lines.push('Chaque effet vit dans son dossier : `meta.json` décrit la carte du catalogue, `<slug>.js` contient l\'implémentation Canvas 2D (stage logique 320×180, temps normalisé 0→1).');
lines.push('');
for (const cat of categories) {
  const list = effects.filter((e) => e.category === cat.key);
  lines.push(`## ${cat.label} (${list.length})`);
  lines.push('');
  if (cat.blurb) { lines.push(cat.blurb); lines.push(''); }
  if (!list.length) { lines.push('_À venir._'); lines.push(''); continue; }
  lines.push('| Effet | id | Durée | Couleurs | Impacts (0→1) | Son | Fichier |');
  lines.push('| --- | --- | --- | --- | --- | --- | --- |');
  for (const e of list) {
    const imp = e.impact.times.length
      ? e.impact.times.map((t) => (typeof t === 'number' ? t : t.t)).join(' · ')
      : '—';
    lines.push(`| **${e.name}** — ${e.description} | \`${e.id}\` | ${e.duration}s | \`${e.colors.primary}\` \`${e.colors.secondary}\` | ${imp} | ${e.sfx} | \`${e.file}\` |`);
  }
  lines.push('');
}
lines.push('## Paramètres runtime');
lines.push('');
lines.push('| Option | Type | Défaut | Rôle |');
lines.push('| --- | --- | --- | --- |');
lines.push('| `colors` | `[hex, hex]` | `meta.colors` | 2 codes max, repeints sur tout l\'effet. |');
lines.push('| `hits` | 1–16 | `impact.count` | Répète l\'effet N fois, chaque passe a son impact. |');
lines.push('| `spread` | 0–120 px | `impact.spread` | Dispersion des positions et de la rotation de départ des coups. |');
lines.push('| `damage` | bool | `false` | Dessine un damage text au moment de chaque impact. |');
lines.push('| `sfx` (fiche) | bool | `false` | Joue le bruitage synthétisé à chaque impact. |');
lines.push('');
lines.push('```js');
lines.push('fx.onImpact(({ index, time, x, y }) => { /* ton moteur : dégâts, son, hitstop */ });');
lines.push('fx.impacts(); // [{ index, time, x, y, value }]');
lines.push('```');
lines.push('');
lines.push('## Intégration');
lines.push('');
lines.push('```html');
lines.push('<script src="web/js/core.js"></script>');
lines.push('<script src="assets/effects/2d/combat/slash-arc/slash-arc.js"></script>');
lines.push('<script>');
lines.push('  const p = EffectLab.player(canvas, { id: "slash-arc", duration: 0.45, blend: "lighter" }, { loop: true });');
lines.push('  p.play();');
lines.push('</script>');
lines.push('```');
lines.push('');
fs.writeFileSync(CATALOG, lines.join('\n'));

/* --------------------------- inject script tags --------------------------- */
let html = fs.readFileSync(INDEX, 'utf8');
const START = '<!-- EFFECTS:START -->';
const END = '<!-- EFFECTS:END -->';
const i0 = html.indexOf(START);
const i1 = html.indexOf(END);
if (i0 === -1 || i1 === -1 || i1 < i0) {
  console.error(`✗ Marqueurs ${START} / ${END} absents de web/index.html`);
  process.exit(1);
}
const tags = effects
  .map((e) => `<script src="../${e.file}"></script>`)
  .join('\n    ');
html = html.slice(0, i0 + START.length) + '\n    ' + tags + '\n    ' + html.slice(i1);
fs.writeFileSync(INDEX, html);

/* --------------------------- deploy bundle -------------------------------- */
const PUBLIC = path.join(ROOT, 'public');
fs.rmSync(PUBLIC, { recursive: true, force: true });
fs.mkdirSync(PUBLIC, { recursive: true });

const copyDir = (src, dest) => {
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const from = path.join(src, entry.name);
    const to = path.join(dest, entry.name);
    if (entry.isDirectory()) copyDir(from, to);
    else fs.copyFileSync(from, to);
  }
};

// gallery at the root of the bundle, assets next to it: all ../assets links resolve
copyDir(WEB, PUBLIC);
copyDir(path.join(ROOT, 'assets'), path.join(PUBLIC, 'assets'));
if (fs.existsSync(path.join(ROOT, '3d', 'glb'))) {
  copyDir(path.join(ROOT, '3d', 'glb'), path.join(PUBLIC, '3d', 'glb'));
}
if (fs.existsSync(path.join(ROOT, '3d', 'procedural'))) {
  copyDir(path.join(ROOT, '3d', 'procedural'), path.join(PUBLIC, '3d', 'procedural'));
}
for (const file of ['README.md', 'llms.txt', 'LICENSE', '3d/CATALOG.md']) {
  const src = path.join(ROOT, file);
  if (fs.existsSync(src)) {
    const dest = path.join(PUBLIC, file);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.copyFileSync(src, dest);
  }
}
fs.mkdirSync(path.join(PUBLIC, 'docs'), { recursive: true });
for (const file of ['preview.png', 'icons.png', 'mobs-facing.png']) {
  fs.copyFileSync(path.join(ROOT, 'docs', file), path.join(PUBLIC, 'docs', file));
}
let bundleFiles = 0;
const countFiles = (dir) => {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) countFiles(path.join(dir, entry.name));
    else bundleFiles++;
  }
};
countFiles(PUBLIC);

console.log(`✓ ${stats.effects} effets dans ${stats.categories} catégories — ${stats.totalDuration}s`);
console.log(`  manifest : web/data/manifest.js`);
console.log(`  voxels   : ${blocks.length} blocs — web/data/voxels.js`);
if (props3d.length) console.log(`  props 3d : ${props3d.length} GLB — web/data/props3d.js + 3d/CATALOG.md`);
if (procTiles.length) console.log(`  proc 3d  : ${procTiles.length} modules · ${procThemes.length} themes — web/data/temple3d.js`);
if (iconList.length) console.log(`  icons    : ${iconList.length} PNG — web/data/icons.js`);
console.log(`  catalogue: assets/effects/2d/CATALOG.md`);
console.log(`  index    : ${effects.length} balises <script> injectées`);
console.log(`  bundle   : public/ (${bundleFiles} fichiers, prêt pour Vercel)`);
for (const w of warnings) console.log('  ! ' + w);
