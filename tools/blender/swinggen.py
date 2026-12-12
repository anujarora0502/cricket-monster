# Builds the 2 (clip) and the 6 (loft) as ONE continuous swing about the front shoulder, written to
# tools/blender/swing_keys.py. Run: Blender -b .work/rest_pose.blend --python tools/blender/swinggen.py -- "$(cat tools/blender/swing_args.json)"
#
# The hands go round one arc in the swing plane (angle phi about the front shoulder); the bat's angle in that plane
# (beta) only ever increases: down-back at stance -> up at the top of the backlift (beta runs backwards there)
# -> straight down through the ball at full speed -> up and over the front shoulder. Its face is the side moving forward
# (so it is never reversed), rolled gradually (open a little at the top, closing through the ball for the 2).
# After contact the plane turns toward where the ball goes. Body (legs, hips, turn, head) comes from the keyed shot,
# made taller at contact so the front shoulder stays an arm's bend above the hands.
import bpy, sys, os, json, math
sys.path.insert(0, os.path.abspath('tools/blender'))
import shotlib, shots
r = shotlib.Rig('Human.rig', 'Bat', 'Human.rig', 'Bat')
toF = shotlib.toF
args = json.loads(sys.argv[sys.argv.index('--') + 1]) if '--' in sys.argv and len(sys.argv) > sys.argv.index('--') + 1 else {}

def add(a, b, s=1.0): return tuple(x + s * y for x, y in zip(a, b))
def mul(a, s): return tuple(x * s for x in a)
def dot(a, b): return sum(x * y for x, y in zip(a, b))
def norm(a): n = math.sqrt(dot(a, a)); return tuple(x / n for x in a)
def rotv(v, k, deg):
    c, s = math.cos(math.radians(deg)), math.sin(math.radians(deg)); kv = dot(k, v)
    cr = (k[1] * v[2] - k[2] * v[1], k[2] * v[0] - k[0] * v[2], k[0] * v[1] - k[1] * v[0])
    return tuple(v[i] * c + cr[i] * s + k[i] * kv * (1 - c) for i in range(3))
def yaw(v, deg):   # turn about the vertical; + turns the bowler direction toward the leg side
    c, s = math.cos(math.radians(deg)), math.sin(math.radians(deg))
    return (v[0] * c + v[1] * s, -v[0] * s + v[1] * c, v[2])
def herm(t, t0, t1, x0, x1, v0, v1):
    h = t1 - t0; f = (t - t0) / h; f2, f3 = f * f, f * f * f
    return (2 * f3 - 3 * f2 + 1) * x0 + (f3 - 2 * f2 + f) * v0 * h + (-2 * f3 + 3 * f2) * x1 + (f3 - f2) * v1 * h
def c1(d1, T1, d2, T2):   # a smooth speed through the middle point (Fritsch-Carlson)
    a, b = d1 / T1, d2 / T2
    if a * b <= 0: return 0.0
    return 3 * (T1 + T2) / ((2 * T2 + T1) / a + (T2 + 2 * T1) / b)

L = sum((r.pb[n].bone.length) for n in ('upperarm_l', 'lowerarm_l'))
print('ARM length', round(L, 3))

SPEC = {
  # times: top of backlift, contact, end of follow-through; phi/beta (deg) in the swing plane at stance(auto)/top/contact/finish;
  # R: hand distance from the front shoulder (in the plane) top/contact/finish; off: hands toward the off side of it;
  # roll: face roll (deg, + open toward the off side) top/contact/finish; turn: plane turn toward the leg side after contact.
  "clip": dict(tt=0.72, tc=1.0, tf=1.5, phi=(190, 287, 400), beta=(100, 266, 480), R=(0.42, 0.5, 0.36), off=(0.2, 0.2, 0.0),
               roll=(30, -35, -60), turn=55, tall=1.12, twist_add=28, yaw_add=10),
  "loft": dict(tt=0.72, tc=1.0, tf=1.6, phi=(190, 285, 425), beta=(100, 268, 505), R=(0.42, 0.5, 0.36), off=(0.2, 0.17, -0.02),
               roll=(30, -8, -25), turn=20, tall=1.15, twist_add=28, yaw_add=10),
}
for n, o in args.items():
    SPEC[n].update({k: tuple(v) if isinstance(v, list) else v for k, v in o.items()})

