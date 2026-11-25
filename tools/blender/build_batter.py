# Builds a realistic batter (MPFB human), dresses him in cricket kit, animates
# stance -> trigger -> three steps down the track -> high backlift -> straight six
# -> high finish, renders preview frames and exports a GLB for the web.
# Usage: Blender -b --python build_batter.py -- <outdir> [--previews] [--export]
import bpy, bmesh, math, sys, os
import numpy as np
from mathutils import Vector, Matrix, Quaternion
from bl_ext.blender_org.mpfb.services.humanservice import HumanService as H
from bl_ext.blender_org.mpfb.services.targetservice import TargetService as T

ARGS = sys.argv[sys.argv.index("--") + 1:]
OUT = ARGS[0]
os.makedirs(OUT, exist_ok=True)
U = "/Users/anuj/Library/Application Support/Blender/5.2/extensions/.user/blender_org/mpfb/data"
FPS = 30

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.fps = FPS

# ---------------------------------------------------------------- body
macro = T.get_default_macro_info_dict()
macro.update(gender=1.0, age=0.5, muscle=0.7, weight=0.55, height=0.5, proportions=0.6)
macro["race"] = {"african": 0.75, "asian": 0.1, "caucasian": 0.15}
human = H.create_human(macro_detail_dict=macro)
try:
    T.bake_targets(human)
except Exception as e:
    print("BAKE_WARN", e)
H.set_character_skin(f"{U}/skins/young_african_male/young_african_male.mhmat", human, skin_type="GAMEENGINE")
rig = H.add_builtin_rig(human, "game_engine")
H.add_mhclo_asset(f"{U}/eyes/high-poly/high-poly.mhclo", human, asset_type="Eyes")
H.add_mhclo_asset(f"{U}/eyebrows/eyebrow001/eyebrow001.mhclo", human, asset_type="Eyebrows")
suit = H.add_mhclo_asset(f"{U}/clothes/male_casualsuit02/male_casualsuit02.mhclo", human, asset_type="Clothes", subdiv_levels=0)
shoes = H.add_mhclo_asset(f"{U}/clothes/shoes05/shoes05.mhclo", human, asset_type="Clothes", subdiv_levels=0)
for o in list(bpy.data.objects):
    for m in list(o.modifiers):
        if m.type == "SUBSURF":
            o.modifiers.remove(m)

# ---------------------------------------------------------------- whites (baked into a new texture so it exports)
def whiten_object(obj, tint=(0.95, 0.93, 0.87)):
    for slot in obj.material_slots:
        m = slot.material
        if not m or not m.use_nodes:
            continue
        nt = m.node_tree
        bsdf = next((n for n in nt.nodes if n.type == "BSDF_PRINCIPLED"), None)
        tex = next((n for n in nt.nodes if n.type == "TEX_IMAGE" and n.image and "diffuse" in n.image.name.lower()), None)
        if not (bsdf and tex):
            continue
        img = tex.image
        w, h = img.size
        px = np.array(img.pixels[:], dtype=np.float32).reshape(-1, 4)
        lum = px[:, 0] * .3 + px[:, 1] * .59 + px[:, 2] * .11
        v = np.clip((lum - 0.05) / 0.5, 0, 1) * 0.36 + 0.64
        out = np.empty_like(px)
        out[:, 0], out[:, 1], out[:, 2], out[:, 3] = v * tint[0], v * tint[1], v * tint[2], 1
        new = bpy.data.images.new(obj.name + "_whites", w, h)
        new.pixels = out.ravel().tolist()
        new.file_format = "PNG"
        new.filepath_raw = os.path.join(OUT, obj.name.replace(".", "_") + "_whites.png")
        new.save()
        tex.image = new
        nt.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
        bsdf.inputs["Roughness"].default_value = 0.85

for o in bpy.data.objects:
    if "casualsuit" in o.name.lower():
        whiten_object(o)

# ---------------------------------------------------------------- materials for kit
def mat(name, color, rough=0.6, metal=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*color, 1)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    return m

