"""The Daily Monster shots, as key moments in the batter's frame (see shotlib.py).
b: toward the bowler, o: toward the off side, u: up. Origin: the middle of his feet in his stance.
His stance: feet at b = +-0.255, top hand at (0.05, 0.35, 0.80), bat axis (-0.57, 0.12, -0.82).
Every shot meets the ball at t = 1.0 s, so the delivery can be timed the same way for all of them."""

STANCE = {"t": 0.0, "hip": (0, 0, 0), "yaw": 0, "lean": (0, 0), "twist": 0, "fl": (0, 0, 0), "fr": (0, 0, 0), "toe_l": 0, "toe_r": 0,
          "grip": (0.049, 0.347, 0.798), "bat": ((-0.565, 0.123, -0.816), (0.825, 0.084, -0.558)), "look": (12, 0.2, 1.4)}


def k(t, **kw):
    d = dict(STANCE)
    d.update(kw)
    d["t"] = t
    return d


# 1 run: the forward defensive push. A short backlift, a long stride to the pitch of the ball, head over it,
# bat straight and angled down (hands ahead of the blade), then a soft push into the off side.
PUSH = [
    k(0.0),
    k(0.30, grip=(0.02, 0.32, 0.90), bat=((-0.80, 0.30, 0.10), (0.15, 0.95, 0.20))),
    k(0.62, grip=(0.10, 0.32, 0.98), bat=((-0.62, 0.32, 0.58), (0.20, 0.95, 0.10)), hip=(0.06, 0, 0), fl=(0.12, 0.02, 0.06)),
    k(0.86, grip=(0.36, 0.32, 0.86), bat=((-0.22, 0.10, -0.97), (0.98, 0.10, -0.10)), hip=(0.22, 0.02, -0.08), lean=(14, 3), fl=(0.42, 0.05, 0), toe_l=22, look=(1.2, 0.25, 0.1)),
    k(1.00, grip=(0.46, 0.33, 0.80), bat=((-0.30, 0.10, -0.95), (0.94, 0.15, -0.30)), hip=(0.27, 0.03, -0.12), lean=(24, 6), fl=(0.46, 0.04, 0), toe_l=25, look=(0.45, 0.30, 0.05)),
    k(1.30, grip=(0.52, 0.38, 0.80), bat=((-0.18, 0.20, -0.96), (0.80, 0.55, -0.20)), hip=(0.29, 0.04, -0.13), lean=(25, 7), fl=(0.46, 0.04, 0), toe_l=25, look=(1.6, 1.2, 0.0)),
    k(2.20, grip=(0.50, 0.38, 0.81), bat=((-0.18, 0.20, -0.96), (0.80, 0.55, -0.20)), hip=(0.28, 0.04, -0.11), lean=(21, 5), fl=(0.46, 0.04, 0), toe_l=25, look=(4.0, 3.0, 0.0)),
]

# 2 runs: clipped off the pads. Stride across, bat comes down straight, then the wrists roll the face shut and
# the bat whips round in front of him into the leg side; the hips open as it goes.
CLIP = [
    k(0.0),
    k(0.32, grip=(0.00, 0.30, 0.95), bat=((-0.70, 0.30, 0.45), (0.15, 0.95, 0.15))),
    k(0.66, grip=(0.10, 0.30, 1.02), bat=((-0.55, 0.30, 0.75), (0.25, 0.92, 0.10)), hip=(0.06, 0, 0), fl=(0.14, -0.02, 0.06)),
    k(0.88, grip=(0.34, 0.24, 0.84), bat=((-0.15, 0.12, -0.98), (0.95, 0.10, -0.05)), hip=(0.20, 0, -0.07), lean=(12, 0), fl=(0.40, -0.03, 0), toe_l=30, yaw=6, look=(1.0, 0.15, 0.2)),
    k(1.00, grip=(0.60, 0.24, 0.85), bat=((0.16, 0.16, -0.97), (0.75, -0.66, 0.0)), hip=(0.24, -0.02, -0.10), lean=(15, -2), fl=(0.42, -0.03, 0), toe_l=32, yaw=16, twist=16, look=(0.5, 0.18, 0.15)),
    k(1.18, grip=(0.68, 0.08, 0.96), bat=((0.55, -0.70, -0.45), (0.10, -0.40, 0.91)), hip=(0.24, -0.04, -0.09), lean=(13, -4), fl=(0.42, -0.03, 0), toe_l=34, yaw=26, twist=18, look=(2.0, -1.6, 0.2)),
    k(1.42, grip=(0.48, -0.08, 1.02), bat=((0.05, -0.90, -0.25), (-0.10, -0.15, 0.98)), hip=(0.22, -0.05, -0.07), lean=(10, -4), fl=(0.42, -0.03, 0), fr=(0.03, 0, 0.03), toe_l=34, yaw=34, twist=22, look=(5.0, -4.0, 0.2)),
    k(2.20, grip=(0.45, -0.06, 0.98), bat=((0.05, -0.85, -0.40), (-0.10, -0.25, 0.95)), hip=(0.20, -0.04, -0.06), lean=(8, -3), fl=(0.42, -0.03, 0), fr=(0.03, 0, 0.03), toe_l=34, yaw=34, twist=20, look=(9.0, -7.0, 0.2)),
]

