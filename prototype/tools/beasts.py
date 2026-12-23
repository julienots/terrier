"""Sculpt the animated bodies from distance fields.

Usage: python tools/beasts.py <output folder> [names]
Every body is a list of soft shapes bound to bones. Marching cubes turn the field
into one seamless skin. Colours, fur length, combing and weights follow the shapes.
"""
import sys, json, zlib, math, os
import numpy as np
from skimage.measure import marching_cubes
import fast_simplification

out = sys.argv[1]
only = sys.argv[2].split(',') if len(sys.argv) > 2 else None
V = lambda *a: np.array(a, float)

def rgb(h):
    c = np.array([(h >> 16) & 255, (h >> 8) & 255, h & 255]) / 255
    return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
def rot(x=0, y=0, z=0):
    cx, sx, cy, sy, cz, sz = math.cos(x), math.sin(x), math.cos(y), math.sin(y), math.cos(z), math.sin(z)
    return V([1, 0, 0], [0, cx, -sx], [0, sx, cx]).reshape(3, 3) @ V([cy, 0, sy], [0, 1, 0], [-sy, 0, cy]).reshape(3, 3) @ V([cz, -sz, 0], [sz, cz, 0], [0, 0, 1]).reshape(3, 3)

class Body:
    def __init__(s): s.p, s.bones, s.cut = [], [], []
    def bone(s, name, at, parent=None):
        s.bones.append((name, V(*at), -1 if parent is None else s.id(parent))); return name
    def id(s, name): return next(i for i, b in enumerate(s.bones) if b[0] == name)
    def add(s, f, lo, hi, bone, col, k=.05, fur=.03, comb=(0, -1, 0), part=0):
        s.p.append(dict(f=f, lo=np.array(lo), hi=np.array(hi), b=s.id(bone) if isinstance(bone, str) else [(s.id(n), w) for n, w in bone], c=rgb(col) if isinstance(col, int) else col, k=k, fur=fur, comb=V(*comb), part=part))
    def cap(s, a, b, ra, rb, *r, **k):
        a, b = V(*a), V(*b); ba = b - a; L = max(1e-9, ba @ ba)
        def f(p):
            t = np.clip((p - a) @ ba / L, 0, 1)
            return np.linalg.norm(p - a - t[..., None] * ba, axis=-1) - (ra + (rb - ra) * t)
        m = max(ra, rb); s.add(f, np.minimum(a, b) - m, np.maximum(a, b) + m, *r, **k)
    def ell(s, c, r, *a, turn=None, **k):
        c, r = V(*c), V(*r); M = turn if turn is not None else np.eye(3)
        def f(p):
            q = (p - c) @ M
            k0 = np.linalg.norm(q / r, axis=-1); k1 = np.linalg.norm(q / r ** 2, axis=-1)
            return k0 * (k0 - 1) / np.maximum(k1, 1e-6)
        m = r.max(); s.add(f, c - m, c + m, *a, **k)
    def tube(s, pts, radii, bones, *a, **k):
        for i in range(len(pts) - 1): s.cap(pts[i], pts[i + 1], radii[i], radii[i + 1], bones[min(i, len(bones) - 1)] if isinstance(bones, list) else bones, *a, **k)
    def hole(s, c, r, k=.02, col=None): s.cut.append((V(*c), V(*r) if np.ndim(r) else V(r, r, r), k, col))
    def field(s, p, part=None):
        d = None
        for q in s.p:
            if part is not None and q['part'] != part: continue
            e = q['f'](p)
            if d is None: d = e; continue
            k = q['k']
            if k <= 0: d = np.minimum(d, e)
            else:
                h = np.clip(k - np.abs(d - e), 0, None) / k
                d = np.minimum(d, e) - h * h * k / 4
        for c, r, k, _ in s.cut:
            q = (p - c) / r; e = -(np.linalg.norm(q, axis=-1) - 1) * r.min()
            h = np.clip(k - np.abs(d - e), 0, None) / k
            d = np.maximum(d, e) + h * h * k / 4
        return d
    def grow(s, step, tris, paint=None, disp=None, parts=None):
        Vs, Ns, Fs, Cs, Fu, Co, Bi, Bw, off = [], [], [], [], [], [], [], [], 0
        for part in sorted({q['part'] for q in s.p}):
            ps = [q for q in s.p if q['part'] == part]
            lo = np.min([q['lo'] for q in ps], 0) - 3 * step; hi = np.max([q['hi'] for q in ps], 0) + 3 * step
            n = np.ceil((hi - lo) / step).astype(int)
            ax = [lo[i] + np.arange(n[i]) * step for i in range(3)]
            F = np.empty(n, 'f4')
            f = lambda p: s.field(p, part) + (disp(p, part) if disp else 0)
            for i in range(0, n[0], 16):
                g = np.stack(np.meshgrid(ax[0][i:i + 16], ax[1], ax[2], indexing='ij'), -1)
                F[i:i + 16] = f(g)
            v, t, _, _ = marching_cubes(F, 0.0)
            v = v * step + lo
            goal = tris if not parts else parts.get(part, 600)
            if len(t) > goal: v, t = fast_simplification.simplify(v.astype('f4'), t.astype('i4'), 1 - goal / len(t), agg=4)
            v = v.astype(float); e = step * .5
            g = np.stack([f(v + e * np.eye(3)[i]) - f(v - e * np.eye(3)[i]) for i in range(3)], -1)
            v -= g / np.maximum(np.linalg.norm(g, axis=1, keepdims=True), 1e-9) * f(v)[:, None] * .8
            nn = g / np.maximum(np.linalg.norm(g, axis=1, keepdims=True), 1e-9)
            # winding
            fn = np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]])
            if (fn * nn[t[:, 0]]).sum() < 0: t = t[:, ::-1]
            D = np.stack([q['f'](v) for q in ps], 1)
            m = D.min(1, keepdims=True)
            soft = np.array([max(q['k'], .012) for q in ps])
            wc = np.exp(-(D - m) / (soft * .22)); wc /= wc.sum(1, keepdims=True)
            c = wc @ np.stack([q['c'] for q in ps]); fur = wc @ np.array([q['fur'] for q in ps]); comb = wc @ np.stack([q['comb'] for q in ps])
            wb = np.exp(-(D - m) / (soft * .55 + .006)); W = np.zeros((len(v), len(s.bones)))
            for i, q in enumerate(ps):
                for b, w in ([(q['b'], 1)] if isinstance(q['b'], int) else q['b']): W[:, b] += wb[:, i] * w
            for cc, r, k, col in s.cut:
                if col is not None:
                    e2 = np.linalg.norm((v - cc) / r, axis=1); a = np.clip((1.12 - e2) * 9, 0, 1)[:, None]; c = c * (1 - a) + rgb(col) * a; fur *= 1 - a[:, 0]
            if paint: c, fur = paint(v, nn, c, fur, part)
            top = np.argsort(-W, 1)[:, :4]; w4 = np.take_along_axis(W, top, 1); w4 /= w4.sum(1, keepdims=True)
            comb -= nn * (comb * nn).sum(1, keepdims=True)
            Vs.append(v); Ns.append(nn); Fs.append(t + off); Cs.append(c); Fu.append(fur); Co.append(comb); Bi.append(top); Bw.append(w4); off += len(v)
        return [np.concatenate(x) for x in (Vs, Ns, Fs, Cs, Fu, Co, Bi, Bw)]

blob, entries = bytearray(), {}
def push(a):
    while len(blob) % 4: blob.append(0)
    o = len(blob); blob.extend(a.tobytes()); return [o, int(a.size)]
