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


# Relaxed guard between deliveries: hands resting in front of the front thigh, arms hanging with soft elbows that
# fold the same way as his stance's (searched in .work/guard-search3.py: top wrist 27 deg, bottom 13 deg, both elbows
# bent about 15 deg), the bat leaning back with its toe resting on the ground beside his back foot, face to the bowler.
GUARD = k(0, hip=(.015, .01, -.06), hinge=0, grip=(0.05, 0.44, 0.7783),
          bat=((-0.438, 0.044, -0.898), (0.896, 0.099, -0.432)), look=(12, .15, 1.7), elbow_l=(0.95, 0.1, -0.3), ease=1)
# (hands 4 cm further out and the front elbow toward the bowler: a nearly straight front arm, not one folding into his body)
# The wrists hinge back as the elbows lift the handle. Both ends of the action
# use the grounded guard, including a short dwell after the toe lands.
LIFT = dict(GUARD, hip=(.017, .01, -.055), grip=(.063, .44, .804),
            bat=((-.55, .055, -.833), (.828, .10, -.545)))
TAP = [GUARD, dict(GUARD, t=.18), dict(LIFT, t=.62), dict(GUARD, t=.91),
       dict(GUARD, t=1.18), dict(LIFT, t=1.51, grip=(.057, .44, .793),
            bat=((-.515, .05, -.856), (.85, .10, -.506))),
       dict(GUARD, t=1.78), dict(GUARD, t=2.08)]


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


# 1 run: the forward defence, matched to a coaching sequence: a short backlift (bat back toward the keeper at waist
# height), a long stride with the front knee bent up and over the foot (toe opened toward cover), the back leg long
# behind with the heel up, head forward over the front knee, the bat straight beside the front pad, handle ahead,
# top hand in charge. Built and checked with .work/elbow/push2.py (no blade into a pad, toe above the ground).
PUSH = [
    {'hip': (0.015, 0.01, -0.06), 'yaw': 0, 'lean': (0, 0), 'twist': 0, 'fl': (0, 0, 0), 'fr': (0, 0, 0), 'toe_l': 0, 'toe_r': 0, 'grip': (0.05, 0.44, 0.7783), 'bat': ((-0.438, 0.044, -0.898), (0.896, 0.099, -0.432)), 'look': (12, 0.15, 1.7), 'hinge': 0, 'elbow_l': (0.95, 0.1, -0.3), 't': 0.0},
    {'hip': (0.03, 0.01, -0.07), 'yaw': 0, 'lean': (0, 0), 'twist': 0, 'fl': (0, 0, 0), 'fr': (0, 0, 0), 'toe_l': 0, 'toe_r': 0, 'grip': (-0.06, 0.4, 0.96), 'bat': ((-0.9034, 0.1506, 0.4015), (0.0427, 0.9633, -0.2652)), 'look': (12, 0.2, 1.4), 'hinge': 0, 'elbow_l': (0.95, 0.1, -0.3), 't': 0.45},
    {'hip': (0.12, 0.0, -0.09), 'yaw': 0, 'lean': (0, 0), 'twist': 0, 'fl': (0.25, 0.0, 0.09), 'fr': (0, 0, 0), 'toe_l': 22.5, 'toe_r': 0, 'grip': (0.0, 0.4, 0.94), 'bat': ((-0.9034, 0.1506, 0.4015), (0.0427, 0.9633, -0.2652)), 'look': (4, 0.25, 0.6), 'hinge': 6, 'elbow_l': (0.95, 0.1, -0.3), 'knee_track': 0.15, 'knee_l': (0.45, 0.2, 0.87), 't': 0.66},
    {'hip': (0.444, 0.0, 0.0043), 'yaw': 0, 'lean': (-0.4857, 0), 'twist': 6.0, 'fl': (0.64, 0.0, 0.03), 'fr': (0, 0, 0.035), 'toe_l': 45, 'toe_r': 0, 'grip': (0.598, 0.364, 0.9525), 'bat': ((-0.5589, 0.1021, -0.8229), (0.7272, 0.5459, -0.4161)), 'look': (1.6, 0.25, 0.15), 'hinge': 20.4, 'elbow_l': (0.9, 0.35, 0.0726), 'elbow_r': (0.1, 0.4, -1.0), 'knee_track': 0.15, 'knee_l': (0.45, 0.2, 0.87), 't': 0.86},
    {'hip': (0.56, 0.0, -0.0061), 'yaw': 0, 'lean': (-0.8094, 0), 'twist': 10, 'fl': (0.68, 0.0, 0), 'fr': (0, 0, 0.07), 'toe_l': 45, 'toe_r': 0, 'grip': (0.85, 0.34, 0.8141), 'bat': ((-0.3088, 0.0209, -0.9509), (0.9536, 0.0, -0.3012)), 'look': (1.2, 0.22, 0.08), 'hinge': 28.0, 'elbow_l': (0.9, 0.35, -0.0457), 'elbow_r': (0.1, 0.4, -1.0), 'knee_track': 0.15, 'knee_l': (0.45, 0.2, 0.87), 't': 1.0},
    {'hip': (0.57, 0.0, -0.0111), 'yaw': 0, 'lean': (-0.8094, 0), 'twist': 10, 'fl': (0.68, 0.0, 0), 'fr': (0, 0, 0.07), 'toe_l': 45, 'toe_r': 0, 'grip': (0.86, 0.34, 0.7991), 'bat': ((-0.346, 0.0206, -0.938), (0.9415, 0.0007, -0.337)), 'look': (1.3, 0.2, 0.1), 'hinge': 29.0, 'elbow_l': (0.9, 0.35, -0.0457), 'elbow_r': (0.1, 0.4, -1.0), 'knee_track': 0.15, 'knee_l': (0.45, 0.2, 0.87), 't': 1.2},
    {'hip': (0.57, 0.0, -0.0111), 'yaw': 0, 'lean': (-0.8094, 0), 'twist': 10, 'fl': (0.68, 0.0, 0), 'fr': (0, 0, 0.07), 'toe_l': 45, 'toe_r': 0, 'grip': (0.86, 0.34, 0.7991), 'bat': ((-0.346, 0.0206, -0.938), (0.9415, 0.0007, -0.337)), 'look': (2.5, 1.0, 0.0), 'hinge': 29.0, 'elbow_l': (0.9, 0.35, -0.0457), 'elbow_r': (0.1, 0.4, -1.0), 'knee_track': 0.15, 'knee_l': (0.45, 0.2, 0.87), 't': 2.2},
]

