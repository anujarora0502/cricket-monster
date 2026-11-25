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
MOCAP_PATH = ARGS[1]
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

# ---------------------------------------------------------------- animation (real motion capture)
# Joint positions come from MediaPipe pose tracking of a real batter (Pexels clip, see tools/blender/README).
import json
MOCAP = json.load(open(MOCAP_PATH))
FPS_SRC = MOCAP["fps"]
FR = MOCAP["frames"]
IMG_W, IMG_H = MOCAP["w"], MOCAP["h"]
NJ = 33
Wraw = np.array([[p[:3] for p in f["w"]] for f in FR], dtype=np.float64)       # (T,33,3) metres, hip-centred, y down
Nraw = np.array([[p[:3] for p in f["n"]] for f in FR], dtype=np.float64)       # normalised image coords

def gsmooth(a, sigma):
    if sigma <= 0: return a
    r = int(math.ceil(sigma * 3)); k = np.exp(-0.5 * (np.arange(-r, r + 1) / sigma) ** 2); k /= k.sum()
    pad = np.concatenate([np.repeat(a[:1], r, 0), a, np.repeat(a[-1:], r, 0)], 0)
    out = np.zeros_like(a)
    for i, w in enumerate(k): out += w * pad[i:i + len(a)]
    return out

# MediaPipe world -> Blender: x right, y down, z depth(+ away) -> (x, z, -y)
Wb = np.stack([Wraw[..., 0], Wraw[..., 2], -Wraw[..., 1]], -1)
Wb = gsmooth(Wb, 1.1)
# Global translation across the frame (world landmarks are hip-centred): use image-space hip motion
hipN = (Nraw[:, 23, :2] + Nraw[:, 24, :2]) / 2
src_h_m = np.median(np.linalg.norm(Wb[:, 0] - (Wb[:, 27] + Wb[:, 28]) / 2, axis=-1)[:30])
src_h_px = np.median(np.abs(Nraw[:30, 0, 1] - (Nraw[:30, 27, 1] + Nraw[:30, 28, 1]) / 2)) * IMG_H
m_per_px = src_h_m / max(src_h_px, 1)
tx = gsmooth((hipN[:, 0] - hipN[0, 0]) * IMG_W * m_per_px, 2.0)
# Ground: lowest foot point sits on the floor
feet = Wb[:, [27, 28, 29, 30, 31, 32], 2].min(axis=1)
root_z = gsmooth(-feet, 1.5)

# Scale the source body to our model (leg length ratio)
src_leg = np.median(np.linalg.norm(Wb[:, 23] - Wb[:, 25], axis=-1) + np.linalg.norm(Wb[:, 25] - Wb[:, 27], axis=-1))
model_leg = B["thigh_l"].length + B["calf_l"].length
SCALE = model_leg / src_leg
print("MOCAP", len(FR), "fps", FPS_SRC, "src_leg", round(src_leg, 3), "scale", round(SCALE, 3))

def J(t, i):
    p = Wb[t, i]
    return Vector((p[0] * SCALE + tx[t] * SCALE, p[1] * SCALE, (p[2] + root_z[t]) * SCALE))

# Bat axis from the two gloves (top hand = left for a right-hander), smoothed harder
def hand_centre(t, s):
    ids = (15, 17, 19) if s == "l" else (16, 18, 20)
    return sum((Vector(Wb[t, i]) for i in ids), Vector()) / 3
# Bat direction tracked from the footage itself (YOLO segmentation of the bat, see bat_track.py)
batv = np.array(MOCAP["bat"], dtype=np.float64)
batv /= np.linalg.norm(batv, axis=1, keepdims=True)

# Contact: the frame in the downswing where the bat points most steeply down, after the highest backlift
# Contact frame, checked by eye against the source footage (bat vertical at the front pad)
contact_f = int(ARGS[ARGS.index("--contact") + 1]) if "--contact" in ARGS else 107
print("CONTACT", contact_f)