M_PAD = mat("pad", (0.93, 0.92, 0.88), 0.55)
M_STRAP = mat("strap", (0.01, 0.03, 0.12), 0.6)
M_HELMET = mat("helmet", (0.008, 0.018, 0.07), 0.22, 0.1)
M_GRILLE = mat("grille", (0.62, 0.65, 0.7), 0.3, 0.9)
M_GLOVE = mat("glove", (0.94, 0.93, 0.9), 0.6)
M_GLOVE2 = mat("glove_trim", (0.01, 0.03, 0.12), 0.6)
M_WILLOW = mat("willow", (0.86, 0.72, 0.48), 0.5)
M_GRIP = mat("grip", (0.04, 0.04, 0.04), 0.8)
M_STICKER = mat("sticker", (0.08, 0.16, 0.42), 0.4)

def obj_from_bm(name, bm, material):
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new(name, me)
    scene.collection.objects.link(ob)
    me.materials.append(material)
    for p in me.polygons:
        p.use_smooth = True
    return ob

def box(name, size, material, bevel=0.0):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts:
        v.co.x *= size[0]; v.co.y *= size[1]; v.co.z *= size[2]
    ob = obj_from_bm(name, bm, material)
    if bevel:
        mod = ob.modifiers.new("bevel", "BEVEL"); mod.width = bevel; mod.segments = 3
    return ob

def cyl(name, r, depth, material, verts=16):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=verts, radius1=r, radius2=r, depth=depth)
    return obj_from_bm(name, bm, material)

def sphere(name, r, material, cut_below=None):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=28, v_segments=16, radius=r)
    if cut_below is not None:
        bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.z < cut_below], context="VERTS")
    return obj_from_bm(name, bm, material)

def align(ob, head, tail, forward):
    """Place ob so its local +Z runs head->tail and local -Y faces `forward`."""
    z = (tail - head).normalized()
    y = -(forward - z * forward.dot(z)).normalized()
    x = y.cross(z)
    m = Matrix((x, y, z)).transposed().to_4x4()
    m.translation = (head + tail) / 2
    ob.matrix_world = m

def parent_to_bone(ob, bone):
    bpy.context.view_layer.update()
    mw = ob.matrix_world.copy()
    ob.parent = rig
    ob.parent_type = "BONE"
    ob.parent_bone = bone
    ob.matrix_world = mw

bpy.context.view_layer.update()
B = rig.data.bones
FWD = Vector((0, -1, 0))  # the MPFB human faces -Y in rest pose

# Pads on both shins
for side in ("l", "r"):
    knee, ankle = B[f"calf_{side}"].head_local.copy(), B[f"calf_{side}"].tail_local.copy()
    top = knee + Vector((0, 0, 0.09))
    pad = box(f"pad_{side}", (0.15, 0.1, (top - ankle).length + 0.03), M_PAD, bevel=0.035)
    align(pad, ankle + Vector((0, 0, 0.02)), top, FWD); pad.location += FWD * 0.045
    roll = cyl(f"padroll_{side}", 0.045, 0.15, M_PAD)
    roll.matrix_world = Matrix.Translation(knee + FWD * 0.07 + Vector((0, 0, 0.03))) @ Matrix.Rotation(math.pi / 2, 4, "Y")
    parts = [pad, roll]
    for i, dx in enumerate((-0.04, 0, 0.04)):
        rid = cyl(f"padridge_{side}{i}", 0.014, (top - ankle).length - 0.1, M_PAD, 10)
        align(rid, ankle + Vector((dx, 0, 0.07)), top - Vector((0, 0, 0.05)) + Vector((dx, 0, 0)), FWD)
        rid.location += FWD * 0.097 + Vector((dx, 0, 0))
        parts.append(rid)
    for zf in (0.3, 0.65):
        st = box(f"strap_{side}{zf}", (0.155, 0.105, 0.03), M_STRAP)
        p = ankle.lerp(top, zf)
        st.matrix_world = pad.matrix_world.copy(); st.location = p + FWD * 0.047
        parts.append(st)
    for p in parts:
        parent_to_bone(p, f"calf_{side}")

