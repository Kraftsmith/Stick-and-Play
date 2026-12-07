# The spinning carousel of the album (Specs/features/album-motion.md): the sticker picture cut into layers, so the horses
# can ride round the centre column while the roof and the floor stay put.
#   Art/stickers/toys/carousel.png (Codex output, 1254px)
#   -> web/img/stickers/toys/carousel/{canopy,column,base,horse,pole}.png, drawn in the sticker's own 360px box
# canopy, column and base are whole 360x360 layers; horse and pole are cut to their size, and the numbers that place
# them (printed at the end) go into css/album.css (.crig). The white sticker border is taken off every part: the album
# draws it round all the parts at once, so it follows the horses (.crig in css/album.css).
# Run: python app/carousel-parts.py [path to carousel.png]   (needs numpy, opencv-python and Pillow)
import os, sys
import numpy as np, cv2
from PIL import Image

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
SRC = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'Art', 'stickers', 'toys', 'carousel.png')
DST = os.path.join(ROOT, 'web', 'img', 'stickers', 'toys', 'carousel')
BOX = 360                       # the sticker's box in the app (app/art.js SIZE)

a = np.array(Image.open(SRC).convert('RGBA')).astype(np.float64)
H, W = a.shape[:2]
K = BOX / W                     # source pixels -> sticker units

# ---- 1. the white border off: white pixels that touch a transparent one, through other white pixels
al = a[..., 3]
white = (a[..., :3].min(axis=2) >= 228) | (al < 200)
_, lab = cv2.connectedComponents(white.astype(np.uint8), connectivity=4)
border = np.isin(lab, np.unique(lab[al < 40])) & white
core = a.copy()
core[border] = 0

# ---- the drawing, in source pixels (1254px picture)
COL_X0, COL_X1 = 515, 735       # the centre column with its rings
COL_BODY = (533, 716)           # the striped body, outline included
COL_TOP, COL_BOT = 553, 1003    # striped part: under the top ring .. over the foot ring
POLE_X0, POLE_X1 = 966, 1014    # the right pole, outline included
POLE_AXIS, CAP_Y = 990, 1041    # its axis and the middle of its foot (the gold cap on the floor)
MID_POLE = (600, 650)           # the middle pole, in front of the column
MID_CAP = (578, 674, 1025, 1082)
SIDE_CAPS = [(220, 312, 985, 1072), (942, 1046, 985, 1072)]

def rgb(p): return p[..., :3]
pinkish = lambda p: (p[..., 2] >= 70) & (p[..., 0] > p[..., 1] + 30)

# ---- 2. canopy: everything above the fringe, and the pink fringe itself
yy, xx = np.mgrid[0:H, 0:W]
canopy_m = (core[..., 3] > 0) & ((yy < 480) | ((yy < 545) & pinkish(core)))
n, lab = cv2.connectedComponents(canopy_m.astype(np.uint8), connectivity=8)
canopy_m = lab == lab[300, 627]
# under the fringe, hairlines of the poles' edges pass as pink: open the mask there to drop them
low = (canopy_m & (yy >= 490)).astype(np.uint8)
low = cv2.morphologyEx(low, cv2.MORPH_OPEN, np.ones((5, 5), np.uint8)) > 0
canopy_m = (canopy_m & (yy < 490)) | low
canopy = np.where(canopy_m[..., None], core, 0)

# ---- 3. column: rings kept, the striped body drawn anew (the middle horse and pole hid most of it).
# A stripe is where y + m(y)*(x - 625) has the same value mod P; the stripes are a little steeper at the top
# (m 0.57) than at the bottom (0.47). Pink from phase 69.8, 43.2 wide: fitted to the parts nothing hides.
M_TOP, M_BOT, P, PINK0, PINKW = 0.57, 0.47, 110.25, 69.8, 43.2
def phase(x, y):
    m = M_TOP + (M_BOT - M_TOP) * (y - 600) / 370
    return y + m * (x - 625), np.sqrt(1 + m * m)
def pinkness(x, y):
    # 1 inside a pink stripe, 0 in a cream one, a pixel-wide blend at the edges
    ph, g = phase(x, y)
    s = np.mod(ph - PINK0, P)
    inside = (s < PINKW)
    dist = np.where(inside, np.minimum(s, PINKW - s), -np.minimum(s - PINKW, P - s)) / g
    return np.clip(dist + .5, 0, 1)