def pack(name, body, mesh):
    v, n, t, c, fur, comb, bi, bw = mesh
    s = float(np.abs(v).max()); furmax = max(.001, float(fur.max()))
    order = -np.ones(len(v), int); seq = []
    for i in t.reshape(-1):
        if order[i] < 0: order[i] = len(seq); seq.append(i)
    v, n, c, fur, comb, bi, bw = (x[seq] for x in (v, n, c, fur, comb, bi, bw)); t = order[t]
    w8 = np.round(bw * 255).astype(int); w8[:, 0] += 255 - w8.sum(1)
    srgb = np.where(c <= .0031308, c * 12.92, 1.055 * np.clip(c, 0, 1) ** (1 / 2.4) - .055)
    entries[name] = dict(s=round(s, 5), fur=round(furmax, 4),
        p=push(np.round(v / s * 32767).astype('i2')), nr=push(np.round(n * 127).astype('i1')),
        c=push(np.concatenate([np.round(np.clip(srgb, 0, 1) * 255), np.round(fur / furmax * 255)[:, None]], 1).astype('u1')),
        d=push(np.round(np.clip(comb, -1, 1) * 127).astype('i1')), b=push(bi.astype('u1')), w=push(w8.astype('u1')), i=push(t.astype('u2').reshape(-1)),
        bones=[[b[0], [round(float(x), 4) for x in b[1]], b[2]] for b in body.bones])
    print(name, len(t), 'tri', len(v), 'v', len(body.bones), 'bones', flush=True)
def want(n): return not only or n in only
smooth = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1))
def fbm(p, f, seed=0):
    q = p * f + seed
    return (np.sin(q[..., 0] * 1.7 + 1.3 * np.sin(q[..., 1] * 1.1)) + np.sin(q[..., 1] * 1.9 + 1.7 * np.sin(q[..., 2] * .9)) + np.sin(q[..., 2] * 2.1 + 1.5 * np.sin(q[..., 0] * 1.3))) / 3

# ------------------------------------------------------------------ foxes
def fox(gray):
    b = Body()
    coat, dark, cream = (0x8b9db0, 0x2a2b3c, 0xf1ece2) if gray else (0xd9601c, 0x2f1a18, 0xffeed6)
    deep = 0x66778c if gray else 0xb8430f
    for n, at, p in [('hips', (0, .60, -.01), None), ('spine', (0, .76, -.01), 'hips'), ('chest', (0, .94, 0), 'spine'), ('neck', (0, 1.12, .01), 'chest'), ('head', (0, 1.22, .03), 'neck')]: b.bone(n, at, p)
    for s, k in ((-1, 'L'), (1, 'R')):
        b.bone('ear' + k, (s * .205, 1.63, -.02), 'head')
        b.bone('arm' + k, (s * .185, 1.05, 0), 'chest'); b.bone('fore' + k, (s * .315, .87, -.01), 'arm' + k); b.bone('hand' + k, (s * .40, .69, .035), 'fore' + k)
        b.bone('thigh' + k, (s * .125, .56, 0), 'hips'); b.bone('shin' + k, (s * .14, .335, .06), 'thigh' + k); b.bone('foot' + k, (s * .14, .10, -.035), 'shin' + k)
    T = [(0, .57, -.15), (0, .53, -.34), (0, .55, -.56), (0, .66, -.78), (0, .86, -.95), (0, 1.12, -1.02), (0, 1.36, -.98)]
    for i in range(6): b.bone(f'tail{i}', T[i], f'tail{i-1}' if i else 'hips')
    C = [(0, 1.10, -.17), (0, .90, -.27), (0, .69, -.33)]
    for i in range(3): b.bone(f'cape{i}', C[i], f'cape{i-1}' if i else 'chest')
    down, back = (0, -1, -.2), (0, -.25, -1)
    # torso: a pear, narrow shoulders, soft belly
    b.ell((0, .63, -.02), (.205, .20, .185), 'hips', coat, k=.1, fur=.05, comb=down)
    b.ell((0, .80, .015), (.185, .20, .165), 'spine', coat, k=.12, fur=.045, comb=down)
    b.ell((0, 1.0, .01), (.19, .165, .155), 'chest', coat, k=.12, fur=.055, comb=down)
    b.cap((0, 1.08, .02), (0, 1.24, .03), .125, .15, 'neck', coat, k=.12, fur=.06, comb=down)
    b.ell((0, 1.03, .125), (.125, .14, .07), 'chest', cream, k=.08, fur=.085, comb=(0, -1, .25))
    # head: skull, wide cheeks, tapered muzzle
    b.ell((0, 1.45, -.01), (.30, .262, .265), 'head', coat, k=.1, fur=.042, comb=back)
    for s in (-1, 1):
        b.ell((s * .205, 1.36, .035), (.165, .115, .14), 'head', coat, k=.1, fur=.10, comb=(s * .85, -.75, -.55), turn=rot(0, 0, s * .5))
        b.ell((s * .05, 1.325, .345), (.058, .046, .095), 'head', cream, k=.06, fur=.014, comb=(s * .6, -.3, -.7))
        b.ell((s * .125, 1.563, .175), (.075, .028, .055), 'head', deep, k=.06, fur=.02, comb=(s * .5, .3, -1), turn=rot(0, 0, s * -.32))
    b.cap((0, 1.405, .15), (0, 1.352, .45), .128, .043, 'head', coat, k=.1, fur=.016, comb=back)
    b.cap((0, 1.295, .16), (0, 1.283, .385), .08, .033, 'head', cream, k=.05, fur=.02, comb=back)
    b.ell((0, 1.374, .487), (.037, .029, .027), 'head', 0x120c10, k=.012, fur=0)
    for s in (-1, 1):
        # ears: open cones, dark behind, warm inside
        k = 'L' if s < 0 else 'R'
        b.cap((s * .185, 1.62, -.02), (s * .275, 1.90, -.045), .115, .045, 'ear' + k, coat, k=.05, fur=.03, comb=(s * .3, 1, -.2))
        b.cap((s * .275, 1.90, -.045), (s * .298, 1.99, -.055), .045, .012, 'ear' + k, dark, k=.05, fur=.025, comb=(s * .3, 1, -.2))
        b.hole((s * .232, 1.79, .062), (.072, .155, .06), .025)
        b.hole((s * .142, 1.452, .235), (.073, .074, .06), .02, 0x1d1213)
        # arms
        b.cap((s * .165, 1.05, 0), (s * .315, .87, -.01), .082, .062, 'arm' + k, coat, k=.07, fur=.035, comb=(s * .5, -1, 0))
        b.cap((s * .315, .87, -.01), (s * .40, .69, .035), .061, .052, 'fore' + k, dark, k=.03, fur=.028, comb=(s * .4, -1, 0))
        b.ell((s * .413, .655, .047), (.057, .068, .05), 'hand' + k, dark, k=.03, fur=.014)
        for j in (-1, 0, 1): b.cap((s * .415 + j * .027, .635, .062), (s * .418 + j * .031, .592, .075), .022, .019, 'hand' + k, dark, k=.012, fur=.008)
        b.cap((s * .385, .66, .075), (s * .365, .635, .105), .022, .018, 'hand' + k, dark, k=.015, fur=.008)
        # legs: strong thigh, slim hock, broad paw
        b.cap((s * .12, .56, 0), (s * .14, .335, .055), .122, .075, 'thigh' + k, coat, k=.08, fur=.045, comb=down)
        b.cap((s * .14, .335, .055), (s * .14, .12, -.035), .068, .047, 'shin' + k, dark, k=.035, fur=.025, comb=down)
        b.cap((s * .14, .075, -.03), (s * .143, .052, .10), .055, .062, 'foot' + k, dark, k=.04, fur=.018, comb=(0, 0, 1))
        for j in (-1, 0, 1): b.ell((s * .143 + j * .036, .04, .155 - abs(j) * .012), (.026, .032, .038), 'foot' + k, dark, k=.012, fur=.008)
    R = [.05, .085, .135, .175, .175, .125, .02]
    for i in range(6):
        d = V(*T[i + 1]) - V(*T[i])
        b.cap(T[i], T[i + 1], R[i], R[i + 1], f'tail{i}', coat if i < 4 else cream, k=.08, fur=[.04, .08, .13, .16, .16, .12][i], comb=tuple(d / np.linalg.norm(d)))
    lin = rgb
    def paint(v, n, c, fur, part):
        x, y, z = np.abs(v[:, 0]), v[:, 1], v[:, 2]
        mix = lambda c, col, a: c * (1 - a[:, None]) + lin(col) * a[:, None]
        head = smooth(1.17, 1.25, y) * (y < 1.66) * (z > -.4)
        # cream mask: cheeks, chin, a notch between the brows
        edge = .006 * np.sin(v[:, 0] * 70) + .008 * np.sin(z * 55)
        cheek = smooth(-.012, .03, (1.405 - .26 * np.maximum(0, x - .12) + .10 * smooth(.15, .3, z)) - y + edge - .62 * np.maximum(0, .04 - z)) * head
        c = mix(c, cream, cheek * smooth(.0, .09, z + .10 * (x > .22)))
        c = mix(c, deep, smooth(.035, .0, x) * smooth(1.42, 1.5, y) * smooth(1.72, 1.6, y) * smooth(.05, .2, z) * .55)
        for s in (0,): c = mix(c, dark, smooth(.03, .0, np.abs((x - .137) - (y - 1.452) * .28) - .052) * smooth(1.56, 1.5, y) * smooth(1.35, 1.40, y) * smooth(.19, .23, z) * .0)
        # belly and chest bib
        bib = smooth(.13, .085, x) * smooth(.06, .11, z) * smooth(.48, .6, y) * smooth(1.27, 1.2, y)
        c = mix(c, cream, bib)
        # ears: dark back, pink bowl with cream tufts at the base
        ear = smooth(1.64, 1.72, y) * (z > -.3)
        bowl = ear * smooth(.25, .55, n[:, 2]) * smooth(.105, .06, np.abs(x - (.185 + (y - 1.62) * .33)))
        c = mix(c, dark, ear * smooth(.1, -.3, n[:, 2]) * smooth(1.68, 1.84, y))
        c = mix(c, 0xd98a72 if not gray else 0xb98d8c, bowl * .92)
        fur = np.where(bowl > .4, .012 + .05 * smooth(1.78, 1.66, y), fur)
        c = mix(c, cream, bowl * smooth(1.76, 1.66, y))
        # darker back, lighter flanks, soot on the socks fades upwards
        c = c * (1 + .10 * n[:, 1])[:, None]
        back = smooth(.1, -.4, n[:, 2]) * (y > .5) * (y < 1.7) * (z > -.32)
        c = mix(c, deep, back * .45 * (1 - cheek))
        sock = smooth(.40, .30, y) * (np.abs(z) < .3) * (x > .05)
        c = mix(c, dark, sock * .9)
        tail = z < -.42
        rag = .03 * np.sin(np.arctan2(v[:, 0], y - .8) * 9)
        c = np.where(tail[:, None], mix(c, coat, np.ones(len(c))) * (.86 + .2 * n[:, 1])[:, None], c)
        tip = smooth(.88, .97, y + rag) * tail
        c = mix(c, cream, tip)
        c = mix(c, deep, tail * smooth(.1, -.7, n[:, 1]) * (1 - tip) * .5)
        nose = (z > .462) & (y > 1.348)
        c = np.where(nose[:, None], lin(0x120c10), c); fur = np.where(nose, 0, fur)
        lip = smooth(.012, .004, np.abs(y - (1.318 - .12 * x + .5 * np.maximum(0, .02 - x)))) * smooth(.30, .34, z) * (x < .1)
        c = mix(c, 0x2a1614, lip * .8); fur = fur * (1 - lip * .7)
        return np.clip(c, 0, 1), fur
    return b, b.grow(.0165, 7600, paint)
