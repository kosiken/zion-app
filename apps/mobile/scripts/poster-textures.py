# Paints the textures for the "Full devotional" share poster:
#   assets/poster/bg.jpg        green + gold brush-stroke background (1080x1920)
#   assets/poster/parchment.png aged parchment card with ragged edges
# Run: python3 scripts/poster-textures.py
import numpy as np
from PIL import Image, ImageFilter, ImageChops
rng = np.random.default_rng(7)
W, H = 1080, 1920

def noise(w, h, scale, seed):
    r = np.random.default_rng(seed)
    small = r.random((max(2, h // scale), max(2, w // scale)))
    return np.asarray(Image.fromarray((small * 255).astype(np.uint8)).resize((w, h), Image.BICUBIC)) / 255.0

def streaks(w, h, angle, seed, length=180):
    # directional brush texture: noise blurred along the stroke direction
    big = int((w * w + h * h) ** 0.5) + 40
    r = np.random.default_rng(seed).random((big, big))
    im = Image.fromarray((r * 255).astype(np.uint8)).resize((big, big))
    im = im.filter(ImageFilter.BoxBlur(1))
    arr = np.asarray(im).astype(np.float32)
    k = length
    cs = np.cumsum(np.pad(arr, ((0, 0), (k, 0)), mode="wrap"), axis=1)
    arr = (cs[:, k:] - cs[:, :-k]) / k
    im = Image.fromarray(np.clip((arr - arr.mean()) * 6 + 128, 0, 255).astype(np.uint8)).rotate(angle, resample=Image.BICUBIC)
    l = (big - w) // 2; t = (big - h) // 2
    return np.asarray(im.crop((l, t, l + w, t + h))) / 255.0

yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
# base: deep forest green, lighter towards the right
base = np.zeros((H, W, 3), np.float32)
g1 = np.array([6, 42, 22]) / 255; g2 = np.array([18, 92, 44]) / 255
t = np.clip((xx / W) * 0.6 + (yy / H) * 0.25, 0, 1)[..., None]
base = g1 * (1 - t) + g2 * t
tex = streaks(W, H, 28, 1, 220)[..., None]
base = base * (0.82 + 0.36 * tex)

def band(cx, cy, angle_deg, width, rough_seed):
    # signed distance to a diagonal line, with ragged edges
    a = np.deg2rad(angle_deg)
    d = (xx - cx) * np.sin(a) - (yy - cy) * np.cos(a)
    edge = (noise(W, H, 160, rough_seed) - 0.5) * width * 0.7 + (noise(W, H, 6, rough_seed + 1) - 0.5) * width * 0.08
    return np.clip((1 - np.abs(d + edge) / width) * 2.2, 0, 1)

gold = np.array([233, 196, 74]) / 255
lime = np.array([196, 196, 46]) / 255
dark = np.array([4, 30, 15]) / 255
s2 = streaks(W, H, 28, 3, 320)[..., None]
for cx, cy, ang, wd, col, amt, seed in [
    (120, 60, -28, 150, gold, 0.95, 11),
    (1040, 760, -28, 95, lime, 0.8, 12),
    (1000, 1620, -26, 120, lime, 0.85, 14),
    (260, 1930, -28, 110, gold, 0.8, 15),
    (560, 1050, -30, 300, dark, 0.6, 16),
]:
    m = band(cx, cy, ang, wd, seed)[..., None] * amt
    paint = col * (0.62 + 0.7 * s2)
    base = base * (1 - m) + paint * m

grain = (rng.random((H, W)) - 0.5)[..., None] * 0.05
base = np.clip(base + grain, 0, 1)
# soft dark vignette so text stays readable
v = ((xx / W - 0.5) ** 2 + (yy / H - 0.5) ** 2)[..., None]
base = base * (1 - np.clip(v * 0.9, 0, 0.45))
Image.fromarray((base * 255).astype(np.uint8)).save("assets/poster/bg.jpg", quality=86, optimize=True, progressive=True)

# parchment
PW, PH = 900, 700
py, px = np.mgrid[0:PH, 0:PW].astype(np.float32)
col = np.array([236, 208, 128]) / 255
mott = noise(PW, PH, 60, 21) * 0.6 + noise(PW, PH, 14, 22) * 0.3 + noise(PW, PH, 4, 23) * 0.1
p = col * (0.84 + 0.28 * mott[..., None])
ex = np.minimum(px, PW - 1 - px) / PW; ey = np.minimum(py, PH - 1 - py) / PH
edge = np.minimum(ex * 1.3, ey)
burn = np.clip(1 - edge / 0.06, 0, 1)[..., None] ** 1.4
p = p * (1 - 0.55 * burn) + np.array([120, 78, 24]) / 255 * 0.55 * burn * 0.5
p = np.clip(p + (rng.random((PH, PW)) - 0.5)[..., None] * 0.04, 0, 1)
rag = (noise(PW, PH, 30, 24) - 0.5) * 0.016 + (noise(PW, PH, 6, 25) - 0.5) * 0.006
alpha = np.clip((edge + rag - 0.012) / 0.003, 0, 1)
out = np.dstack([p, alpha])
Image.fromarray((out * 255).astype(np.uint8)).save("assets/poster/parchment.png", optimize=True)
print("ok")