# The column is drawn a little narrower at the foot: its left edge stays at x 533, its right edge comes in from 715
# (down to y 636) to 704 (from y 960). Across it, u runs 0..NU from edge to edge.
XL, NU = 533.0, 182
def right_edge(y): return 715 + (704 - 715) * np.clip((y - 636) / (960 - 636), 0, 1)
def across(x, y): return (x - XL) / (right_edge(y) - XL) * NU
# the parts of the body nothing hides: above the horse and between its legs, beside the middle pole
seen = [(580, 645, COL_BODY[0] - 3, MID_POLE[0]), (580, 622, MID_POLE[1], COL_BODY[1] + 3),
        (950, 997, COL_BODY[0] - 3, MID_POLE[0]), (950, 997, MID_POLE[1], COL_BODY[1] + 3)]
# the pink and the cream at each place across (the edges of the column are darker), from pixels well inside a stripe
acc = {'p': [[] for _ in range(NU + 4)], 'c': [[] for _ in range(NU + 4)]}
for (y0, y1, x0, x1) in seen:
    ys, xs = np.mgrid[y0:y1, x0:x1].astype(float)
    p = pinkness(xs, ys); ph, g = phase(xs, ys); s = np.mod(ph - PINK0, P)
    far = np.minimum(np.abs(s), np.minimum(np.abs(s - PINKW), np.abs(s - P))) > 4
    u = np.round(across(xs, ys)).astype(int)
    for (yy_, xx_, pp, ff, uu) in zip(ys.ravel().astype(int), xs.ravel().astype(int), p.ravel(), far.ravel(), u.ravel()):
        if ff and 0 <= uu < NU + 4 and pp in (0, 1): acc['p' if pp == 1 else 'c'][uu].append(core[yy_, xx_])
prof = {}
for kname in ('p', 'c'):
    c = np.full((NU + 4, 4), np.nan)
    for uu, lst in enumerate(acc[kname]):
        if lst: c[uu] = np.median(lst, axis=0)
    ok = np.where(~np.isnan(c[:, 0]))[0]       # behind the middle pole: carried across
    for ch in range(4): c[:, ch] = np.interp(np.arange(NU + 4), ok, c[ok, ch])
    prof[kname] = c
def at(c, u):                   # the profile at a fractional place, see-through past the right edge
    u0 = np.clip(np.floor(u).astype(int), 0, NU + 2); f = np.clip(u - u0, 0, 1)[..., None]
    out = c[u0] * (1 - f) + c[u0 + 1] * f
    out[u > NU + 2] = 0
    return out
column = np.zeros_like(core)
# the body: pink or cream by the stripe, in the colours of its place across
ys, xs = np.mgrid[COL_TOP:COL_BOT, COL_BODY[0] - 3:COL_BODY[1] + 3].astype(float)
p = pinkness(xs + .5, ys + .5)[..., None]; u = across(xs + .5, ys + .5)
body = at(prof['p'], u) * p + at(prof['c'], u) * (1 - p)
# the shade under the top ring: per row, as the visible part shows it
vis = [x for x in range(COL_BODY[0] + 8, COL_BODY[1] - 8) if not MID_POLE[0] - 2 <= x < MID_POLE[1] + 2]
for y in range(COL_TOP, 580):
    i = y - COL_TOP
    pred = body[i, [x - COL_BODY[0] + 3 for x in vis], :3]; real = core[y, vis, :3]
    ratio = (real.sum(axis=0) + 1) / (pred.sum(axis=0) + 1)
    body[i, :, :3] = np.clip(body[i, :, :3] * ratio, 0, 255)
column[COL_TOP:COL_BOT, COL_BODY[0] - 3:COL_BODY[1] + 3] = body
# the rings over the body: the gold ring under the roof, the foot ring on the floor
inbox = (xx >= COL_X0) & (xx < COL_X1) & (core[..., 3] > 0) & ~canopy_m
pole_cols = (xx >= MID_POLE[0] - 4) & (xx < MID_POLE[1] + 4)
top_ring = inbox & (yy >= 495) & ((yy < COL_TOP) | ((yy < COL_TOP + 6) & (core[..., 2] < 140) & ~pole_cols))
foot = inbox & (yy >= COL_BOT - 8) & (yy < 1062) & (core[..., 2] < 140)    # the cream floor round it stays on the base
foot &= ~(pole_cols & (yy < COL_BOT))                                  # the middle pole in front of the column's foot
n, lab = cv2.connectedComponents(foot.astype(np.uint8), connectivity=8)
foot = lab == lab[1030, 540]
column[top_ring | foot] = core[top_ring | foot]
# the top ring and the foot ring behind the middle pole and its cap: carried across, row by row
def bridge(img, x0, x1, y0, y1):
    # premultiplied, so a see-through end does not darken the colours
    for y in range(y0, y1):
        L, R = img[y, x0 - 1].copy(), img[y, x1].copy()
        L[:3] *= L[3] / 255; R[:3] *= R[3] / 255
        for x in range(x0, x1):
            t = (x - x0 + 1) / (x1 - x0 + 1)
            p = L * (1 - t) + R * t
            if p[3] > 0: p[:3] *= 255 / p[3]
            img[y, x] = p
