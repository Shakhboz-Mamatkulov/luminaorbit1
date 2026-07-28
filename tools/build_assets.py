import os, math, random
from PIL import Image, ImageDraw, ImageFilter, ImageFont

BASE = os.path.normpath(os.path.join(os.path.dirname(__file__), ".."))
IMG = os.path.join(BASE, "assets", "img")
ICO = os.path.join(BASE, "assets", "icons")
os.makedirs(IMG, exist_ok=True)
os.makedirs(ICO, exist_ok=True)

VOID = (5, 7, 15)
DEEP = (10, 14, 38)
ICE = (142, 201, 255)
VIOLET = (167, 139, 250)
PINK = (240, 171, 252)
SOFT = (243, 246, 253)

def lerp(a, b, t):
    return tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(3))

def radial_bg(size, center=None, colors=((5,7,15),(10,14,38),(2,3,8))):
    w, h = size
    img = Image.new("RGB", size, colors[2])
    cx, cy = center or (w * 0.3, h * 0.15)
    maxd = math.hypot(max(cx, w - cx), max(cy, h - cy))
    px = img.load()
    # coarse then upscale for speed on large images
    scale = 4 if max(size) > 700 else 1
    sw, sh = max(1, w // scale), max(1, h // scale)
    small = Image.new("RGB", (sw, sh))
    spx = small.load()
    for y in range(sh):
        for x in range(sw):
            d = math.hypot(x * scale - cx, y * scale - cy) / maxd
            d = min(d, 1)
            if d < 0.5:
                c = lerp(colors[0], colors[1], d / 0.5)
            else:
                c = lerp(colors[1], colors[2], (d - 0.5) / 0.5)
            spx[x, y] = c
    img = small.resize(size, Image.BILINEAR)
    return img

def add_beams(img, seed=0):
    random.seed(seed)
    overlay = Image.new("RGB", img.size, (0,0,0))
    draw = ImageDraw.Draw(overlay)
    w, h = img.size
    colors = [ICE, VIOLET, PINK]
    for i in range(3):
        c = colors[i % len(colors)]
        cx, cy = random.uniform(0, w), random.uniform(0, h)
        r = random.uniform(w*0.18, w*0.4)
        draw.ellipse([cx-r, cy-r, cx+r, cy+r], fill=c)
    overlay = overlay.filter(ImageFilter.GaussianBlur(radius=w*0.06))
    return Image.blend(img, overlay, alpha=0.35)

def add_grain_rings(img, seed=1, n=3):
    random.seed(seed + 99)
    draw = ImageDraw.Draw(img, "RGBA")
    w, h = img.size
    for i in range(n):
        cx, cy = random.uniform(w*0.2, w*0.8), random.uniform(h*0.2, h*0.8)
        r = random.uniform(w*0.08, w*0.22)
        col = random.choice([ICE, VIOLET, PINK])
        draw.ellipse([cx-r, cy-r, cx+r, cy+r], outline=col + (110,), width=max(1, int(w*0.003)))
        draw.ellipse([cx-r*0.55, cy-r*0.55, cx+r*0.55, cy+r*0.55], outline=col + (60,), width=max(1, int(w*0.002)))

def add_particles(img, seed=2, n=140):
    random.seed(seed + 7)
    draw = ImageDraw.Draw(img, "RGBA")
    w, h = img.size
    for _ in range(n):
        x, y = random.uniform(0, w), random.uniform(0, h)
        r = random.uniform(0.6, 2.2) * (w / 900)
        a = random.randint(60, 220)
        draw.ellipse([x-r, y-r, x+r, y+r], fill=(220, 230, 255, a))

# ---------------- Gallery images ----------------
gallery_specs = [
    ("gallery-1", (900, 900), (0.5, 0.35)),
    ("gallery-2", (900, 600), (0.2, 0.6)),
    ("gallery-3", (900, 600), (0.7, 0.25)),
    ("gallery-4", (900, 600), (0.4, 0.5)),
    ("gallery-5", (900, 600), (0.6, 0.7)),
    ("gallery-6", (900, 900), (0.3, 0.4)),
]
for i, (name, size, center) in enumerate(gallery_specs):
    cx, cy = center[0]*size[0], center[1]*size[1]
    img = radial_bg(size, center=(cx, cy))
    img = add_beams(img, seed=i)
    add_grain_rings(img, seed=i, n=random.Random(i).randint(2,4))
    add_particles(img, seed=i, n=90)
    img = img.filter(ImageFilter.GaussianBlur(radius=0.4))
    img.save(os.path.join(IMG, f"{name}.jpg"), quality=87)
print("gallery images done")

# ---------------- OG image ----------------
og = radial_bg((1200, 630), center=(420, 200))
og = add_beams(og, seed=42)
add_grain_rings(og, seed=42, n=3)
add_particles(og, seed=42, n=160)
draw = ImageDraw.Draw(og, "RGBA")

def load_font(path_candidates, size):
    for p in path_candidates:
        try:
            return ImageFont.truetype(p, size)
        except Exception:
            continue
    return ImageFont.load_default()

bold_candidates = [
    "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
]
reg_candidates = [
    "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
]
title_font = load_font(bold_candidates, 64)
sub_font = load_font(reg_candidates, 30)

# orbit ring mark
mx, my = 130, 300
draw.ellipse([mx-46, my-46, mx+46, my+46], outline=ICE + (255,), width=4)
draw.arc([mx-46, my-46, mx+46, my+46], start=200, end=340, fill=VIOLET+(255,), width=6)
draw.ellipse([mx-8, my-8, mx+8, my+8], fill=SOFT+(255,))

draw.text((220, 250), "LUMINA ORBIT", font=title_font, fill=SOFT + (255,))
draw.text((222, 330), "Light The Unknown.", font=sub_font, fill=(170, 180, 214, 255))
og.save(os.path.join(IMG, "og-image.jpg"), quality=90)
print("og image done")

# ---------------- Favicons ----------------
def draw_mark(size):
    im = Image.new("RGBA", (size, size), (0,0,0,0))
    d = ImageDraw.Draw(im)
    pad = size * 0.08
    d.ellipse([pad, pad, size-pad, size-pad], fill=VOID + (255,))
    r = size * 0.32
    cx, cy = size/2, size/2
    d.ellipse([cx-r, cy-r, cx+r, cy+r], outline=ICE+(255,), width=max(1,int(size*0.045)))
    d.arc([cx-r, cy-r, cx+r, cy+r], start=190, end=330, fill=VIOLET+(255,), width=max(2,int(size*0.06)))
    dr = size*0.07
    d.ellipse([cx-dr, cy-dr, cx+dr, cy+dr], fill=SOFT+(255,))
    return im

for s, name in [(16,"favicon-16"), (32,"favicon-32"), (180,"apple-touch-icon"), (512,"icon-512")]:
    draw_mark(s).save(os.path.join(ICO, f"{name}.png"))

# .ico multi-size
icon_sizes = [16, 32, 48]
imgs = [draw_mark(s) for s in icon_sizes]
imgs[0].save(os.path.join(ICO, "favicon.ico"), sizes=[(s,s) for s in icon_sizes])
print("favicons done")