# 2 runs: the flick off the pads (matched to Kohli's flick coaching footage). Down straight like a defence; at contact,
# in front of the front pad, the wrists turn the face to midwicket and the hands extend in front of the chest,
# toe following the ball to leg.
CLIP = [
    {'t': 0.0, 'hip': (0, 0, 0), 'yaw': 0, 'lean': (0, 0), 'twist': 0, 'fl': (0, 0, 0), 'fr': (0, 0, 0), 'toe_l': 0, 'toe_r': 0, 'grip': (0.049, 0.347, 0.798), 'bat': ((-0.565, 0.123, -0.816), (0.825, 0.084, -0.558)), 'look': (12, 0.2, 1.4)},
    {'t': 0.4, 'hip': (0, 0, 0), 'yaw': 0, 'lean': (0, 0), 'twist': 0, 'fl': (0, 0, 0), 'fr': (0, 0, 0), 'toe_l': 0, 'toe_r': 0, 'grip': (-0.02, 0.35, 1.02), 'bat': ((-0.15, 0.25, 0.96), (0.3, 0.95, -0.05)), 'look': (12, 0.2, 1.4)},
    {'t': 0.76, 'hip': (0.08, 0.0, -0.02), 'yaw': 0, 'lean': (0, 0), 'twist': 0, 'fl': (0.18, -0.01, 0.06), 'fr': (0, 0, 0), 'toe_l': 20, 'toe_r': 0, 'grip': (0.04, 0.34, 1.02), 'bat': ((-0.2, 0.22, 0.95), (0.3, 0.95, -0.05)), 'look': (1.6, 0.2, 0.2), 'hinge': 10, 'knee_l': (1.0, 0.3, 0.15), 'knee_r': (0.5, 0.85, -0.1)},
    {'hinge': 22, 'yaw': 0, 'twist': 0, 'lean': (6, 0), 'hip': (0.25, 0.0, -0.07), 'fl': (0.4, -0.02, 0), 'fr': (0, 0, 0), 'toe_l': 34, 'toe_r': 0, 'knee_l': (1.0, 0.3, 0.15), 'elbow_l': (0.9, 0.4, -0.1), 'knee_r': (0.5, 0.85, -0.1), 'elbow_r': (0.1, 0.4, -1.0), 't': 0.9, 'grip': (0.632, 0.34, 0.949), 'bat': ((-0.04, 0.0, -0.999), (0.999, 0.0, -0.04)), 'look': (1.0, 0.15, 0.1)},
    {'hinge': 36, 'yaw': 6, 'twist': 4, 'lean': (8, 0), 'hip': (0.3, 0.0, -0.08), 'fl': (0.4, -0.02, 0), 'fr': (0, 0, 0), 'toe_l': 34, 'toe_r': 8, 'knee_l': (1.0, 0.3, 0.15), 'elbow_l': (0.9, 0.4, -0.2), 'knee_r': (0.5, 0.85, -0.1), 'elbow_r': (0.1, 0.4, -1.0), 't': 1.0, 'grip': (0.775, 0.42, 0.8803), 'bat': ((-0.12, 0.0, -0.993), (0.854, -0.51, -0.104)), 'look': (0.8, 0.1, 0.05)},
    # Play through midwicket with the grip ahead of the front shoulder. The
    # lower elbow stays beneath the hands as the wrists close the blade.
    dict(k(1.09), knee_l=FRONT_KNEE, knee_r=BACK_KNEE, hinge=29, hip=(.30, 0, -.07), fl=(.4, -.02, 0),
         toe_l=34, toe_r=10, yaw=10, twist=7, grip=(.80, .41, .94),
         elbow_l=(.65, .65, -.45), elbow_r=(-.6, .32, -.73),
         bat=((.43, -.59, -.68), (.49, -.47, .73)), look=(1.8, -.9, .12)),
    dict(k(1.24), knee_l=FRONT_KNEE, knee_r=BACK_KNEE, hinge=18, hip=(.29, 0, -.055), fl=(.4, -.02, 0),
         toe_l=34, toe_r=17, yaw=17, twist=12, grip=(.79, .20, 1.05),
         elbow_l=(.42, .67, -.59), elbow_r=(-.65, .22, -.72),
         bat=((.55, -.83, -.03), (-.28, -.14, .95)), look=(3.6, -2.5, .14)),
    dict(k(1.46), knee_l=FRONT_KNEE, knee_r=BACK_KNEE, hinge=13, hip=(.28, 0, -.05), fl=(.4, -.02, 0),
         toe_l=34, toe_r=20, yaw=20, twist=14, grip=(.73, .12, 1.115),
         elbow_l=(.32, .69, -.63), elbow_r=(-.65, .22, -.72),
         bat=((.46, -.81, .36), (-.73, -.59, -.33)), look=(6, -4.5, .18)),
    dict(k(2.20), knee_l=FRONT_KNEE, knee_r=BACK_KNEE, hinge=13, hip=(.28, 0, -.05), fl=(.4, -.02, 0),
         toe_l=34, toe_r=20, yaw=20, twist=14, grip=(.71, .12, 1.105),
         elbow_l=(.32, .69, -.63), elbow_r=(-.65, .22, -.72),
         bat=((.45, -.83, .33), (-.75, -.58, -.32)), look=(7, -5, .20)),
]