FINGERS = [f"{f}_{i}_{s}" for s in ("l", "r") for f in ("index", "middle", "ring", "pinky") for i in ("01", "02", "03")]
THUMBS = [f"thumb_{i}_{s}" for s in ("l", "r") for i in ("01", "02", "03")]
pb = rig.pose.bones
for b in pb: b.rotation_mode = "QUATERNION"
def upd(): bpy.context.view_layer.update()
def set_bone(name, ydir, zref, head=None):
    b = pb[name]; y = ydir.normalized(); z = zref - y * zref.dot(y)
    if z.length < 1e-5: z = Vector((0, 0, 1)) - y * y.z
    z.normalize(); x = y.cross(z)
    m = Matrix((x, y, z)).transposed().to_4x4(); m.translation = head if head is not None else b.head
    b.matrix = m; upd()

UPV = Vector((0, 0, 1))
def body_frame(t):
    lh, rh, ls, rs = J(t, 23), J(t, 24), J(t, 11), J(t, 12)
    hip_side, sh_side = (lh - rh), (ls - rs)         # points to the person's left
    up = ((ls + rs) / 2 - (lh + rh) / 2).normalized()
    f_hip = hip_side.cross(UPV).normalized()          # forward = left x up
    f_sh = sh_side.cross(up).normalized()
    return lh, rh, ls, rs, up, f_hip, f_sh

def apply_frame(t):
    lh, rh, ls, rs, up, f_hip, f_sh = body_frame(t)
    hip_mid = (lh + rh) / 2
    sh_mid = (ls + rs) / 2
    rest_off = B["pelvis"].head_local - (B["thigh_l"].head_local + B["thigh_r"].head_local) / 2
    set_bone("pelvis", UPV * .94 - f_hip * .35, f_hip, head=hip_mid + rest_off)
    for i, n in enumerate(("spine_01", "spine_02", "spine_03")):
        k = (i + 1) / 3
        fw = (f_hip * (1 - k) + f_sh * k).normalized()
        set_bone(n, sh_mid - pb["spine_01"].head, fw)
    ears = (J(t, 7) + J(t, 8)) / 2; nose = J(t, 0)
    head_c = ears + (ears - sh_mid).normalized() * .02
    set_bone("neck_01", head_c - pb["neck_01"].head, f_sh)
    face = (nose - ears); face.z *= .3
    set_bone("head", (head_c - sh_mid).normalized() * .4 + UPV * .6, face)
    # Arms: both gloves locked on the handle (tracked bat), elbows where the real elbows were
    bd = Vector(batv[t])
    grip_top = (J(t, 15) + J(t, 19) + J(t, 17)) / 3
    face_n = bd.cross(f_sh).normalized()
    if face_n.length < 1e-3: face_n = f_sh
    targets = {"l": grip_top, "r": grip_top + bd * .11}
    for s, (S_, E_) in (("l", (11, 13)), ("r", (12, 14))):
        sh = pb[f"upperarm_{s}"].head.copy()
        l1, l2 = B[f"upperarm_{s}"].length, B[f"lowerarm_{s}"].length
        tgt = targets[s]
        ax = tgt - sh; d = max(1e-4, min(ax.length, l1 + l2 - 1e-3)); ax.normalize()
        x = (l1 * l1 - l2 * l2 + d * d) / (2 * d); h = math.sqrt(max(0.0, l1 * l1 - x * x))
        real_el = J(t, E_) - (J(t, S_) - sh)          # tracked elbow, re-based on our shoulder
        pole = real_el - sh; pole = pole - ax * pole.dot(ax)
        if pole.length < 1e-4: pole = -UPV - ax * (-UPV).dot(ax)
        pole.normalize()
        el = sh + ax * x + pole * h; wr = sh + ax * d
        set_bone(f"upperarm_{s}", el - sh, f_sh)
        set_bone(f"lowerarm_{s}", wr - el, f_sh)
        set_bone(f"hand_{s}", face_n * .8 + bd * .2, -bd if s == "l" else bd)
    for s, (H_, K_, A_, T_, He_) in (("l", (23, 25, 27, 31, 29)), ("r", (24, 26, 28, 32, 30))):
        set_bone(f"thigh_{s}", J(t, K_) - J(t, H_), -f_hip)
        set_bone(f"calf_{s}", J(t, A_) - J(t, K_), -f_hip)
        toe = J(t, T_) - J(t, A_)
        set_bone(f"foot_{s}", toe, -UPV)
    # Bat: the handle runs through both gloves
    zb = -bd; yb = -face_n; xb = yb.cross(zb)
    m = Matrix((xb, yb, zb)).transposed().to_4x4(); m.translation = pb["hand_l"].head - bd * .02
    bat.matrix_world = m
    for n in FINGERS:
        if n in pb: pb[n].rotation_quaternion = Quaternion((1, 0, 0), math.radians(75))
    for n in THUMBS:
        if n in pb: pb[n].rotation_quaternion = Quaternion((0, 0, 1), math.radians(-30))
    upd()

