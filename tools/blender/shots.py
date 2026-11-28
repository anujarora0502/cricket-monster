# Shot library. Executed inside build_cover.py after the shared stance / taps / backlift (OFF = 1.3).
# Every shot: footwork -> downswing -> contact at TCA -> through the ball -> held finish.
# Directions: BW = toward the bowler, FW = off side (his chest in the stance), UPV = up.
G_BACKLIFT = lambda shm, hip: shm - BW * .1 + FW * .15 + UPV * .12

def drive(Sx, T, finish, stride=.78, lofted=False):
    """Front-foot drive family. Sx = stride direction, T = where the ball goes."""
    global LO, CONTACT_PT
    LO = T
    FAx = la0 + Sx * stride; FAx.z = AH
    CONTACT_PT = FAx + FW * .26 + BW * .12 + UPV * (0.2 - AH)
    toe = nz(BW * .6 + FW * .5)
    far = CONTACT_PT + BW * 3 + UPV * .1
    key(0.14, auth_P(Sx * .14, .92, .1, UPV + Sx * .12, .05, UPV + Sx * .3, far,
                     la0 + Sx * .3 + UPV * .1, ra0, nz(Sx * .8 + FW * .4), FW * .7 + BW * .3, Sx + UPV * .2, FW - UPV * .2,
                     G_BACKLIFT, BAT_UP, -UPV * .5 + BW * .4 + FW * .4, -UPV * .7 - BW * .4 + FW * .2))
    key(0.27, auth_P(Sx * .42, .9, .15, UPV + Sx * .4, .08, UPV + Sx * .45, far,
                     FAx, ra0, toe, FW * .8 + BW * .3, toe + UPV * .1, FW - UPV * .2,
                     lambda shm, hip: shm - BW * .1 + FW * .1 + UPV * .02, UPV * .55 - BW * .8 + FW * .1,
                     -UPV * .6 + BW * .5 + FW * .3, -UPV * .8 - BW * .3 + FW * .2))
    key(0.36, auth_P(Sx * .5, .875, .22, UPV + Sx * .5, .14, UPV + Sx * .5, CONTACT_PT + BW * .8,
                     FAx, ra0, toe, FW * .8 + BW * .3, toe + UPV * .1, FW - UPV * .2,
                     lambda shm, hip: hip + Sx * .12 + FW * .28 + UPV * .12, -BW * .75 - UPV * .6 + FW * .1,
                     BW * .6 + UPV * .2 + FW * .3, -UPV + FW * .2))
    key(TCA, auth_P(Sx * .55, .85, .3, UPV + Sx * .6 + FW * .05, .2, UPV + Sx * .55, CONTACT_PT,
                    FAx, ra0 + UPV * .03, toe, FW * .8 + BW * .3, toe + UPV * .1, FW - UPV * .2,
                    FAx + BW * .1 + FW * .24 + UPV * (.74 - AH), -BW * .1 + FW * .02 - UPV,
                    BW * .4 + FW * .5 + UPV * .5, -UPV * .9 + FW * .3), "lin")
    # through: arms extend toward the target, bat follows the line of the ball
    key(0.52, auth_P(Sx * .6, .83, .4, UPV + Sx * .5, .4, UPV * .8 + Sx * .45, CONTACT_PT + T * 3 + UPV * (1.2 if lofted else .1),
                     FAx, ra0 + Sx * .08 + UPV * .05, toe, nz(Sx + UPV * .2), toe + UPV * .1, -UPV + Sx * .3,
                     lambda shm, hip: shm + T * .45 + FW * .1 + UPV * (.1 if lofted else -.1), nz(T * .8 + UPV * (.6 if lofted else .3)),
                     T * .6 + UPV * .2, -UPV * .6 + FW * .5), "out")
    finish(FAx, toe, Sx)

def high_drive_finish(T):
    """Classic drive finish: bat over the front shoulder, high top elbow, head over the front knee."""
    def f(FAx, toe, Sx):
        L = left_of(facing(.55))
        def P_(up):
            return auth_P(Sx * .6, .84, .5, UPV + Sx * .45, .55, UPV * .7 + Sx * .5, CONTACT_PT + T * 6 + UPV * .3,
                          FAx, ra0 + Sx * .12 + UPV * .1, toe, nz(Sx + UPV * .3), toe + UPV * .1, -UPV + Sx * .4,
                          lambda shm, hip: shm + UPV * up + L * .25 + facing(.55) * .25 + T * .1, nz(UPV * .35 - T * .6 - FW * .3),
                          UPV * .5 + L * .6 + facing(.55) * .4, facing(.55) * .9 - UPV * .1)
        key(0.8, P_(.3), "out"); key(1.2, P_(.33)); key(2.8, P_(.335))
    return f

