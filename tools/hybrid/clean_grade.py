# Pass 2: clean the masks and grade the batter for the floodlit night plate.
# In:  src_frames/f_####.png, raw/isnet/*.png, raw/human/*.png
# Out: ../signin-film/public/batter/b_####.png (RGBA, cropped to CROP), plus meta.json
import glob, json, os, sys
import cv2
import numpy as np

SRC = sorted(glob.glob("src_frames/f_*.png"))
OUT = "../signin-film/public/batter"
os.makedirs(OUT, exist_ok=True)
CROP = (0, 380, 1080, 1920)  # x0, y0, x1, y1 in source pixels: keeps helmet-to-shoes plus the bat's arc

def load_mask(d, name):
    m = cv2.imread(os.path.join("raw", d, name), cv2.IMREAD_GRAYSCALE)
    return m.astype(np.float32) / 255.0

names = [os.path.basename(f) for f in SRC]
isnet = np.stack([load_mask("isnet", n) for n in names])
human = np.stack([load_mask("human", n) for n in names])

# Things that never move (stumps, net poles, mesh) are "on" in most frames.
static = (isnet > 0.5).mean(axis=0) > 0.5
kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (31, 31))

def clean(i):
    h = (human[i] > 0.35).astype(np.uint8)
    body_tight = cv2.dilate(h, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7))) > 0
    m = isnet[i].copy()
    m[static & ~body_tight] = 0  # stumps and net poles go even where they touch the pads
    # keep only blobs that touch the body (drops loose net fragments, the cone by his feet)
    lab_n, lab = cv2.connectedComponents((m > 0.3).astype(np.uint8))
    keep = np.zeros_like(m, dtype=bool)
    hb = h > 0
    for k in range(1, lab_n):
        blob = lab == k
        if (blob & hb).any():
            keep |= blob
    m = m * cv2.GaussianBlur(keep.astype(np.float32), (5, 5), 0)
    # include the human mask too (ISNet sometimes thins limbs)
    return np.clip(np.maximum(m, human[i] * 0.98), 0, 1)

def grade(rgb, a):
    img = rgb.astype(np.float32) / 255.0
    hsv = cv2.cvtColor(img, cv2.COLOR_RGB2HSV)  # H in degrees 0-360 for float input
    H, S, V = hsv[..., 0], hsv[..., 1], hsv[..., 2]
    blue = (H > 185) & (H < 250) & (S > 0.22)
    # blue kit -> our floodlit green-black kit
    H[blue] = 158
    S[blue] *= 0.24
    V[blue] *= 0.55
    red = ((H < 16) | (H > 338)) & (S > 0.35)
    S[red] *= 0.22  # brand marks on gloves and pads lose their red
    img = cv2.cvtColor(np.dstack([H, S, V]), cv2.COLOR_HSV2RGB)
    # night exposure and a cool floodlight cast
    img = img * 0.82
    img *= np.array([0.93, 0.98, 1.04], np.float32)
    img = np.clip(img, 0, 1) ** 1.12  # a touch more contrast in the mids
    # key from above-left: lift the left/top of the figure, let the right/bottom fall off
    ys, xs = np.nonzero(a > 0.2)
    if len(xs):
        x0, x1, y0, y1 = xs.min(), xs.max(), ys.min(), ys.max()
        gx = np.clip((np.arange(img.shape[1]) - x0) / max(1, x1 - x0), 0, 1)
        gy = np.clip((np.arange(img.shape[0]) - y0) / max(1, y1 - y0), 0, 1)
        key = 1.08 - 0.22 * gx[None, :] - 0.12 * gy[:, None]
        img *= key[..., None]
    # warm rim on the back (screen-right) edges
    a8 = (a * 255).astype(np.uint8)
    inner = cv2.erode(a8, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9))).astype(np.float32) / 255
    edge = np.clip(a - inner, 0, 1)
    shifted = np.roll(a, -7, axis=1)  # alpha 7px to the right
    facing_right = np.clip(a - shifted, 0, 1)
    rim = cv2.GaussianBlur(edge * facing_right, (0, 0), 2.0)
    img += rim[..., None] * np.array([1.0, 0.70, 0.40], np.float32) * 0.55
    return np.clip(img, 0, 1)

meta = {"crop": CROP, "frames": len(SRC), "source_fps": 29.97}
x0, y0, x1, y1 = CROP
for i, f in enumerate(SRC):
    rgb = cv2.cvtColor(cv2.imread(f), cv2.COLOR_BGR2RGB)
    a = clean(i)
    out = grade(rgb, a)
    hsv = cv2.cvtColor(rgb.astype(np.float32) / 255, cv2.COLOR_RGB2HSV)
    grass = (hsv[..., 0] > 70) & (hsv[..., 0] < 160) & (hsv[..., 1] > 0.25)
    grass[: y1 - 140] = False  # only the turf around the shoes
    a = a * (1 - cv2.GaussianBlur(grass.astype(np.float32), (0, 0), 1.5))
    rgba = np.dstack([out, a])[y0:y1, x0:x1]
    rgba = (rgba * 255).astype(np.uint8)
    cv2.imwrite(os.path.join(OUT, f"b_{i+1:04d}.png"), cv2.cvtColor(rgba, cv2.COLOR_RGBA2BGRA))
    if i % 20 == 0:
        print(i, flush=True)
json.dump(meta, open(os.path.join(OUT, "meta.json"), "w"))
print("graded", len(SRC))