# 6 runs: the lofted straight hit (matched to slow-motion nets footage, front on). High upright backlift, the bat
# swings like a pendulum in one upright plane along the line of the ball, vertical at contact in front of the front
# pad, through toward the bowler and up, finishing tall, hands up beside the head (never behind it, face clear from the front)
# and the bat up over the shoulder; a 30 cm stride so the legs stay under him, back heel up. Follow-through keys
# solved in .work/followfix.py: hands finish in front of the helmet, arms >= 4 cm off it on every frame.
# knee_track 0.5: the front knee follows the opened toe only halfway, so the blade passes clear of the pad after contact.
LOFT = [
    {'t': 0.0, 'hip': (0, 0, 0), 'yaw': 0, 'lean': (0, 0), 'twist': 0, 'fl': (0, 0, 0), 'fr': (0, 0, 0), 'toe_l': 0, 'toe_r': 0, 'grip': (0.049, 0.347, 0.798), 'bat': ((-0.565, 0.123, -0.816), (0.825, 0.084, -0.558)), 'look': (12, 0.2, 1.4), 'knee_track': 0.5},
    {'t': 0.42, 'hip': (0, 0, 0), 'yaw': 0, 'lean': (0, 0), 'twist': 0, 'fl': (0, 0, 0), 'fr': (0, 0, 0), 'toe_l': 0, 'toe_r': 0, 'grip': (-0.06, 0.32, 1.1), 'bat': ((-0.3, 0.15, 0.94), (0.2, 0.98, 0.0)), 'look': (12, 0.2, 1.4), 'knee_track': 0.5},
    {'t': 0.74, 'hip': (0.08, 0.0, -0.01), 'yaw': 0, 'lean': (0, 0), 'twist': 0, 'fl': (0.2, 0.0, 0.08), 'fr': (0, 0, 0), 'toe_l': 20, 'toe_r': 0, 'grip': (0.0, 0.31, 1.16), 'bat': ((-0.45, 0.08, 0.89), (0.15, 0.99, 0.0)), 'look': (1.8, 0.2, 0.4), 'hinge': 6, 'knee_l': (1.0, 0.3, 0.15), 'knee_r': (0.5, 0.85, -0.1), 'knee_track': 0.5},
    {'t': 0.9, 'hip': (0.2, 0.0, -0.05), 'yaw': 0, 'lean': (0, 0), 'twist': 0, 'fl': (0.3, -0.05, 0.0), 'fr': (0, 0, 0), 'toe_l': 36, 'toe_r': 0, 'grip': (0.3, 0.3, 0.94), 'bat': ((-0.85, 0.02, -0.52), (0.038, 0.999, -0.024)), 'look': (0.9, 0.3, 0.25), 'hinge': 24, 'elbow_l': (0.8, 0.45, 0.55), 'elbow_r': (0.1, 0.4, -1.0), 'knee_l': (1.0, 0.3, 0.15), 'knee_r': (0.5, 0.85, -0.1), 'knee_track': 0.5},
    {'t': 1.0, 'hip': (0.26, 0.0, -0.07), 'yaw': 0, 'lean': (0, 0), 'twist': 0, 'fl': (0.3, -0.05, 0.0), 'fr': (0, 0, 0), 'toe_l': 36, 'toe_r': 6, 'grip': (0.54, 0.27, 0.8996), 'bat': ((0.0, 0.0, -1.0), (1.0, 0.0, 0.0)), 'look': (0.6, 0.28, 0.15), 'hinge': 32, 'elbow_l': (0.8, 0.45, 0.55), 'elbow_r': (0.1, 0.4, -1.0), 'knee_l': (1.0, 0.3, 0.15), 'knee_r': (0.5, 0.85, -0.1), 'knee_track': 0.5},
    {'hinge': 24, 'yaw': 6, 'twist': 4, 'lean': (0, 0), 'hip': (0.28, 0.0, -0.06), 'fl': (0.3, -0.05, 0.0), 'fr': (0, 0, 0), 'toe_l': 36, 'toe_r': 12, 'knee_l': (1.0, 0.3, 0.15), 'elbow_l': (0.6, 0.4, 0.7), 'knee_r': (0.5, 0.85, -0.1), 'elbow_r': (0.4, 0.3, -0.9), 't': 1.12, 'grip': (0.7, 0.326, 1.09), 'bat': ((0.8, 0.0, -0.6), (0.6, 0.0, 0.8)), 'look': (3.0, 0.2, 1.0), 'knee_track': 0.5},
    {'hinge': 14, 'yaw': 14, 'twist': 10, 'lean': (0, 0), 'hip': (0.29, -0.01, -0.04), 'fl': (0.3, -0.05, 0.0), 'fr': (0.02, 0.0, 0.03), 'toe_l': 36, 'toe_r': 22, 'knee_l': (1.0, 0.3, 0.15), 'elbow_l': (0.5, 0.3, 0.8), 'knee_r': (0.5, 0.85, -0.1), 'elbow_r': (0.66, 0.2, -0.75), 't': 1.24, 'grip': (0.7, 0.18, 1.2), 'bat': ((0.78, -0.39, 0.49), (-0.4, 0.0, 0.92)), 'look': (7.0, 0.1, 4.0), 'knee_track': 0.5},
    {'hinge': 3, 'yaw': 26, 'twist': 20, 'lean': (0, 0), 'hip': (0.29, -0.02, -0.03), 'fl': (0.3, -0.05, 0.0), 'fr': (0.06, 0.0, 0.06), 'toe_l': 36, 'toe_r': 34, 'knee_l': (1.0, 0.3, 0.15), 'elbow_l': (0.3, -0.2, 1.0), 'knee_r': (0.5, 0.85, -0.1), 'elbow_r': (0.6, -0.04, -0.8), 't': 1.4, 'grip': (0.83, 0.041, 1.35), 'bat': ((-0.01, -0.595, 0.725), (-0.993, -0.047, -0.111)), 'look': (11.0, 0.0, 7.0), 'knee_track': 0.5},
    {'hinge': 1.5, 'yaw': 32.0, 'twist': 24.0, 'lean': (-2.0, 0.0), 'hip': (0.245, -0.025, -0.015), 'fl': (0.3, -0.05, 0.0), 'fr': (0.08, 0.0, 0.075), 'toe_l': 36, 'toe_r': 39.0, 'knee_l': (1.0, 0.3, 0.15), 'elbow_l': (0.25, -0.55, 0.7), 'knee_r': (0.5, 0.85, -0.1), 'elbow_r': (0.58, -0.2, -0.77), 'grip': (0.9, -0.02, 1.44), 'bat': ((-0.35, -0.55, 0.76), (-0.96, -0.23, -0.02)), 'look': (14.5, 0.0, 9.5), 't': 1.53, 'knee_track': 0.5},
    {'hinge': 0, 'yaw': 38, 'twist': 28, 'lean': (-4, 0), 'hip': (0.2, -0.03, 0.0), 'fl': (0.3, -0.05, 0.0), 'fr': (0.1, 0.0, 0.09), 'toe_l': 36, 'toe_r': 44, 'knee_l': (1.0, 0.3, 0.15), 'elbow_l': (0.2, -0.9, 0.4), 'knee_r': (0.5, 0.85, -0.1), 'elbow_r': (0.54, -0.28, -0.77), 't': 1.66, 'grip': (0.845, -0.065, 1.48), 'bat': ((-0.35, -0.55, 0.76), (-0.95, -0.23, -0.2)), 'look': (18.0, 0.0, 12.0), 'knee_track': 0.5},
    {'hinge': 0, 'yaw': 38, 'twist': 28, 'lean': (-4, 0), 'hip': (0.2, -0.03, 0.0), 'fl': (0.3, -0.05, 0.0), 'fr': (0.1, 0.0, 0.09), 'toe_l': 36, 'toe_r': 44, 'knee_l': (1.0, 0.3, 0.15), 'elbow_l': (0.2, -0.9, 0.4), 'knee_r': (0.5, 0.85, -0.1), 'elbow_r': (0.52, -0.3, -0.78), 't': 2.4, 'grip': (0.82, -0.065, 1.46), 'bat': ((-0.35, -0.55, 0.76), (-0.95, -0.23, -0.2)), 'look': (24.0, 0.0, 15.0), 'knee_track': 0.5},
]