def lofted_finish(T):
    """Big follow-through over the head after a lofted hit."""
    def f(FAx, toe, Sx):
        Ff = facing(.9); L = left_of(Ff)
        def P_(up, wrap):
            return auth_P(Sx * .55, .9, .78, UPV + Ff * .04, .92, UPV, CONTACT_PT + T * 25 + UPV * 14,
                          FAx, ra0 + Sx * .16 + UPV * .1, toe, nz(Ff + Sx * .3), toe + UPV * .1, Ff + UPV * .2,
                          lambda shm, hip: shm + UPV * up + L * .35 + Ff * .16, nz(-L * .8 + UPV * .15 - Ff * wrap),
                          UPV * .3 + L * .7 + Ff * .45, Ff * .95 + UPV * .05 - L * .1)
        key(0.64, auth_P(Sx * .58, .86, .65, UPV + Sx * .3, .75, UPV + Sx * .2, CONTACT_PT + T * 25 + UPV * 14,
                         FAx, ra0 + Sx * .12, toe, nz(Sx * .7 + FW * .3), toe + UPV * .1, -UPV + T * .4,
                         lambda shm, hip: shm + UPV * .32 + facing(.75) * .38, nz(UPV * .85 - T * .2 - FW * .3),
                         UPV * .4 + left_of(facing(.75)) * .6 + facing(.75) * .5, facing(.75) * .9 - UPV * .2))
        key(0.82, P_(.46, .5), "out"); key(1.2, P_(.43, .7)); key(2.8, P_(.435, .72))
    return f

