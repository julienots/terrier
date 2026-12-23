"""Prepare the Poly Haven scans (CC0) for a phone.

Usage: python tools/scans.py <folder of downloaded glTF models> <output folder>
Needs the bpy, numpy and pillow packages. Every model is scaled to garden units
(40 units to a metre), merged, decimated, centred on the ground and quantised.
"""
import sys, os, json, math, zlib
import bpy, numpy as np
from mathutils import Matrix, Vector
from PIL import Image

src, out = sys.argv[1], sys.argv[2]
U = 40.0
# name: source model, triangles, texture size, options
ITEMS = {
    'gnome': ('garden_gnome', 3600, 512, {}),
    'boots': ('rubber_boots', 3200, 512, {'take': 'rubber_boots'}),
    'pot': ('planter_pot_clay', 1500, 512, {}),
    'ball': ('baseball_01', 700, 256, {}),
    'basket': ('wicker_basket_01', 4200, 512, {}),
    'apple': ('food_apple_01', 600, 256, {}),
    'pears': ('food_pears_asian_01', 1100, 256, {}),
    'ship': ('dutch_ship_medium', 9000, 512, {'scale': 0.115}),
    'duck': ('rubber_duck_toy', 1500, 256, {'center': 1}),
    'pier': ('modular_wooden_pier', 2600, 512, {'scale': 0.2, 'pick': ['section_02']}),
    'toolbox': ('metal_toolbox', 3000, 512, {'scale': 1.25}),
    'hammer': ('cross_pein_hammer', 1200, 256, {'scale': 1.6}),
    'saw': ('handsaw_wood', 1400, 256, {}),
    'oil': ('oil_tin', 1400, 256, {}),
    'can': ('can_rusted', 1200, 256, {}),
    'lamp': ('Lantern_01', 4200, 512, {}),
    'spade': ('rusted_spade_01', 1800, 512, {}),
    'cat': ('concrete_cat_statue', 3000, 512, {}),
    'stump': ('tree_stump_01', 3600, 512, {}),
    'log': ('dead_tree_trunk_02', 3800, 512, {'scale': 0.55}),
    'bucket': ('wooden_bucket_01', 2600, 512, {}),
    'trowel': ('trowel_01', 1300, 256, {}),
    'tyre': ('old_tyre', 1500, 256, {}),
    'tea': ('tea_set_01', 5000, 512, {'pick': ['teapot', 'cup_small_01', 'circular_04', 'sugar'], 'moves': {'circular_04': (-1, -9, 0), 'teapot_01_lid': (0, 0, 4.0), 'cup_01_lid': (3.4, -2.8, 0), 'cup_small_01': (-1, 0, 0.35)}}),
    'books': ('book_encyclopedia_set_01', 3000, 512, {'pick': ['0' + str(i) for i in range(1, 9)]}),
    'watch': ('vintage_pocket_watch', 3200, 256, {}),
    'watering': ('watering_can_metal_01', 2600, 512, {}),
    'barrel': ('wooden_barrels_01', 3400, 512, {'pick': ['barrel01']}),
    'rock0': ('rock_moss_set_02', 620, 512, {'unit': 1, 'part': 1}),
    'rock1': ('rock_moss_set_01', 560, 512, {'unit': 1, 'part': 0}),
    'rock2': ('rock_moss_set_01', 560, 512, {'unit': 1, 'part': 3}),
    'pebble': ('stone_01', 160, 256, {'unit': 1}),
    'roots': ('root_cluster_01', 3200, 512, {'unit': 1}),
    'branch': ('dry_branches_medium_01', 700, 256, {'part': 0}),
    'fern': ('fern_02', 1100, 512, {'part': 0, 'alpha': 1, 'scale': 0.42}),
    'dandelion': ('dandelion_01', 1300, 512, {'part': 0, 'alpha': 1, 'scale': 1.3}),
    'nettle': ('nettle_plant', 1100, 512, {'part': 0, 'alpha': 1, 'scale': 1.0}),
    'dock': ('weed_plant_02', 760, 512, {'part': 0, 'alpha': 1, 'scale': 1.0}),
    'sorrel': ('shrub_sorrel_01', 420, 256, {'part': 0, 'alpha': 1, 'scale': 1.6}),
    'periwinkle': ('periwinkle_plant', 1300, 512, {'part': 0, 'alpha': 1, 'scale': 0.55}),
    'gazania': ('flower_gazania', 1100, 512, {'part': 0, 'alpha': 1, 'scale': 0.5}),
    'empodium': ('flower_empodium', 600, 512, {'part': 0, 'alpha': 1, 'scale': 0.7}),
}
only = sys.argv[3].split(',') if len(sys.argv) > 3 else None
blob, entries = bytearray(), {}
texdone = {}