# The body drives through the 2 and the 6: weight onto the front foot (hips forward), hips and shoulders turn
# through, the back heel lifts and the back foot pivots on its ball, the back knee turns in toward the bowler.
# Values per key time (only these body controls; the hands and bat keep their own keys).
TURN_IN = (0.9, 0.2, -0.4)
DRIVE = {
    "clip": {1.0: dict(yaw=12, twist=6, hip=(.31, 0, -.08), fr=(0, 0, .04), toe_r=15, knee_r=(.7, .6, -.3)),
             1.09: dict(yaw=20, twist=10, hip=(.33, 0, -.07), fr=(.02, 0, .08), toe_r=30, knee_r=(.85, .4, -.35)),
             1.24: dict(yaw=32, twist=16, hip=(.37, 0, -.05), fr=(.05, 0, .11), toe_r=45, knee_r=TURN_IN),
             1.46: dict(yaw=38, twist=18, hip=(.37, -.01, -.04), fr=(.07, 0, .12), toe_r=52, knee_r=TURN_IN),
             2.2: dict(yaw=38, twist=18, hip=(.37, -.01, -.04), fr=(.07, 0, .12), toe_r=52, knee_r=TURN_IN)},
    "loft": {1.0: dict(yaw=0, twist=0, hip=(.26, 0, -.07), fr=(0, 0, .03), toe_r=10, knee_r=(.6, .75, -.2)),
             1.12: dict(yaw=12, twist=8, hip=(.29, 0, -.06), fr=(.03, 0, .08), toe_r=24, knee_r=(.85, .4, -.35)),
             1.24: dict(yaw=18, twist=12, hip=(.3, -.01, -.04), fr=(.06, 0, .12), toe_r=38, knee_r=TURN_IN),
             1.4: dict(yaw=30, twist=22, hip=(.3, -.02, -.03), fr=(.1, 0, .15), toe_r=52, knee_r=TURN_IN),
             1.53: dict(yaw=48, twist=28, hip=(.26, -.025, -.015), fr=(.12, 0, .16), toe_r=58, knee_r=TURN_IN),
             1.66: dict(yaw=52, twist=30, hip=(.22, -.03, 0), fr=(.13, 0, .17), toe_r=62, knee_r=TURN_IN),
             2.4: dict(yaw=52, twist=30, hip=(.22, -.03, 0), fr=(.13, 0, .17), toe_r=62, knee_r=TURN_IN)},
}
HANDS = {"clip": {1.24: (0, 0, -.05), 1.46: (0, 0, -.05), 2.2: (0, 0, -.05)},
         "loft": {0.9: (0.04, 0.049, -0.152), 1.12: (0.063, 0.032, 0.04), 1.24: (0.004, 0.099, -0.07), 1.4: (0.03, 0.03, -0.04)}}   # front forearm (with its guard) clear of the helmet