# Helmet
hb = B["head"]
hc = hb.head_local + (hb.tail_local - hb.head_local) * 0.5 + Vector((0, 0.005, 0.0))
shell = sphere("helmet", 0.132, M_HELMET, cut_below=-0.02)
shell.location = hc + Vector((0, 0.012, 0.015))
shell.scale = (1.0, 1.12, 1.0)
peak = box("helmet_peak", (0.2, 0.08, 0.012), M_HELMET, bevel=0.004)
peak.location = hc + Vector((0, -0.14, 0.06)); peak.rotation_euler = (math.radians(-14), 0, 0)
parts = [shell, peak]
for i, dz in enumerate((0.0, -0.035, -0.07, -0.1)):
    g = cyl(f"grille_{i}", 0.0035, 0.17 - i * 0.012, M_GRILLE, 8)
    g.matrix_world = Matrix.Translation(hc + Vector((0, -0.138 + i * 0.006, dz))) @ Matrix.Rotation(math.pi / 2, 4, "Y")
    parts.append(g)
for dx in (-0.035, 0.035):
    g = cyl("grille_v", 0.0035, 0.12, M_GRILLE, 8); g.location = hc + Vector((dx, -0.138, -0.05)); parts.append(g)
for dx in (-0.115, 0.115):
    e = box("earflap", (0.035, 0.09, 0.1), M_HELMET, bevel=0.01); e.location = hc + Vector((dx, -0.03, -0.045)); parts.append(e)
guard = box("neckguard", (0.17, 0.05, 0.05), M_HELMET, bevel=0.01); guard.location = hc + Vector((0, 0.12, -0.05)); parts.append(guard)
for p in parts:
    parent_to_bone(p, "head")

# Gloves (padded fists)
for side in ("l", "r"):
    hb = B[f"hand_{side}"]
    d = (hb.tail_local - hb.head_local).normalized()
    c = hb.head_local + d * 0.07
    gl = box(f"glove_{side}", (0.1, 0.085, 0.13), M_GLOVE, bevel=0.03)
    align(gl, c - d * 0.065, c + d * 0.065, FWD)
    cuff = box(f"cuff_{side}", (0.105, 0.09, 0.045), M_GLOVE2, bevel=0.012)
    align(cuff, hb.head_local - d * 0.03, hb.head_local + d * 0.015, FWD)
    for p in (gl, cuff):
        parent_to_bone(p, f"hand_{side}")

# Bat: origin at the top-hand grip, local -Z down the bat, -Y is the hitting face
bat = bpy.data.objects.new("Bat", None); scene.collection.objects.link(bat)
handle = cyl("bat_handle", 0.017, 0.32, M_GRIP, 12); handle.parent = bat; handle.location = (0, 0, -0.1)
blade = box("bat_blade", (0.108, 0.045, 0.56), M_WILLOW, bevel=0.012); blade.parent = bat; blade.location = (0, 0, -0.54)
spine_ = box("bat_spine", (0.04, 0.03, 0.42), M_WILLOW, bevel=0.012); spine_.parent = bat; spine_.location = (0, 0.03, -0.52)
sticker = box("bat_sticker", (0.11, 0.047, 0.07), M_STICKER); sticker.parent = bat; sticker.location = (0, 0, -0.3)
sweet = bpy.data.objects.new("SweetSpot", None); scene.collection.objects.link(sweet); sweet.parent = bat; sweet.location = (0, -0.04, -0.62)

# ---------------------------------------------------------------- animation
# Pose keys in the batter's local frame: x toward the bowler (camera), y up, z off side.
# Upper-body points are given relative to the pelvis x.
S = dict(pelvis=(.02, .92, -.04), chest=(.03, 1.38, .06), head=(.1, 1.62, .1), grip=(.04, .88, .26), batDir=(-.22, -.97, .04),
         footL=(.24, .08, .02), footR=(-.2, .08, 0), toeL=.25, toeR=.1, phi=.15, psi=.1, look=(9, 1.5, 0))
def K(base, **kw):
    d = dict(base); d.update(kw); return d
