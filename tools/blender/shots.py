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


# 1 run: the forward defence (matched to slow-motion nets footage). A full stride (45 cm), head over the front knee,
# the bat straight and upright just in front of the front pad, handle a little ahead of the blade, held.
# Keys solved with .work/shots/fix.py so both hands hold the handle and the blade clears the pads on every frame;
# hands raised for the full-size bat (willow.TOE) so the toe stays above the ground.
PUSH = [
    {'t': 0.0, 'hip': (0, 0, 0), 'yaw': 0, 'lean': (0, 0), 'twist': 0, 'fl': (0, 0, 0), 'fr': (0, 0, 0), 'toe_l': 0, 'toe_r': 0, 'grip': (0.049, 0.347, 0.798), 'bat': ((-0.565, 0.123, -0.816), (0.825, 0.084, -0.558)), 'look': (12, 0.2, 1.4)},
    {'t': 0.4, 'hip': (0, 0, 0), 'yaw': 0, 'lean': (0, 0), 'twist': 0, 'fl': (0, 0, 0), 'fr': (0, 0, 0), 'toe_l': 0, 'toe_r': 0, 'grip': (0.0, 0.36, 0.98), 'bat': ((-0.15, 0.25, 0.96), (0.3, 0.95, -0.05)), 'look': (12, 0.2, 1.4)},
    {'t': 0.74, 'hip': (0.14, 0.01, -0.03), 'yaw': 0, 'lean': (0, 0), 'twist': 0, 'fl': (0.24, 0.03, 0.07), 'fr': (0, 0, 0), 'toe_l': 20, 'toe_r': 0, 'grip': (0.1, 0.34, 1.0), 'bat': ((-0.12, 0.2, 0.97), (0.3, 0.95, -0.05)), 'look': (1.6, 0.3, 0.2), 'hinge': 10, 'knee_l': (1.0, 0.3, 0.15), 'knee_r': (0.5, 0.85, -0.1)},
    {'hinge': 18, 'yaw': 0, 'twist': 10, 'lean': (8, 2), 'hip': (0.33, 0.02, -0.07), 'fl': (0.45, -0.06, 0), 'fr': (0, 0, 0), 'toe_l': 36, 'toe_r': 8, 'knee_l': (1.0, 0.3, 0.15), 'elbow_l': (0.7, 0.3, -0.65), 'knee_r': (0.5, 0.85, -0.1), 'elbow_r': (0.1, 0.4, -1.0), 't': 0.9, 'grip': (0.548, 0.27, 0.97), 'bat': ((-0.035, 0.0, -0.999), (0.999, 0.0, -0.035)), 'look': (1.0, 0.25, 0.1)},
    {'hinge': 20, 'yaw': 0.0, 'twist': 18, 'lean': (8.72, 2.0), 'hip': (0.3444, 0.02, -0.0772), 'fl': (0.45, -0.06, 0.0), 'fr': (0.0, 0.0, 0.0), 'toe_l': 36.0, 'toe_r': 8.0, 'knee_l': (1.0, 0.3, 0.15), 'elbow_l': (0.7, 0.3, -0.65), 'knee_r': (0.5, 0.85, -0.1), 'elbow_r': (0.1, 0.4, -1.0), 'grip': (0.6279, 0.3308, 0.9366), 'bat': ((-0.073, 0.0, -0.997), (0.997, 0.0, -0.073)), 'look': (1.09, 0.232, 0.154), 't': 0.96},
    {'hinge': 22, 'yaw': 0, 'twist': 18, 'lean': (10, 2), 'hip': (0.37, 0.02, -0.09), 'fl': (0.45, -0.06, 0), 'fr': (0, 0, 0), 'toe_l': 36, 'toe_r': 8, 'knee_l': (1.0, 0.3, 0.15), 'elbow_l': (0.7, 0.3, -0.65), 'knee_r': (0.5, 0.85, -0.1), 'elbow_r': (0.1, 0.4, -1.0), 't': 1.0, 'grip': (0.77, 0.3, 0.8772), 'bat': ((-0.139, 0.0, -0.99), (0.87, 0.47, -0.13)), 'look': (1.25, 0.2, 0.25)},
    {'hinge': 22, 'yaw': 0, 'twist': 18, 'lean': (10, 2), 'hip': (0.37, 0.02, -0.09), 'fl': (0.45, -0.06, 0), 'fr': (0, 0, 0), 'toe_l': 36, 'toe_r': 8, 'knee_l': (1.0, 0.3, 0.15), 'elbow_l': (0.7, 0.3, -0.65), 'knee_r': (0.5, 0.85, -0.1), 'elbow_r': (0.1, 0.4, -1.0), 't': 1.3, 'grip': (0.77, 0.3, 0.8772), 'bat': ((-0.139, 0.0, -0.99), (0.87, 0.47, -0.13)), 'look': (1.3, 0.2, 0.25)},
    {'hinge': 22, 'yaw': 0, 'twist': 18, 'lean': (10, 2), 'hip': (0.37, 0.02, -0.09), 'fl': (0.45, -0.06, 0), 'fr': (0, 0, 0), 'toe_l': 36, 'toe_r': 8, 'knee_l': (1.0, 0.3, 0.15), 'elbow_l': (0.7, 0.3, -0.65), 'knee_r': (0.5, 0.85, -0.1), 'elbow_r': (0.15, 0.4, -0.9), 't': 2.2, 'grip': (0.72, 0.3, 0.91), 'bat': ((-0.19, 0.02, -0.981), (0.87, 0.47, -0.13)), 'look': (2.5, 1.2, 0.0)},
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

SHOTS = {"push": PUSH, "clip": CLIP, "loft": LOFT}
CONTACT = 1.0