# the 6: the eyes follow the ball up a touch later, so the turning head stays off the front arm
HEAD = {"clip": {}, "loft": {1.24: 0.6, 1.4: 0.6, 1.53: 0.8}}
import math as _m
CONTACT_T = 1.0


def _turn(v, deg, pivot=(0.0, 0.0)):
    """turn a batter-frame point/vector (b, o, u) about the vertical by deg (positive opens the chest to the bowler)"""
    c, s_ = _m.cos(_m.radians(deg)), _m.sin(_m.radians(deg)); b0, o0 = v[0] - pivot[0], v[1] - pivot[1]
    return (round(pivot[0] + b0 * c + o0 * s_, 4), round(pivot[1] + o0 * c - b0 * s_, 4)) + tuple(v[2:])


import copy as _copy

# Clearance adjustments found by .work/kit4/finopt.py (scored on mesh overlap: arms vs chest, bat vs arms and
# elbow guard, arms vs helmet, blade vs pads; all zero). Each: the keys it applies to (with weight), hand shift
# (b, o, u), the bat turned about the vertical (yaw) and tipped (elev, degrees), elbow pole changes.
ADJUST = {
    "clip": [({1.24: 1, 1.46: 1, 2.2: 1, 1.09: 0.4}, {"gb": -0.031, "go": 0.249, "gu": 0.127, "yaw": 31.161, "elev": -28.593, "elu": -0.65, "elo": 0.342, "eru": 0.124})],   # follow-through: arms out from the chest, bat over the shoulder
    "loft": [({0.42: 1, 0.74: 1, 0.9: 1}, {"gb": -0.095, "go": 0.222, "gu": -0.121, "yaw": -18.692, "elev": -6.08, "elu": -0.391, "elo": 0.359, "eru": -0.251}),   # backlift: hands away from the chest
             ({1.24: 1, 1.4: 1, 1.53: 1, 1.66: 1, 2.4: 1, 1.12: 0.5}, {"gb": -0.076, "go": 0.3, "gu": -0.2, "yaw": 26.744, "elev": 21.704, "elu": -0.265, "elo": 0.022, "eru": -0.8})],   # follow-through: bat clear of both arms
}


