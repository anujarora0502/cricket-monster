# Tracks the bat in every frame with YOLO segmentation and writes a 3D bat direction per frame
# (Blender axes: x right, y away from camera, z up) into the mocap JSON.
import cv2, json, numpy as np, sys
from ultralytics import YOLO
video, path = sys.argv[1], sys.argv[2]
d = json.load(open(path)); W, H, T = d['w'], d['h'], len(d['frames'])
m = YOLO('yolo11x-seg.pt')
cap = cv2.VideoCapture(video)
N = np.array([[p[:3] for p in f['n']] for f in d['frames']]); Wd = np.array([[p[:3] for p in f['w']] for f in d['frames']])
h_m = np.median(np.linalg.norm(Wd[:30, 0] - (Wd[:30, 27] + Wd[:30, 28]) / 2, axis=-1))
h_px = np.median(np.abs(N[:30, 0, 1] - (N[:30, 27, 1] + N[:30, 28, 1]) / 2)) * H
mpp = h_m / h_px
VIS_LEN = 0.74  # metres from the top glove to the toe
ang, cfac, ok_ = np.full(T, np.nan), np.full(T, np.nan), np.zeros(T, bool)
tiles = []
for n in range(T):
    good, img = cap.read()
    top = np.array([N[n, 15, 0] * W, N[n, 15, 1] * H]); bot = np.array([N[n, 16, 0] * W, N[n, 16, 1] * H])
    hand = (top + bot) / 2
    r = m.predict(img, classes=[34], conf=.04, verbose=False, retina_masks=True)[0]
    best = None
    if r.masks is not None:
        for mk in r.masks.data.cpu().numpy():
            ys, xs = np.nonzero(mk > .5)
            if len(xs) < 150: continue
            pts = np.stack([xs, ys], 1).astype(np.float64)
            dist = np.min(np.linalg.norm(pts - hand, axis=1))
            if dist > 140: continue
            if best is None or dist < best[0]: best = (dist, pts)
    if best is not None:
        pts = best[1]
        rel = pts - hand
        u = np.linalg.svd(rel - rel.mean(0), full_matrices=False)[2][0]
        if (rel @ u).mean() < 0: u = -u          # point from the hands toward the toe
        reach = np.percentile(rel @ u, 98)
        ang[n] = np.arctan2(u[1], u[0]); cfac[n] = min(1.0, reach * mpp / VIS_LEN); ok_[n] = True
    if n % 6 == 0:
        vis = img.copy()
        if ok_[n]:
            e = hand + np.array([np.cos(ang[n]), np.sin(ang[n])]) * cfac[n] * VIS_LEN / mpp
            cv2.line(vis, tuple(hand.astype(int)), tuple(e.astype(int)), (0, 0, 255), 14)
        tiles.append(cv2.resize(vis[250:1750], (180, 225)))
# Fill gaps: unwrap angles and interpolate
idx = np.arange(T); a = np.unwrap(ang[ok_])
ang_f = np.interp(idx, idx[ok_], a); c_f = np.interp(idx, idx[ok_], cfac[ok_])
k = np.exp(-0.5 * (np.arange(-3, 4) / 1.2) ** 2); k /= k.sum()
ang_f = np.convolve(np.pad(ang_f, 3, mode='edge'), k, 'valid'); c_f = np.convolve(np.pad(c_f, 3, mode='edge'), k, 'valid')
# Depth sign from the glove vector (bottom hand minus top hand), heavily smoothed
gz = Wd[:, 16, 2] - Wd[:, 15, 2]
kk = np.exp(-0.5 * (np.arange(-8, 9) / 4) ** 2); kk /= kk.sum(); gz = np.convolve(np.pad(gz, 8, mode='edge'), kk, 'valid')
bats = []
for n in range(T):
    c = float(np.clip(c_f[n], .82, 1)); dz = np.sqrt(max(0.0, 1 - c * c)) * (1 if gz[n] >= 0 else -1)
    ux, uy = np.cos(ang_f[n]), np.sin(ang_f[n])
    v = np.array([ux * c, dz, -uy * c]); v /= np.linalg.norm(v)
    bats.append(v.tolist())
d['bat'] = bats; d['bat_tracked'] = ok_.tolist()
json.dump(d, open(path, 'w'))
rows = [np.hstack(tiles[i:i + 11] + [np.zeros_like(tiles[0])] * (11 - len(tiles[i:i + 11]))) for i in range(0, len(tiles), 11)]
cv2.imwrite('bat_track.png', np.vstack(rows))
print('tracked', int(ok_.sum()), 'of', T)