F = []
def key(t, pose, ease="io"):
    F.append((t, pose, ease))
key(0.0, S)
key(0.9, S)
p = K(S, pelvis=(0, .92, -.03), footR=(-.27, .08, .07), footL=(.22, .08, .05), grip=(.02, .98, .24), batDir=(-.5, -.85, 0)); key(1.05, p)
p = K(p, footL=(.5, .22, .04), toeL=.5, pelvis=(.2, .94, -.02), chest=(.04, 1.39, .05), head=(.1, 1.63, .09), grip=(-.08, 1.22, .2), batDir=(-.55, .45, -.2)); key(1.25, p)
p = K(p, footL=(.78, .08, .03), pelvis=(.42, .9, -.02), grip=(-.12, 1.36, .18), batDir=(-.45, .8, -.25)); key(1.38, p)
p = K(p, footR=(.3, .2, -.06), toeR=.3, pelvis=(.62, .93, -.03)); key(1.52, p)
p = K(p, footR=(.6, .08, -.04), pelvis=(.78, .9, -.03), grip=(-.14, 1.42, .16), batDir=(-.45, .85, -.25), phi=.1); key(1.64, p)
p = K(p, footL=(1.05, .22, .03), pelvis=(.92, .92, -.02)); key(1.78, p)
p = K(p, footL=(1.38, .08, 0), toeL=.7, pelvis=(1.02, .85, 0), chest=(.12, 1.3, .07), head=(.18, 1.53, .09), grip=(-.08, 1.38, .18), batDir=(-.6, .75, -.2), psi=.2, phi=.2); key(1.92, p)
p = K(p, grip=(0, 1.12, .24), batDir=(-.95, -.25, 0), phi=.35, psi=.28); key(2.03, p, "in")
TC = 2.12
p = K(p, grip=(.2, .86, .26), batDir=(.42, -.9, .02), phi=.5, psi=.35, chest=(.14, 1.27, .07), head=(.22, 1.49, .1)); key(TC, p, "lin")
p = K(p, grip=(.34, 1.25, .2), batDir=(.9, .42, 0), phi=.95, psi=.6, chest=(.1, 1.31, .06), look=(9, 4, 0)); key(2.24, p, "out")
p = K(p, grip=(.04, 1.78, .08), batDir=(-.5, .55, -.65), phi=1.3, psi=.9, footR=(.7, .15, .0), toeR=.9, pelvis=(1.02, .9, 0), chest=(.06, 1.38, .02), head=(.12, 1.62, .04), look=(9, 3, 0)); key(2.62, p, "out")
key(3.4, p)

EASE = {"io": lambda t: t * t * (3 - 2 * t), "in": lambda t: t * t, "out": lambda t: 1 - (1 - t) ** 2, "lin": lambda t: t}
def lerpv(a, b, k):
    return tuple(x + (y - x) * k for x, y in zip(a, b)) if isinstance(a, tuple) else a + (b - a) * k
def pose_at(t):
    if t <= F[0][0]:
        return dict(F[0][1])
    for i in range(1, len(F)):
        t1, p1, e = F[i]; t0, p0, _ = F[i - 1]
        if t <= t1:
            k = EASE[e]((t - t0) / (t1 - t0))
            out = {k_: lerpv(p0[k_], p1[k_], k) for k_ in p0}
            if t < 0.9:  # bat taps while waiting
                tap = max(0.0, math.sin(((t % 0.45) / 0.45) * math.pi * 2)) * 0.05
                out["batDir"] = (out["batDir"][0] - tap, out["batDir"][1], out["batDir"][2])
            return out
    return dict(F[-1][1])

rest_pelvis_z = B["pelvis"].head_local.z
SC = rest_pelvis_z / 0.92
def L2B(v, rel_x=0.0):
    x, y, z = v
    return Vector((-z * SC, -(x + rel_x) * SC, y * SC))
def L2Bd(v):
    x, y, z = v
    return Vector((-z, -x, y)).normalized()
