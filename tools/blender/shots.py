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


# Each shot is matched phase by phase against real footage (slow-motion nets and broadcast clips, side and
# front views): backlift, stride, downswing, contact, follow-through, finish. Knee and elbow directions are set
# explicitly: the stance's own knee directions (to the off side) splay the knees apart once he strides.
FRONT_KNEE = (1.0, 0.3, 0.15)       # front knee drives toward the bowler over the front foot
BACK_KNEE = (0.5, 0.85, -0.1)       # back leg long, nearly straight, behind
HIGH_ELBOW = (0.8, 0.45, 0.55)      # top elbow up and pointing down the pitch
LOW_ELBOW = (0.1, 0.4, -1.0)        # bottom elbow down by the side
UP_BAT = ((-0.15, 0.25, 0.96), (0.30, 0.95, -0.05))   # backlift: bat upright beside him, toe up, face open


def front(t, stride, hinge, hip, **kw):
    """a front-foot moment: stride length, bend at the hips, hips moved (b, o, u)"""
    kw.setdefault("knee_l", FRONT_KNEE)
    kw.setdefault("knee_r", BACK_KNEE)
    return k(t, fl=(stride[0], stride[1], stride[2] if len(stride) > 2 else 0), hinge=hinge, hip=hip, **kw)


# 1 run: the forward defence (matched to slow-motion nets footage). Bat lifted upright, a short stride, a bend from
# the hips that brings the head over the hands, bat straight and angled with the handle ahead of the blade, held.
PUSH = [
    k(0.0),
    k(0.40, grip=(0.00, 0.36, 0.98), bat=UP_BAT),
    front(0.74, (0.16, 0.02, 0.06), 10, (0.08, 0.01, -0.02), grip=(0.05, 0.35, 0.98), bat=((-0.18, 0.22, 0.96), (0.30, 0.95, -0.05)), toe_l=10, look=(1.6, 0.3, 0.2)),
    front(0.90, (0.28, 0.03), 26, (0.17, 0.02, -0.05), grip=(0.43, 0.29, 0.84), bat=((-0.22, 0.05, -0.97), (0.97, 0.05, -0.20)), toe_l=22,
          elbow_l=HIGH_ELBOW, elbow_r=LOW_ELBOW, look=(0.9, 0.3, 0.12)),
    front(1.00, (0.28, 0.03), 40, (0.22, 0.02, -0.07), lean=(8, 3), grip=(0.63, 0.28, 0.80), bat=((-0.30, 0.03, -0.95), (0.95, 0.0, -0.30)), toe_l=22, toe_r=6,
          elbow_l=HIGH_ELBOW, elbow_r=LOW_ELBOW, look=(0.50, 0.30, 0.10)),
    front(1.30, (0.28, 0.03), 42, (0.23, 0.02, -0.08), lean=(8, 3), grip=(0.61, 0.28, 0.80), bat=((-0.32, 0.03, -0.95), (0.95, 0.0, -0.32)), toe_l=22, toe_r=6,
          elbow_l=HIGH_ELBOW, elbow_r=LOW_ELBOW, look=(0.6, 0.35, 0.05)),
    front(2.20, (0.28, 0.03), 34, (0.21, 0.02, -0.06), lean=(6, 3), grip=(0.58, 0.28, 0.81), bat=((-0.30, 0.03, -0.95), (0.95, 0.0, -0.30)), toe_l=22, toe_r=6,
          elbow_l=HIGH_ELBOW, elbow_r=LOW_ELBOW, look=(2.5, 1.4, 0.0)),
]

# 2 runs: the flick off the pads (matched to Kohli's flick coaching footage). Down straight like a defence; at contact,
# in front of the front pad, the wrists turn the face to midwicket and the bat finishes across him to the leg side.
CLIP = [
    k(0.0),
    k(0.40, grip=(-0.02, 0.35, 1.02), bat=UP_BAT),
    front(0.76, (0.18, -0.01, 0.06), 10, (0.08, 0.0, -0.02), grip=(0.04, 0.34, 1.02), bat=((-0.20, 0.22, 0.95), (0.30, 0.95, -0.05)), toe_l=12, look=(1.6, 0.2, 0.2)),
    front(0.90, (0.34, -0.02), 24, (0.18, 0.0, -0.05), grip=(0.42, 0.27, 0.84), bat=((-0.28, 0.02, -0.96), (0.96, 0.0, -0.28)), toe_l=24,
          elbow_l=HIGH_ELBOW, elbow_r=LOW_ELBOW, look=(0.9, 0.2, 0.15)),
    front(1.00, (0.34, -0.02), 36, (0.27, -0.01, -0.07), lean=(4, -2), yaw=8, twist=6, grip=(0.72, 0.17, 0.86), bat=((0.16, 0.0, -0.99), (0.85, -0.52, 0.0)),
          toe_l=24, toe_r=8, elbow_l=HIGH_ELBOW, elbow_r=LOW_ELBOW, look=(0.55, 0.18, 0.12)),
    front(1.07, (0.34, -0.02), 35, (0.28, -0.015, -0.07), lean=(4, -3), yaw=12, twist=10, grip=(0.75, 0.10, 0.88), bat=((0.52, -0.27, -0.81), (0.62, -0.78, 0.10)),
          toe_l=24, toe_r=11, elbow_l=(0.7, -0.1, 0.7), elbow_r=LOW_ELBOW, look=(1.4, -0.6, 0.1)),
    front(1.14, (0.34, -0.02), 32, (0.28, -0.02, -0.07), lean=(3, -4), yaw=16, twist=14, grip=(0.72, 0.02, 0.92), bat=((0.55, -0.55, -0.62), (0.35, -0.90, 0.25)),
          toe_l=24, toe_r=14, elbow_l=(0.6, -0.2, 0.7), elbow_r=LOW_ELBOW, look=(2.5, -1.8, 0.1)),
    front(1.34, (0.34, -0.02), 22, (0.26, -0.03, -0.06), lean=(2, -4), yaw=24, twist=20, grip=(0.55, -0.10, 1.00), bat=((0.25, -0.92, 0.30), (-0.05, -0.30, 0.95)),
          fr=(0.02, 0, 0.02), toe_l=24, toe_r=24, elbow_l=(0.3, -0.5, 0.8), elbow_r=(0.2, 0.3, -1.0), look=(7.0, -5.5, 0.1)),
    front(2.20, (0.34, -0.02), 12, (0.21, -0.03, -0.05), lean=(2, -3), yaw=24, twist=18, grip=(0.52, -0.09, 0.98), bat=((0.20, -0.92, 0.32), (-0.05, -0.32, 0.95)),
          fr=(0.02, 0, 0.02), toe_l=24, toe_r=24, elbow_l=(0.3, -0.5, 0.8), elbow_r=(0.2, 0.3, -1.0), look=(12.0, -9.0, 0.3)),
]