if want('fox'): pack('fox', *fox(False))
if want('brume'): pack('brume', *fox(True))

# ------------------------------------------------------------------ clothes and gear, bound to the fox skeleton
def gear(gray):
    b, _ = None, None
    b = Body(); src = json.loads(json.dumps(entries['fox']['bones'])) if 'fox' in entries else None
    return b
def clothes(gray):
    ref = fox_bones
    b = Body(); b.bones = [(n, V(*p), q) for n, p, q in ref]
    leather, brass = 0x6e3a1e, 0xd9a13c
    def loop(c, rx, rz, r, bone, col, n=28, tilt=0, part=0, wave=0, k=.02):
        pts = [(c[0] + rx * math.sin(a), c[1] + tilt * math.cos(a) + wave * math.sin(3 * a), c[2] + rz * math.cos(a)) for a in [i * 2 * math.pi / n for i in range(n + 1)]]
        for i in range(n): b.cap(pts[i], pts[i + 1], r, r, bone, col, k=k, fur=0, part=part)
    # belt and buckle
    loop((0, .70, -.005), .222, .20, .024, [('hips', .5), ('spine', .5)], leather, tilt=-.012, part=0)
    b.ell((0, .69, .222), (.048, .042, .016), 'spine', brass, k=.006, fur=0, part=0)
    # strap across the chest and satchel on the left hip
    n = 26
    for i in range(n):
        f = lambda i: (lambda a: (.205 * math.sin(a), .90 + .20 * math.sin(a) , .012 + .195 * math.cos(a)))(i * 2 * math.pi / n)
        b.cap(f(i), f(i + 1), .021, .021, 'chest' if math.sin(i * 2 * math.pi / n) > -.1 else 'spine', leather, k=.012, fur=0, part=0)
    b.ell((-.285, .60, -.03), (.075, .115, .125), 'hips', 0x7d4524, k=.02, fur=0, part=1)
    b.ell((-.305, .655, -.03), (.075, .075, .132), 'hips', 0x99592e, k=.014, fur=0, part=1)
    b.cap((-.372, .66, -.03), (-.378, .575, -.03), .017, .017, 'hips', leather, k=.01, fur=0, part=1)
    b.ell((-.385, .578, -.03), (.014, .02, .02), 'hips', brass, k=.004, fur=0, part=1)
    b.cap((-.24, .75, .07), (-.27, .655, .06), .015, .015, 'hips', leather, k=.01, fur=0, part=1)
    b.cap((-.24, .75, -.12), (-.27, .655, -.12), .015, .015, 'hips', leather, k=.01, fur=0, part=1)
    # bracers
    for s, k in ((-1, 'L'), (1, 'R')):
        b.cap((s * .335, .825, 0), (s * .385, .72, .028), .073, .066, 'fore' + k, leather, k=.02, fur=0, part=2 + (s > 0))
        for t in (.12, .85): 
            q = lambda t: (s * (.335 + .05 * t), .825 - .105 * t, .028 * t)
            b.cap(q(t - .02), q(t + .02), .074 - .006 * t, .074 - .006 * t, 'fore' + k, brass, k=.004, fur=0, part=2 + (s > 0))
    # collar: moss for Sureau, thick yellow wool for Brume
    wool, wool2 = (0xf0b028, 0xc97f14) if gray else (0x5d7c2c, 0x3f5a20)
    loop((0, 1.165, .012), .175, .17, .062 if gray else .05, 'neck', wool, tilt=.02, part=4, wave=.006, k=.03)
    if gray: loop((0, 1.105, .015), .19, .182, .055, [('neck', .5), ('chest', .5)], wool2, tilt=.03, part=4, wave=-.008, k=.02)
    if gray:
        b.ell((-.08, 1.10, -.185), (.075, .065, .06), 'chest', wool, k=.03, fur=0, part=4)
        b.tube([(-.09, 1.08, -.2), (-.11, .93, -.285), (-.12, .76, -.335), (-.125, .62, -.35)], [.05, .06, .066, .062], ['cape0', 'cape1', 'cape2'], wool, k=.03, fur=0, part=5)
        b.tube([(-.05, 1.08, -.2), (.0, .97, -.29), (.02, .84, -.33)], [.045, .055, .055], ['cape0', 'cape1'], wool2, k=.03, fur=0, part=5)
        # acorn cap with its stalk
        b.ell((0, 1.60, -.02), (.335, .16, .305), 'head', 0x8a5a2c, k=.02, fur=0, part=6, turn=rot(-.12, 0, .07))
        b.cap((.0, 1.73, -.04), (.035, 1.90, -.075), .034, .022, 'head', 0x5d3a1c, k=.05, fur=0, part=6)
        b.ell((.037, 1.905, -.078), (.034, .018, .034), 'head', 0x4a2d15, k=.02, fur=0, part=6)
        b.hole((0, 1.42, .0), (.31, .165, .275), .03)
    else:
        b.ell((0, 1.115, .175), (.052, .052, .024), 'chest', brass, k=.006, fur=0, part=4)
    # the needle: polished steel, corked grip
    h = V(.415, .625, .075)
    d = V(.03, .10, 1.0); d /= np.linalg.norm(d)
    at = lambda t: tuple(h + d * t)
    b.cap(at(.10), at(1.02), .019, .004, 'handR', 0xe9eef2, k=.004, fur=0, part=7)
    b.cap(at(-.12), at(.075), .03, .034, 'handR', 0x9a6a38, k=.004, fur=0, part=7)
    b.ell(at(.092), (.085, .06, .014), 'handR', brass, k=.004, fur=0, part=7)
    b.ell(at(-.145), (.036, .036, .036), 'handR', brass, k=.004, fur=0, part=7)
    def disp(p, part):
        if part == 6:
            a = np.arctan2(p[..., 0], p[..., 2] + .02); y = p[..., 1]
            row = (y - 1.45) * 34
            r = np.floor(row); col = a * 11 + (r % 2) * math.pi
            return -.010 * np.maximum(0, np.cos(col)) * np.abs(np.sin(row * math.pi)) ** .6 * (y < 1.75)
        if part in (4, 5) and gray: return -.006 * np.sin(p[..., 1] * 210 + np.sin(p[..., 0] * 90)) if part == 5 else -.007 * np.sin(np.arctan2(p[..., 0], p[..., 2]) * 26 + p[..., 1] * 40)
        if part == 4: return -.014 * fbm(p, 60)
        return 0
    def paint(v, n, c, fur, part):
        g = 1 + .16 * fbm(v, 38, part)
        if part == 6:
            row = (v[:, 1] - 1.45) * 34; g = .62 + .5 * np.abs(np.sin(row * math.pi)) * np.maximum(0, np.cos(np.arctan2(v[:, 0], v[:, 2] + .02) * 11 + (np.floor(row) % 2) * math.pi))
        if part == 1:
            # stitches along the flap
            e = np.abs(np.hypot((v[:, 1] - .655) / .075, (v[:, 2] + .03) / .132) - .86)
            st = (e < .07) & (np.sin(np.arctan2(v[:, 1] - .655, v[:, 2] + .03) * 26) > .1) & (v[:, 0] < -.33)
            c = np.where(st[:, None], rgb(0xe8c890), c)
        return np.clip(c * g[:, None], 0, 1), fur * 0
    size = {0: 1300, 1: 700, 2: 260, 3: 260, 4: 1000, 5: 520, 6: 1500, 7: 560}
    return b, b.grow(.0105, 0, paint, disp, parts=size)
