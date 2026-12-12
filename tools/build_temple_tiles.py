"""Generate the modular temple tile GLB set without Blender.

Outputs:
  3d/temple/glb/<slug>.glb
  3d/temple/tiles.json

The files are intentionally tiny glTF binaries: textured triangle meshes readable by
web/js/glb.js and valid enough for standard glTF viewers/importers.
"""
import io
import json
import math
import os
import random
import struct
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PROC_ROOT = os.path.join(ROOT, '3d', 'procedural')


def hex_rgb(h):
    h = h.lstrip('#')
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


def texture_png(hexcol, seed):
    base = hex_rgb(hexcol)
    rnd = random.Random(seed)
    img = Image.new('RGB', (32, 32))
    px = img.load()
    blocks = {}
    for by in range(8):
        for bx in range(8):
            blocks[(bx, by)] = 1.0 + (rnd.random() - 0.5) * 0.14
    for y in range(32):
        for x in range(32):
            f = blocks[(x // 4, y // 4)]
            px[x, y] = tuple(max(0, min(255, round(c * f))) for c in base)
    out = io.BytesIO()
    img.save(out, format='PNG', optimize=True)
    return out.getvalue()


class Builder:
    def __init__(self):
        self.parts = []

    def add_part(self, mat, positions, uvs, indices):
        self.parts.append({
            'material': mat,
            'positions': positions,
            'uvs': uvs,
            'indices': indices
        })

    def quad(self, mat, verts, uvscale=1.0):
        start_len = sum(len(p['positions']) // 3 for p in self.parts)
        positions = []
        uvs = []
        indices = []
        uvcoords = [(0, 0), (uvscale, 0), (uvscale, uvscale), (0, uvscale)]
        for i, v in enumerate(verts):
            positions.extend(v)
            uvs.extend(uvcoords[i])
        indices.extend([0, 1, 2, 0, 2, 3])
        self.add_part(mat, positions, uvs, indices)

    def cube(self, mat, center, size):
        cx, cy, cz = center
        sx, sy, sz = [v / 2 for v in size]
        x0, x1 = cx - sx, cx + sx
        y0, y1 = cy - sy, cy + sy
        z0, z1 = cz - sz, cz + sz
        quads = [
            [(x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)],
            [(x1, y0, z0), (x0, y0, z0), (x0, y1, z0), (x1, y1, z0)],
            [(x1, y0, z1), (x1, y0, z0), (x1, y1, z0), (x1, y1, z1)],
            [(x0, y0, z0), (x0, y0, z1), (x0, y1, z1), (x0, y1, z0)],
            [(x0, y1, z1), (x1, y1, z1), (x1, y1, z0), (x0, y1, z0)],
            [(x0, y0, z0), (x1, y0, z0), (x1, y0, z1), (x0, y0, z1)]
        ]
        positions, uvs, indices = [], [], []
        for q in quads:
            base = len(positions) // 3
            uvcoords = [(0, 0), (1, 0), (1, 1), (0, 1)]
            for i, v in enumerate(q):
                positions.extend(v)
                uvs.extend(uvcoords[i])
            indices.extend([base, base + 1, base + 2, base, base + 2, base + 3])
        self.add_part(mat, positions, uvs, indices)

    def cylinder(self, mat, center, radius, height, segments=10, radius_top=None, phase=0):
        cx, cy, cz = center
        rt = radius if radius_top is None else radius_top
        y0, y1 = cy - height / 2, cy + height / 2
        positions, uvs, indices = [], [], []
        for i in range(segments):
            a0 = phase + i * math.pi * 2 / segments
            a1 = phase + (i + 1) * math.pi * 2 / segments
            x00, z00 = cx + math.cos(a0) * radius, cz + math.sin(a0) * radius
            x01, z01 = cx + math.cos(a1) * radius, cz + math.sin(a1) * radius
            x10, z10 = cx + math.cos(a0) * rt, cz + math.sin(a0) * rt
            x11, z11 = cx + math.cos(a1) * rt, cz + math.sin(a1) * rt
            base = len(positions) // 3
            for v in [(x00, y0, z00), (x01, y0, z01), (x11, y1, z11), (x10, y1, z10)]:
                positions.extend(v)
            uvs.extend([i / segments, 0, (i + 1) / segments, 0, (i + 1) / segments, 1, i / segments, 1])
            indices.extend([base, base + 1, base + 2, base, base + 2, base + 3])
            # simple fan caps
            cb = len(positions) // 3
            positions.extend([cx, y0, cz, x01, y0, z01, x00, y0, z00])
            uvs.extend([0.5, 0.5, 1, 1, 0, 1])
            indices.extend([cb, cb + 1, cb + 2])
            ct = len(positions) // 3
            positions.extend([cx, y1, cz, x10, y1, z10, x11, y1, z11])
            uvs.extend([0.5, 0.5, 0, 1, 1, 1])
            indices.extend([ct, ct + 1, ct + 2])
        self.add_part(mat, positions, uvs, indices)

    def roof_prism(self, mat, length=2.0, width=1.05, height=0.45, y=0.0):
        lx, w = length / 2, width / 2
        # triangular prism along X, ridge at z=0
        a = (-lx, y, -w); b = (-lx, y, w); c = (-lx, y + height, 0)
        d = (lx, y, -w); e = (lx, y, w); f = (lx, y + height, 0)
        positions, uvs, indices = [], [], []
        quads = [
            [a, d, f, c],  # rear slope
            [b, c, f, e],  # front slope
            [a, b, e, d],  # underside
        ]
        for q in quads:
            base = len(positions) // 3
            for i, v in enumerate(q):
                positions.extend(v)
                uvs.extend([(0, 0), (1, 0), (1, 1), (0, 1)][i])
            indices.extend([base, base + 1, base + 2, base, base + 2, base + 3])
        for tri in [(a, c, b), (d, e, f)]:
            base = len(positions) // 3
            for v in tri:
                positions.extend(v)
            uvs.extend([0, 0, 0.5, 1, 1, 0])
            indices.extend([base, base + 1, base + 2])
        self.add_part(mat, positions, uvs, indices)


def add_accessor(writer, values, component_type, acc_type, target, fmt):
    raw = struct.pack('<' + fmt * len(values), *values)
    writer.align()
    offset = len(writer.bin)
    writer.bin.extend(raw)
    writer.align()
    writer.json['bufferViews'].append({
        'buffer': 0,
        'byteOffset': offset,
        'byteLength': len(raw),
        **({'target': target} if target else {})
    })
    bv = len(writer.json['bufferViews']) - 1
    comp_count = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3}[acc_type]
    accessor = {
        'bufferView': bv,
        'componentType': component_type,
        'count': len(values) // comp_count,
        'type': acc_type
    }
    if acc_type == 'VEC3' and component_type == 5126:
        xs, ys, zs = values[0::3], values[1::3], values[2::3]
        accessor['min'] = [min(xs), min(ys), min(zs)]
        accessor['max'] = [max(xs), max(ys), max(zs)]
    writer.json['accessors'].append(accessor)
    return len(writer.json['accessors']) - 1


class GLBWriter:
    def __init__(self, materials):
        self.bin = bytearray()
        self.json = {
            'asset': {'version': '2.0', 'generator': 'assetbook-temple-tiles'},
            'scene': 0,
            'scenes': [{'nodes': []}],
            'nodes': [],
            'meshes': [],
            'materials': [],
            'textures': [],
            'images': [],
            'bufferViews': [],
            'accessors': []
        }
        self.material_indices = {}
        for key, color in materials.items():
            png = texture_png(color, 1000 + len(self.bin) + len(key))
            self.align()
            off = len(self.bin)
            self.bin.extend(png)
            self.align()
            self.json['bufferViews'].append({'buffer': 0, 'byteOffset': off, 'byteLength': len(png)})
            self.json['images'].append({'mimeType': 'image/png', 'bufferView': len(self.json['bufferViews']) - 1})
            img_idx = len(self.json['images']) - 1
            self.json['textures'].append({'source': img_idx})
            tex_idx = len(self.json['textures']) - 1
            self.json['materials'].append({
                'name': key,
                'pbrMetallicRoughness': {
                    'baseColorTexture': {'index': tex_idx},
                    'metallicFactor': 0.0,
                    'roughnessFactor': 0.9
                }
            })
            self.material_indices[key] = len(self.json['materials']) - 1

    def align(self):
        while len(self.bin) % 4:
            self.bin.append(0)

    def mesh_part(self, name, part):
        pa = add_accessor(self, part['positions'], 5126, 'VEC3', 34962, 'f')
        ua = add_accessor(self, part['uvs'], 5126, 'VEC2', 34962, 'f')
        ia = add_accessor(self, part['indices'], 5123, 'SCALAR', 34963, 'H')
        self.json['meshes'].append({
            'name': name,
            'primitives': [{
                'attributes': {'POSITION': pa, 'TEXCOORD_0': ua},
                'indices': ia,
                'material': self.material_indices[part['material']]
            }]
        })
        mesh_idx = len(self.json['meshes']) - 1
        self.json['nodes'].append({'name': name, 'mesh': mesh_idx})
        self.json['scenes'][0]['nodes'].append(len(self.json['nodes']) - 1)

    def write(self, builder, path):
        for i, part in enumerate(builder.parts):
            self.mesh_part('part-%02d-%s' % (i, part['material']), part)
        self.json['buffers'] = [{'byteLength': len(self.bin)}]
        json_bytes = json.dumps(self.json, separators=(',', ':')).encode('utf-8')
        while len(json_bytes) % 4:
            json_bytes += b' '
        bin_bytes = bytes(self.bin)
        total = 12 + 8 + len(json_bytes) + 8 + len(bin_bytes)
        with open(path, 'wb') as f:
            f.write(struct.pack('<III', 0x46546c67, 2, total))
            f.write(struct.pack('<II', len(json_bytes), 0x4e4f534a))
            f.write(json_bytes)
            f.write(struct.pack('<II', len(bin_bytes), 0x004e4942))
            f.write(bin_bytes)


MATS = {
    'stone': '#8f958d',
    'stone-dark': '#59625f',
    'sand': '#c8b784',
    'gold': '#d9a84e',
    'lapis': '#2f6f91',
    'shadow': '#343b42',
    'roof': '#4e8790',
    'roof-dark': '#31565f',
    'ember': '#e37c45'
}


def asset_floor():
    b = Builder()
    b.cube('stone', (0, 0.08, 0), (2, 0.16, 2))
    b.cube('stone-dark', (0, 0.171, 0), (1.86, 0.025, 1.86))
    return b


def asset_floor_ornate():
    b = Builder()
    b.cube('stone', (0, 0.08, 0), (2, 0.16, 2))
    # Keep the gold inlay clearly inside the tile so it never disappears
    # into neighboring walls, doors or pillars.
    for x, z, sx, sz in [(0, -0.72, 1.38, .07), (0, .72, 1.38, .07), (-.72, 0, .07, 1.38), (.72, 0, .07, 1.38)]:
        b.cube('gold', (x, .19, z), (sx, .05, sz))
    b.cube('lapis', (0, .205, 0), (.34, .055, .34))
    return b


def asset_wall():
    b = Builder()
    b.cube('stone', (0, .68, 0), (2, 1.28, .34))
    b.cube('stone-dark', (0, .18, 0), (2.04, .28, .42))
    b.cube('sand', (0, 1.38, 0), (2.08, .16, .44))
    for x in (-.72, 0, .72):
        b.cube('lapis', (x, .92, .181), (.12, .34, .025))
    return b


def asset_corner():
    b = Builder()
    # Canonical outside corner at the grid intersection, with two full 2-unit
    # wings extending toward +X and +Z. Rotating the module makes it replace the
    # two straight wall segments meeting at a room corner without overlap.
    b.cube('stone', (1.0, .68, 0), (2.0, 1.28, .34))
    b.cube('stone', (0, .68, 1.0), (.34, 1.28, 2.0))
    b.cube('stone', (0, .68, 0), (.48, 1.32, .48))
    b.cube('stone-dark', (1.0, .18, 0), (2.04, .28, .42))
    b.cube('stone-dark', (0, .18, 1.0), (.42, .28, 2.04))
    b.cube('sand', (1.0, 1.38, 0), (2.08, .16, .44))
    b.cube('sand', (0, 1.38, 1.0), (.44, .16, 2.08))
    b.cube('gold', (0, 1.42, 0), (.52, .2, .52))
    b.cube('lapis', (1.0, .92, .181), (.12, .34, .025))
    b.cube('lapis', (.181, .92, 1.0), (.025, .34, .12))
    return b

def asset_door():
    b = Builder()
    b.cube('stone', (-.78, .7, 0), (.44, 1.4, .42))
    b.cube('stone', (.78, .7, 0), (.44, 1.4, .42))
    b.cube('stone', (0, 1.38, 0), (2.0, .28, .42))
    b.cube('gold', (0, 1.18, .02), (1.2, .12, .46))
    b.cube('lapis', (-.78, .82, .23), (.16, .46, .035))
    b.cube('lapis', (.78, .82, .23), (.16, .46, .035))
    return b


def asset_pillar():
    b = Builder()
    b.cube('stone-dark', (0, .1, 0), (.82, .2, .82))
    b.cylinder('stone', (0, .78, 0), .24, 1.2, segments=10)
    b.cylinder('sand', (0, .26, 0), .32, .16, segments=10)
    b.cube('sand', (0, 1.43, 0), (.72, .2, .72))
    b.cube('gold', (0, 1.55, 0), (.5, .06, .5))
    return b


def asset_pillar_broken():
    b = Builder()
    b.cube('stone-dark', (0, .1, 0), (.82, .2, .82))
    b.cylinder('stone', (0, .48, 0), .25, .68, segments=9, radius_top=.2)
    b.cube('stone-dark', (.38, .14, .34), (.28, .18, .24))
    b.cube('stone', (-.32, .1, .28), (.2, .13, .18))
    return b


def asset_roof_edge():
    b = Builder()
    b.roof_prism('roof', length=2.0, width=1.05, height=.42, y=0)
    b.cube('roof-dark', (0, .02, 0), (2.06, .08, 1.1))
    b.cube('gold', (0, .44, 0), (2.04, .055, .08))
    return b


def asset_roof_corner():
    b = Builder()
    b.cube('roof-dark', (0, .06, 0), (1.25, .12, 1.25))
    b.cylinder('roof', (0, .34, 0), .78, .5, segments=4, radius_top=.12, phase=math.pi / 4)
    b.cylinder('gold', (0, .62, 0), .1, .12, segments=4, phase=math.pi / 4)
    return b


def asset_roof_fill():
    b = Builder()
    b.cube('roof', (0, .08, 0), (2.0, .16, 2.0))
    # Shingle/ridge lines keep the tile readable when repeated over a house or hall.
    for z in (-.62, 0, .62):
        b.cube('roof-dark', (0, .175, z), (1.96, .045, .09))
    b.cube('gold', (0, .2, 0), (.12, .05, 1.82))
    return b


def asset_stairs():
    b = Builder()
    for i in range(4):
        z = -.75 + i * .5
        y = .08 + i * .13
        b.cube('stone', (0, y / 2, z), (1.7, y, .5))
        b.cube('sand', (0, y + .015, z - .17), (1.72, .03, .14))
    return b


def asset_altar():
    b = Builder()
    b.cube('stone-dark', (0, .16, 0), (1.15, .32, .72))
    b.cube('stone', (0, .52, 0), (.9, .55, .56))
    b.cube('gold', (0, .83, 0), (1.05, .12, .68))
    b.cylinder('lapis', (0, 1.03, 0), .18, .34, segments=6, radius_top=.08)
    b.cube('ember', (0, 1.24, 0), (.16, .12, .16))
    return b


THEMES = {
    'temple': {
        'label': 'Temple',
        'color': '#e7c37d',
        'description': 'Sandstone ceremonial temple kit with lapis and gold accents.',
        'mats': {
            'stone': '#8f958d', 'stone-dark': '#59625f', 'sand': '#c8b784',
            'gold': '#d9a84e', 'lapis': '#2f6f91', 'shadow': '#343b42',
            'roof': '#4e8790', 'roof-dark': '#31565f', 'grass': '#6fa84e', 'ember': '#e37c45'
        }
    },
    'chateau': {
        'label': 'Castle',
        'color': '#9ba8bc',
        'description': 'Grey stone castle kit with slate roofs, battlements and red banners.',
        'mats': {
            'stone': '#858e96', 'stone-dark': '#535d68', 'sand': '#b2b8bd',
            'gold': '#b84646', 'lapis': '#355f8d', 'shadow': '#303844',
            'roof': '#5b7596', 'roof-dark': '#3c516c', 'grass': '#648f51', 'ember': '#e38b45'
        }
    },
    'grotte': {
        'label': 'Cave',
        'color': '#74d1c7',
        'description': 'Dark cave kit with rough rock, crystal inlays and mineral ridges.',
        'mats': {
            'stone': '#70766d', 'stone-dark': '#454a44', 'sand': '#858171',
            'gold': '#8fc8d6', 'lapis': '#58c9bd', 'shadow': '#262b28',
            'roof': '#59625c', 'roof-dark': '#3a413d', 'grass': '#51694d', 'ember': '#a76be8'
        }
    },
    'foret': {
        'label': 'Forest',
        'color': '#79b96b',
        'description': 'Mossy forest ruin kit with bark pillars, leaf cover and amber details.',
        'mats': {
            'stone': '#718065', 'stone-dark': '#46543d', 'sand': '#9a835a',
            'gold': '#d2ad55', 'lapis': '#4b9a58', 'shadow': '#3a3128',
            'roof': '#587e3f', 'roof-dark': '#38572f', 'grass': '#4f9948', 'ember': '#eda44b'
        }
    },
    'village': {
        'label': 'Village',
        'color': '#d69b64',
        'description': 'Timber-and-plaster village kit with terracotta roofs and cobbled floors.',
        'mats': {
            'stone': '#b5a783', 'stone-dark': '#6c513e', 'sand': '#d0bd91',
            'gold': '#c78342', 'lapis': '#547c9d', 'shadow': '#463326',
            'roof': '#9c5b40', 'roof-dark': '#67392d', 'grass': '#68a94f', 'ember': '#eaa84f'
        }
    }
}

BASE_ASSETS = [
    ('floor', 'floor tile', 'floor', 'A 2×2 modular floor tile.', asset_floor),
    ('floor-ornate', 'ornate floor', 'floor', 'Decorated floor tile with inset trim and a colored center.', asset_floor_ornate),
    ('wall', 'straight wall', 'wall', 'Straight 2-unit wall segment with capstone and inset details.', asset_wall),
    ('wall-corner', 'wall corner', 'wall', 'L-shaped corner module replacing two meeting wall segments.', asset_corner),
    ('door', 'door frame', 'door', 'Open doorway with lintel and accent trim.', asset_door),
    ('pillar', 'pillar', 'pillar', 'Full vertical support with base, shaft and capital.', asset_pillar),
    ('pillar-broken', 'broken pillar', 'pillar', 'Ruined support variant with rubble.', asset_pillar_broken),
    ('roof-edge', 'roof edge', 'roof', 'Straight sloped roof edge sized for a 2-unit wall segment.', asset_roof_edge),
    ('roof-corner', 'roof corner', 'roof', 'Pyramidal corner cap joining two roof edges.', asset_roof_corner),
    ('roof-fill', 'roof plate', 'roof', 'Repeating 2×2 roof plate used to cover houses and halls.', asset_roof_fill),
    ('stairs', 'stairs', 'floor', 'Four-step stair module for entrances and raised areas.', asset_stairs),
    ('altar', 'altar', 'decor', 'Boss/treasure room focal prop with crystal and ember crown.', asset_altar),
]


def decorate_theme(b, theme, base):
    """Small shape accents so each palette reads as a real kit, not only a recolor."""
    # Outdoor biome kits use the same floor module as a terrain tile: a thin grass
    # cap makes grass readable, while per-cell tinting turns it into paths, water,
    # dirt, farms and snow without needing extra meshes.
    if base == 'floor' and theme in ('foret', 'village'):
        b.cube('grass', (0, .205, 0), (1.96, .055, 1.96))
    if theme == 'chateau':
        if base == 'wall':
            for x in (-.72, 0, .72):
                b.cube('stone-dark', (x, 1.56, 0), (.28, .28, .46))
        elif base == 'wall-corner':
            for x in (.35, 1.15, 1.85):
                b.cube('stone-dark', (x, 1.56, 0), (.26, .26, .46))
            for z in (.35, 1.15, 1.85):
                b.cube('stone-dark', (0, 1.56, z), (.46, .26, .26))
        elif base == 'door':
            b.cube('gold', (0, .92, .245), (.34, .58, .035))
    elif theme == 'grotte':
        if base in ('wall', 'wall-corner'):
            b.cylinder('lapis', (-.46, .62, .22), .09, .5, segments=5, radius_top=.02)
            b.cylinder('gold', (.5, .48, .22), .07, .34, segments=5, radius_top=.02)
        elif base == 'roof-edge':
            for x in (-.62, 0, .62):
                b.cylinder('stone-dark', (x, .36, -.12), .13, .46, segments=5, radius_top=.02)
        elif base in ('pillar', 'pillar-broken'):
            b.cylinder('lapis', (.34, .25, -.24), .08, .46, segments=5, radius_top=.02)
    elif theme == 'foret':
        if base in ('wall', 'wall-corner'):
            b.cube('roof', (-.48, 1.05, .2), (.52, .16, .05))
            b.cube('roof', (.42, .74, .2), (.38, .14, .05))
        elif base == 'pillar':
            b.cube('roof', (0, 1.72, 0), (1.0, .32, 1.0))
            b.cube('roof', (0, 1.93, 0), (.68, .2, .68))
        elif base == 'roof-edge':
            b.cube('roof', (0, .53, 0), (1.75, .16, .72))
    elif theme == 'village':
        if base in ('wall', 'wall-corner'):
            for x in (-.62, .62):
                b.cube('shadow', (x, .78, .205), (.12, 1.05, .035))
            b.cube('shadow', (0, 1.17, .205), (1.65, .11, .035))
        elif base == 'door':
            b.cube('shadow', (0, 1.05, .245), (1.28, .12, .04))


def main():
    entries = []
    for theme, cfg in THEMES.items():
        out_dir = os.path.join(PROC_ROOT, theme, 'glb')
        os.makedirs(out_dir, exist_ok=True)
        for suffix, label, kind, desc, fn in BASE_ASSETS:
            slug = theme + '-' + suffix
            path = os.path.join(out_dir, slug + '.glb')
            builder = fn()
            decorate_theme(builder, theme, suffix)
            used_mats = {}
            for part in builder.parts:
                used_mats[part['material']] = cfg['mats'][part['material']]
            writer = GLBWriter(used_mats)
            writer.write(builder, path)
            entries.append({
                'id': slug,
                'name': cfg['label'] + ' ' + label,
                'kind': kind,
                'theme': theme,
                'themeLabel': cfg['label'],
                'themeColor': cfg['color'],
                'tags': [theme, 'tilable', kind],
                'description': cfg['description'] + ' ' + desc,
                'glb': '3d/procedural/' + theme + '/glb/' + slug + '.glb',
                'bytes': os.path.getsize(path)
            })
    os.makedirs(PROC_ROOT, exist_ok=True)
    manifest = os.path.join(PROC_ROOT, 'tiles.json')
    with open(manifest, 'w') as f:
        json.dump(entries, f, indent=2)
        f.write('\n')
    print('generated %d procedural tiles across %d themes' % (len(entries), len(THEMES)))


if __name__ == '__main__':
    main()