def _rotv(v, axis, deg):
    """rotate v about a unit axis (Rodrigues)"""
    c, s_ = _m.cos(_m.radians(deg)), _m.sin(_m.radians(deg)); k = axis
    kv = k[0] * v[0] + k[1] * v[1] + k[2] * v[2]
    cr = (k[1] * v[2] - k[2] * v[1], k[2] * v[0] - k[0] * v[2], k[0] * v[1] - k[1] * v[0])
    return tuple(v[i] * c + cr[i] * s_ + k[i] * kv * (1 - c) for i in range(3))


def _tip(v, yaw, elev):
    v = _rotv(v, (0, 0, 1), yaw); h = _m.hypot(v[0], v[1])
    if h > 1e-6:
        v = _rotv(v, (v[1] / h, -v[0] / h, 0), elev)   # (h x up): positive elev tips the vector upward
    return tuple(round(x, 4) for x in v)


for _name, _keys in (("clip", CLIP), ("loft", LOFT)):
    for _w, _P in ADJUST[_name]:
        for _k in _keys:
            w = next((x for t, x in _w.items() if abs(_k["t"] - t) < 1e-6), 0)
            if not w:
                continue
            Q = {a: b * w for a, b in _P.items()}
            g = _k["grip"]; _k["grip"] = (round(g[0] + Q["gb"], 4), round(g[1] + Q["go"], 4), round(g[2] + Q["gu"], 4))
            _k["bat"] = (_tip(_k["bat"][0], Q["yaw"], Q["elev"]), _tip(_k["bat"][1], Q["yaw"], Q["elev"]))
            if "elbow_l" in _k:
                e = _k["elbow_l"]; _k["elbow_l"] = (e[0], e[1] + Q["elo"], e[2] + Q["elu"])
            if "elbow_r" in _k:
                e = _k["elbow_r"]; _k["elbow_r"] = (e[0], e[1], e[2] + Q["eru"])