def back_foot(T, kind):
    """Pull (short ball, chest high, to the leg side) or cut (short and wide, waist high, to point)."""
    global LO, CONTACT_PT
    LO = T
    rb = ra0 - BW * .22 + FW * (.1 if kind == "pull" else .28); rb.z = AH
    lf = la0 + (-FW * .3 - BW * .05 if kind == "pull" else FW * .12 + BW * .05); lf.z = AH
    hipc = (rb + lf) / 2; hipc.z = 0
    off = hipc - O
    h = 1.08 if kind == "pull" else .86
    CONTACT_PT = hipc + BW * .45 + FW * (.25 if kind == "pull" else .7) + UPV * h
    far = CONTACT_PT + BW * 3
    key(0.14, auth_P(off * .5, .9, .1, UPV + FW * .1, .08, UPV + BW * .2, far,
                     la0 + UPV * .06, rb, FW + BW * .1, FW, FW + UPV * .2, FW + UPV * .2,
                     G_BACKLIFT, BAT_UP, -UPV * .5 + BW * .4 + FW * .4, -UPV * .7 - BW * .4 + FW * .2))
    key(0.27, auth_P(off, .9, .25 if kind == "pull" else .05, UPV - BW * .05, .2, UPV + BW * .15, far,
                     lf, rb, nz(FW * .4 + BW * .6), FW, FW + UPV * .2, FW + UPV * .2,
                     lambda shm, hip: shm - BW * .1 + FW * .12 + UPV * .18, UPV * .6 - BW * .75 + FW * .1,
                     -UPV * .4 + BW * .5 + FW * .4, -UPV * .7 - BW * .3 + FW * .3))
    if kind == "pull":
        key(0.36, auth_P(off, .9, .45, UPV - BW * .05, .5, UPV + BW * .15, CONTACT_PT,
                         lf, rb, nz(-FW * .3 + BW * .7), FW, FW + UPV * .2, FW + UPV * .2,
                         lambda shm, hip: shm + FW * .3 + BW * .15 - UPV * .02, nz(FW * .9 + UPV * .25),
                         FW * .5 + UPV * .2, -UPV * .6 + FW * .3))
        key(TCA, auth_P(off, .9, .65, UPV - BW * .05, .75, UPV + BW * .15, CONTACT_PT,
                        lf, rb, nz(-FW * .3 + BW * .7), FW, FW + UPV * .2, FW + UPV * .2,
                        lambda shm, hip: shm + BW * .42 + FW * .08 - UPV * .05, nz(FW * .9 + BW * .25 + UPV * .1),
                        BW * .6 + UPV * .1, -UPV * .5 + BW * .4), "lin")
        key(0.54, auth_P(off, .9, .95, UPV, 1.05, UPV + BW * .1, CONTACT_PT + T * 4 + UPV * .8,
                         lf, rb + UPV * .04, nz(-FW * .5 + BW * .5), FW, FW + UPV * .2, FW + UPV * .2,
                         lambda shm, hip: shm + T * .45 + BW * .1, nz(T * .7 + UPV * .3 - FW * .1),
                         T * .6 + UPV * .2, -UPV * .5 + BW * .4))
        Ff = facing(1.1); L = left_of(Ff)
        def P_(up):
            return auth_P(off, .91, 1.0, UPV, 1.1, UPV + T * .05, CONTACT_PT + T * 12 + UPV * 4,
                          lf, rb + UPV * .06, nz(-FW * .5 + BW * .5), FW, FW + UPV * .2, FW + UPV * .2,
                          lambda shm, hip: shm + UPV * up + L * .33 + Ff * .2, nz(-L * .85 + UPV * .1 - Ff * .45),
                          UPV * .2 + L * .7 + Ff * .45, Ff * .9 - UPV * .1)
        key(0.8, P_(.3), "out"); key(1.2, P_(.32)); key(2.8, P_(.325))
    else:
        key(0.36, auth_P(off, .88, .05, UPV + FW * .1, .05, UPV + FW * .15 + BW * .1, CONTACT_PT,
                         lf, rb, nz(FW * .7 + BW * .3), FW, FW + UPV * .2, FW + UPV * .2,
                         lambda shm, hip: shm + UPV * .32 - BW * .05 + FW * .2, nz(UPV * .5 - BW * .6 + FW * .5),
                         UPV * .4 - BW * .2 + FW * .5, -UPV * .4 + FW * .6))
        key(TCA, auth_P(off, .86, .1, UPV + FW * .18, .15, UPV + FW * .22 + BW * .1, CONTACT_PT,
                        lf, rb, nz(FW * .7 + BW * .3), FW, FW + UPV * .2, FW + UPV * .2,
                        lambda shm, hip: shm + FW * .42 + BW * .2 - UPV * .12, nz(FW * .55 + BW * .45 - UPV * .45),
                        FW * .7 + BW * .2, -UPV * .4 + FW * .6), "lin")
        key(0.54, auth_P(off, .86, .1, UPV + FW * .2, .1, UPV + FW * .25, CONTACT_PT + T * 3,
                         lf, rb, nz(FW * .7 + BW * .3), FW, FW + UPV * .2, FW + UPV * .2,
                         lambda shm, hip: shm + T * .5 - UPV * .15, nz(T * .5 - UPV * .7 - BW * .2),
                         T * .7, -UPV * .3 + T * .6))
        def P_(d):
            return auth_P(off, .87, .05, UPV + FW * .16, .0, UPV + FW * .2, CONTACT_PT + T * 10,
                          lf, rb, nz(FW * .7 + BW * .3), FW, FW + UPV * .2, FW + UPV * .2,
                          lambda shm, hip: shm + T * .4 - UPV * (.2 + d), nz(-UPV * .85 - BW * .4 + FW * .2),
                          T * .7 - UPV * .2, -UPV * .4 + T * .6)
        key(0.8, P_(.0), "out"); key(1.2, P_(.02)); key(2.8, P_(.02))