def fwd(a):  return L2Bd((math.sin(a), 0, math.cos(a)))
def left(a): return L2Bd((math.cos(a), 0, -math.sin(a)))
UP = Vector((0, 0, 1))

def ik(a, t, l1, l2, pole):
    ax = t - a; d = max(1e-4, min(ax.length, l1 + l2 - 1e-4)); ax.normalize()
    x = (l1 * l1 - l2 * l2 + d * d) / (2 * d); h = math.sqrt(max(0.0, l1 * l1 - x * x))
    p = (pole - ax * pole.dot(ax)).normalized()
    return a + ax * x + p * h, a + ax * d

pb = rig.pose.bones
for b in pb:
    b.rotation_mode = "QUATERNION"
def upd():
    bpy.context.view_layer.update()
def set_bone(name, ydir, zref, head=None):
    b = pb[name]
    y = ydir.normalized()
    z = (zref - y * zref.dot(y))
    if z.length < 1e-5:
        z = Vector((0, 0, 1)) - y * y.z
    z.normalize()
    x = y.cross(z)
    m = Matrix((x, y, z)).transposed().to_4x4()
    m.translation = head if head is not None else b.head
    b.matrix = m
    upd()

FINGERS = [f"{f}_{i}_{s}" for s in ("l", "r") for f in ("index", "middle", "ring", "pinky") for i in ("01", "02", "03")]
THUMBS = [f"thumb_{i}_{s}" for s in ("l", "r") for i in ("01", "02", "03")]
LEN = {n: B[n].length for n in ("upperarm_l", "lowerarm_l", "upperarm_r", "lowerarm_r", "thigh_l", "calf_l", "thigh_r", "calf_r")}
ANKLE_H = B["calf_l"].tail_local.z

def apply_pose(P):
    px = P["pelvis"][0]
    pel = L2B(P["pelvis"])
    f_ps, f_ph = fwd(P["psi"]), fwd(P["phi"])
    set_bone("pelvis", UP * 0.94 - f_ps * 0.35, f_ps, head=pel)
    chest = L2B(P["chest"], px)
    sdir = chest - pb["spine_01"].head
    for i, n in enumerate(("spine_01", "spine_02", "spine_03")):
        k = (i + 1) / 3
        set_bone(n, sdir, fwd(P["psi"] + (P["phi"] - P["psi"]) * k))
    headp = L2B(P["head"], px)
    set_bone("neck_01", headp - pb["neck_01"].head, f_ph)
    look = L2B(P["look"]) - pb["head"].head
    set_bone("head", (headp - pb["neck_01"].head).normalized() * 0.3 + UP * 0.7, look)
    # Bat first, then the hands go to it
    bd = L2Bd(P["batDir"])
    face = L2Bd((0, 0, 1)).cross(bd).normalized()
    if face.length < 1e-3:
        face = L2Bd((1, 0, 0))
    grip = L2B(P["grip"], px)
    zb = -bd; yb = -face; xb = yb.cross(zb)
    m = Matrix((xb, yb, zb)).transposed().to_4x4(); m.translation = grip
    bat.matrix_world = m
    hands = {"l": grip + bd * 0.02, "r": grip + bd * 0.12}
    lf = left(P["phi"])
    poles = {"l": -UP + lf * 0.6 + f_ph * 0.3, "r": -UP - lf * 0.5 + f_ph * 0.3}
    for s in ("l", "r"):
        sh = pb[f"upperarm_{s}"].head.copy()
        wrist_target = hands[s] - face * 0.03 - bd * 0.0
        el, wr = ik(sh, wrist_target, LEN[f"upperarm_{s}"], LEN[f"lowerarm_{s}"], poles[s])
        set_bone(f"upperarm_{s}", el - sh, f_ph)
        set_bone(f"lowerarm_{s}", wr - el, f_ph)
        set_bone(f"hand_{s}", face * 0.8 + bd * 0.2, -bd if s == "l" else bd)
    # Legs
    for s, foot, toe in (("l", P["footL"], P["toeL"]), ("r", P["footR"], P["toeR"])):
        hip = pb[f"thigh_{s}"].head.copy()
        ank = L2B(foot) + Vector((0, 0, ANKLE_H - 0.08 * SC))
        tf = fwd(toe)
        kn, an = ik(hip, ank, LEN[f"thigh_{s}"], LEN[f"calf_{s}"], tf + UP * 0.15)
        set_bone(f"thigh_{s}", kn - hip, -tf)
        set_bone(f"calf_{s}", an - kn, -tf)
        lift = max(0.0, (foot[1] - 0.08)) * 3
        set_bone(f"foot_{s}", tf * 0.9 - UP * (0.45 + lift), -UP * 0.9 - tf * 0.45)