if want('fox') or want('gear'):
    fox_bones = [[n, tuple(p), q] for n, p, q in fox(False)[0].bones] if 'fox' not in entries else entries['fox']['bones']
    pack('gearSureau', *clothes(False)); pack('gearBrume', *clothes(True))

# ------------------------------------------------------------------ creatures. The fur channel now stores the glow.
def thorn(b, at, d, size, bone, col=0x2a1216, tip=0xb0563a, part=0):
    at, d = V(*at), V(*d); d = d / np.linalg.norm(d)
    b.cap(tuple(at - d * size * .2), tuple(at + d * size), size * .24, size * .015, bone, col, k=size * .25, fur=0, part=part)
def spider():
    b = Body(); b.bone('body', (0, .62, 0)); b.bone('belly', (0, .66, -.18), 'body')
    b.ell((0, .60, .24), (.27, .21, .33), 'body', 0x33202e, k=.08, fur=0)
    b.ell((0, .60, .50), (.18, .15, .12), 'body', 0x47293a, k=.08, fur=0)
    b.ell((0, .80, -.52), (.46, .42, .56), 'belly', 0x3a2036, k=.06, fur=0)
    b.cap((0, .64, -.02), (0, .68, -.2), .12, .13, 'belly', 0x2a1826, k=.06, fur=0)
    b.cap((0, .72, -1.02), (0, .66, -1.16), .09, .03, 'belly', 0x5a2f4c, k=.05, fur=0)
    for s in (-1, 1):
        b.cap((s * .075, .54, .56), (s * .07, .36, .66), .068, .05, 'body', 0x5a3040, k=.03, fur=0)
        b.cap((s * .07, .36, .66), (s * .03, .24, .60), .034, .006, 'body', 0x120a10, k=.01, fur=0)
        b.cap((s * .15, .54, .5), (s * .24, .44, .74), .045, .04, 'body', 0x4a2a3a, k=.03, fur=0)
        b.cap((s * .24, .44, .74), (s * .2, .30, .86), .042, .028, 'body', 0x33202e, k=.02, fur=0)
        for (x, y, z, r) in ((.06, .68, .585, .052), (.135, .69, .52, .038), (.17, .745, .43, .03), (.075, .755, .52, .028)): b.ell((s * x, y, z), (r, r, r), 'body', 0xff5a2a, k=.006, fur=1.)
        for i in range(4):
            z0, z1, z2 = .40 - i * .17, [.62, .24, -.22, -.62][i], [1.12, .44, -.42, -1.15][i]
            n = f"{'L' if s < 0 else 'R'}{i}"; kx, fx = [.62, .80, .80, .66][i], [.98, 1.42, 1.42, 1.02][i]
            b.bone('up' + n, (s * .19, .56, z0), 'body'); b.bone('lo' + n, (s * kx, 1.12, z1), 'up' + n); b.bone('ti' + n, (s * fx, .0, z2), 'lo' + n)
            m = (s * (kx + (fx - kx) * .5), .60, z1 + (z2 - z1) * .45)
            b.cap((s * .19, .56, z0), (s * kx, 1.12, z1), .075, .052, 'up' + n, 0x4a2a3c, k=.04, fur=0)
            b.cap((s * kx, 1.12, z1), m, .056, .040, 'lo' + n, 0x35202e, k=.02, fur=0)
            b.cap(m, (s * fx, .02, z2), .040, .012, 'lo' + n, 0x20141c, k=.02, fur=0)
    def paint(v, n, c, fur, part):
        fur = np.where(fur > .75, fur, 0)
        x, y, z = v.T
        # ink marks on the belly, bands on the legs
        g = 1 + .3 * fbm(v, 26)
        mark = smooth(.02, -.02, np.abs(np.abs(x) - .12 - .06 * np.sin(z * 14)) - .035) * (z < -.18) * (y > .95)
        c = c * g[:, None]; c = c * (1 - mark[:, None]) + rgb(0xe0703a) * mark[:, None]
        band = (np.abs(x) > .3) * (np.sin(np.abs(x) * 26) > .55) * (y < 1.08) * (z > -9)
        c = np.where(((band > 0) & (fur < .5))[:, None], c * 2.1, c)
        return np.clip(c, 0, 1), fur * .9
    return b, b.grow(.021, 4600, paint, lambda p, part: -.010 * np.maximum(0, fbm(p, 60)) * (p[..., 1] > .5))
