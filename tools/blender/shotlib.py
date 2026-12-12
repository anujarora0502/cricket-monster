"""Batting shots built from key moments, solved every frame on the batter's real skeleton (Blender).

A shot is a list of keys. Each key says, in the batter's own frame (b: toward the bowler, o: toward the off side,
u: up; origin: the middle of his feet in his stance, on the ground):
  hip   (b, o, u) move of the pelvis from his stance, and yaw (deg, + opens the chest to the bowler)
  lean  (forward to the bowler, over to the off side) deg, twist (deg, shoulders against hips)
  fl/fr front (left) and back (right) foot, (b, o, u) moves from the stance
  grip  where his top (left) hand is, (b, o, u) absolute
  bat   (axis, face): the bat's direction from handle to toe, and where its hitting face points, both (b, o, u)
  look  (b, o, u) the point he watches
Between keys every value is eased; the bat turns by slerp. Then, every frame: pelvis and spine are set, the legs
reach the feet, the bat is placed, both hands are put on the handle (where they hold it in his stance), the
arms reach them, and the head looks. So the bat never leaves his hands and his feet stay where they are put.
"""
import bpy, math
from mathutils import Vector, Matrix, Quaternion

B = Vector((0.493, -0.870, 0.0)).normalized()     # toward the bowler (from the recorded stance)
O = Vector((-0.870, -0.493, 0.0)).normalized()    # toward the off side (his chest faces it)
U = Vector((0.0, 0.0, 1.0))
FPS = 24
KNEE_OVER_TOE = 0.7     # knees bend mostly over the toes, as real knees do
TWIST_CENTER = {"l": math.radians(-138), "r": math.radians(156)}   # each hand's usual twist on the handle (measured over all shots)
FOREARM_SHARE = 0.5     # how much of the hand's twist on the handle the forearm carries (there is no forearm twist bone)


def F(v):
    """batter frame (b, o, u) -> world vector"""
    return B * v[0] + O * v[1] + U * v[2]


def toF(w):
    return (round(w.dot(B), 3), round(w.dot(O), 3), round(w.dot(U), 3))


