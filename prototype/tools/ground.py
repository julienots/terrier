"""Ground strips and the leaf atlas. Usage: python tools/ground.py <scan folder> <output folder>"""
import sys, math, random
import numpy as np
from PIL import Image, ImageFilter, ImageEnhance
src, out = sys.argv[1], sys.argv[2]
S = 512
old = __file__.rsplit('/tools/', 1)[0] + '/textures'
layers = [
    (f'{old}/leafy_grass_diff.webp', f'{old}/leafy_grass_nor_gl.webp', None),
    (f'{src}/t/brown_mud_leaves_01_diff.jpg', f'{src}/t/brown_mud_leaves_01_nor.jpg', f'{src}/t/brown_mud_leaves_01_arm.jpg'),
    (f'{src}/t/forest_leaves_02_diff.jpg', f'{src}/t/forest_leaves_02_nor.jpg', f'{src}/t/forest_leaves_02_arm.jpg'),
    (f'{src}/t/coast_sand_01_diff.jpg', f'{src}/t/coast_sand_01_nor.jpg', f'{src}/t/coast_sand_01_arm.jpg'),
    (f'{src}/t/mossy_rock_diff.jpg', f'{src}/t/mossy_rock_nor.jpg', f'{src}/t/mossy_rock_arm.jpg'),
]
diff, nor = Image.new('RGB', (S, S * 5)), Image.new('RGB', (S, S * 5))
for i, (d, n, a) in enumerate(layers):
    im = Image.open(d).convert('RGB').resize((S, S), Image.LANCZOS)
    arr = np.asarray(im, float)
    # Same average brightness everywhere: the land tint decides the final colour.
    lum = arr @ [.3, .59, .11]
    arr = np.clip(arr * ([112, 104, 112, 150, 118][i] / lum.mean()), 0, 255)
    diff.paste(Image.fromarray(arr.astype('u1')), (0, i * S))
    r, g, b = Image.open(n).convert('RGB').resize((S, S), Image.LANCZOS).split()
    ao = Image.open(a).convert('RGB').resize((S, S), Image.LANCZOS).split()[0] if a else Image.new('L', (S, S), 235)
    nor.paste(Image.merge('RGB', (r, g, ao)), (0, i * S))
diff.save(f'{out}/ground.webp', quality=82, method=6)
nor.save(f'{out}/ground_n.webp', quality=80, method=6)

# --- leaf atlas -----------------------------------------------------------
L = f'{src}/leaf/'
def main(im):
    # Keep the largest connected shape only: scans carry stray fragments.
    a = np.asarray(im.split()[3]) > 90
    lab = np.arange(1, a.size + 1).reshape(a.shape) * a
    for _ in range(400):
        n = lab.copy()
        for ax in (0, 1):
            for d in (1, -1): n = np.maximum(n, np.roll(n, d, ax) * a)
        # Jump along runs to converge quickly
        if (n == lab).all(): break
        lab = n
    v, c = np.unique(lab[lab > 0], return_counts=True)
    keep = np.isin(lab, v[c > c.max() * .2]) if len(v) < 4000 else a
    o = im.copy(); o.putalpha(Image.fromarray(np.where(keep, np.asarray(im.split()[3]), 0).astype('u1'))); return o
def cut(name, box, a='leaves_alpha', d='leaves_diff'):
    c = Image.open(f'{L}{name}__{d}.png').convert('RGB'); m = Image.open(f'{L}{name}__{a}.png').convert('L').resize(c.size)
    k = c.size[0] / 256
    b = tuple(int(v * k) for v in box)
    im = c.crop(b); q = np.asarray(im); al = np.where(q.min(2) > 170, 0, np.asarray(m.crop(b))); im.putalpha(Image.fromarray(al.astype('u1'))); return main(im)
broad = [cut('island_tree_01', b) for b in ((3, 4, 38, 100), (40, 4, 84, 100), (90, 4, 124, 92), (128, 6, 166, 90), (174, 4, 210, 106), (3, 158, 48, 256), (52, 146, 91, 256), (104, 152, 145, 256))]
def scan(n, boxes):
    c = Image.open(f'{src}/m/{n}/textures/{n}_diff_1k.jpg').convert('RGB'); m = Image.open(f'{src}/m/{n}/alpha.png').convert('L').resize(c.size)
    r = []
    for b in boxes:
        q = tuple(int(v * 4) for v in b); im = c.crop(q); im.putalpha(m.crop(q)); r.append(main(im))
    return r
heart = scan('shrub_03', ((6, 78, 80, 156), (78, 30, 134, 92), (118, 94, 154, 146), (122, 150, 194, 232)))
R = random.Random(8)
def tone(im, k, warm=0):
    r, g, b, a = im.split(); f = lambda c, m: c.point(lambda v: min(255, int(v * m)))
    return Image.merge('RGBA', (f(r, k * (1 + warm)), f(g, k), f(b, k * (1 - warm)), a))