def slug():
    b = Body(); Z = [-1.15, -.72, -.28, .18, .62]
    for i, z in enumerate(Z): b.bone(f's{i}', (0, .22, z), None if i == 0 else f's{i-1}')
    R = [.05, .24, .33, .33, .27]; Y = [.06, .22, .32, .34, .38]
    for i in range(4): b.cap((0, Y[i], Z[i]), (0, Y[i + 1], Z[i + 1]), R[i], R[i + 1], f's{i}', 0x7a4a86, k=.12, fur=0)
    b.ell((0, .42, .72), (.25, .23, .26), 's4', 0x8a5592, k=.12, fur=0)
    b.ell((0, .44, .0), (.31, .26, .48), 's2', 0x5c3468, k=.06, fur=0)
    for i in range(5): b.ell((0, .06, -.9 + i * .38), (.27 - .02 * abs(i - 2.4), .07, .30), f's{i}', 0xb78aa0, k=.06, fur=0)
    for s, k in ((-1, 'L'), (1, 'R')):
        b.bone('eye' + k, (s * .10, .56, .80), 's4')
        b.cap((s * .10, .56, .80), (s * .20, .93, .94), .052, .036, 'eye' + k, 0x9a62a0, k=.06, fur=0)
        b.ell((s * .205, .96, .95), (.062, .062, .062), 'eye' + k, 0xffa23a, k=.02, fur=1.)
        b.cap((s * .08, .32, .93), (s * .13, .22, 1.06), .035, .022, 's4', 0xb78aa0, k=.04, fur=0)
    for i, (x, y, z, h) in enumerate(((0, .68, .12, .34), (.15, .62, -.1, .27), (-.16, .62, -.05, .29), (0, .64, -.34, .3), (.1, .5, -.6, .2), (-.12, .5, -.56, .22))):
        thorn(b, (x, y - .05, z), (x * 1.2, 1, -.45), h, 's2' if z > -.3 else 's1', 0x24101c)
    def paint(v, n, c, fur, part):
        d = fbm(v, 21); spot = smooth(.25, .5, d) * (v[:, 1] > .2)
        c = c * (1 + .25 * fbm(v, 47))[:, None]; c = c * (1 - .5 * spot[:, None])
        return np.clip(c, 0, 1), np.where(fur > .7, fur, 0)
    return b, b.grow(.021, 2800, paint, lambda p, part: -.012 * np.maximum(0, fbm(p, 42)) * (p[..., 1] > .12))
def imp():
    b = Body(); b.bone('body', (0, .45, 0)); b.bone('head', (0, .66, .02), 'body')
    bark, bark2 = 0x5a3a2a, 0x3b2420
    b.ell((0, .50, 0), (.17, .20, .15), 'body', bark, k=.06, fur=0)
    b.ell((0, .82, .03), (.23, .20, .20), 'head', bark, k=.07, fur=0)
    b.ell((0, .74, .16), (.13, .09, .09), 'head', bark2, k=.05, fur=0)
    b.ell((0, .50, .115), (.055, .075, .05), 'body', 0xff5a1c, k=.012, fur=1.)
    for s, k in ((-1, 'L'), (1, 'R')):
        b.ell((s * .095, .85, .205), (.052, .042, .03), 'head', 0xffb040, k=.008, fur=1.)
        b.cap((s * .15, .915, .2), (s * .03, .885, .235), .03, .022, 'head', bark2, k=.02, fur=0)
        b.bone('arm' + k, (s * .15, .58, 0), 'body'); b.bone('fore' + k, (s * .33, .44, .03), 'arm' + k); b.bone('hand' + k, (s * .42, .24, .12), 'fore' + k)
        b.cap((s * .13, .58, 0), (s * .33, .44, .03), .042, .032, 'arm' + k, bark, k=.04, fur=0)
        b.cap((s * .33, .44, .03), (s * .42, .24, .12), .036, .03, 'fore' + k, bark2, k=.02, fur=0)
        for j in (-1, 0, 1): b.cap((s * .42, .24, .12), (s * (.44 + .05 * j), .10, .19 + .02 * j), .02, .004, 'hand' + k, 0x1d1012, k=.02, fur=0)
        b.bone('thigh' + k, (s * .08, .36, 0), 'body'); b.bone('shin' + k, (s * .13, .20, .07), 'thigh' + k); b.bone('foot' + k, (s * .12, .05, -.02), 'shin' + k)
        b.cap((s * .08, .38, 0), (s * .13, .20, .07), .05, .036, 'thigh' + k, bark, k=.04, fur=0)
        b.cap((s * .13, .20, .07), (s * .12, .04, -.02), .036, .032, 'shin' + k, bark2, k=.02, fur=0)
        b.cap((s * .12, .03, -.02), (s * .13, .02, .13), .034, .02, 'foot' + k, bark2, k=.02, fur=0)
    for i in range(7):
        a = i * .9 - 2.7; thorn(b, (.17 * math.sin(a), .95 + .04 * math.cos(a), -.02 - .05 * (i % 2)), (math.sin(a) * .9, 1, -.25), .2 + .09 * (i % 2), 'head')
    for i in range(5): thorn(b, (.1 * math.sin(i * 2.2), .42 + i * .045, -.11), (math.sin(i * 2.2), .35, -1), .13, 'body')
    def paint(v, n, c, fur, part):
        g = 1 + .45 * np.sin(v[:, 1] * 75 + 5 * fbm(v, 14)) * .5
        return np.clip(c * np.where(fur > .7, 1, g)[:, None], 0, 1), np.where(fur > .7, fur, 0)
    return b, b.grow(.0125, 3000, paint, lambda p, part: -.006 * np.sin(p[..., 1] * 75 + 5 * fbm(p, 14)))
def beetle():
    b = Body(); b.bone('body', (0, .95, 0)); b.bone('head', (0, .95, 1.12), 'body')
    shell, dark = 0x1f6b52, 0x14212a
    b.ell((0, .98, -.45), (.80, .62, 1.20), 'body', shell, k=.05, fur=0)
    b.ell((0, 1.0, .72), (.66, .50, .52), 'body', 0x2b7d5a, k=.03, fur=0)
    b.ell((0, .68, -.2), (.62, .30, 1.15), 'body', dark, k=.05, fur=0)
    b.ell((0, .86, 1.27), (.34, .27, .30), 'head', dark, k=.05, fur=0)
    H = [(0, 1.0, 1.42), (0, 1.12, 1.78), (0, 1.42, 2.02), (0, 1.80, 2.04)]
    for i in range(3): b.cap(H[i], H[i + 1], .13 - .03 * i, .10 - .025 * i, 'head', 0x23352f, k=.05, fur=0)
    for s in (-1, 1):
        b.cap(H[3], (s * .22, 2.0, 1.98), .05, .012, 'head', 0x23352f, k=.03, fur=0)
        b.ell((s * .27, .92, 1.40), (.075, .075, .075), 'head', 0xffc65a, k=.008, fur=.8)
        b.cap((s * .16, .80, 1.50), (s * .30, .74, 1.78), .035, .022, 'head', dark, k=.02, fur=0)
        b.ell((s * .33, .74, 1.84), (.07, .035, .06), 'head', 0xc98a3c, k=.02, fur=0)
        b.cap((s * .40, 1.30, .92), (s * .52, 1.52, 1.10), .09, .02, 'body', 0x23352f, k=.05, fur=0)
        for i in range(3):
            z0, z1, z2 = .72 - i * .62, [1.05, .08, -.92][i], [1.42, .05, -1.45][i]; n = f"{'L' if s < 0 else 'R'}{i}"
            b.bone('up' + n, (s * .45, .72, z0), 'body'); b.bone('lo' + n, (s * 1.12, 1.0, z1), 'up' + n); b.bone('ti' + n, (s * 1.45, .0, z2), 'lo' + n)
            b.cap((s * .42, .72, z0), (s * 1.12, 1.0, z1), .13, .09, 'up' + n, dark, k=.05, fur=0)
            m = (s * 1.32, .42, z1 + (z2 - z1) * .55)
            b.cap((s * 1.12, 1.0, z1), m, .095, .06, 'lo' + n, 0x1b2c30, k=.03, fur=0)
            b.cap(m, (s * 1.45, .03, z2), .055, .03, 'lo' + n, dark, k=.02, fur=0)
            for j in range(3): thorn(b, tuple(V(s * 1.12, 1.0, z1) * (1 - .28 * (j + 1)) + V(*m) * .28 * (j + 1)), (s, -.3, -.5), .11, 'lo' + n, dark)
    # saddle and straps
    b.ell((0, 1.47, .06), (.34, .10, .40), 'body', 0x8a4a26, k=.03, fur=0, part=1); b.ell((0, 1.56, -.27), (.28, .13, .08), 'body', 0x9a5a30, k=.05, fur=0, part=1); b.ell((0, 1.56, .38), (.17, .12, .07), 'body', 0x9a5a30, k=.05, fur=0, part=1)
    for i in range(26):
        f = lambda i: (.80 * math.sin(i * math.pi / 13), .93 + .62 * math.cos(i * math.pi / 13), .02)
        b.cap(f(i), f(i + 1), .035, .035, 'body', 0x5d2f1a, k=.02, fur=0, part=1)
    def disp(p, part):
        if part: return 0
        x, y, z = p[..., 0], p[..., 1], p[..., 2]
        el = (z < .22) & (y > .75)
        r = .020 * np.exp(-(x / .012) ** 2) + .008 * np.maximum(0, np.cos(np.arctan2(x, y - .5) * 24)) ** 4 + .05 * np.exp(-((z - .24) / .03) ** 2)
        return r * el
    def paint(v, n, c, fur, part):
        x, y, z = v.T
        if part == 0:
            top = (y > .8) & (np.abs(x) < .85) & (z < 1.25)
            hue = .5 + .5 * np.sin(z * 2.1 + n[:, 0] * 2.4 + 1)
            iri = rgb(0x1a7a5a) * (1 - hue[:, None]) + rgb(0x8a7a1c) * hue[:, None]
            c = np.where((top & (c[:, 1] > c[:, 0] * 2.2) & (fur < .5))[:, None], iri, c)
        return np.clip(c * (1 + .12 * fbm(v, 30))[:, None], 0, 1), np.where(fur > .5, fur, 0)
    return b, b.grow(.028, 0, paint, disp, parts={0: 5200, 1: 700})