def push(a):
    while len(blob) % 4: blob.append(0)
    o = len(blob); blob.extend(a.tobytes()); return [o, int(a.size)]

def box(a, r):
    for ax in (0, 1):
        n = a.shape[ax]
        c = np.concatenate([np.zeros_like(a.take([0], ax)), a.cumsum(ax)], ax)
        i = np.arange(n)
        a = c.take(np.minimum(i + r + 1, n), ax) - c.take(np.maximum(i - r, 0), ax)
    return a / (2 * r + 1) ** 2

def basecolor(mat):
    for n in mat.node_tree.nodes if mat and mat.node_tree else []:
        if n.type == 'BSDF_PRINCIPLED':
            ins = n.inputs['Base Color']
            c = tuple(ins.default_value)[:3]
            def follow(sock):
                for l in sock.links:
                    if l.from_node.type == 'TEX_IMAGE': return l.from_node.image
                    for i in l.from_node.inputs:
                        r = follow(i)
                        if r: return r
            return follow(ins), c
    return None, (.5, .5, .5)

for name, (model, tris, size, o) in ITEMS.items():
    if only and name not in only: continue
    bpy.ops.wm.read_factory_settings(use_empty=True)
    folder = f'{src}/{model}'
    bpy.ops.import_scene.gltf(filepath=f'{folder}/{model}.gltf', merge_vertices=True)
    meshes = [x for x in bpy.data.objects if x.type == 'MESH']
    meshes.sort(key=lambda x: x.name)
    if 'part' in o:
        meshes = [meshes[o['part']]]
    if o.get('take') == 'rubber_boots':
        meshes = [m for m in meshes if 'dirty' not in m.name.lower()][:2]
    if 'pick' in o:
        meshes = [m for m in meshes if any(k in m.name for k in o['pick'])]
    for k, v in o.get('moves', {}).items():
        for m in meshes:
            if m.name.endswith(k): m.matrix_world = Matrix.Translation(Vector(v) / U) @ m.matrix_world
    bpy.context.view_layer.update()
    # One material per item: put the textures of a composite side by side.
    mats = []
    for m in meshes:
        for s in m.material_slots:
            if s.material and s.material not in mats: mats.append(s.material)
    P, N, T, I = [], [], [], []
    base = 0
    for m in meshes:
        dg = bpy.context.evaluated_depsgraph_get()
        total = sum(len(x.data.loop_triangles) or len(x.data.polygons) * 1 for x in meshes)
        if total > tris:
            mod = m.modifiers.new('d', 'DECIMATE'); mod.ratio = max(0.004, tris / total)
            mod.use_collapse_triangulate = True
        dg.update()
        ev = m.evaluated_get(dg); me = ev.to_mesh(); me.calc_loop_triangles()
        mw = m.matrix_world
        nm = mw.to_3x3().inverted().transposed()
        uv = me.uv_layers.active.data if me.uv_layers.active else None
        cn = me.corner_normals
        for t in me.loop_triangles:
            slot = m.material_slots[t.material_index].material if m.material_slots else None
            k = mats.index(slot) if slot in mats else 0
            for li in t.loops:
                v = mw @ me.vertices[me.loops[li].vertex_index].co
                n = (nm @ cn[li].vector).normalized()
                P.append((v.x, v.z, -v.y)); N.append((n.x, n.z, -n.y))
                u = uv[li].uv if uv else (0.5, 0.5)
                T.append((u[0], u[1], k))
    P = np.array(P, float) * U * o.get('scale', 1); N = np.array(N, float); T = np.array(T, float)
    lo, hi = P.min(0), P.max(0)
    mid = (lo + hi) / 2
    P -= [mid[0], mid[1] if o.get('unit') or o.get('center') else lo[1], mid[2]]
    if o.get('unit'):
        P /= max(hi[0] - lo[0], hi[2] - lo[2]) / 2
    if name in ('hammer', 'saw', 'trowel', 'spade') and False: pass
    # Atlas of the materials
    nk = max(1, len(mats))
    cols = 1 if nk == 1 else 2
    rows = math.ceil(nk / cols)
    tex = None
    images = [basecolor(m) for m in mats] or [(None, (.5, .5, .5))]
    sig = (model, size, nk)
    if sig in texdone: tex = texdone[sig]
    else:
        W = size
        diff = Image.new('RGB', (W * cols, W * rows)); norm = Image.new('RGB', (W * cols, W * rows), (128, 128, 255))
        for k, (im, c) in enumerate(images):
            at = ((k % cols) * W, (k // cols) * W)
            if im:
                f = os.path.basename(bpy.path.abspath(im.filepath))
                f = f'{folder}/textures/{f}'
                a = Image.open(f).convert('RGB').resize((W, W), Image.LANCZOS)
                if o.get('alpha') or 'sails' in f:
                    al = Image.open(f'{folder}/alpha.png').convert('L').resize((W, W), Image.LANCZOS)
                    if diff.mode == 'RGB': diff = diff.convert('RGBA'); diff.putalpha(255)
                    # Bleed the leaf colour outwards, then store the mask.
                    arr = np.asarray(a, float); w = (np.asarray(al, float) / 255)[..., None] ** 2
                    acc, wt = arr * w, w.copy()
                    fill = acc.reshape(-1, 3).sum(0) / max(1, wt.sum())
                    col, known = np.where(w > .5, arr, fill), w > .5
                    for r in (2, 6, 18):
                        A, B = box(acc, r), box(wt, r)
                        col = np.where(~known & (B > .02), A / np.maximum(B, .02), col)
                        known |= B > .02
                    a = Image.merge('RGBA', [*Image.fromarray(np.clip(col, 0, 255).astype('u1')).split(), al])
                diff.paste(a, at)
                fn = f.replace('_diff_', '_nor_gl_')
                if os.path.exists(fn): norm.paste(Image.open(fn).convert('RGB').resize((W, W), Image.LANCZOS), at)
            else:
                c = tuple(int(255 * x ** (1 / 2.2)) for x in c)
                diff.paste(c, (*at, at[0] + W, at[1] + W))
        big = max(diff.size)
        if big > 1024: diff = diff.resize((diff.width * 1024 // big, diff.height * 1024 // big)); norm = norm.resize(diff.size)
        tex = f'{model}_{size}'
        diff.save(f'{out}/{tex}.webp', quality=80, method=6)
        plain = o.get('alpha')
        if not plain: norm.resize((norm.width // 1, norm.height // 1)).save(f'{out}/{tex}_n.webp', quality=74, method=6)
        texdone[sig] = tex
    k = T[:, 2]
    uvx = np.mod(T[:, 0], 1.00001) if nk > 1 else T[:, 0]
    uvy = np.mod(1 - T[:, 1], 1.00001) if nk > 1 else 1 - T[:, 1]
    uvx = (uvx + k % cols) / cols; uvy = (uvy + k // cols) / rows
    # Weld identical corners
    scale = float(np.abs(P).max())
    q = np.round(P / scale * 32767).astype('i2')
    n8 = np.round(N * 127).astype('i1')
    ulo, uhi = min(uvx.min(), uvy.min(), 0), max(uvx.max(), uvy.max(), 1)
    u16 = np.round((np.stack([uvx, uvy], 1) - ulo) / (uhi - ulo) * 65535).astype('u2')
    n6 = np.round(N * 12).astype('i4')
    key = np.concatenate([q.astype('i4'), n6, (u16 // 24).astype('i4')], 1)
    _, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True)
    inv = inv.reshape(-1)
    tri = inv.reshape(-1, 3); tri = tri[(tri[:, 0] != tri[:, 1]) & (tri[:, 1] != tri[:, 2]) & (tri[:, 0] != tri[:, 2])]
    # Reorder vertices by first use: better cache and better compression
    order = -np.ones(len(first), int); seq = []
    for t in tri.reshape(-1):
        if order[t] < 0: order[t] = len(seq); seq.append(t)
    first = first[seq]; tri = order[tri]
    assert len(first) < 65536, name
    entries[name] = dict(s=round(scale, 5), uv=[round(float(ulo), 5), round(float(uhi - ulo), 5)], tex=tex, alpha=bool(o.get('alpha') or name == 'ship'), n=not o.get('alpha'),
        p=push(q[first]), nr=push(n8[first]), t=push(u16[first]), i=push(tri.astype('u2').reshape(-1)),
        size=[round(float(x), 2) for x in (P.max(0) - P.min(0))])
    print(name, len(tri), 'tri', len(first), 'v', entries[name]['size'], tex, flush=True)
tag = 'part' if only else 'scans'
open(f'{out}/{tag}.bin', 'wb').write(zlib.compress(bytes(blob), 9))
json.dump(entries, open(f'{out}/{tag}.json', 'w'), separators=(',', ':'))
print('pack', len(blob), os.path.getsize(f'{out}/{tag}.bin'))