# 6 runs: the lofted straight hit (matched to slow-motion nets footage, front on). High upright backlift, the bat
# swings like a pendulum in one upright plane along the line of the ball, vertical at contact in front of the front
# pad, through toward the bowler and up, finishing with the hands just above the helmet (so the face stays clear from
# the front) and the bat wrapped down behind the shoulders, chest open, back heel up.
LOFT = [
    k(0.0),
    k(0.42, grip=(-0.06, 0.32, 1.10), bat=((-0.30, 0.15, 0.94), (0.20, 0.98, 0.0))),
    front(0.74, (0.20, 0.0, 0.08), 6, (0.08, 0.0, -0.01), grip=(0.00, 0.31, 1.16), bat=((-0.45, 0.08, 0.89), (0.15, 0.99, 0.0)), toe_l=12, look=(1.8, 0.2, 0.4)),
    front(0.90, (0.40, 0.0), 24, (0.20, 0.0, -0.05), grip=(0.30, 0.30, 0.94), bat=((-0.85, 0.02, -0.52), (-0.50, 0.05, 0.86)), toe_l=26,
          elbow_l=HIGH_ELBOW, elbow_r=LOW_ELBOW, look=(0.9, 0.3, 0.25)),
    front(1.00, (0.40, 0.0), 32, (0.26, 0.0, -0.07), grip=(0.54, 0.27, 0.85), bat=((0.0, 0.0, -1.0), (1.0, 0.0, 0.0)), toe_l=26, toe_r=6,
          elbow_l=HIGH_ELBOW, elbow_r=LOW_ELBOW, look=(0.6, 0.28, 0.15)),
    front(1.12, (0.40, 0.0), 24, (0.28, 0.0, -0.06), yaw=6, twist=4, grip=(0.70, 0.24, 1.02), bat=((0.80, 0.0, -0.60), (0.60, 0.0, 0.80)), toe_l=26, toe_r=12,
          elbow_l=(0.6, 0.4, 0.7), elbow_r=(0.4, 0.3, -0.9), look=(3.0, 0.2, 1.0)),
    front(1.24, (0.40, 0.0), 14, (0.29, -0.01, -0.04), yaw=14, twist=10, grip=(0.71, 0.18, 1.29), bat=((0.92, -0.02, 0.40), (-0.40, 0.0, 0.92)),
          fr=(0.02, 0, 0.03), toe_l=26, toe_r=22, elbow_l=(0.5, 0.3, 0.8), elbow_r=(0.6, 0.3, -0.6), look=(7.0, 0.1, 4.0)),
    front(1.40, (0.40, 0.0), 6, (0.29, -0.02, -0.03), yaw=26, twist=20, grip=(0.50, 0.06, 1.58), bat=((0.25, -0.25, 0.94), (-0.90, 0.0, 0.25)),
          fr=(0.08, 0, 0.07), toe_l=26, toe_r=34, elbow_l=(0.3, -0.2, 1.0), elbow_r=(0.6, 0.2, 0.4), look=(11.0, 0.0, 7.0)),
    front(1.66, (0.40, 0.0), 3, (0.28, -0.03, -0.02), yaw=38, twist=28, grip=(0.20, -0.05, 1.66), bat=((-0.609, -0.609, -0.508), (-0.665, 0.741, -0.091)),
          fr=(0.12, 0.0, 0.09), toe_l=26, toe_r=44, elbow_l=(0.4, -0.4, 1.0), elbow_r=(0.7, 0.4, 0.4), look=(18.0, 0.0, 12.0)),
    front(2.40, (0.40, 0.0), 3, (0.27, -0.03, -0.02), yaw=38, twist=28, grip=(0.20, -0.05, 1.66), bat=((-0.609, -0.609, -0.508), (-0.665, 0.741, -0.091)),
          fr=(0.12, 0.0, 0.09), toe_l=26, toe_r=44, elbow_l=(0.4, -0.4, 1.0), elbow_r=(0.7, 0.4, 0.4), look=(24.0, 0.0, 15.0)),
]

SHOTS = {"push": PUSH, "clip": CLIP, "loft": LOFT}
CONTACT = 1.0