def heart():
    b = Body(); b.bone('base', (0, 0, 0)); b.bone('core', (0, 1.35, 0), 'base')
    vine, vine2 = 0x40221f, 0x2a1519
    b.ell((0, 1.35, 0), (.80, 1.0, .80), 'core', 0xff5a20, k=.02, fur=1., part=1)
    b.ell((0, .25, 0), (1.5, .45, 1.5), 'base', vine2, k=.2, fur=0)
    for i in range(7):
        a = i * 2 * math.pi / 7; pts = [(1.0 * math.sin(a), .35, 1.0 * math.cos(a)), (1.7 * math.sin(a + .2), .32, 1.7 * math.cos(a + .2)), (2.4 * math.sin(a + .5), .10, 2.4 * math.cos(a + .5)), (3.1 * math.sin(a + .6), -.25, 3.1 * math.cos(a + .6))]
        b.tube(pts, [.36, .27, .19, .08], 'base', vine, k=.16, fur=0)
        thorn(b, pts[1], (math.sin(a), 1.6, math.cos(a)), .34, 'base'); thorn(b, pts[2], (math.sin(a + 1), 1.4, math.cos(a + 1)), .26, 'base')
    for i in range(5):
        a = i * 2 * math.pi / 5; n = f'p{i}'; sx, cz = math.sin(a), math.cos(a); b.bone(n, (sx * .85, .35, cz * .85), 'base')
        P = [(.90, .30), (1.28, .95), (1.20, 1.75), (.74, 2.45), (.14, 2.95)]; W = [.42, .60, .56, .40, .10]
        for j in range(4):
            for t in np.linspace(0, 1, 4)[: 4 if j == 3 else 3]:
                r = P[j][0] * (1 - t) + P[j + 1][0] * t; y = P[j][1] * (1 - t) + P[j + 1][1] * t; w = W[j] * (1 - t) + W[j + 1] * t
                M = rot(0, a, 0)
                b.ell((sx * r, y, cz * r), (w, .36, .17), n, vine if j % 2 else 0x4d2a22, k=.16, fur=0, turn=M, part=2 + i)
        for j in range(4):
            r, y = P[j + 0]; s = (-1) ** j
            thorn(b, (sx * r + cz * .2 * s, y + .25, cz * r - sx * .2 * s), (sx, .5, cz), .36 - .04 * j, n, part=2 + i)
    def disp(p, part):
        if part == 1: return -.05 * fbm(p, 6)
        a = np.arctan2(p[..., 0], p[..., 2]); return -.045 * np.abs(np.sin(a * 11 + p[..., 1] * 3 + 1.5 * fbm(p, 2.5))) - .012 * fbm(p, 16)
    def paint(v, n, c, fur, part):
        if part == 1:
            g = .55 + .45 * fbm(v, 7); return np.clip(rgb(0xff4a18) * (1 - g[:, None]) + rgb(0xffc04a) * g[:, None], 0, 1), .55 + .45 * g
        a = np.arctan2(v[:, 0], v[:, 2]); crack = np.abs(np.sin(a * 11 + v[:, 1] * 3 + 1.5 * fbm(v, 2.5)))
        c = c * (.55 + .8 * crack)[:, None]
        return np.clip(c, 0, 1), .5 * smooth(.12, .02, crack) * smooth(.1, .45, fbm(v, 3.1)) * (v[:, 1] > .2)
    return b, b.grow(.055, 0, paint, disp, parts={0: 2600, 1: 420, **{2 + i: 820 for i in range(5)}})
def vine():
    # A thorny arm, ten units long along +y. Eight bones let it lash and curl.
    b = Body(); n = 8
    for i in range(n): b.bone(f'v{i}', (0, i * 1.25, 0), f'v{i-1}' if i else None)
    for i in range(n):
        r0, r1 = .36 * (1 - i / n) ** .8 + .03, .36 * (1 - (i + 1) / n) ** .8 + .03
        for k in range(3):
            q = lambda t: (.17 * (1 - (i + t) / n) * math.sin(k * 2.094 + (i + t) * .9), (i + t) * 1.25, .17 * (1 - (i + t) / n) * math.cos(k * 2.094 + (i + t) * .9))
            for h in (0, .5): b.cap(q(h), q(h + .5), r0 * .62, r1 * .62, f'v{i}', (0x4a2822, 0x371d1d, 0x5a3324)[k], k=.06, fur=0)
        for j in range(3):
            a = i * 2.1 + j * 2.4; y = i * 1.25 + .2 + j * .4; r = .33 * (1 - y / 10.4)
            thorn(b, (r * math.sin(a), y, r * math.cos(a)), (math.sin(a), .55, math.cos(a)), .34 * (1 - .55 * y / 10), f'v{i}', tip=0)
    def paint(v, n, c, fur, part): return np.clip(c * (1 + .5 * fbm(v * V(1, .35, 1), 13))[:, None], 0, 1), .45 * smooth(.45, .62, fbm(v, 2.2))
    return b, b.grow(.05, 2300, paint, lambda p, part: -.02 * fbm(p * V(1, .3, 1), 15))
def knot():
    b = Body(); b.bone('root', (0, 0, 0))
    for k in range(3):
        pts = []
        for i in range(17):
            t = i / 16 * 2 * math.pi; w = k * 2.094
            pts.append((1.05 * math.sin(t + w) + .45 * math.sin(2 * t), 1.0 + .85 * math.cos(1.5 * t + w), 1.05 * math.cos(t + w) - .45 * math.cos(2 * t)))
        b.tube(pts, [.27] * 17, 'root', (0x4a2822, 0x371d1d, 0x5a3324)[k], k=.12, fur=0)
        for i in range(0, 17, 2): p = V(*pts[i]); thorn(b, pts[i], tuple(p - V(0, .8, 0) + V(.01, .3, 0)), .46, 'root')
    for i in range(6):
        a = i * 1.047; b.tube([(.8 * math.sin(a), .4, .8 * math.cos(a)), (1.6 * math.sin(a + .2), .2, 1.6 * math.cos(a + .2)), (2.5 * math.sin(a + .1), -.2, 2.5 * math.cos(a + .1))], [.28, .2, .08], 'root', 0x371d1d, k=.14, fur=0)
    b.ell((0, 1.0, 0), (.55, .6, .55), 'root', 0xff5a20, k=.05, fur=1.)
    def paint(v, n, c, fur, part): return np.clip(np.where(fur > .5, 1.2, 1 + .5 * fbm(v, 9))[:, None] * c, 0, 1), np.where(fur > .5, 1, .5 * smooth(.4, .6, fbm(v, 2.4)))
    return b, b.grow(.048, 3400, paint, lambda p, part: -.03 * fbm(p, 11))