out = {}
for name, P in SPEC.items():
    body = shots.driven(name, None, 0.3 if name == 'loft' else None)
    stance = body[0]
    tt, tc, tf = P['tt'], P['tc'], P['tf']; T_end = body[-1]['t']
    # body taller from the start of the downswing: hips up, less forward hinge, until the front shoulder is high enough
    def body_at(t, dh=0.0, dz=0.0):
        k = r.at(body, t); w = 0 if t <= tt - 0.1 else min(1.0, (t - (tt - 0.1)) / (tc - 0.06 - (tt - 0.1)))
        w = w * w * (3 - 2 * w)
        k['hip'] = (k['hip'][0], k['hip'][1], k['hip'][2] + dz * w); k['hinge'] = k.get('hinge', 0) - dh * w; fk = 0.0 if t <= tc else min(1.0, (t - tc) / (tf - tc)); fk = fk * fk * (3 - 2 * fk); wl_ = w * (1 - (1 - P.get('lean_keep', 1.0)) * fk)
        ln = k.get('lean', (0, 0)); k['lean'] = (ln[0] + P.get('lean_add', 0) * wl_, ln[1] + P.get('side_add', 0) * wl_)
        # shoulders turn through the ball (starting just before contact): the back shoulder comes round so both arms extend
        f = min(1.0, max(0.0, (t - (tc - 0.06)) / P.get('turn_time', 0.3))); f = f * f * (3 - 2 * f)
        k['twist'] = k.get('twist', 0) + P.get('twist_add', 0) * f; k['yaw'] = k.get('yaw', 0) + P.get('yaw_add', 0) * f
        cap = P.get('turn_cap')
        if cap is not None and t > tc:   # total turn (hips + shoulders) after contact: the chest finishes facing where the ball went
            tot = k['yaw'] + k['twist']
            if tot > cap:
                sc_ = cap / tot; k['yaw'] *= sc_; k['twist'] *= sc_
        ll, cm = P.get('look_lim'), P.get('clav_max')
        wl = 0.0 if t <= tc else min(1.0, (t - tc) / 0.2); wl = wl * wl * (3 - 2 * wl)
        if ll: k['look_lim'] = (16 + (ll[0] - 16) * wl, 26 + (ll[1] - 26) * wl)
        if cm is not None: k['clav_max'] = 22 + (cm - 22) * wl
        fl = P.get('fly')
        if fl and t > tc:   # eyes follow the ball's flight: direction (b, o) on the ground, rising at 'rise' per metre
            d = min(fl[3], 1.5 + fl[2] * (t - tc)); w2 = min(1.0, (t - tc) / 0.12); w2 = w2 * w2 * (3 - 2 * w2)
            tgt = (d * fl[0], d * fl[1], 0.9 + d * fl[4]); lk = k.get('look', tgt)
            k['look'] = tuple(lk[i] * (1 - w2) + tgt[i] * w2 for i in range(3))
        return k
    best = (0, 0)
    for dz in (0, 0.03, 0.06, 0.09, 0.12):
        for dh in (0, 6, 12, 18, 24):
            k = body_at(tc, dh, dz); r.pose(k); r.upd()
            if toF(r.hw('upperarm_l') - r.C0)[2] >= P['tall']: best = (dh, dz); break
        else: continue
        break
    print('BODY', name, 'less hinge', best[0], 'hips up', best[1])
    # the front shoulder over time (body only)
    def shoulder(t):
        k = body_at(t, *best); r.pose(k); r.upd()
        return toF((r.hw('upperarm_l') + r.hw('upperarm_r')) / 2 - r.C0), k
    # stance in swing terms (x: toward the bowler, y: up, off: toward the off side)
    S0, _ = shoulder(0.0); g0 = stance['grip']; a0 = norm(stance['bat'][0])
    rel = add(g0, S0, -1); off0 = rel[1]; R0 = math.hypot(rel[0], rel[2]); phi0 = math.degrees(math.atan2(rel[2], rel[0])) % 360
    beta0 = math.degrees(math.atan2(a0[2], a0[0])) % 360
    print('STANCE', name, 'phi', round(phi0), 'beta', round(beta0), 'R', round(R0, 3), 'off', round(off0, 3))
    ph = (phi0, *P['phi']); be = (beta0, *P['beta']); RR = (R0, *P['R']); OF = (off0, *P['off']); RO = (0.0, *P['roll'])
    def prof(t, X, accel):
        """value at t: stance->top (eased both ends), top->contact, contact->finish; through contact at speed."""
        T1, T2 = tc - tt, tf - tc; d1, d2 = X[2] - X[1], X[3] - X[2]
        v = min(2 * d1 / T1, 3 * d2 / T2) if accel and d1 * d2 > 0 else c1(d1, T1, d2, T2)
        if t <= tt: return herm(t, 0, tt, X[0], X[1], 0, 0)
        if t <= tc: return herm(t, tt, tc, X[1], X[2], 0, v)
        if t <= tf: return herm(t, tc, tf, X[2], X[3], v, 0)
        return X[3]
    def turn(t):
        if t <= tc: return 0.0
        f = min(1.0, (t - tc) / (tf - tc)); return P['turn'] * f * f * (3 - 2 * f)
    ts = [round(0.02 * i, 3) for i in range(1, int(round(tf / 0.02)) + 1)]
    def make(t, Rscale=1.0):
        S, k = shoulder(t)
        phi, beta, off, roll, psi = prof(t, ph, True), prof(t, be, True), prof(t, OF, False), prof(t, RO, False), turn(t)
        if t <= tc: R = prof(t, RR, False)
        else:
            f = min(1.0, (t - tc) / (tf - tc)); R = RR[2] + (RR[3] - RR[2]) * f ** 3     # arms stay long, fold at the end
        x = yaw((1, 0, 0), psi); y = (0, 0, 1); o = yaw((0, 1, 0), psi)
        dirv = lambda a: add(mul(x, math.cos(math.radians(a))), mul(y, math.sin(math.radians(a))))
        grip = add(add(S, dirv(phi), R * Rscale), o, off)
        axis = dirv(beta); face = dirv(beta + 90)            # the side moving forward as beta increases
        f1, f2 = rotv(face, axis, roll), rotv(face, axis, -roll)
        face = f1 if (dot(f1, o) > dot(f2, o)) == (roll > 0) else f2    # + roll opens the face toward the off side
        # elbows: the front elbow leads (square to the hands' line, on the forward side); the back elbow points down and back
        el = norm(add(add(dirv(phi + 90), o, 0.3), (0, 0, -1), P.get('eldown', 0.35)))
        fe = min(1.0, max(0.0, (t - tc + P.get('fe0', 0.02)) / P.get('fe_t', 0.14))); fe = fe * fe * (3 - 2 * fe)
        el_after = norm(add(add(mul(x, 0.25), o, -P.get('elout', 0.7)), (0, 0, -1), 0.7))     # front elbow down and out to the leg side
        el = norm(add(mul(el, 1 - fe), el_after, fe));
        ea = P.get('er_after', (0.1, -0.3, -1.0))                                                   # rear elbow under the handle
        er_after = norm(add(add(mul(x, ea[0]), o, ea[1]), (0, 0, 1), ea[2]))
        er = norm(add(add((0, 0, -1), x, -0.25), o, 0.25))
        er = norm(add(mul(er, 1 - fe), er_after, fe))
        wb = min(1.0, t / P.get('blend_in', 0.22)); wb = wb * wb * (3 - 2 * wb)      # ease out of the stance (its bat leans off the plane)
        if wb < 1:
            ga, gf = norm(stance['bat'][0]), norm(stance['bat'][1])
            grip = add(mul(stance['grip'], 1 - wb), grip, wb)
            axis = norm(add(mul(ga, 1 - wb), axis, wb)); face = add(mul(gf, 1 - wb), face, wb)
            face = norm(add(face, axis, -dot(face, axis)))
        k['grip'] = tuple(round(c, 4) for c in grip); k['bat'] = (tuple(round(c, 4) for c in axis), tuple(round(c, 4) for c in face))
        k['elbow_l'] = tuple(round(c, 3) for c in el); k['elbow_r'] = tuple(round(c, 3) for c in er)
        k['t'] = t
        return {a: (tuple(round(c, 4) if isinstance(c, float) else c for c in b) if isinstance(b, tuple) and not isinstance(b[0], tuple) else (round(b, 4) if isinstance(b, float) else b)) for a, b in k.items()}
    def pulled(k):   # how far the solver had to pull the bat in to keep both hands on it (m)
        r.pose(k); r.upd(); return math.dist(toF(r.hw('hand_l') - r.C0), k['grip'])
    scale = {}
    for t in ts:
        lo, hi = 0.4, 1.0
        if pulled(make(t, 1.0)) < 0.008: scale[t] = 1.0; continue
        for _ in range(9):
            mid = (lo + hi) / 2
            if pulled(make(t, mid)) < 0.008: lo = mid
            else: hi = mid
        scale[t] = lo
    sc = [scale[t] for t in ts]
    sc = [min(sc[max(0, i - 4):i + 5]) for i in range(len(sc))]                      # never more than allowed nearby
    sc = [sum(sc[max(0, i - 3):i + 4]) / len(sc[max(0, i - 3):i + 4]) for i in range(len(sc))]   # and smooth
    print('RSCALE', name, 'min', round(min(sc), 2), 'at', ts[sc.index(min(sc))], ' '.join('%.2f:%.2f' % (t, scale[t]) for t in ts if scale[t] < 0.99))
    keys = [make(t, sc[i]) for i, t in enumerate(ts)]
    # the bat never goes into the ground: lift the hands (smoothly) wherever the toe would dip below the clearance
    blade = [o for o in bpy.data.objects if o.name.startswith('bat_blade')]
    def lowest(k):
        r.pose(k); r.upd(); bpy.context.view_layer.update()
        return min((o.matrix_world @ v.co).z for o in blade for v in o.data.vertices)
    lift = [max(0.0, P.get('clear', 0.03) - lowest(k)) for k in keys]
    lift = [max(lift[max(0, i - 4):i + 5]) for i in range(len(lift))]
    lift = [sum(lift[max(0, i - 3):i + 4]) / len(lift[max(0, i - 3):i + 4]) for i in range(len(lift))]
    for k, d in zip(keys, lift):
        if d > 0: k['grip'] = (k['grip'][0], k['grip'][1], round(k['grip'][2] + d * 1.1, 4))
    print('LIFT', name, 'max', round(max(lift), 3), 'after', round(min(lowest(k) for k in keys), 3))
    last = dict(keys[-1]); last['t'] = T_end; keys.append(last)
    first = dict(stance); first['t'] = 0.0
    out[name] = [first] + keys
    # report: is the grip within reach of the front shoulder?
    worst = max(math.dist(k['grip'], shoulder(k['t'])[0]) for k in keys[::5])
    print('REACH', name, 'max hand-shoulder', round(worst, 3), 'arm', round(L, 3))
with open('tools/blender/swing_keys.py', 'w') as f:
    f.write('# Generated by tools/blender/swinggen.py: the 2 (clip) and 6 (loft) as one continuous swing. Do not edit by hand.\n')
    f.write('SWING = ' + repr(out) + '\n')
print('WROTE', {n: len(v) for n, v in out.items()})