bridge(column, MID_POLE[0] - 4, MID_POLE[1] + 4, 495, COL_TOP)
bridge(column, MID_CAP[0], MID_CAP[1], COL_BOT, 1062)
# nothing of the column below the foot ring (the middle cap stood there)
column[1056:] = 0

# ---- 4. floor (the base): the three caps and the pole feet taken off, the floor carried across under them
base = np.zeros_like(core)
base_m = (yy >= 990) & (core[..., 3] > 0)
base[base_m] = core[base_m]
for (x0, x1, y0, y1) in SIDE_CAPS + [MID_CAP]:
    bridge(base, x0, x1, y0, y1)
# only the floor itself: no hoof tips or specks round it
n, lab = cv2.connectedComponents((base[..., 3] > 8).astype(np.uint8), connectivity=8)
base[lab != lab[1150, 627]] = 0

# ---- 5. the horse: the right one, without its pole
hm = (core[..., 3] > 0) & (xx >= 780) & (xx < 1200) & (yy >= 600) & (yy < 1000)
pc = (xx >= POLE_X0) & (xx < POLE_X1)
hm &= ~(pc & (yy < 655))                                        # the bare pole above the mane
g, b_, rr = core[..., 1], core[..., 2], core[..., 0]
hm &= ~(pc & (yy < 760) & ((g >= 110) | ((b_ < 22) & (rr > 150))))   # pole beside the mane (the mane is brown)
hm &= ~(pc & (yy >= 912))                                       # the bare pole under the belly
n, lab = cv2.connectedComponents(hm.astype(np.uint8), connectivity=8)
hm = lab == lab[830, 990]                                       # the saddle
horse = np.where(hm[..., None], core, 0)

# ---- 6. the pole: a straight piece repeated, its foot (the cap) under it
strip = core[515:655, POLE_X0:POLE_X1]
def corr(p):
    A, B = strip[:-p, :, :3], strip[p:, :, :3]
    return np.abs(A - B).mean()
period = min(range(20, 70), key=corr)
unit = strip[10:10 + period]
pole = np.zeros_like(core)
top = CAP_Y - 660
y = top
while y < CAP_Y:
    h = min(period, CAP_Y - y)
    pole[y:y + h, POLE_X0:POLE_X1] = unit[:h]
    y += h
ey, ex = 25.0, 48.0
cap_m = (((xx - POLE_AXIS) / ex) ** 2 + ((yy - CAP_Y) / ey) ** 2 <= 1) & (core[..., 2] < 150) & (core[..., 3] > 0)
cap_m |= (((xx - POLE_AXIS) / ex) ** 2 + ((yy - CAP_Y) / ey) ** 2 <= 1) & (yy > CAP_Y) & (core[..., 3] > 0) & (core[..., 2] < 175)
pole[cap_m] = core[cap_m]
# the part of the cap behind the pole is the pole's own bottom: keep the pole over the cap's top half
# (already: the cap only replaces pixels inside its ellipse)

# ---- 7. to the sticker's size; premultiplied, so the edges do not turn white
def small(img):
    im = Image.fromarray(np.clip(img, 0, 255).astype(np.uint8)).convert('RGBa')
    return im.resize((BOX, BOX), Image.LANCZOS).convert('RGBA')

os.makedirs(DST, exist_ok=True)
for name, img in [('canopy', canopy), ('column', column), ('base', base)]:
    small(img).save(os.path.join(DST, name + '.png'), optimize=True)
ax, ay = POLE_AXIS * K, CAP_Y * K
for name, img in [('horse', horse), ('pole', pole)]:
    im = small(img)
    x0, y0, x1, y1 = im.getbbox()
    im.crop((x0, y0, x1, y1)).save(os.path.join(DST, name + '.png'), optimize=True)
    print(f'{name}: {x1 - x0}x{y1 - y0}, left {x0 - ax:.2f} top {y0 - ay:.2f} (from the pole axis and the cap)')
print(f'pole period {period}px; ride centre x {624 * K:.2f}, column body {COL_BODY[0] * K:.1f}..{COL_BODY[1] * K:.1f}')