# ------------------------------------------------------------------ the night grows: wasp, centipede, giant, and the field mice of the garrison.
def wasp():
    b = Body(); b.bone('body', (0, .8, 0)); b.bone('head', (0, .82, .42), 'body'); b.bone('belly', (0, .8, -.24), 'body'); b.bone('tail', (0, .66, -.86), 'belly')
    black, amber = 0x1b1720, 0xd98a1e
    b.ell((0, .82, .06), (.27, .27, .34), 'body', black, k=.05, fur=0)
    b.ell((0, .95, -.02), (.19, .15, .24), 'body', 0x5a3320, k=.05, fur=0)
    b.cap((0, .8, -.2), (0, .78, -.36), .07, .08, 'belly', black, k=.04, fur=0)
    b.ell((0, .74, -.66), (.25, .25, .40), 'belly', amber, k=.05, fur=0)
    b.cap((0, .68, -.88), (0, .5, -1.22), .2, .06, 'tail', amber, k=.08, fur=0)
    b.cap((0, .5, -1.22), (0, .34, -1.42), .035, .004, 'tail', 0x0d0a10, k=.02, fur=0)
    b.ell((0, .80, .52), (.21, .2, .16), 'head', black, k=.04, fur=0)
    for s, k in ((-1, 'L'), (1, 'R')):
        b.ell((s * .15, .86, .56), (.085, .13, .1), 'head', 0xff4a1c, k=.012, fur=1.)
        b.cap((s * .06, .95, .6), (s * .14, 1.14, .8), .022, .016, 'head', black, k=.02, fur=0); b.cap((s * .14, 1.14, .8), (s * .2, 1.1, 1.0), .016, .01, 'head', black, k=.01, fur=0)
        b.cap((s * .06, .68, .62), (s * .02, .58, .7), .03, .008, 'head', 0x8a4a1c, k=.015, fur=0)
        for i in range(3):
            z = .26 - i * .22; n = f'leg{k}{i}'; b.bone(n, (s * .16, .64, z), 'body')
            b.cap((s * .15, .66, z), (s * .36, .5, z - .06), .035, .028, n, black, k=.03, fur=0); b.cap((s * .36, .5, z - .06), (s * .3, .2, z - .22), .026, .012, n, 0x6a3c18, k=.015, fur=0)
    def paint(v, n, c, fur, part):
        x, y, z = v.T
        d = z * .8 + (y - .74) * -.35
        band = smooth(-.12, .12, np.sin(d * 25)) * (z < -.4)
        c = c * (1 - band[:, None]) + rgb(0x17131c) * band[:, None]
        return np.clip(c * (1 + .2 * fbm(v, 30))[:, None], 0, 1), np.where(fur > .75, fur, 0)
    return b, b.grow(.0165, 3600, paint)
def pede():
    b = Body(); N = 9; Z = [.95 - .38 * i for i in range(N)]
    for i, z in enumerate(Z): b.bone(f's{i}', (0, .34, z), None if i == 0 else f's{i-1}')
    for i, z in enumerate(Z):
        r = .30 - .012 * abs(i - 2.5)
        b.ell((0, .36, z - .06), (r, .2, .24), f's{i}', 0x6a2320 if i % 2 else 0x54201f, k=.03, fur=0)
        b.ell((0, .43, z - .08), (r * .86, .17, .2), f's{i}', 0x8a3224, k=.02, fur=0)
        for s, k in ((-1, 'L'), (1, 'R')):
            n = f'{k}{i}'; b.bone(n, (s * r * .8, .3, z - .05), f's{i}')
            b.cap((s * r * .8, .3, z - .05), (s * (r + .26), .36, z - .02), .05, .035, n, 0xb8641e, k=.03, fur=0); b.cap((s * (r + .26), .36, z - .02), (s * (r + .4), .02, z - .1), .034, .01, n, 0xd68a2c, k=.015, fur=0)
        if i % 2 == 0 and i: thorn(b, (0, .56, z - .1), (0, 1, -.5), .2, f's{i}')
    b.ell((0, .38, 1.1), (.3, .2, .24), 's0', 0x8a2a1c, k=.05, fur=0)
    for s in (-1, 1):
        b.cap((s * .2, .3, 1.2), (s * .3, .2, 1.46), .07, .05, 's0', 0x3a1414, k=.03, fur=0); b.cap((s * .3, .2, 1.46), (s * .06, .16, 1.62), .048, .006, 's0', 0x120a0c, k=.01, fur=0)
        b.cap((s * .12, .5, 1.24), (s * .34, .78, 1.6), .03, .02, 's0', 0xb8641e, k=.02, fur=0); b.cap((s * .34, .78, 1.6), (s * .52, .7, 1.98), .02, .008, 's0', 0xd68a2c, k=.01, fur=0)
        b.ell((s * .19, .47, 1.24), (.06, .05, .05), 's0', 0xffa02a, k=.01, fur=1.); b.ell((s * .1, .52, 1.27), (.035, .03, .03), 's0', 0xffa02a, k=.008, fur=1.)
    for s in (-1, 1): b.cap((s * .1, .34, Z[-1] - .18), (s * .24, .3, Z[-1] - .62), .045, .01, f's{N-1}', 0xb8641e, k=.02, fur=0)
    def paint(v, n, c, fur, part):
        x, y, z = v.T; rim = smooth(.02, .0, np.abs(((.95 - z) / .38 + .5) % 1 - .5) * .38 - .0) * (y > .4)
        c = c * (1 + .3 * fbm(v, 22))[:, None] * (1 - .5 * rim[:, None])
        return np.clip(c, 0, 1), np.where(fur > .75, fur, 0)
    return b, b.grow(.02, 5200, paint)
def brute():
    b = Body(); b.bone('body', (0, .45, 0)); b.bone('head', (0, .66, .02), 'body')
    bark, bark2 = 0x4a3424, 0x2e1f1a
    b.ell((0, .54, -.03), (.27, .27, .22), 'body', bark, k=.1, fur=0); b.ell((0, .72, -.1), (.33, .2, .2), 'body', bark, k=.1, fur=0)
    b.ell((0, .86, .1), (.17, .15, .16), 'head', bark, k=.07, fur=0); b.ell((0, .77, .19), (.15, .09, .09), 'head', bark2, k=.05, fur=0)
    b.ell((0, .56, .175), (.1, .12, .05), 'body', 0xff4a14, k=.012, fur=1.)
    for s, k in ((-1, 'L'), (1, 'R')):
        b.ell((s * .075, .88, .235), (.036, .026, .022), 'head', 0xffb040, k=.006, fur=1.)
        b.cap((s * .13, .94, .2), (s * .02, .905, .25), .034, .026, 'head', bark2, k=.02, fur=0)
        b.cap((s * .09, .74, .25), (s * .1, .83, .32), .022, .004, 'head', 0xc9b083, k=.01, fur=0)
        b.bone('arm' + k, (s * .27, .70, 0), 'body'); b.bone('fore' + k, (s * .45, .46, .06), 'arm' + k); b.bone('hand' + k, (s * .5, .2, .14), 'fore' + k)
        b.cap((s * .25, .72, 0), (s * .45, .46, .06), .1, .075, 'arm' + k, bark, k=.07, fur=0); b.cap((s * .45, .46, .06), (s * .5, .2, .14), .08, .1, 'fore' + k, bark2, k=.04, fur=0)
        b.ell((s * .5, .13, .15), (.12, .11, .12), 'hand' + k, bark, k=.04, fur=0)
        for j in (-1, 0, 1): b.cap((s * .5 + .06 * j, .1, .23), (s * .5 + .07 * j, .01, .3), .032, .006, 'hand' + k, 0x1d1012, k=.02, fur=0)
        b.bone('thigh' + k, (s * .12, .36, 0), 'body'); b.bone('shin' + k, (s * .17, .20, .07), 'thigh' + k); b.bone('foot' + k, (s * .16, .05, -.02), 'shin' + k)
        b.cap((s * .12, .38, 0), (s * .17, .20, .07), .095, .075, 'thigh' + k, bark, k=.05, fur=0); b.cap((s * .17, .20, .07), (s * .16, .05, -.02), .075, .07, 'shin' + k, bark2, k=.03, fur=0); b.cap((s * .16, .04, -.02), (s * .18, .03, .15), .065, .04, 'foot' + k, bark2, k=.03, fur=0)
        thorn(b, (s * .3, .84, -.06), (s * .9, 1, -.2), .26, 'body')
    for i in range(9):
        a = i * .8 - 3.2; thorn(b, (.2 * math.sin(a), .84 + .03 * (i % 3), -.2 - .04 * (i % 2)), (math.sin(a) * .8, .8, -.8), .18 + .1 * (i % 2), 'body')
    for (x, y, z, r) in ((.14, .93, -.17, .1), (-.1, .95, -.2, .075), (.02, .9, -.27, .06)):
        b.cap((x, y - .1, z), (x, y, z), .028, .026, 'body', 0xd8c8a0, k=.02, fur=0); b.ell((x, y + .01, z), (r, r * .55, r), 'body', 0xb8432a, k=.012, fur=0)
    def paint(v, n, c, fur, part):
        g = 1 + .4 * np.sin(v[:, 1] * 60 + 5 * fbm(v, 12)) * .5; moss = smooth(.1, .5, fbm(v, 7)) * (n[:, 1] > .35) * (fur < .5) * (c[:, 0] < .2)
        c = c * np.where(fur > .7, 1, g)[:, None]; c = c * (1 - .7 * moss[:, None]) + rgb(0x55702a) * .7 * moss[:, None]
        return np.clip(c, 0, 1), np.where(fur > .7, fur, 0)
    return b, b.grow(.0145, 4600, paint, lambda p, part: -.008 * np.sin(p[..., 1] * 60 + 5 * fbm(p, 12)))
