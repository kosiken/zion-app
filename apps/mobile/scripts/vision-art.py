"""
Generates the Home "vision" artwork from scratch: a city of light on a hill,
a river of light winding out of it (the Zion mark's road), and people walking
toward the city — "Till all men see and know Jesus" (Matthew 5:14).

Four moods: dawn, day, dusk, night.  Output: assets/vision/vision-<mood>.jpg
Run:  python3 scripts/vision-art.py   (needs pillow + numpy)
"""
import math, os, random, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

OUT = os.path.join(os.path.dirname(__file__), "..", "assets", "vision")
os.makedirs(OUT, exist_ok=True)
W, H = 1200, 1500          # final size
SS = 2                      # supersampling
w, h = W * SS, H * SS

MOODS = {
    "dawn":  dict(sky=[(0.0, (40, 36, 70)), (0.38, (180, 96, 78)), (0.62, (246, 170, 92)), (1.0, (252, 214, 150))],
                  sun=(255, 196, 120), sun_y=0.56, sun_r=0.16, sun_a=0.95, hills=[(70, 52, 60), (52, 42, 48), (30, 30, 34)],
                  ground=(16, 22, 18), city=(26, 26, 32), window=(255, 214, 140), river=(255, 206, 140), stars=0),
    "day":   dict(sky=[(0.0, (64, 112, 150)), (0.45, (150, 186, 200)), (0.7, (232, 214, 170)), (1.0, (246, 232, 196))],
                  sun=(255, 244, 214), sun_y=0.34, sun_r=0.13, sun_a=0.8, hills=[(104, 128, 118), (72, 96, 84), (46, 66, 56)],
                  ground=(24, 40, 30), city=(34, 50, 44), window=(255, 236, 180), river=(250, 236, 196), stars=0),
    "dusk":  dict(sky=[(0.0, (30, 24, 58)), (0.35, (96, 58, 104)), (0.6, (206, 112, 104)), (1.0, (240, 168, 120))],
                  sun=(255, 150, 110), sun_y=0.6, sun_r=0.15, sun_a=0.85, hills=[(74, 46, 72), (50, 34, 54), (28, 22, 34)],
                  ground=(14, 16, 20), city=(22, 18, 30), window=(255, 200, 130), river=(255, 180, 130), stars=60),
    "night": dict(sky=[(0.0, (6, 10, 24)), (0.45, (16, 28, 52)), (0.75, (28, 44, 70)), (1.0, (40, 56, 74))],
                  sun=(120, 150, 200), sun_y=0.5, sun_r=0.12, sun_a=0.35, hills=[(22, 34, 48), (16, 26, 36), (10, 16, 22)],
                  ground=(6, 10, 12), city=(10, 14, 22), window=(255, 214, 150), river=(233, 206, 159), stars=420),
}

def lerp(a, b, t): return a + (b - a) * t
def lerpc(c1, c2, t): return tuple(int(lerp(c1[i], c2[i], t)) for i in range(3))

def gradient(stops):
    ys = np.linspace(0, 1, h)[:, None]
    img = np.zeros((h, w, 3), np.float32)
    for (p0, c0), (p1, c1) in zip(stops, stops[1:]):
        m = ((ys >= p0) & (ys <= p1)).astype(np.float32)
        t = np.clip((ys - p0) / max(p1 - p0, 1e-6), 0, 1)
        for i in range(3):
            img[:, :, i] += m[:, 0:1] * (c0[i] + (c1[i] - c0[i]) * t)[:, 0:1] * np.ones((1, w))
    return img

def glow(img, cx, cy, r, color, alpha):
    yy, xx = np.mgrid[0:h, 0:w]
    d = np.sqrt((xx - cx) ** 2 + (yy - cy) ** 2) / r
    a = np.clip(np.exp(-d ** 2 * 1.6), 0, 1) * alpha
    for i in range(3):
        img[:, :, i] = img[:, :, i] * (1 - a) + color[i] * a
    return img

def rays(img, cx, cy, color, n=26, alpha=0.10, seed=3):
    rnd = random.Random(seed)
    layer = Image.new("L", (w, h), 0)
    d = ImageDraw.Draw(layer)
    for k in range(n):
        ang = -math.pi / 2 + (k / (n - 1) - 0.5) * math.pi * 1.15
        spread = rnd.uniform(0.012, 0.03)
        L = h * 1.2
        p1 = (cx + math.cos(ang - spread) * L, cy + math.sin(ang - spread) * L)
        p2 = (cx + math.cos(ang + spread) * L, cy + math.sin(ang + spread) * L)
        d.polygon([(cx, cy), p1, p2], fill=int(255 * rnd.uniform(0.3, 1)))
    layer = layer.filter(ImageFilter.GaussianBlur(28 * SS))
    a = np.asarray(layer, np.float32)[:, :, None] / 255 * alpha
    # fade rays with distance from the city
    yy, xx = np.mgrid[0:h, 0:w]
    fade = np.clip(1 - np.sqrt((xx - cx) ** 2 + (yy - cy) ** 2) / (h * 0.75), 0, 1)[:, :, None]
    a = a * fade
    col = np.array(color, np.float32)[None, None, :]
    return img * (1 - a) + col * a

