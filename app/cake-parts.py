# The cake of the album with burning candles (Specs/features/album-motion.md): the sticker picture cut into the cake and
# its five flames, so the flames can flicker and be blown out while the cake stays put.
#   Art/stickers/kitchen/cake.png (Codex output, 1254px)
#   -> web/img/stickers/kitchen/cake/base.png   the cake with its candles and wicks, no flames, 360x360
#      web/img/stickers/kitchen/cake/flame1..5.png   each flame cut to its size, the part behind the wick filled in
#      web/img/stickers/kitchen/cake/wicks.png   the five wicks alone, 360x360: they go over the flames
# The white sticker border is shared out: each flame carries its own piece of it (so the border shrinks and leans with
# the flame), the cake keeps the rest and gets a new border of the same width round the wicks. Put together the parts
# are the sticker's own picture again; no filter is needed on the page (.ckrig in css/album.css). The numbers that place
# the flames (printed at the end) go into CAKE_FLAMES in web/js/data.js.
# Run: python app/cake-parts.py [path to cake.png]   (needs numpy, opencv-python and Pillow)
import os, sys
import numpy as np, cv2
from PIL import Image

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
SRC = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'Art', 'stickers', 'kitchen', 'cake.png')
DST = os.path.join(ROOT, 'web', 'img', 'stickers', 'kitchen', 'cake')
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
inside = core[..., 3] > 0
# how thick the border was: the farthest border pixel from the drawing (for the outline the album draws)
dist = cv2.distanceTransform((~inside).astype(np.uint8), cv2.DIST_L2, 5)
thick = np.percentile(dist[border & (al > 128)], 99)

# ---- 2. the flames: orange and yellow, bright, in the top part of the picture; the five big pieces
hsv = cv2.cvtColor(np.clip(a[..., :3], 0, 255).astype(np.uint8), cv2.COLOR_RGB2HSV).astype(int)
hue, sat, val = hsv[..., 0], hsv[..., 1], hsv[..., 2]
orange = inside & (hue >= 8) & (hue <= 32) & (sat > 120) & (val > 180)
orange[int(.42 * H):] = False
n, lab, st, cen = cv2.connectedComponentsWithStats(orange.astype(np.uint8), connectivity=8)
pieces = [i for i in range(1, n) if st[i][4] > 5000 and cen[i][1] < 300]   # a flame's centre is high; the yellow candle's is low
pieces.sort(key=lambda i: cen[i][0])
assert len(pieces) == 5, f'expected 5 flames, found {len(pieces)}'

