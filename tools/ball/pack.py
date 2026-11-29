# Packs Blender renders into web assets: spin strip, still, favicons.
from PIL import Image, ImageEnhance

def brighten(im):  # lift the render to sit with the cream wordmark (#f5f1e8)
    r, g, b, a = im.split()
    rgb = Image.merge("RGB", (r, g, b))
    rgb = ImageEnhance.Contrast(ImageEnhance.Brightness(rgb).enhance(1.12)).enhance(1.12)
    r, g, b = rgb.split()
    g = g.point(lambda v: int(v * 0.985)); b = b.point(lambda v: int(v * 0.95))
    return Image.merge("RGBA", (r, g, b, a))
import os, sys
here = os.path.dirname(os.path.abspath(__file__)); out = os.path.join(here, "out")
assets = os.path.join(here, "..", "..", "assets")
def trim(im):  # crop transparent margin to a square around the ball
    bb = im.getbbox(); cx=(bb[0]+bb[2])/2; cy=(bb[1]+bb[3])/2; r=max(bb[2]-bb[0], bb[3]-bb[1])/2+1
    return im.crop((int(cx-r), int(cy-r), int(cx+r), int(cy+r)))
F = 128
frames = [brighten(trim(Image.open(os.path.join(out, f"spin_{i:02d}.png")).convert("RGBA"))).resize((F, F), Image.LANCZOS) for i in range(24)]
strip = Image.new("RGBA", (F*24, F))
for i, f in enumerate(frames): strip.paste(f, (i*F, 0))
strip.save(os.path.join(assets, "ball-spin.webp"), quality=82, method=6)
still = brighten(trim(Image.open(os.path.join(out, "still.png")).convert("RGBA")))
still.resize((256, 256), Image.LANCZOS).save(os.path.join(assets, "ball.webp"), quality=88, method=6)
still.resize((180, 180), Image.LANCZOS).save(os.path.join(assets, "ball-180.png"), optimize=True)
still.resize((64, 64), Image.LANCZOS).save(os.path.join(assets, "ball-64.png"), optimize=True)
still.resize((32, 32), Image.LANCZOS).save(os.path.join(assets, "ball-32.png"), optimize=True)
for n in ["ball-spin.webp", "ball.webp", "ball-180.png", "ball-64.png", "ball-32.png"]:
    print(n, os.path.getsize(os.path.join(assets, n)))