KEYED = ["pelvis", "spine_01", "spine_02", "spine_03", "neck_01", "head", "upperarm_l", "lowerarm_l", "hand_l", "upperarm_r", "lowerarm_r", "hand_r", "thigh_l", "calf_l", "foot_l", "thigh_r", "calf_r", "foot_r"]
# Use the source frames from ~1.6 s before contact to ~1.4 s after
f0 = max(0, contact_f - int(FPS_SRC * 1.6)); f1 = min(len(FR) - 1, contact_f + int(FPS_SRC * 1.4))
scene.render.fps = int(round(FPS_SRC)); scene.render.fps_base = scene.render.fps / FPS_SRC
scene.frame_start, scene.frame_end = 0, f1 - f0
bat.rotation_mode = "QUATERNION"
for f in range(f0, f1 + 1):
    fr = f - f0
    scene.frame_set(fr)
    for b in pb: b.rotation_quaternion = (1, 0, 0, 0); b.location = (0, 0, 0)
    upd(); apply_frame(f)
    for n in KEYED + [x for x in FINGERS + THUMBS if x in pb]:
        pb[n].keyframe_insert("rotation_quaternion", frame=fr)
    pb["pelvis"].keyframe_insert("location", frame=fr)
    bat.keyframe_insert("location", frame=fr); bat.keyframe_insert("rotation_quaternion", frame=fr)
TC = (contact_f - f0) / FPS_SRC
n_frames = f1 - f0 + 1
print("ANIM_DONE", n_frames, "TC", round(TC, 3))
# Which way he strides (toward the bowler), for the web scene
stride = J(contact_f, 27) - J(f0, 27)
print("STRIDE_DIR", tuple(round(v, 3) for v in stride))

# Contact info for the web: sweet spot at contact (Blender coords)
scene.frame_set(round(TC * FPS_SRC)); upd()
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
    bpy.ops.object.camera_add(location=(0.3, -6.2, 1.3))
    cam = bpy.context.active_object; cam.data.lens = 85
    tr = cam.constraints.new("TRACK_TO"); tgt = bpy.data.objects.new("camtgt", None); scene.collection.objects.link(tgt)
    tgt.location = (0.15, 0, 1.0); tr.target = tgt; tr.track_axis = "TRACK_NEGATIVE_Z"; tr.up_axis = "UP_Y"
    scene.camera = cam
    scene.render.engine = "BLENDER_EEVEE"
    scene.render.resolution_x, scene.render.resolution_y = 640, 800
    for t in (TC - 1.2, TC - .6, TC - .3, TC - .12, TC, TC + .15, TC + .4, TC + 1.0):
        scene.frame_set(round(t * FPS_SRC))
        scene.render.filepath = os.path.join(OUT, f"pv_{t:.2f}.png")
        bpy.ops.render.render(write_still=True)
    print("PREVIEWS_DONE")