yy, xx = np.mgrid[0:H, 0:W]
base_m = inside.copy()          # what of the drawing stays on the cake layer
wicks = np.zeros((H, W), bool)
flames = []
for i in pieces:
    x, y, w, h, _ = st[i]
    # the wick: dark brown, from inside the flame down to the candle
    box = (xx >= x) & (xx < x + w) & (yy >= y) & (yy < y + h + 80)
    wick = box & inside & (val < 190)
    wn, wl, ws, _ = cv2.connectedComponentsWithStats(wick.astype(np.uint8), connectivity=8)
    wick = wl == 1 + int(np.argmax(ws[1:, 4]))
    wys, wxs = np.where(wick)
    tip = (wxs.mean(), wys.min())                 # the top of the wick, in its middle
    # the whole flame: the drawing round this piece once the wick is taken out (the wick joins it to the candle)
    near = (xx >= x - 6) & (xx < x + w + 6) & (yy >= y - 6) & (yy < y + h + 6)
    fl = near & inside & ~wick
    fn, fll = cv2.connectedComponents(fl.astype(np.uint8), connectivity=8)
    cx, cy = int(cen[i][0]), int(cen[i][1])
    fl = fll == fll[cy, cx]
    # the notch the wick cuts into the flame from below belongs to the flame too, behind the wick: the flame's outline
    # with the notch closed (its convex hull, only where the wick is, so the flame keeps its own shape elsewhere)
    hull = np.zeros((H, W), np.uint8)
    cnts, _ = cv2.findContours(fl.astype(np.uint8), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    cv2.drawContours(hull, [cv2.convexHull(max(cnts, key=cv2.contourArea))], -1, 1, cv2.FILLED)
    wick_wide = cv2.dilate(wick.astype(np.uint8), np.ones((9, 9), np.uint8)).astype(bool)
    full = fl | (hull.astype(bool) & wick_wide)
    under = full & ~fl                            # behind the wick (and its soft edge)
    under = cv2.dilate(under.astype(np.uint8), np.ones((5, 5), np.uint8)).astype(bool) & full
    # the flame layer: its own pixels, the part behind the wick painted in from round it
    img = np.where(full[..., None], core, 0)
    # round the flame the paint would pull in black: give it the colour of the flame's own edge instead
    edge = fl & ~cv2.erode(fl.astype(np.uint8), np.ones((5, 5), np.uint8)).astype(bool) & (core[..., 3] > 200)
    rgb = np.clip(np.where(full[..., None], img[..., :3], np.median(core[edge][:, :3], axis=0)), 0, 255).astype(np.uint8)
    rgb = cv2.inpaint(rgb, under.astype(np.uint8), 7, cv2.INPAINT_TELEA)
    img[..., :3] = np.where(full[..., None], rgb, 0)
    img[..., 3] = np.where(under, 255, img[..., 3])
    flames.append([img, tip, fl])
    wicks |= wick
    # the cake keeps the wick, loses the flame
    base_m &= ~fl
# only the cake itself: no faint specks round it
n, lab = cv2.connectedComponents(base_m.astype(np.uint8), connectivity=8)
base_m = lab == lab[H // 2, W // 2]

# ---- 3. the white border, shared out: each border pixel goes with the part of the drawing nearest to it. A flame takes
# its piece of the original border with it (it shrinks and leans with the flame); the cake gets the original border
# where it is nearest, and a new one of the same width round the wicks, where the flames were.
d_base = cv2.distanceTransform((~base_m).astype(np.uint8), cv2.DIST_L2, 5)
d_fl = [cv2.distanceTransform((~f[2]).astype(np.uint8), cv2.DIST_L2, 5) for f in flames]
d_near_fl = np.min(d_fl, axis=0)
was_border = border & (al > 0) & (np.minimum(d_base, d_near_fl) <= thick + 2)   # not the faint specks farther out
for f, d in zip(flames, d_fl):
    halo = was_border & (d < d_base) & (d <= d_near_fl)
    f[0][halo] = a[halo]
base = np.zeros_like(a)
new_alpha = np.clip(thick + .5 - d_base, 0, 1) * 255
base[..., :3] = 253
base[..., 3] = np.where(base_m, 0, new_alpha)
keep = was_border & (d_base <= d_near_fl)
base[keep] = a[keep]
base[base_m] = core[base_m]
# the wicks again, over the flames (a wick is drawn in front of its flame)
wick_layer = np.where(wicks[..., None], core, 0)

# ---- 4. to the sticker's size; premultiplied, so the edges do not turn white
def small(img):
    im = Image.fromarray(np.clip(img, 0, 255).astype(np.uint8)).convert('RGBa')
    return im.resize((BOX, BOX), Image.LANCZOS).convert('RGBA')

os.makedirs(DST, exist_ok=True)
small(base).save(os.path.join(DST, 'base.png'), optimize=True)
small(wick_layer).save(os.path.join(DST, 'wicks.png'), optimize=True)
out = []
for n_, (img, tip, _) in enumerate(flames, 1):
    im = small(img)
    x0, y0, x1, y1 = im.getbbox()
    im.crop((x0, y0, x1, y1)).save(os.path.join(DST, f'flame{n_}.png'), optimize=True)
    tx, ty = float(tip[0] * K), float(tip[1] * K)
    # [wick tip x, y in the 360 box; the picture's left, top from the tip; its width, height]
    out.append([round(tx, 1), round(ty, 1), round(x0 - tx, 1), round(y0 - ty, 1), x1 - x0, y1 - y0])
print(f'border {thick:.1f}px = {thick * K:.2f} units')
print('CAKE_FLAMES =', out)