def mouse():
    b = Body(); b.bone('body', (0, .30, 0)); b.bone('chest', (0, .50, .01), 'body'); b.bone('head', (0, .72, .04), 'chest')
    coat, pale, pink = 0x9a6a3c, 0xe6d2ac, 0xd99a8a
    b.ell((0, .33, -.01), (.17, .19, .155), 'body', coat, k=.07, fur=0); b.ell((0, .50, .0), (.135, .15, .12), 'chest', coat, k=.08, fur=0)
    b.ell((0, .36, .07), (.12, .17, .1), 'body', pale, k=.04, fur=0)
    b.ell((0, .76, .06), (.155, .14, .16), 'head', coat, k=.05, fur=0); b.cap((0, .73, .15), (0, .70, .30), .095, .035, 'head', coat, k=.06, fur=0)
    b.cap((0, .70, .14), (0, .675, .27), .085, .034, 'head', pale, k=.03, fur=0); b.ell((0, .705, .325), (.028, .024, .022), 'head', 0x5a2a28, k=.008, fur=0)
    # tunic of a sewn leaf, a cord belt and a cloth scarf
    b.ell((0, .36, .012), (.192, .168, .19), 'body', 0x5d7a34, k=.05, fur=0, part=1); b.ell((0, .5, .01), (.156, .136, .15), 'chest', 0x6d8a3c, k=.08, fur=0, part=1)
    for i in range(18):
        f = lambda i, r=.185, y=.33: (r * math.sin(i * math.pi / 9), y, r * .93 * math.cos(i * math.pi / 9)); b.cap(f(i), f(i + 1), .018, .018, 'body', 0xc9a464, k=.01, fur=0, part=1)
    for i in range(16):
        f = lambda i: (.12 * math.sin(i * math.pi / 8), .625, .115 * math.cos(i * math.pi / 8) + .015); b.cap(f(i), f(i + 1), .036, .036, 'chest', 0xc4452a, k=.02, fur=0, part=1)
    b.cap((-.07, .6, -.1), (-.1, .42, -.19), .04, .03, 'chest', 0xb23c26, k=.02, fur=0, part=1)
    # acorn cap
    b.ell((0, .865, .03), (.15, .085, .15), 'head', 0x7a5228, k=.02, fur=0, part=1); b.cap((0, .93, .02), (.01, 1.0, -.01), .02, .014, 'head', 0x54361a, k=.02, fur=0, part=1)
    for s, k in ((-1, 'L'), (1, 'R')):
        b.bone('ear' + k, (s * .12, .85, .0), 'head'); b.ell((s * .185, .92, -.01), (.1, .105, .028), 'ear' + k, coat, k=.03, fur=0); b.ell((s * .187, .92, .012), (.074, .08, .022), 'ear' + k, pink, k=.01, fur=0)
        b.ell((s * .082, .79, .178), (.032, .037, .026), 'head', 0x120c10, k=.004, fur=0); b.ell((s * .074, .805, .2), (.009, .009, .006), 'head', 0xffffff, k=.001, fur=0)
        b.bone('arm' + k, (s * .12, .56, .02), 'chest'); b.bone('fore' + k, (s * .21, .44, .04), 'arm' + k); b.bone('hand' + k, (s * .22, .33, .12), 'fore' + k)
        b.cap((s * .11, .56, .02), (s * .21, .44, .04), .05, .04, 'arm' + k, coat, k=.04, fur=0); b.cap((s * .21, .44, .04), (s * .22, .33, .12), .038, .03, 'fore' + k, coat, k=.02, fur=0); b.ell((s * .22, .315, .135), (.036, .034, .04), 'hand' + k, pink, k=.02, fur=0)
        b.bone('thigh' + k, (s * .09, .25, 0), 'body'); b.bone('shin' + k, (s * .13, .14, .05), 'thigh' + k); b.bone('foot' + k, (s * .115, .035, -.02), 'shin' + k)
        b.cap((s * .09, .25, 0), (s * .13, .14, .05), .078, .05, 'thigh' + k, coat, k=.04, fur=0); b.cap((s * .13, .14, .05), (s * .115, .04, -.02), .042, .03, 'shin' + k, coat, k=.02, fur=0); b.cap((s * .115, .03, -.03), (s * .125, .025, .12), .032, .022, 'foot' + k, pink, k=.02, fur=0)
    T = [(0, .22, -.13), (0, .13, -.28), (.03, .12, -.46), (0, .2, -.62), (-.02, .34, -.7)]
    for i in range(4): b.bone(f't{i}', T[i], 'body' if i == 0 else f't{i-1}'); b.cap(T[i], T[i + 1], .036 - .007 * i, .029 - .007 * i, f't{i}', pink, k=.03, fur=0)
    def paint(v, n, c, fur, part):
        if part == 0: return np.clip(c * (1 + .3 * fbm(v, 46) * (c[:, 0] > .02))[:, None], 0, 1), np.zeros(len(v))
        cap = (v[:, 1] > .82); g = 1 + np.where(cap, .5 * np.sin(np.arctan2(v[:, 0], v[:, 2] - .03) * 14) * np.sin(v[:, 1] * 130), .25 * np.sin(v[:, 1] * 95))
        return np.clip(c * g[:, None], 0, 1), np.zeros(len(v))
    return b, b.grow(.0115, 0, paint, parts={0: 4200, 1: 1700})
for n, f in dict(spider=spider, slug=slug, imp=imp, beetle=beetle, heart=heart, vine=vine, knot=knot, wasp=wasp, pede=pede, brute=brute, mouse=mouse).items():
    if want(n): pack(n, *f())

# A partial run is merged into the pack that already exists in the folder.
if only and os.path.exists(f'{out}/beasts.json'):
    old = json.load(open(f'{out}/beasts.json')); raw = zlib.decompress(open(f'{out}/beasts.bin', 'rb').read()); fresh, entries, new = bytes(blob), {}, entries
    blob = bytearray()
    for src, group in ((raw, {k: v for k, v in old.items() if k not in new}), (fresh, new)):
        for name, e in group.items():
            e = dict(e)
            for key, size in dict(p=2, nr=1, c=1, d=1, b=1, w=1, i=2).items():
                at, n = e[key]
                while len(blob) % 4: blob.append(0)
                e[key] = [len(blob), n]; blob.extend(src[at:at + n * size])
            entries[name] = e
tag = 'beasts'
open(f'{out}/{tag}.bin', 'wb').write(zlib.compress(bytes(blob), 9)); json.dump(entries, open(f'{out}/{tag}.json', 'w'), separators=(',', ':'))
print('pack', len(blob), os.path.getsize(f'{out}/{tag}.bin'))