# 6 runs: the lofted straight hit. A high backlift, a big stride, the bat comes through straight and upward, the
# hands push out toward the bowler, then a full finish high over the front shoulder, chest open, back heel up.
LOFT = [
    k(0.0),
    k(0.36, grip=(-0.04, 0.26, 1.12), bat=((-0.45, 0.35, 0.82), (0.10, 0.94, -0.30))),
    k(0.70, grip=(0.02, 0.24, 1.22), bat=((-0.40, 0.30, 0.86), (0.15, 0.95, -0.20)), hip=(0.08, 0, 0.0), fl=(0.18, 0.0, 0.07), lean=(4, 0)),
    k(0.88, grip=(0.22, 0.30, 0.98), bat=((-0.92, 0.25, -0.30), (-0.10, 0.95, 0.30)), hip=(0.24, 0, -0.06), lean=(12, 2), fl=(0.52, 0.0, 0), toe_l=28, look=(1.6, 0.2, 0.3)),
    k(1.00, grip=(0.42, 0.30, 0.82), bat=((0.14, 0.05, -0.99), (0.94, 0.0, 0.34)), hip=(0.30, 0.0, -0.11), lean=(16, 2), fl=(0.56, 0.0, 0), toe_l=30, yaw=6, look=(0.75, 0.25, 0.3)),
    k(1.16, grip=(0.66, 0.26, 1.00), bat=((0.88, 0.05, 0.47), (0.47, 0.0, -0.88)), hip=(0.32, 0.0, -0.10), lean=(12, 0), fl=(0.56, 0.0, 0), toe_l=30, yaw=16, twist=10, look=(4.0, 0.2, 2.0)),
    k(1.26, grip=(0.66, 0.10, 1.26), bat=((0.55, -0.40, 0.73), (0.15, -0.90, -0.40)), hip=(0.31, -0.01, -0.08), lean=(9, -1), fl=(0.56, 0.0, 0), fr=(0.04, 0.0, 0.03), toe_l=30, toe_r=15, yaw=26, twist=17, look=(7.0, 0.1, 4.0)),
    k(1.36, grip=(0.56, 0.04, 1.42), bat=((0.25, -0.55, 0.80), (-0.20, -0.95, 0.10)), hip=(0.30, -0.02, -0.06), lean=(6, -2), fl=(0.56, 0.0, 0), fr=(0.08, 0.0, 0.06), toe_l=30, toe_r=30, yaw=34, twist=24, look=(10.0, 0.0, 6.0)),
    k(1.62, grip=(0.34, -0.06, 1.55), bat=((-0.45, -0.62, 0.64), (-0.40, 0.85, 0.30)), hip=(0.28, -0.03, -0.04), lean=(2, -2), fl=(0.56, 0.0, 0), fr=(0.10, 0.0, 0.08), toe_l=30, toe_r=40, yaw=44, twist=30, look=(16.0, 0.0, 12.0)),
    k(2.40, grip=(0.32, -0.06, 1.52), bat=((-0.50, -0.62, 0.60), (-0.40, 0.85, 0.30)), hip=(0.27, -0.03, -0.04), lean=(2, -2), fl=(0.56, 0.0, 0), fr=(0.10, 0.0, 0.08), toe_l=30, toe_r=40, yaw=44, twist=30, look=(22.0, 0.0, 14.0)),
]

SHOTS = {"push": PUSH, "clip": CLIP, "loft": LOFT}
CONTACT = 1.0