# Top of the backlift (2 and 6): the face turned in toward him rather than out at the off side (degrees about the bat's
# own long axis, in the sense that brings the face round toward the bowler side, where he stands).
FACE_IN = {"clip": {0.4: 40, 0.76: 28}, "loft": {0.42: 40, 0.74: 28}}
for _name, _keys in (("clip", CLIP), ("loft", LOFT)):
    for _k in _keys:
        deg = next((x for t, x in FACE_IN[_name].items() if abs(_k["t"] - t) < 1e-6), 0)
        if not deg:
            continue
        ax = _k["bat"][0]; n = _m.sqrt(sum(c * c for c in ax)); ax = tuple(c / n for c in ax)
        f1, f2 = _rotv(_k["bat"][1], ax, deg), _rotv(_k["bat"][1], ax, -deg)
        _k["bat"] = (_k["bat"][0], tuple(round(c, 4) for c in (f1 if f1[0] > f2[0] else f2)))
CLIP_KEYED, LOFT_KEYED = _copy.deepcopy(CLIP), _copy.deepcopy(LOFT)
CARRY = {"clip": 1.0, "loft": 1.0}       # how much of the extra hip turn carries the hands and bat round after contact


def driven(name, carry=None, knee_track=None):
    """the keyed shot with the body drive applied"""
    keys = _copy.deepcopy(CLIP_KEYED if name == "clip" else LOFT_KEYED)
    carry = CARRY[name] if carry is None else carry
    for k in keys:
        if knee_track is not None:
            k["knee_track"] = knee_track
        d = DRIVE[name].get(round(k["t"], 2))
        h = HANDS[name].get(round(k["t"], 2))
        lk = HEAD[name].get(round(k["t"], 2))
        if lk:
            k["look"] = (k["look"][0], k["look"][1], k["look"][2] * lk)
        if h:
            k["grip"] = tuple(a + b for a, b in zip(k["grip"], h))
        if not d:
            continue
        extra = (d["yaw"] - k.get("yaw", 0)) * carry if k["t"] > CONTACT_T else 0   # the bat meets the ball where keyed
        piv = d["hip"][:2]
        k["grip"] = _turn(k["grip"], extra, piv)
        k["bat"] = (_turn(k["bat"][0], extra), _turn(k["bat"][1], extra))
        for e in ("elbow_l", "elbow_r"):
            if e in k:
                k[e] = _turn(k[e], extra)
        k.update(d)
    return keys


CLIP, LOFT = driven("clip"), driven("loft", knee_track=0.3)   # the 6: front knee follows the toe less, so the blade clears the pad
# With the upper arms rolled as in the bind pose, the front shoulder sits a little closer to the helmet's earflap in the
# defensive hold: the eyes stay on the ball by the front pad, with the head a touch further over to the off side.
PUSH_LOOK = tuple(float(x) for x in __import__("os").environ.get("PUSH_LOOK", "0,0.12,0").split(","))
for _k in PUSH:
    if _k["t"] >= 0.86 and "look" in _k:
        _f = 0.6 if _k["t"] < 0.9 else 1.0
        _k["look"] = tuple(round(a + _f * d, 3) for a, d in zip(_k["look"], PUSH_LOOK))

# The 2 and the 6 are one continuous swing (backlift, through the ball at full speed, follow-through), generated by
# .work/swing/swinggen.py from the body motion above. The keyed hands/bat above are only its starting point.
try:
    from swing_keys import SWING
    CLIP, LOFT = SWING["clip"], SWING["loft"]
except ImportError:
    pass

SHOTS = {"push": PUSH, "clip": CLIP, "loft": LOFT}
CONTACT = 1.0