class Rig:
    def __init__(self, rig_name="Human.rig.001", bat_name="Bat.001", stance_action="Human.rig.001", bat_action="Bat.001"):
        self.rig = bpy.data.objects[rig_name]
        self.bat = bpy.data.objects[bat_name]
        self.pb = self.rig.pose.bones
        self.W = self.rig.matrix_world.copy()
        self.Wi = self.W.inverted()
        sc = bpy.context.scene
        # his stance: the first frame of the recording
        for o, a in ((self.rig, stance_action), (self.bat, bat_action)):
            ad = o.animation_data or o.animation_data_create()
            ad.action = bpy.data.actions[a]
            if hasattr(ad, "action_slot") and ad.action.slots:
                ad.action_slot = ad.action.slots[0]
        sc.frame_set(0)
        bpy.context.view_layer.update()
        self.stance = {b.name: b.matrix_basis.copy() for b in self.pb}
        self.bat0 = self.bat.matrix_world.copy()
        self.C0 = (self.hw("foot_l") + self.hw("foot_r")) / 2
        self.C0.z = 0
        self.feet0 = {s: self.hw("foot_" + s) for s in "lr"}
        self.back_toe = self.tw("foot_r") - self.hw("foot_r")
        self.footrot0 = {s: (self.W @ self.pb["foot_" + s].matrix).to_3x3().normalized() for s in "lr"}
        self.pelvis0 = (self.W @ self.pb["pelvis"].matrix).copy()
        binv = self.bat0.inverted()
        # where each hand holds the handle, and how it is turned on it (from the stance)
        self.grip_local = {s: binv @ self.hw("hand_" + s) for s in "lr"}
        self.hand_on_bat = {s: binv.to_3x3().normalized() @ (self.W @ self.pb["hand_" + s].matrix).to_3x3().normalized() for s in "lr"}
        self.sweet = next(o for o in self.bat.children_recursive if o.name.startswith("SweetSpot"))
        # which way he looks in his stance (at the bowler), carried in the head's own frame
        hp = self.hw("head")
        g0 = ((self.C0 + F((12, 0.2, 1.4))) - hp).normalized()
        self.gaze_local = (self.W @ self.pb["head"].matrix).to_3x3().normalized().inverted() @ g0
        # which way his knees and elbows bend in the stance (used unless a key says otherwise)
        self.pole0 = {}
        for up, lo, end in (("thigh_l", "calf_l", "foot_l"), ("thigh_r", "calf_r", "foot_r"), ("upperarm_l", "lowerarm_l", "hand_l"), ("upperarm_r", "lowerarm_r", "hand_r")):
            a, m, e = self.hw(up), self.hw(lo), self.hw(end)
            ax = (e - a).normalized()
            v = (m - a) - ax * (m - a).dot(ax)
            self.pole0[lo] = Vector((v.dot(B), v.dot(O), v.dot(U))).normalized()
        # the blade's ends in the bat's own frame (for the clearance check)
        bl = next(o for o in self.bat.children_recursive if o.name.startswith("bat_blade"))
        binv2 = self.bat0.inverted()
        ws = [bl.matrix_world @ Vector(c) for c in bl.bound_box]
        loc = [binv2 @ w for w in ws]
        self.blade_top = Vector((0, 0, max(v.z for v in loc)))
        self.blade_toe = Vector((0, 0, min(v.z for v in loc)))
        for o in (self.rig, self.bat):
            o.animation_data.action = None
        self.reset()
        self.learn_hinges()

    # ---------- basics ----------
    def upd(self):
        bpy.context.view_layer.update()

    def hw(self, n):
        return self.W @ self.pb[n].head

    def tw(self, n):
        return self.W @ self.pb[n].tail

    def reset(self):
        for b in self.pb:
            b.rotation_mode = 'QUATERNION'
            b.matrix_basis = self.stance[b.name]
        self.bat.matrix_world = self.bat0
        self.upd()

    def set_world(self, n, M):
        self.pb[n].matrix = self.Wi @ M
        self.upd()

    def rotate_world(self, n, R, pivot=None):
        """turn bone n by world rotation R about its head"""
        M = self.W @ self.pb[n].matrix
        p = M.translation.copy() if pivot is None else pivot
        rot = R.to_matrix().to_4x4() if isinstance(R, Quaternion) else R.to_4x4()
        N = Matrix.Translation(p) @ rot @ Matrix.Translation(-p) @ M
        self.set_world(n, N)

    def aim(self, n, d):
        cur = (self.tw(n) - self.hw(n)).normalized()
        self.rotate_world(n, cur.rotation_difference(d.normalized()))

    def limb(self, up, lo, end, pole):
        s = self.hw(up)
        l1 = (self.tw(up) - self.hw(up)).length
        l2 = (self.tw(lo) - self.hw(lo)).length
        ax = end - s
        d = min(ax.length, l1 + l2 - 1e-4)
        ax.normalize()
        x = (l1 * l1 - l2 * l2 + d * d) / (2 * d)
        h = math.sqrt(max(0.0, l1 * l1 - x * x))
        p = pole - ax * pole.dot(ax)
        p.normalize()
        mid = s + ax * x + p * h
        # a real elbow or knee is a hinge: each bone is turned about its own length so its hinge axis lies across
        # the plane of the limb (no sideways bend, no corkscrew twist). The upper bone is rolled before the lower one
        # is aimed, since rolling it swings the lower bone round.
        n = (mid - s).cross(s + ax * d - mid).normalized()
        signs = getattr(self, "hinge_sign", {})
        self.aim(up, mid - s)
        if up in signs:
            self.roll_to(up, n, signs[up])
        self.aim(lo, s + ax * d - self.hw(lo))
        if lo in signs:
            self.roll_to(lo, n, signs[lo])

    def roll_to(self, n, normal, offset=0.0):
        """turn bone n about its own axis so its X axis sits at the given offset from the limb normal"""
        M = (self.W @ self.pb[n].matrix).to_3x3().normalized()
        y = M.col[1].normalized(); x = M.col[0]
        wx = normal - y * normal.dot(y)
        wx = Quaternion(y, offset) @ wx
        if wx.length < 1e-6:
            return
        wx.normalize()
        ang = math.atan2(x.cross(wx).dot(y), x.dot(wx))
        self.rotate_world(n, Quaternion(y, ang))

    def learn_hinges(self):
        """how each limb bone sits about its own length relative to the plane of its limb, in the stance.
        Every pose keeps that same relationship, so elbows and knees only ever bend like hinges."""
        self.hinge_sign = {}
        for up, lo, end in (("thigh_l", "calf_l", "foot_l"), ("thigh_r", "calf_r", "foot_r"), ("upperarm_l", "lowerarm_l", "hand_l"), ("upperarm_r", "lowerarm_r", "hand_r")):
            arm = up.startswith("upperarm")
            if arm:   # arms: from the bind pose, where the elbows fold forward naturally (the stance's arms are rolled)
                B = self.pb[up].id_data.data.bones
                a, m, e = B[up].head_local, B[lo].head_local, B[end].head_local
            else:
                a, m, e = self.hw(up), self.hw(lo), self.hw(end)
            n = (m - a).cross(e - m)
            if n.length < 1e-6:
                continue
            n.normalize()
            for b in (up, lo):
                M = (B[b].matrix_local.to_3x3() if arm else (self.W @ self.pb[b].matrix).to_3x3()).normalized()
                y = M.col[1].normalized(); x = M.col[0]
                nn = (n - y * n.dot(y)).normalized()
                self.hinge_sign[b] = math.atan2(nn.cross(x).dot(y), nn.dot(x))   # offset of X from the limb normal

    # ---------- one pose ----------
    def pose(self, k):
        self.reset()
        yaw = math.radians(k.get("yaw", 0))
        Ry = Quaternion(U, yaw)
        # pelvis: moved and turned (about the vertical through it)
        P = self.pelvis0.copy()
        piv = P.translation.copy()
        R = Ry.to_matrix().to_4x4()
        # hinge: bend forward from the hips (the whole upper body tips toward the bowler, legs stay on the feet)
        Rh = Quaternion(U.cross(B).normalized(), math.radians(k.get("hinge", 0))).to_matrix().to_4x4()
        P = Matrix.Translation(piv + F(k.get("hip", (0, 0, 0)))) @ Rh @ R @ Matrix.Translation(-piv) @ P
        self.set_world("pelvis", P)
        # spine: lean forward (to the bowler), over (to the off side), twist the shoulders
        fwd, side = [math.radians(a) for a in k.get("lean", (0, 0))]
        tw_ = math.radians(k.get("twist", 0))
        axis_fwd = U.cross(B).normalized()            # turning about this tips the top toward the bowler
        axis_side = U.cross(O).normalized()
        for n, f in (("spine_01", 0.3), ("spine_02", 0.35), ("spine_03", 0.35)):
            q = Quaternion(U, tw_ * f) @ Quaternion(axis_side, side * f) @ Quaternion(axis_fwd, fwd * f)
            self.rotate_world(n, q)
        # legs to the feet; knees bend forward over the toes (toward the off side, a little to the bowler)
        for s, key in (("l", "fl"), ("r", "fr")):
            tgt = self.feet0[s] + F(k.get(key, (0, 0, 0)))
            pole = F(k.get("knee_" + s, tuple(self.pole0["calf_" + s])))
            turn = Quaternion(U, math.radians(k.get("toe_" + s, 0)))
            foot = turn.to_matrix() @ self.footrot0[s]
            if s == "r" and k.get("fr", (0, 0, 0))[2] > 0:
                # Pivot on the ball of the trailing foot as the hips turn through.
                ankle_to_toe = self.back_toe
                planted = self.feet0[s] + ankle_to_toe
                forward = Vector((ankle_to_toe.x, ankle_to_toe.y, 0)).normalized()
                rise = k["fr"][2]
                roll = Quaternion(U.cross(forward), min(.65, rise / max(.12, ankle_to_toe.length)))
                rotation = turn @ roll
                tgt = planted - rotation @ ankle_to_toe
                foot = rotation.to_matrix() @ self.footrot0[s]
            toe = foot @ Vector((0, 1, 0)); toe.z = 0
            if toe.length > 1e-6 and not k.get("free_knees"):
                toe.normalize()
                kt = k.get("knee_track", KNEE_OVER_TOE)
                pole = (toe * kt + pole.normalized() * (1 - kt)).normalized() + U * 0.1
            self.limb("thigh_" + s, "calf_" + s, tgt, pole)
            Mf = foot.to_4x4()
            Mf.translation = self.hw("foot_" + s)
            self.set_world("foot_" + s, Mf)
        # eyes on the ball: turn the neck a little and the head the rest, from where his eyes already point
        look = self.C0 + F(k.get("look", (12, 0.2, 1.4)))
        for n, share in (("neck_01", 0.4), ("head", 1.0)):
            Rh = (self.W @ self.pb["head"].matrix).to_3x3().normalized()
            gaze = (Rh @ self.gaze_local).normalized()
            want = (look - self.hw("head")).normalized()
            turn = gaze.rotation_difference(want)
            # The eyes can finish tracking a low ball without folding the chin onto the chest.
            ll = k.get("look_lim", (16, 26))   # a key may let the neck unwind further (a follow-through watching the ball)
            limit = math.radians(ll[0] if n == "neck_01" else ll[1])
            q = Quaternion((1, 0, 0, 0)).slerp(turn, min(share, limit / max(turn.angle, 1e-6)))
            self.rotate_world(n, q)
        # the bat
        axis = F(k["bat"][0]).normalized()
        face = F(k["bat"][1])
        face = (face - axis * face.dot(axis)).normalized()
        zb = -axis
        yb = -face
        xb = yb.cross(zb)
        Rb = Matrix((xb, yb, zb)).transposed()
        g = self.C0 + F(k["grip"])
        Mb = Rb.to_4x4()
        Mb.translation = g - Rb @ self.grip_local["l"]
        # Keep the rigid handle inside both arms' reach as the shoulders rotate.
        # Constrain one shared bat transform so neither wrist separates at the finish.
        for _ in range(6):
            correction = 0.0
            for side in "lr":
                upper, lower = "upperarm_" + side, "lowerarm_" + side
                reach = (self.tw(upper) - self.hw(upper)).length + (self.tw(lower) - self.hw(lower)).length - .004
                offset = Mb @ self.grip_local[side] - self.hw(upper)
                excess = offset.length - reach
                if excess > 0:
                    Mb.translation -= offset.normalized() * excess
                    correction = max(correction, excess)
            if correction < .0001:
                break
        for side in "lr":
            clav, upper = "clavicle_" + side, "upperarm_" + side
            down = -(self.tw("spine_03") - self.hw("spine_03")).normalized()
            d = (Mb @ self.grip_local[side]) - self.hw(upper)
            e = math.degrees(d.angle(down)) if d.length > 1e-6 else 0
            lift = min(k.get("clav_max", 22.0), 0.32 * max(0.0, e - 55))   # a key may keep the shoulder from shrugging
            if lift > 0.5:
                cd = (self.tw(clav) - self.hw(clav)).normalized()
                axis = cd.cross(d.normalized())
                if axis.length > 1e-6:
                    self.rotate_world(clav, Quaternion(axis.normalized(), math.radians(lift)))
        self.bat.matrix_world = Mb
        self.upd()
        # arms to the handle, hands turned on it as in the stance
        err = 0.0
        self.last_tw = {}
        for s in "lr":
            target = Mb @ self.grip_local[s]
            pole = F(k.get("elbow_" + s, tuple(self.pole0["lowerarm_" + s])))
            self.limb("upperarm_" + s, "lowerarm_" + s, target, pole)
            Mh = (Rb @ self.hand_on_bat[s]).to_4x4()
            Mh.translation = self.hw("hand_" + s)
            self.set_world("hand_" + s, Mh)
            q = self.pb["hand_" + s].matrix_basis.to_quaternion().normalized()
            tw = 2 * math.atan2(q.y, q.w)
            c = TWIST_CENTER[s]   # wrap about each hand's usual twist, so it never flips half a turn between frames
            tw = (tw - c + math.pi) % (2 * math.pi) - math.pi + c
            self.last_tw[s] = tw
            if abs(tw) > 0.05:
                fa = (self.tw("lowerarm_" + s) - self.hw("lowerarm_" + s)).normalized()
                self.rotate_world("lowerarm_" + s, Quaternion(fa, tw * FOREARM_SHARE))
                Mh.translation = self.hw("hand_" + s)
                self.set_world("hand_" + s, Mh)
            err = max(err, (self.hw("hand_" + s) - target).length)
        # head: watches the ball
        return err

    def clearance(self):
        """closest the blade gets to his body (cm): legs with pads, hips, chest, head"""
        Mb = self.bat.matrix_world
        a, b = Mb @ self.blade_top, Mb @ self.blade_toe
        pts = [a.lerp(b, i / 12) for i in range(13)]
        parts = [("thigh_l", 0.10), ("calf_l", 0.10), ("thigh_r", 0.10), ("calf_r", 0.10), ("pelvis", 0.15), ("spine_01", 0.15), ("spine_02", 0.15), ("spine_03", 0.15), ("neck_01", 0.08), ("head", 0.12)]
        best = (9.0, "")
        for n, r in parts:
            h, t = self.hw(n), self.tw(n)
            if n == "pelvis":
                t = h + U * 0.15
            seg = t - h
            L2 = max(seg.length_squared, 1e-9)
            for p in pts:
                u = max(0.0, min(1.0, (p - h).dot(seg) / L2))
                d = (p - (h + seg * u)).length - r
                if d < best[0]:
                    best = (d, n)
        toe = (Mb @ self.blade_toe).z
        if toe < 0.0 and toe * 100 < best[0] * 100:
            return round(toe * 100, 1), "ground"
        return round(best[0] * 100, 1), best[1]

    # ---------- a whole shot ----------
    @staticmethod
    def lerp_key(a, b, t):
        e = t * t * (3 - 2 * t)
        # Carry bat speed through impact. Smoothstep alone stops at every sampled pose.
        if a.get("ease") and b.get("ease"):
            pass                                   # idle moves (the taps): eased in and out at every key
        elif b["t"] == 1.0 and a["t"] < 1.0:
            e = t * t
        elif a["t"] == 1.0 and b["t"] > 1.0:
            e = t * (2 - t)
        elif .7 <= a["t"] < 1.4 and b["t"] <= 1.66:
            # Follow the swing arc through intermediate keys without parking the wrists.
            e = .8 * t + .2 * e
        out = {}
        for key in a:
            va, vb = a[key], b.get(key, a[key])
            if key in ("t", "ease"):
                continue
            if key == "bat":
                out[key] = va if e < 0 else None   # handled by the caller (slerp)
                continue
            if isinstance(va, (int, float)):
                out[key] = va + (vb - va) * e
            else:
                out[key] = tuple(x + (y - x) * e for x, y in zip(va, vb))
        return out, e

    def bat_quat(self, k):
        axis = F(k["bat"][0]).normalized()
        face = F(k["bat"][1])
        face = (face - axis * face.dot(axis)).normalized()
        zb = -axis
        yb = -face
        xb = yb.cross(zb)
        return Matrix((xb, yb, zb)).transposed().to_quaternion()

    def full(self, k):
        """every control present, with the stance's own values where a key leaves one out (so nothing pops on)"""
        d = {"hinge": 0, "yaw": 0, "twist": 0, "lean": (0, 0), "hip": (0, 0, 0), "fl": (0, 0, 0), "fr": (0, 0, 0), "toe_l": 0, "toe_r": 0}
        for sd in "lr":
            d["knee_" + sd] = tuple(self.pole0["calf_" + sd])
            d["elbow_" + sd] = tuple(self.pole0["lowerarm_" + sd])
        d.update(k)
        return d

    def at(self, keys, t):
        """the shot's parameters at time t (seconds).
        Every control (and the bat's orientation) follows one smooth curve through all the keys: a monotone cubic,
        so speeds change gradually through every key (no jolts at contact) and nothing overshoots a key."""
        keys = [self.full(x) for x in keys]
        T = [x["t"] for x in keys]
        if t <= T[0]:
            i, f = 0, 0.0
        elif t >= T[-1]:
            i, f = len(keys) - 2, 1.0
        else:
            i = max(j for j in range(len(keys)) if T[j] <= t)
            f = (t - T[i]) / (T[i + 1] - T[i])
        if len(keys) == 1:
            k, _ = self.lerp_key(keys[0], keys[0], 0.0)
            k["bat"] = keys[0]["bat"]
            return k
        def curve(vals):
            """monotone cubic Hermite (Fritsch-Carlson) through vals at times T, evaluated in segment i at f"""
            def slope(j):
                if j == 0 or j == len(vals) - 1:
                    return 0.0                                  # starts and ends at rest
                h0, h1 = T[j] - T[j - 1], T[j + 1] - T[j]
                d0, d1 = (vals[j] - vals[j - 1]) / h0, (vals[j + 1] - vals[j]) / h1
                if d0 * d1 <= 0:
                    return 0.0                                  # a turning point or a hold: momentarily still
                return 3 * (h0 + h1) / ((2 * h1 + h0) / d0 + (h1 + 2 * h0) / d1)
            h = T[i + 1] - T[i]
            p0, p1, m0, m1 = vals[i], vals[i + 1], slope(i) * h, slope(i + 1) * h
            f2, f3 = f * f, f * f * f
            return (2 * f3 - 3 * f2 + 1) * p0 + (f3 - 2 * f2 + f) * m0 + (-2 * f3 + 3 * f2) * p1 + (f3 - f2) * m1
        k = {}
        for key, v0 in keys[i].items():
            if key in ("t", "ease", "bat"):
                continue
            if isinstance(v0, bool) or not isinstance(v0, (int, float, tuple, list)):
                k[key] = v0
            elif isinstance(v0, (int, float)):
                k[key] = curve([float(x.get(key, v0)) for x in keys])
            else:
                k[key] = tuple(curve([float(x.get(key, v0)[c]) for x in keys]) for c in range(len(v0)))
        # the bat: its orientation as a quaternion, each key on the same side as the one before, then the same curve
        Q = []
        for x in keys:
            q = self.bat_quat(x)
            if Q and q.dot(Q[-1]) < 0:
                q = -q
            Q.append(q)
        q = Quaternion(tuple(curve([qq[c] for qq in Q]) for c in range(4))).normalized()
        M = q.to_matrix()
        k["bat"] = (toF(-(M.col[2])), toF(-(M.col[1])))
        return k

    def bake(self, keys, action_name, fps=FPS):
        """solve every frame and key it on the rig and the bat"""
        dur = keys[-1]["t"]
        n = int(round(dur * fps))
        for o in (self.rig, self.bat):
            o.animation_data_create().action = None
        worst = 0.0
        clear = (999, "", -1)
        for f in range(n + 1):
            k = self.at(keys, f / fps)
            worst = max(worst, self.pose(k))
            c = self.clearance()
            if c[0] < clear[0]:
                clear = (c[0], c[1], f)
            for b in self.pb:
                b.keyframe_insert("rotation_quaternion", frame=f)
                b.keyframe_insert("location", frame=f)
            self.bat.rotation_mode = 'QUATERNION'
            self.bat.keyframe_insert("location", frame=f)
            self.bat.keyframe_insert("rotation_quaternion", frame=f)
        self.rig.animation_data.action.name = action_name
        self.bat.animation_data.action.name = action_name + "Bat"
        for o in (self.rig, self.bat):
            for fc in o.animation_data.action.fcurves if hasattr(o.animation_data.action, "fcurves") else []:
                for kp in fc.keyframe_points:
                    kp.interpolation = 'LINEAR'
        return {"frames": n + 1, "worst_hand_gap_cm": round(worst * 100, 2), "closest_blade_to_body_cm": clear}

    def stance_report(self):
        self.reset()
        bm = self.bat0.to_3x3()
        return {
            "pelvis": toF(self.hw("pelvis") - self.C0), "foot_l": toF(self.feet0["l"] - self.C0), "foot_r": toF(self.feet0["r"] - self.C0),
            "grip_l": toF(self.hw("hand_l") - self.C0), "hand_r": toF(self.hw("hand_r") - self.C0), "head": toF(self.hw("head") - self.C0),
            "shoulder_l": toF(self.hw("upperarm_l") - self.C0), "shoulder_r": toF(self.hw("upperarm_r") - self.C0),
            "bat_axis": toF(-bm.col[2].normalized()), "bat_face": toF(-bm.col[1].normalized()),
            "sweet": toF(self.sweet.matrix_world.translation - self.C0),
            "grip_to_sweet": round((self.sweet.matrix_world.translation - self.hw("hand_l")).length, 3),
        }