def sweep(T):
    """Front-foot sweep: long stride, back knee to the turf, bat swept low and flat from off to leg."""
    global LO, CONTACT_PT
    LO = T
    Sx = nz(BW * .95 + FW * .15)
    FAx = la0 + Sx * .78; FAx.z = AH
    hip_off = Sx * .42
    hip_w = O + hip_off; hip_w.z = 0
    # back leg: knee a hand above the turf, shin flat behind, toe on the ground
    back_ank = hip_w - Sx * .6; back_ank.z = AH + .01
    back_toe = -Sx * .55 - UPV * .8
    back_knee_pole = -UPV - Sx * .5
    CONTACT_PT = FAx + BW * .35 + FW * .2 + UPV * (.15 - AH)
    far = CONTACT_PT + BW * 3
    toe = nz(BW * .7 + FW * .4)
    def low(h_h, t_look, grip, bd, pl, pr, hf=.3, sf=.4):
        return auth_P(hip_off, h_h, hf, UPV + Sx * .7, sf, UPV * .62 + Sx * .72, t_look,
                      FAx, back_ank, toe, back_toe, toe + UPV * .1, back_knee_pole, grip, bd, pl, pr)
    key(0.14, auth_P(Sx * .14, .9, .1, UPV + Sx * .12, .05, UPV + Sx * .3, far,
                     la0 + Sx * .3 + UPV * .1, ra0, nz(Sx * .8 + FW * .4), FW * .7 + BW * .3, Sx + UPV * .2, FW - UPV * .2,
                     G_BACKLIFT, BAT_UP, -UPV * .5 + BW * .4 + FW * .4, -UPV * .7 - BW * .4 + FW * .2))
    # going down: bat taken up on the off side
    key(0.28, low(.64, CONTACT_PT, lambda shm, hip: shm + UPV * .15 + FW * .3, nz(FW * .7 + UPV * .6 - BW * .2),
                  FW * .5 + UPV * .3, -UPV * .5 + FW * .5, .2, .2))
    # bat comes down flat on the off side
    key(0.36, low(.58, CONTACT_PT, lambda shm, hip: shm + FW * .32 + BW * .2 - UPV * .2, nz(FW * .85 + BW * .3 - UPV * .25),
                  FW * .6 - UPV * .1, -UPV * .5 + FW * .5, .25, .3), "in")
    # contact: out in front of the front pad, bat flat and low, face to the bowler
    key(TCA, low(.56, CONTACT_PT, lambda shm, hip: shm + BW * .48 - UPV * .32 + FW * .04, nz(BW * .55 + FW * .35 - UPV * .5),
                 BW * .6 - UPV * .2, -UPV * .5 + BW * .4, .3, .45), "lin")
    # through: swept round to the leg side, still low
    key(0.52, low(.56, CONTACT_PT + T * 3, lambda shm, hip: shm + BW * .35 - FW * .25 - UPV * .22, nz(BW * .2 - FW * .8 - UPV * .3),
                  BW * .4 - FW * .3, -UPV * .5 + BW * .3, .45, .62))
    Ff = facing(.9); L = left_of(Ff)
    def fin(up):
        return low(.57, CONTACT_PT + T * 10 + UPV * 1.5, lambda shm, hip: shm + UPV * up + L * .35 + Ff * .18, nz(-L * .8 + UPV * .1 - Ff * .4),
                   UPV * .2 + L * .7 + Ff * .4, Ff * .9 - UPV * .1, .7, .9)
    # carry on round: the bat rises on the leg side, comes up over the top, then wraps behind the head
    key(0.62, low(.565, CONTACT_PT + T * 6 + UPV * .8, lambda shm, hip: shm - FW * .32 + BW * .18 + UPV * .05, nz(-FW * .55 + UPV * .75 + BW * .1),
                  -FW * .4 + UPV * .1 + BW * .3, -UPV * .5 + BW * .3 - FW * .2, .58, .76))
    key(0.74, low(.57, CONTACT_PT + T * 8 + UPV * 1.2, lambda shm, hip: shm + UPV * .28 + L * .25 + Ff * .2, nz(UPV * .92 - Ff * .25 - L * .1),
                  UPV * .3 + L * .6 + Ff * .4, Ff * .9 - UPV * .1, .66, .86))
    key(0.9, fin(.2), "out"); key(1.2, fin(.22)); key(2.8, fin(.225))

LEG = -FW
if SHOT == "straight_drive":
    drive(nz(BW * .97 + FW * .1), nz(BW * .98 - FW * .05), high_drive_finish(nz(BW * .98 - FW * .05)))
elif SHOT == "cover_drive":
    drive(nz(BW * .92 + FW * .3), nz(BW * .55 + FW * .83), high_drive_finish(nz(BW * .55 + FW * .83)))
elif SHOT == "on_drive":
    drive(nz(BW * .97 - FW * .1), nz(BW * .85 - FW * .52), high_drive_finish(nz(BW * .85 - FW * .52)))
elif SHOT == "lofted_straight":
    drive(nz(BW * .97 + FW * .1), nz(BW * .98 - FW * .1), lofted_finish(nz(BW * .98 - FW * .1)), lofted=True)
elif SHOT == "pull":
    back_foot(nz(LEG * .9 + BW * .3), "pull")
elif SHOT == "cut":
    back_foot(nz(FW * .95 - BW * .25), "cut")
elif SHOT == "sweep":
    sweep(nz(LEG * .85 - BW * .4))
print("SHOT", SHOT, "LAUNCH_DIR_THREE", round(LO.x, 3), 0, round(-LO.y, 3))