def grip_fingers():
    for n in FINGERS:
        if n in pb:
            pb[n].rotation_quaternion = Quaternion((1, 0, 0), math.radians(75))
    for n in THUMBS:
        if n in pb:
            pb[n].rotation_quaternion = Quaternion((0, 0, 1), math.radians(-30))

KEYED = ["pelvis", "spine_01", "spine_02", "spine_03", "neck_01", "head", "upperarm_l", "lowerarm_l", "hand_l", "upperarm_r", "lowerarm_r", "hand_r", "thigh_l", "calf_l", "foot_l", "thigh_r", "calf_r", "foot_r"]
END = 3.4
n_frames = int(END * FPS) + 1
scene.frame_start, scene.frame_end = 0, n_frames - 1
for f in range(n_frames):
    t = f / FPS
    scene.frame_set(f)
    for b in pb:
        b.rotation_quaternion = (1, 0, 0, 0); b.location = (0, 0, 0)
    upd()
    apply_pose(pose_at(t))
    grip_fingers(); upd()
    for n in KEYED + [x for x in FINGERS + THUMBS if x in pb]:
        pb[n].keyframe_insert("rotation_quaternion", frame=f)
    pb["pelvis"].keyframe_insert("location", frame=f)
    bat.rotation_mode = "QUATERNION"
    bat.keyframe_insert("location", frame=f); bat.keyframe_insert("rotation_quaternion", frame=f)
print("ANIM_DONE", n_frames)

# Contact info for the web: sweet spot at contact (Blender coords)
scene.frame_set(round(TC * FPS)); upd()
sw = sweet.matrix_world.translation
print("SWEET_AT_CONTACT", tuple(round(v, 3) for v in sw), "TC", TC)

bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, "batter.blend"))

# ---------------------------------------------------------------- previews
if "--previews" in ARGS:
    bpy.ops.object.light_add(type="SUN", rotation=(math.radians(55), 0, math.radians(-35)))
    bpy.context.active_object.data.energy = 3.5
    world = bpy.data.worlds.new("w"); scene.world = world; world.use_nodes = True
    world.node_tree.nodes["Background"].inputs[0].default_value = (0.96, 0.95, 0.92, 1)
    world.node_tree.nodes["Background"].inputs[1].default_value = 0.9
    bpy.ops.mesh.primitive_plane_add(size=30); gp = bpy.context.active_object
    gp.data.materials.append(mat("floor", (0.96, 0.95, 0.92), 0.9))
    bpy.ops.object.camera_add(location=(-2.0, -7.5, 1.5))
    cam = bpy.context.active_object; cam.data.lens = 85
    tr = cam.constraints.new("TRACK_TO"); tgt = bpy.data.objects.new("camtgt", None); scene.collection.objects.link(tgt)
    tgt.location = (0.05, -0.8, 1.05); tr.target = tgt; tr.track_axis = "TRACK_NEGATIVE_Z"; tr.up_axis = "UP_Y"
    scene.camera = cam
    scene.render.engine = "BLENDER_EEVEE"
    scene.render.resolution_x, scene.render.resolution_y = 640, 800
    for t in (0.5, 1.25, 1.64, 1.92, 2.03, TC, 2.24, 2.62):
        scene.frame_set(round(t * FPS))
        scene.render.filepath = os.path.join(OUT, f"pv_{t:.2f}.png")
        bpy.ops.render.render(write_still=True)
    print("PREVIEWS_DONE")