def ridge(seed, base, amp, freq):
    rnd = random.Random(seed)
    phases = [rnd.uniform(0, 6.28) for _ in range(4)]
    xs = np.arange(w)
    y = base + sum(amp / (i + 1) * np.sin(xs / w * freq * (i + 1) * 2 * math.pi + phases[i]) for i in range(4))
    return y

def fill_below(img, ys, color, alpha=1.0):
    mask = np.zeros((h, w), np.float32)
    rows = np.arange(h)[:, None]
    mask[rows >= ys[None, :]] = 1
    m = mask[:, :, None] * alpha
    return img * (1 - m) + np.array(color, np.float32)[None, None, :] * m

def render(name, m):
    rnd = random.Random(7)
    img = gradient(m["sky"])
    # stars + moon at night/dusk
    if m["stars"]:
        for _ in range(m["stars"]):
            x, y = rnd.randrange(w), rnd.randrange(int(h * 0.5))
            b = rnd.uniform(0.35, 1.0)
            r = rnd.choice([1, 1, 1, 2, 2, 3]) * SS
            img[max(0, y - r):y + r, max(0, x - r):x + r] = img[max(0, y - r):y + r, max(0, x - r):x + r] * (1 - b) + 255 * b
    hill_top = h * 0.54                      # summit where the city stands
    cx = w * 0.5
    img = glow(img, cx, h * m["sun_y"], h * m["sun_r"] * 2.2, m["sun"], m["sun_a"] * 0.55)
    img = glow(img, cx, h * m["sun_y"], h * m["sun_r"], m["sun"], m["sun_a"])
    if name == "night":   # crisp moon
        img = glow(img, w * 0.78, h * 0.16, h * 0.022, (245, 240, 225), 1.0)
    # light pouring out of the city
    img = rays(img, cx, hill_top - h * 0.03, m["window"], alpha=0.26 if name in ("night", "dusk") else 0.18)
    # distant ranges (atmospheric perspective)
    img = fill_below(img, ridge(1, h * 0.60, h * 0.035, 1.3), m["hills"][0], 0.9)
    img = fill_below(img, ridge(2, h * 0.66, h * 0.03, 1.8), m["hills"][1], 0.95)
    # the hill of Zion: a broad central mound
    xs = np.arange(w)
    mound = hill_top + (h * 0.26) * ((xs - cx) / (w * 0.62)) ** 2
    mound = np.minimum(mound, h * 0.82)
    img = fill_below(img, mound, m["hills"][2], 1.0)

    pil = Image.fromarray(np.clip(img, 0, 255).astype(np.uint8))
    d = ImageDraw.Draw(pil)

    # the city skyline (echoing the official mark): towers with setbacks + lit windows
    towers = [(-0.21, 0.07, 0.05), (-0.165, 0.11, 0.04), (-0.12, 0.09, 0.05), (-0.075, 0.15, 0.04), (-0.03, 0.24, 0.05),
              (0.02, 0.19, 0.045), (0.065, 0.13, 0.05), (0.11, 0.17, 0.04), (0.155, 0.10, 0.05), (0.2, 0.075, 0.045)]
    base_y = hill_top + h * 0.012
    for (ox, th, tw) in towers:
        x0 = cx + ox * w
        x1 = x0 + tw * w
        top = base_y - th * h * 0.55
        d.rectangle([x0, top, x1, base_y + h * 0.04], fill=m["city"])
        # setback cap
        cap_w = (x1 - x0) * 0.45
        d.rectangle([x0 + (x1 - x0 - cap_w) / 2, top - h * 0.012, x0 + (x1 - x0 + cap_w) / 2, top], fill=m["city"])
        # windows
        for wy in np.arange(top + 10 * SS, base_y, 13 * SS):
            for wx in np.arange(x0 + 6 * SS, x1 - 6 * SS, 11 * SS):
                if rnd.random() < 0.58:
                    d.rectangle([wx, wy, wx + 4 * SS, wy + 6 * SS], fill=m["window"])
    # a soft halo around the whole city
    halo = Image.new("L", (w, h), 0)
    ImageDraw.Draw(halo).ellipse([cx - w * 0.3, base_y - h * 0.2, cx + w * 0.3, base_y + h * 0.05], fill=120)
    halo = halo.filter(ImageFilter.GaussianBlur(60 * SS))
    pil = Image.composite(Image.new("RGB", (w, h), m["window"]), pil, halo.point(lambda v: int(v * (0.55 if name in ("night", "dusk") else 0.3))))
    d = ImageDraw.Draw(pil)

    # foreground ground
    fg = np.asarray(pil, np.float32)
    fg = fill_below(fg, ridge(5, h * 0.80, h * 0.018, 1.0), m["ground"], 1.0)
    pil = Image.fromarray(np.clip(fg, 0, 255).astype(np.uint8))
    d = ImageDraw.Draw(pil)

    # the river of light: from the city gate down to the viewer, widening
    pts_l, pts_r = [], []
    steps = 80
    for i in range(steps + 1):
        t = i / steps
        y = lerp(base_y + h * 0.03, h * 1.02, t)
        x = cx + w * 0.02 + math.sin(t * math.pi * 1.6 + 0.4) * w * 0.17 * t
        half = lerp(w * 0.006, w * 0.16, t ** 1.6)
        pts_l.append((x - half, y)); pts_r.append((x + half, y))
    river = Image.new("L", (w, h), 0)
    ImageDraw.Draw(river).polygon(pts_l + pts_r[::-1], fill=255)
    river_soft = river.filter(ImageFilter.GaussianBlur(3 * SS))
    rc = Image.new("RGB", (w, h), m["river"])
    pil = Image.composite(rc, pil, river_soft.point(lambda v: int(v * 0.85)))
    shine = river.filter(ImageFilter.GaussianBlur(26 * SS)).point(lambda v: int(v * 0.5))
    pil = Image.composite(Image.new("RGB", (w, h), m["river"]), pil, shine)
    d = ImageDraw.Draw(pil)

    # people walking toward the city along the river banks (smaller as they recede)
    walkers = [(0.14, -1), (0.2, 1), (0.28, -1), (0.36, 1), (0.45, -1), (0.55, 1), (0.66, -1), (0.78, 1)]
    for (t, side) in walkers:
        y = lerp(base_y + h * 0.03, h * 1.02, t)
        x = cx + w * 0.02 + math.sin(t * math.pi * 1.6 + 0.4) * w * 0.17 * t
        half = lerp(w * 0.006, w * 0.16, t ** 1.6)
        px = x + side * (half + w * (0.015 + 0.02 * t))
        s = lerp(14, 120, t ** 1.3) * SS         # figure height scale
        col = tuple(max(0, int(c * 0.45)) for c in m["ground"])
        # body
        d.ellipse([px - s * 0.13, y - s * 1.0, px + s * 0.13, y - s * 0.74], fill=col)           # head
        d.polygon([(px - s * 0.2, y - s * 0.72), (px + s * 0.2, y - s * 0.72), (px + s * 0.16, y - s * 0.1), (px - s * 0.16, y - s * 0.1)], fill=col)
        d.line([(px - s * 0.06, y - s * 0.12), (px - s * 0.14, y)], fill=col, width=max(2, int(s * 0.09)))
        d.line([(px + s * 0.06, y - s * 0.12), (px + s * 0.12, y)], fill=col, width=max(2, int(s * 0.09)))
        # rim light from the city
        d.line([(px - s * 0.13, y - s * 0.95), (px + s * 0.05, y - s * 0.99)], fill=m["window"], width=max(1, int(s * 0.04)))

    # finishing: vignette + light grain, downsample
    arr = np.asarray(pil, np.float32)
    yy, xx = np.mgrid[0:h, 0:w]
    vig = 1 - 0.35 * (((xx - w / 2) / (w / 2)) ** 2 + ((yy - h * 0.45) / (h * 0.75)) ** 2)
    arr = arr * np.clip(vig, 0.55, 1)[:, :, None]
    noise = np.random.default_rng(1).normal(0, 4, (h, w, 1))
    arr = np.clip(arr + noise, 0, 255).astype(np.uint8)
    out = Image.fromarray(arr).resize((W, H), Image.LANCZOS)
    path = os.path.join(OUT, f"vision-{name}.jpg")
    out.save(path, quality=84, optimize=True, progressive=True)
    print(path, os.path.getsize(path) // 1024, "KB")

for n, m in MOODS.items():
    if len(sys.argv) > 1 and n not in sys.argv[1:]:
        continue
    render(n, m)