def spray(leaves, count, size, base=0.62):
    W = 1024
    cv = Image.new('RGBA', (W, W), (0, 0, 0, 0))
    # Leaves alternate along a forked twig which starts at the bottom of the card.
    from PIL import ImageDraw
    dr = ImageDraw.Draw(cv)
    twigs = [((512, 1010), (505, 260)), ((508, 760), (230, 470)), ((508, 700), (800, 430)), ((506, 520), (300, 230)), ((505, 480), (735, 190))]
    for (a, b) in twigs: dr.line([a, b], fill=(74, 52, 34, 255), width=11)
    spots = []
    for a, b in twigs:
        for i in range(count):
            t = .2 + .84 * i / count
            spots.append((a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, math.atan2(b[0] - a[0], a[1] - b[1]) + (1 if i % 2 else -1) * R.uniform(.5, 1.15) * (1 - .75 * (t > .95))))
    R.shuffle(spots)
    for n, (x, y, a) in enumerate(spots):
        lf = R.choice(leaves); s = size * R.uniform(.75, 1.15) / lf.height
        lf = lf.resize((max(2, int(lf.width * s)), max(2, int(lf.height * s))), Image.LANCZOS)
        lf = tone(lf, base + (1.12 - base) * n / len(spots) + R.uniform(-.06, .06), R.uniform(-.04, .08))
        if leaves is broad: lf = lf  # stalk at the bottom of the scan
        pad = Image.new('RGBA', (lf.width, lf.height * 2)); pad.paste(lf, (0, 0))
        pad = pad.rotate(-math.degrees(a), expand=True, resample=Image.BICUBIC)
        sh = Image.new('RGBA', pad.size, (10, 16, 6, 0)); sh.putalpha(pad.split()[3].filter(ImageFilter.GaussianBlur(5)).point(lambda v: int(v * .38)))
        inside = Image.new('RGBA', (W, W)); inside.paste(sh, (int(x - pad.width / 2) + 5, int(y - pad.height / 2) + 8))
        al = np.minimum(np.asarray(inside.split()[3]), np.asarray(cv.split()[3])); inside.putalpha(Image.fromarray(al))
        cv.alpha_composite(inside)
        cv.alpha_composite(pad, (max(0, int(x - pad.width / 2)), max(0, int(y - pad.height / 2)))) if x - pad.width / 2 >= 0 and y - pad.height / 2 >= 0 else None
    return cv
def fit(im):
    b = im.getbbox(); im = im.crop(b); k = min(1000 / im.width, 1000 / im.height)
    im = im.resize((int(im.width * k), int(im.height * k)), Image.LANCZOS)
    c = Image.new('RGBA', (1024, 1024)); c.paste(im, ((1024 - im.width) // 2, 1018 - im.height)); return c
fir = tone(cut('fir_sapling_medium', (78, 103, 164, 200), 'twigs_alpha', 'twigs_diff'), 1.5)
frond = cut('jacaranda_tree', (40, 0, 256, 124)); q = np.asarray(frond).copy(); q[int(q.shape[0] * .62):, :int(q.shape[1] * .33), 3] = 0; frond = Image.fromarray(q, 'RGBA').rotate(90, expand=True)
cells = [spray(broad, 11, 250), spray(heart, 10, 200), fit(fir), fit(frond)]
atlas = Image.new('RGBA', (2048, 2048))
for i, c in enumerate(cells):
    # Bleed colours under the mask so mip maps keep a leafy edge.
    a = np.asarray(c, float); w = a[..., 3:] / 255
    acc, wt = a[..., :3] * w, w; col = np.where(w > .5, a[..., :3], 0); known = w > .5
    fill = acc.reshape(-1, 3).sum(0) / wt.sum()
    def box(v, r):
        for ax in (0, 1):
            n = v.shape[ax]; q = np.concatenate([np.zeros_like(v.take([0], ax)), v.cumsum(ax)], ax); j = np.arange(n)
            v = q.take(np.minimum(j + r + 1, n), ax) - q.take(np.maximum(j - r, 0), ax)
        return v / (2 * r + 1) ** 2
    for r in (3, 12, 40):
        A, B = box(acc, r), box(wt, r); col = np.where(~known & (B > .02), A / np.maximum(B, .02), col); known |= B > .02
    col = np.where(known, col, fill)
    c = Image.fromarray(np.concatenate([col, a[..., 3:]], 2).clip(0, 255).astype('u1'), 'RGBA')
    atlas.paste(c, (i % 2 * 1024, i // 2 * 1024))
atlas = atlas.resize((1024, 1024), Image.LANCZOS)
atlas.save(f'{out}/leaves.webp', quality=82, method=6, exact=True)
bg = Image.new('RGBA', atlas.size, (120, 150, 190, 255)); bg.alpha_composite(atlas); bg.convert('RGB').save(f'{out}/../leaves_check.png')
# One large leaf for cloaks and flowers
one = broad[1]; one = tone(one, 1.25); w = Image.new('RGBA', (256, 512)); one = one.resize((232, 500), Image.LANCZOS); w.paste(one, (12, 6))
a = np.asarray(w, float); m = a[..., 3:] / 255; f = (a[..., :3] * m).reshape(-1, 3).sum(0) / m.sum()
Image.fromarray(np.concatenate([np.where(m > .4, a[..., :3], f), a[..., 3:]], 2).astype('u1'), 'RGBA').save(f'{out}/leaf.webp', quality=84, method=6, exact=True)
