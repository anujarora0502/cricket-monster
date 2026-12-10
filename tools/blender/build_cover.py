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
macro.update(gender=1.0, age=0.45, muscle=0.92, weight=0.6, height=0.58, proportions=0.8)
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
M_GRILLE = mat("grille", (0.07, 0.08, 0.1), 0.35, 0.7)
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
def gpt(ang, dz, r=0.142):                 # point on the grille's curved surface (angle 0 = straight ahead)
    return hc + Vector((math.sin(ang) * r, -math.cos(ang) * r * 1.02, dz))
def bar(p0, p1, name):
    g = cyl(name, 0.0032, (p1 - p0).length + 0.004, M_GRILLE, 8); align(g, p0, p1, FWD); return g
ANGS = [math.radians(a) for a in range(-78, 79, 13)]
for i, dz in enumerate((0.012, -0.018, -0.046, -0.072, -0.096, -0.118)):
    for j in range(len(ANGS) - 1):
        parts.append(bar(gpt(ANGS[j], dz, 0.142 - i * .002), gpt(ANGS[j + 1], dz, 0.142 - i * .002), f"grille_h{i}_{j}"))
for k, a_ in enumerate((-0.42, 0.0, 0.42)):
    parts.append(bar(gpt(a_, 0.02), gpt(a_, -0.124), f"grille_v{k}"))
# shadowed visor zone behind the grille (real helmets read dark through the bars)
M_SHADE = mat("visor_shade", (0.015, 0.02, 0.03), 0.9)
bmv = bmesh.new()
for i in range(len(ANGS)):
    for dz in (0.03, -0.13):
        bmv.verts.new(gpt(ANGS[i], dz, 0.132))
bmv.verts.ensure_lookup_table()
for i in range(len(ANGS) - 1):
    a0, b0, a1, b1 = bmv.verts[2 * i], bmv.verts[2 * i + 1], bmv.verts[2 * i + 2], bmv.verts[2 * i + 3]
    bmv.faces.new((a0, a1, b1, b0))
shade = obj_from_bm("visor_shade", bmv, M_SHADE); parts.append(shade)
for dx in (-0.115, 0.115):
    e = box("earflap", (0.035, 0.09, 0.1), M_HELMET, bevel=0.01); e.location = hc + Vector((dx, -0.03, -0.045)); parts.append(e)
guard = box("neckguard", (0.17, 0.05, 0.05), M_HELMET, bevel=0.01); guard.location = hc + Vector((0, 0.12, -0.05)); parts.append(guard)
for p in parts:
    parent_to_bone(p, "head")

# Glove cuffs ride on the wrists; the gloves themselves are built around the bat handle (below)
for side in ("l", "r"):
    hb = B[f"hand_{side}"]
    d = (hb.tail_local - hb.head_local).normalized()
    cuff = box(f"cuff_{side}", (0.08, 0.095, 0.06), M_GLOVE2, bevel=0.02)
    align(cuff, hb.head_local - d * 0.05, hb.head_local + d * 0.01, FWD)
    parent_to_bone(cuff, f"lowerarm_{side}")

# Bat: origin at the top-hand grip, local -Z down the bat, -Y is the hitting face
bat = bpy.data.objects.new("Bat", None); scene.collection.objects.link(bat)
handle = cyl("bat_handle", 0.017, 0.32, M_GRIP, 12); handle.parent = bat; handle.location = (0, 0, -0.1)
blade = box("bat_blade", (0.108, 0.045, 0.56), M_WILLOW, bevel=0.012); blade.parent = bat; blade.location = (0, 0, -0.54)
spine_ = box("bat_spine", (0.04, 0.03, 0.42), M_WILLOW, bevel=0.012); spine_.parent = bat; spine_.location = (0, 0.03, -0.52)
sticker = box("bat_sticker", (0.11, 0.047, 0.07), M_STICKER); sticker.parent = bat; sticker.location = (0, 0, -0.3)
# Gloves wrapped around the handle: top hand and bottom hand, padded, with a trim band
for k, z in (("top", -0.035), ("bottom", -0.145)):
    g = box(f"glove_{k}", (0.088, 0.1, 0.098), M_GLOVE, bevel=0.032); g.parent = bat; g.location = (0, 0.008, z)
    knuck = box(f"glove_{k}_knuckle", (0.07, 0.03, 0.08), M_GLOVE, bevel=0.012); knuck.parent = bat; knuck.location = (0, -0.05, z)
    band = box(f"glove_{k}_band", (0.09, 0.102, 0.014), M_GLOVE2, bevel=0.004); band.parent = bat; band.location = (0, 0.008, z + 0.043)
sweet = bpy.data.objects.new("SweetSpot", None); scene.collection.objects.link(sweet); sweet.parent = bat; sweet.location = (0, -0.04, -0.62)
# ---------------------------------------------------------------- coloured kit
# Royal-blue jersey with ball-red shoulders and upper sleeves, navy trousers. Folds come from the
# garment's own texture; colours are baked into new textures so they export.
SH_Z = (B["upperarm_l"].head_local.z + B["upperarm_r"].head_local.z) / 2
WRIST_X = abs(B["hand_l"].head_local.x)
NECK_Z0 = B["neck_01"].head_local.z
HIP_Z = B["thigh_l"].head_local.z
def tinted(src, rgb, tag):
    w, h = src.size
    px = np.array(src.pixels[:], dtype=np.float32).reshape(-1, 4)
    lum = px[:, 0] * .3 + px[:, 1] * .59 + px[:, 2] * .11
    v = np.full_like(lum, 0.93)   # solid colour; folds come from the normal map (also hides the base tee's print)
    out = np.ones_like(px)
    for c in range(3): out[:, c] = np.clip(v * rgb[c], 0, 1)
    img = bpy.data.images.new(f"kit_{tag}", w, h)
    img.pixels = out.ravel().tolist(); img.file_format = "PNG"
    img.filepath_raw = os.path.join(OUT, f"kit_{tag}.png"); img.save()
    return img

def colour_kit(obj):
    base = obj.material_slots[0].material
    tex = next(n for n in base.node_tree.nodes if n.type == "TEX_IMAGE" and n.image and "diffuse" in n.image.name.lower())
    src = tex.image
    mats = {}
    for tag, rgb in (("jersey", (0.13, 0.33, 0.78)), ("accent", (0.86, 0.22, 0.2)), ("trousers", (0.11, 0.15, 0.3))):
        m = base.copy(); m.name = f"kit_{tag}"
        t = next(n for n in m.node_tree.nodes if n.type == "TEX_IMAGE" and n.image and "diffuse" in n.image.name.lower())
        t.image = tinted(src, rgb, tag)
        bs = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
        m.node_tree.links.new(t.outputs["Color"], bs.inputs["Base Color"]); bs.inputs["Roughness"].default_value = .72
        mats[tag] = m
    obj.data.materials.clear()
    for tag in ("jersey", "accent", "trousers"): obj.data.materials.append(mats[tag])
    for p in obj.data.polygons:
        c = p.center
        if c.z < HIP_Z + 0.07: p.material_index = 2
        else: p.material_index = 0

for o in bpy.data.objects:
    if "casualsuit" in o.name.lower():
        colour_kit(o); SUIT = o

# ---------------------------------------------------------------- jersey design painted into the shirt's UV texture
# Every texel is coloured from where it sits on the rest-pose body, so the graphics follow the garment.
ROYAL, DEEP, NAVY, SAFFRON, WHITE = np.array((.07, .27, .78)), np.array((.03, .13, .45)), np.array((.02, .05, .18)), np.array((1.0, .5, .06)), np.array((.95, .95, .95))

def jersey_colour(P):
    x, y, z = P[:, 0], P[:, 1], P[:, 2]
    ax = np.abs(x)
    t = np.clip((SH_Z - z) / max(SH_Z - HIP_Z, .1), 0, 1)
    col = ROYAL[None] * (1 - t[:, None] * .55) + DEEP[None] * (t[:, None] * .55)
    sleeve = ax > 0.2
    torso = ~sleeve
    # navy side panels with saffron piping (they face the camera in the side-on view)
    side = torso & (ax > 0.125)
    col[side] = NAVY * .9 + DEEP * .1
    pip = torso & (ax > 0.118) & (ax <= 0.125)
    col[pip] = SAFFRON
    # diagonal saffron sash across the chest, edged in white
    d = z - SH_Z + 0.42 * x
    sash = torso & ~side & (d > -.19) & (d < -.145)
    edge = torso & ~side & (((d > -.2) & (d <= -.19)) | ((d >= -.145) & (d < -.135)))
    col[edge] = WHITE
    col[sash] = SAFFRON
    # sleeves: two saffron stripes on the upper arm, navy cuff with a saffron line
    u = ax - 0.2
    col[sleeve & (((u > .05) & (u < .072)) | ((u > .086) & (u < .097)))] = SAFFRON
    cuff = sleeve & (ax > WRIST_X - 0.075)
    col[cuff] = NAVY
    col[sleeve & (ax > WRIST_X - 0.085) & (ax <= WRIST_X - 0.075)] = SAFFRON
    # navy collar with a saffron edge
    col[torso & (z > NECK_Z0 - 0.055)] = NAVY
    col[torso & (z > NECK_Z0 - 0.068) & (z <= NECK_Z0 - 0.055)] = SAFFRON
    return col

def paint_jersey(obj, size=1024):
    me = obj.data
    uv = me.uv_layers.active.data
    img = np.zeros((size, size, 3), np.float32); img[:] = ROYAL
    co = np.array([v.co[:] for v in me.vertices])
    for poly in me.polygons:
        li = list(poly.loop_indices)
        for k in range(1, len(li) - 1):
            tri = (li[0], li[k], li[k + 1])
            uvs = np.array([uv[l].uv[:] for l in tri]) * (size - 1)
            pos = co[[me.loops[l].vertex_index for l in tri]]
            x0, y0 = np.floor(uvs.min(0)).astype(int); x1, y1 = np.ceil(uvs.max(0)).astype(int)
            x0, y0 = max(x0 - 1, 0), max(y0 - 1, 0); x1, y1 = min(x1 + 1, size - 1), min(y1 + 1, size - 1)
            gx, gy = np.meshgrid(np.arange(x0, x1 + 1), np.arange(y0, y1 + 1))
            px = np.stack([gx.ravel() + .5, gy.ravel() + .5], 1)
            a, b, c = uvs
            m = np.array([[b[0] - a[0], c[0] - a[0]], [b[1] - a[1], c[1] - a[1]]])
            if abs(np.linalg.det(m)) < 1e-9: continue
            l12 = np.linalg.solve(m, (px - a).T).T
            w = np.column_stack([1 - l12.sum(1), l12])
            ins = (w >= -.08).all(1)          # small dilation to avoid seams
            if not ins.any(): continue
            P = w[ins] @ pos
            img[gy.ravel()[ins], gx.ravel()[ins]] = jersey_colour(P)
    rgba = np.concatenate([img, np.ones((size, size, 1), np.float32)], 2)
    im = bpy.data.images.new("kit_jersey_design", size, size)
    im.pixels = rgba.ravel().tolist(); im.file_format = "PNG"
    im.filepath_raw = os.path.join(OUT, "kit_jersey_design.png"); im.save()
    m = bpy.data.materials["kit_jersey"]
    t = next(n for n in m.node_tree.nodes if n.type == "TEX_IMAGE" and n.image and n.image.name.startswith("kit_jersey"))
    t.image = im
    bs = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED"); bs.inputs["Roughness"].default_value = .55

paint_jersey(SUIT)
print("JERSEY_PAINTED")

# Paint the body under the shirt so no skin shows through the neckline when he bends; red collar band
NECK_Z = B["neck_01"].head_local.z
body = bpy.data.objects["Human"]
mj, ma = mat("kit_under", (0.02, 0.05, 0.18), .7), bpy.data.materials["kit_accent"]
body.data.materials.append(mj); body.data.materials.append(ma)
ij, ia = len(body.data.materials) - 2, len(body.data.materials) - 1
for p in body.data.polygons:
    c = p.center
    if abs(c.x) > WRIST_X - 0.04 or c.z < HIP_Z - 0.06: continue
    if c.z <= NECK_Z + 0.03: p.material_index = ij
# Chest crest: the red ball
sv = np.array([list(v.co) for v in SUIT.data.vertices])
cx, cz = 0.085, SH_Z - 0.13
near = sv[(np.abs(sv[:, 0] - cx) < .03) & (np.abs(sv[:, 2] - cz) < .03)]
cy = near[:, 1].min() - 0.004 if len(near) else -0.14
M_CREST = mat("crest", (0.85, 0.2, 0.18), 0.4)
M_SEAM = mat("crest_seam", (0.97, 0.93, 0.85), 0.5)
crest = cyl("crest", 0.03, 0.004, M_CREST, 24)
crest.matrix_world = Matrix.Translation(Vector((cx, cy, cz))) @ Matrix.Rotation(math.pi / 2, 4, "X")
bpy.ops.mesh.primitive_torus_add(major_radius=0.031, minor_radius=0.0025, location=(cx, cy - 0.001, cz), rotation=(math.pi / 2, 0, 0))
ring = bpy.context.active_object; ring.name = "crest_ring"; ring.data.materials.append(M_SEAM)
for o in (crest, ring): parent_to_bone(o, "spine_03")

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
# ---------------------------------------------------------------- cover drive
# Stance, trigger and backlift are the real captured motion. From the top of the backlift the cover
# drive is authored from reference: stride to the pitch of the ball, bat lagging behind the hands,
# contact under the head beside the front pad, extension toward cover, held high finish.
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
def nz(v): return v.normalized() if v.length > 1e-9 else v

def mocap_P(t):
    P = dict(lh=J(t, 23), rh=J(t, 24), ls=J(t, 11), rs=J(t, 12), lk=J(t, 25), rk=J(t, 26), la=J(t, 27), ra=J(t, 28),
             lt=J(t, 31), rt=J(t, 32), le=J(t, 13), re=J(t, 14))
    ears = (J(t, 7) + J(t, 8)) / 2; shm = (P["ls"] + P["rs"]) / 2
    P["head"] = ears + (ears - shm).normalized() * .02
    P["look"] = J(t, 0) + (J(t, 0) - ears).normalized() * 3
    P["grip"] = (J(t, 15) + J(t, 19) + J(t, 17)) / 3
    P["bd"] = Vector(batv[t]).normalized()
    return P

# Model dimensions
TH_L, CA_L = B["thigh_l"].length, B["calf_l"].length
HW = (B["thigh_l"].head_local - B["thigh_r"].head_local).length / 2
SW = (B["upperarm_l"].head_local - B["upperarm_r"].head_local).length / 2
REST_HIP = (B["thigh_l"].head_local + B["thigh_r"].head_local) / 2
REST_SH = (B["upperarm_l"].head_local + B["upperarm_r"].head_local) / 2
SPINE_L = (REST_SH - REST_HIP).length
HEAD_L = (B["head"].head_local - REST_SH).length + 0.07
AH = B["calf_l"].tail_local.z

K0 = int(ARGS[ARGS.index("--k0") + 1]) if "--k0" in ARGS else 97
F_START = K0 - int(round(1.3 * FPS_SRC))
P0 = mocap_P(K0)
side = sum(((J(t, 23) - J(t, 24)) for t in range(F_START, F_START + 12)), Vector()); side.z = 0
BW = side.normalized()                       # toward the bowler (his front side)
FW = BW.cross(UPV).normalized()              # the way his chest faces (off side, toward the camera)
S = nz(BW * .92 + FW * .3)                   # stride: to the pitch of the ball, slightly across
C = nz(BW * .55 + FW * .83)                  # cover
LO = nz(BW * .62 - FW * .78)                 # the six: lofted over mid-wicket / long-on (leg side)
hip0 = (P0["lh"] + P0["rh"]) / 2
O = Vector((hip0.x, hip0.y, 0))
print("FRAME_AXES bowler", tuple(round(v, 3) for v in BW), "facing", tuple(round(v, 3) for v in FW), "O", tuple(round(v, 3) for v in O))
# Classic side-on stance: feet either side of the hips, parallel to the crease
la0 = O + BW * .24; ra0 = O - BW * .27
la0.z = ra0.z = AH
FA = la0 + S * .8; FA.z = AH                # where the front foot lands
CONTACT_PT = FA + FW * .26 + BW * .12 + UPV * (0.2 - AH)

def facing(w):                               # 0 = side-on (chest to off side), 1 = chest to the bowler
    return nz(FW * math.cos(w * math.pi / 2) + BW * math.sin(w * math.pi / 2))
def left_of(f): return UPV.cross(f).normalized()

def ik_knee(hip, ank, pole):
    ax = ank - hip; d = max(1e-4, min(ax.length, TH_L + CA_L - 1e-3)); ax.normalize()
    x = (TH_L ** 2 - CA_L ** 2 + d * d) / (2 * d); h = math.sqrt(max(0.0, TH_L ** 2 - x * x))
    p = pole - ax * pole.dot(ax); p = p.normalized() if p.length > 1e-6 else Vector((0, 0, 1))
    return hip + ax * x + p * h

def auth_P(hip_off, hip_h, hip_face, lean, sh_face, head_lean, look, la, ra, ltoe, rtoe, kpl, kpr, grip, bd, pl, pr):
    hip = O + hip_off; hip.z = REST_HIP.z * hip_h
    lh_dir = left_of(facing(hip_face))
    lh, rh = hip + lh_dir * HW, hip - lh_dir * HW
    shm = hip + nz(lean) * SPINE_L
    sl = left_of(facing(sh_face))
    ls, rs = shm + sl * SW, shm - sl * SW
    head = shm + nz(head_lean) * HEAD_L
    P = dict(lh=lh, rh=rh, ls=ls, rs=rs, la=la.copy(), ra=ra.copy(), head=head, look=look.copy(), grip=grip(shm, hip) if callable(grip) else grip.copy(), bd=nz(bd))
    for s, ank, toe, kp in (("l", P["la"], ltoe, kpl), ("r", P["ra"], rtoe, kpr)):
        hp = P[f"{s}h"]
        P[f"{s}k"] = ik_knee(hp, ank, kp)
        P[f"{s}t"] = ank + nz(toe) * .14 + UPV * (-(ank.z - AH) - .05)
    P["le"], P["re"] = ls + nz(pl) * .25, rs + nz(pr) * .25
    return P

ball_far = CONTACT_PT + BW * 3.0 + UPV * 0.1
KEYS = []
OFF = 0.0
def key(t, P, ease="io"): KEYS.append((t + OFF, P, ease))
BOWLER_EYE = CONTACT_PT + BW * 18 + UPV * 1.5
Z3 = Vector((0, 0, 0))
def stance(ra, la, grip_dz, bd, hip_h=.87, back_lift=False):
    if back_lift:
        g = lambda shm, hip: shm - BW * .13 + FW * .15 + UPV * .1
        pl, pr = -UPV * .5 + BW * .4 + FW * .4, -UPV * .7 - BW * .4 + FW * .2
    else:
        g = lambda shm, hip: hip + FW * .32 + BW * .02 + UPV * grip_dz
        pl, pr = BW * .5 - UPV * .5 + FW * .25, -UPV + FW * .35
    return auth_P(Z3 - FW * .04, hip_h, 0.0, UPV + FW * .24, .07, UPV + FW * .1, BOWLER_EYE,
                  la, ra, FW + BW * .05, FW - BW * .1, FW + UPV * .25, FW + UPV * .25, g, bd, pl, pr)
BAT_DOWN = -UPV * .88 - BW * .45 + FW * .14
BAT_TAP = -UPV * .8 - BW * .58 + FW * .14
BAT_UP = UPV * .55 - BW * .75 + FW * .18
RA_T = ra0 - BW * .05 + FW * .06            # trigger: back foot back and across
key(0.0, stance(ra0, la0, -.12, BAT_DOWN))
key(0.32, stance(ra0, la0, -.1, BAT_TAP))
key(0.48, stance(ra0, la0, -.12, BAT_DOWN))
key(0.66, stance(ra0, la0, -.1, BAT_TAP))
key(0.82, stance(ra0, la0, -.12, BAT_DOWN))
key(1.02, stance(RA_T, la0 + FW * .03, -.08, BAT_TAP, .86))
key(1.3, stance(RA_T, la0 + FW * .03, 0, BAT_UP, .86, back_lift=True))
ra0 = RA_T
OFF = 1.3
SHOT = ARGS[ARGS.index("--shot") + 1] if "--shot" in ARGS else "pull"
TCA = 0.42
FINAL_LOOK = CONTACT_PT + BW * 6 + UPV * 1.5
LOFT = {"leg_six": .55, "lofted_straight": .55, "pull": .2, "sweep": .12}.get(SHOT, .04)
if SHOT == "leg_six":
    key(0.14, auth_P(S * .14, .92, .1, UPV + S * .12, .05, UPV + S * .3, ball_far,
                     la0 + S * .3 + UPV * .1, ra0, nz(S * .8 + FW * .4), FW * .7 + BW * .3, S + UPV * .2, FW - UPV * .2,
                     lambda shm, hip: shm - BW * .1 + FW * .15 + UPV * .12 + S * .05, BAT_UP, -UPV * .5 + BW * .4 + FW * .4, -UPV * .7 - BW * .4 + FW * .2))
    key(0.27, auth_P(S * .42, .9, .15, UPV + S * .4, .08, UPV + S * .45, ball_far,
                     FA, ra0, nz(BW * .55 + FW * .7), FW * .8 + BW * .3, nz(BW * .55 + FW * .7) + UPV * .1, FW - UPV * .2,
                     lambda shm, hip: shm - BW * .1 + FW * .1 + UPV * .02, UPV * .55 - BW * .8 + FW * .1,
                     -UPV * .6 + BW * .5 + FW * .3, -UPV * .8 - BW * .3 + FW * .2))
    key(0.36, auth_P(S * .5, .875, .22, UPV + S * .5, .14, UPV + S * .5, CONTACT_PT + BW * .8,
                     FA, ra0, nz(BW * .55 + FW * .7), FW * .8 + BW * .3, nz(BW * .55 + FW * .7) + UPV * .1, FW - UPV * .2,
                     lambda shm, hip: hip + S * .12 + FW * .28 + UPV * .12, -BW * .75 - UPV * .6 + FW * .1,
                     BW * .6 + UPV * .2 + FW * .3, -UPV + FW * .2))
    TCA = 0.42
    key(TCA, auth_P(S * .55, .85, .3, UPV + S * .6 + FW * .05, .2, UPV + S * .55, CONTACT_PT,
                    FA, ra0 + UPV * .03, nz(BW * .55 + FW * .7), FW * .8 + BW * .3, nz(BW * .55 + FW * .7) + UPV * .1, FW - UPV * .2,
                    FA + BW * .1 + FW * .24 + UPV * (.74 - AH), -BW * .1 + FW * .02 - UPV,
                    BW * .4 + FW * .5 + UPV * .5, -UPV * .9 + FW * .3), "lin")
    # After contact: the bat goes through along the line of the loft, then a full, high follow-through
    FRONT_TOE = nz(BW * .7 + FW * .55)
    SKY = CONTACT_PT + LO * 30 + UPV * 18
    # Through the ball: front leg braced, head still, arms fully extended out in front toward the target
    key(0.5, auth_P(S * .6, .82, .42, UPV + S * .45, .45, UPV * .85 + S * .4, CONTACT_PT + LO * 3 + UPV * 1.5,
                    FA, ra0 + S * .08 + UPV * .05, FRONT_TOE, nz(S + UPV * .2), FRONT_TOE + UPV * .1, -UPV + S * .3,
                    lambda shm, hip: shm + LO * .5 + FW * .12 + UPV * .05, nz(LO * .75 + UPV * .65),
                    LO * .6 + UPV * .1 - FW * .2, -UPV * .6 + FW * .5), "out")
    # Wrists roll, hands rise in front of the face on their way over the front shoulder
    key(0.64, auth_P(S * .58, .86, .65, UPV + S * .3, .75, UPV + S * .2, SKY,
                     FA, ra0 + S * .12, FRONT_TOE, nz(S * .7 + FW * .3), FRONT_TOE + UPV * .1, -UPV + LO * .4,
                     lambda shm, hip: shm + UPV * .32 + facing(.75) * .38 + left_of(facing(.75)) * .05, nz(UPV * .85 - LO * .2 - FW * .3),
                     UPV * .4 + left_of(facing(.75)) * .6 + facing(.75) * .5, facing(.75) * .9 - UPV * .2))

    # Final pose from the reference photo: square-on, chest open, standing tall on soft knees, both feet down;
    # hands finish high on his left side above the helmet, right arm across the face; bat wrapped behind the
    # head pointing to his right; head turned to his left following the ball.
    FIN_F = facing(.95)
    FIN_L = left_of(FIN_F)
    CAMD = nz(BW * .9 + FW * .35)
    FINAL_LOOK = CONTACT_PT + UPV * 1.2 - FIN_L * 4 + CAMD * 7
    def six(hip_h, grip_up, wrap):
        return auth_P(S * .55, hip_h, .8, UPV + FIN_F * .05, .95, UPV - FIN_L * .04, FINAL_LOOK,
                      FA, ra0 + S * .14, FRONT_TOE, nz(FIN_F + S * .3), FRONT_TOE + UPV * .1, FIN_F + UPV * .2,
                      lambda shm, hip: shm + UPV * grip_up + FIN_L * .42 + FIN_F * .14,
                      nz(-FIN_L * .8 + UPV * .12 - FIN_F * wrap),
                      UPV * .3 + FIN_L * .7 + FIN_F * .45, FIN_F * .95 + UPV * .05 - FIN_L * .1)
    key(0.82, six(.88, .46, .5), "out")
    key(1.2, six(.9, .43, .7))
    key(2.8, six(.9, .435, .72))


else:
    exec(open(os.path.join(os.path.dirname(os.path.abspath(sys.argv[sys.argv.index("--python") + 1])), "hero_shots.py")).read(), globals())
    FINAL_LOOK = CONTACT_PT + LO * 10 + UPV * 2
print("SHOT", SHOT, "LAUNCH_DIR_THREE", round(LO.x, 3), 0, round(-LO.y, 3))

EASE = {"io": lambda t: t * t * (3 - 2 * t), "in": lambda t: t * t, "out": lambda t: 1 - (1 - t) ** 2, "lin": lambda t: t}
def lerp_P(a, b, k):
    out = {}
    for n in a:
        out[n] = a[n].lerp(b[n], k)
    qa = Vector((0, 0, 1)).rotation_difference(nz(a["bd"])); qb = Vector((0, 0, 1)).rotation_difference(nz(b["bd"]))
    out["bd"] = (qa.slerp(qb, k) @ Vector((0, 0, 1))).normalized()
    return out
def auth_at(tau):
    for i in range(1, len(KEYS)):
        t1, p1, e = KEYS[i]; t0, p0, _ = KEYS[i - 1]
        if tau <= t1:
            P = lerp_P(p0, p1, EASE[e]((tau - t0) / (t1 - t0)))
            break
    else:
        P = dict(KEYS[-1][1])
    # Keep the legs the right length: knees re-solved, poles from the interpolated knees
    for s in ("l", "r"):
        hp, ank, kn = P[f"{s}h"], P[f"{s}a"], P[f"{s}k"]
        P[f"{s}k"] = ik_knee(hp, ank, kn - (hp + ank) / 2)
    return P

PREV_FACE = None
CUR_T = 0.0
TC = TCA + 1.3
def apply_P(P, _depth=0):
    lh, rh, ls, rs = P["lh"], P["rh"], P["ls"], P["rs"]
    up = ((ls + rs) / 2 - (lh + rh) / 2).normalized()
    f_hip = (lh - rh).cross(UPV).normalized()
    f_sh = (ls - rs).cross(up).normalized()
    hip_mid, sh_mid = (lh + rh) / 2, (ls + rs) / 2
    rest_off = B["pelvis"].head_local - REST_HIP
    set_bone("pelvis", UPV * .94 - f_hip * .35, f_hip, head=hip_mid + rest_off)
    for i, n in enumerate(("spine_01", "spine_02", "spine_03")):
        k = (i + 1) / 3
        set_bone(n, sh_mid - pb["spine_01"].head, (f_hip * (1 - k) + f_sh * k).normalized())
    face = P["look"] - P["head"]
    fh = Vector((f_sh.x, f_sh.y, 0)).normalized()
    for _ in range(12):                      # a human neck turns ~75 degrees, not more
        flat = Vector((face.x, face.y, 0))
        if flat.length < 1e-6 or flat.normalized().dot(fh) >= math.cos(math.radians(75)): break
        face = face.lerp(fh * face.length, .15)
    # the neck takes half the turn, the head the rest (no twisting of the face)
    fflat = Vector((face.x, face.y, 0)).normalized() if Vector((face.x, face.y, 0)).length > 1e-6 else fh
    set_bone("neck_01", P["head"] - pb["neck_01"].head, (fh + fflat).normalized() if (fh + fflat).length > 1e-3 else fh)
    set_bone("head", (P["head"] - sh_mid).normalized() * .45 + UPV * .55, face)
    bd = P["bd"]
    def bat_face(v):                           # face to the bowler until contact, then toward where the ball goes
        w = min(1.0, max(0.0, (CUR_T - (TC - .12)) / .22)); w = w * w * (3 - 2 * w)
        tgt = (BW * (1 - w) + LO * w)
        tgt = tgt.normalized() if tgt.length > 1e-3 else LO
        f = tgt - v * tgt.dot(v)
        return f.normalized() if f.length > 1e-3 else FW.copy()
    face_n = bat_face(bd)
    def seg_dist(p, a, b):
        ab = b - a; t = max(0.0, min(1.0, (p - a).dot(ab) / max(ab.length_squared, 1e-9))); return (p - (a + ab * t)).length
    grip = P["grip"].copy()
    for _ in range(6):                        # keep the blade clear of both pads and thighs
        need = 0.0
        for l in (0.18, 0.35, 0.5, 0.65, 0.8, 0.92):
            q = grip + bd * l
            for leg in ("l", "r"):
                for a_, b_, rad in ((P[f"{leg}k"] + UPV * .08, P[f"{leg}a"], .155), (P[f"{leg}h"], P[f"{leg}k"], .13)):
                    need = max(need, rad - seg_dist(q, a_, b_))
        if need <= 0: break
        grip += FW * (need + .01)
    P["grip"] = grip
    targets = {"l": P["grip"], "r": P["grip"] + bd * .11}
    for s, el_pt in (("l", P["le"]), ("r", P["re"])):
        sh = pb[f"upperarm_{s}"].head.copy()
        l1, l2 = B[f"upperarm_{s}"].length, B[f"lowerarm_{s}"].length
        tgt = targets[s]
        ax = tgt - sh; d = max(1e-4, min(ax.length, l1 + l2 - 1e-3)); ax.normalize()
        x = (l1 * l1 - l2 * l2 + d * d) / (2 * d); h = math.sqrt(max(0.0, l1 * l1 - x * x))
        pole = el_pt - (P["ls"] if s == "l" else P["rs"]); pole = pole - ax * pole.dot(ax)
        if pole.length < 1e-4: pole = -UPV - ax * (-UPV).dot(ax)
        pole.normalize()
        el = sh + ax * x + pole * h; wr = sh + ax * d
        set_bone(f"upperarm_{s}", el - sh, f_sh)
        set_bone(f"lowerarm_{s}", wr - el, f_sh)
        fore = (wr - el).normalized()
        set_bone(f"hand_{s}", (fore * .8 + face_n * .2).normalized(), -bd if s == "l" else bd)
    for s in ("l", "r"):
        set_bone(f"thigh_{s}", P[f"{s}k"] - P[f"{s}h"], -f_hip)
        set_bone(f"calf_{s}", P[f"{s}a"] - P[f"{s}k"], -f_hip)
        set_bone(f"foot_{s}", P[f"{s}t"] - P[f"{s}a"], -UPV)
    wl, wr_ = pb["hand_l"].head.copy(), pb["hand_r"].head.copy()
    hd = wr_ - wl
    if hd.length > .04: bd = (bd + hd.normalized() * .33 * max(0.0, hd.normalized().dot(bd))).normalized()
    face_n = bat_face(bd)
    global PREV_FACE
    if PREV_FACE is not None and face_n.dot(PREV_FACE) < 0: face_n = -face_n   # never flip the bat face between frames
    PREV_FACE = face_n.copy()
    zb = -bd; yb = -face_n; xb = yb.cross(zb)
    m = Matrix((xb, yb, zb)).transposed().to_4x4(); m.translation = (wl + wr_) / 2 - bd * .08
    bat.matrix_world = m
    upd()
    need = 0.0
    for L in (0.3, 0.42, 0.54, 0.66, 0.78, 0.86):
        q = m.translation + bd * L
        for pn in ("pad_l", "pad_r"):
            po = bpy.data.objects[pn]; dims = po.dimensions
            loc = po.matrix_world.inverted() @ q
            hx, hy, hz = dims.x / 2 + .055, dims.y / 2 + .055, dims.z / 2 + .02
            if abs(loc.x) < hx and abs(loc.y) < hy and abs(loc.z) < hz:
                need = max(need, min(hx - abs(loc.x), hy - abs(loc.y)) + .015)
    if need > 0 and _depth < 6:
        P["grip"] = P["grip"] + FW * need
        return apply_P(P, _depth + 1)
    hc_ = pb["head"].head + (pb["head"].tail - pb["head"].head) * .45
    def sd(p, a, b):
        ab = b - a; t = max(0.0, min(1.0, (p - a).dot(ab) / max(ab.length_squared, 1e-9))); return (p - (a + ab * t)).length
    pen = 0.0
    for s_ in ("l", "r"):
        for bn in (f"upperarm_{s_}", f"lowerarm_{s_}", f"hand_{s_}"):
            pen = max(pen, .2 - sd(hc_, pb[bn].head, pb[bn].tail))
    for L in (.08, .2, .35, .5, .65, .8):
        q = bat.matrix_world.translation + (-bat.matrix_world.col[2].xyz.normalized()) * L
        pen = max(pen, .19 - (q - hc_).length)
    if pen > 0 and _depth < 10:
        out = f_sh.copy(); out.z = 0; out.normalize()
        if P["grip"].z > hc_.z: out = (out * .5 + UPV * .5).normalized()
        P["grip"] = P["grip"] + out * (pen + .02)
        return apply_P(P, _depth + 1)
    for s_ in ("l", "r"): pb[f"hand_{s_}"].scale = (.4, .4, .4)     # bare hands sit hidden inside the gloves
    for n in FINGERS:
        if n in pb: pb[n].rotation_quaternion = Quaternion((1, 0, 0), math.radians(80)); pb[n].scale = (.3, .3, .3)
    for n in THUMBS:
        if n in pb: pb[n].rotation_quaternion = Quaternion((0, 0, 1), math.radians(-35)); pb[n].scale = (.3, .3, .3)
    upd()

KEYED = ["pelvis", "spine_01", "spine_02", "spine_03", "neck_01", "head", "upperarm_l", "lowerarm_l", "hand_l", "upperarm_r", "lowerarm_r", "hand_r", "thigh_l", "calf_l", "foot_l", "thigh_r", "calf_r", "foot_r"]
FPS_OUT = 30
scene.render.fps, scene.render.fps_base = FPS_OUT, 1
n_cap = 0                                    # every frame is keyed now (stance included)
n_auth = int(round(KEYS[-1][0] * FPS_OUT))
scene.frame_start, scene.frame_end = 0, n_cap + n_auth
bat.rotation_mode = "QUATERNION"
def key_all(fr):
    for n in KEYED + [x for x in FINGERS + THUMBS if x in pb]:
        pb[n].keyframe_insert("rotation_quaternion", frame=fr)
    pb["pelvis"].keyframe_insert("location", frame=fr)
    for n in FINGERS + THUMBS + ["hand_l", "hand_r"]:
        if n in pb: pb[n].keyframe_insert("scale", frame=fr)
    bat.keyframe_insert("location", frame=fr); bat.keyframe_insert("rotation_quaternion", frame=fr)
TC = TCA + 1.3
def ball_watch(tt):
    """Where his eyes are: on the ball as it comes down the pitch, onto the bat, then away to cover."""
    if tt <= TC:
        d = min(18.0, (TC - tt) * 22.0)
        return CONTACT_PT + BW * d + UPV * min(1.6, d * .09)
    k = min(30.0, (tt - TC) * 20.0)
    sky = CONTACT_PT + LO * k + UPV * (k * LOFT)
    w = min(1.0, max(0.0, (tt - TC - 1.6) / .9))     # after watching it sail away, he looks back ahead
    return sky.lerp(FINAL_LOOK, w * w * (3 - 2 * w))
for fr in range(0, n_cap + n_auth + 1):
    scene.frame_set(fr)
    for b in pb: b.rotation_quaternion = (1, 0, 0, 0); b.location = (0, 0, 0); b.scale = (1, 1, 1)
    upd()
    CUR_T = fr / FPS_OUT
    P = mocap_P(F_START + fr) if fr < n_cap else auth_at((fr - n_cap) / FPS_OUT)
    P["look"] = ball_watch(fr / FPS_OUT)
    apply_P(P); key_all(fr)

# Temporal smoothing: no joint snaps, especially across the capture-to-keyed seam
def smooth_curves(owner, paths, sigma, keep_frames=()):
    ad = owner.animation_data
    if not ad or not ad.action: return
    from bpy_extras import anim_utils
    cb = anim_utils.action_get_channelbag_for_slot(ad.action, ad.action_slot)
    fcs = [fc for fc in cb.fcurves if any(fc.data_path == p for p in paths)]
    groups = {}
    for fc in fcs: groups.setdefault(fc.data_path, {})[fc.array_index] = fc
    r = int(math.ceil(sigma * 3)); ker = np.exp(-.5 * (np.arange(-r, r + 1) / sigma) ** 2); ker /= ker.sum()
    for path, chans in groups.items():
        idx = sorted(chans)
        vals = np.array([[kp.co[1] for kp in chans[i].keyframe_points] for i in idx]).T
        if "rotation_quaternion" in path:
            for i in range(1, len(vals)):
                if np.dot(vals[i], vals[i - 1]) < 0: vals[i] = -vals[i]
        pad = np.concatenate([np.repeat(vals[:1], r, 0), vals, np.repeat(vals[-1:], r, 0)])
        sm = sum(w * pad[i:i + len(vals)] for i, w in enumerate(ker))
        for f in keep_frames:
            if 0 <= f < len(vals): sm[f] = vals[f]
        if "rotation_quaternion" in path: sm /= np.linalg.norm(sm, axis=1, keepdims=True)
        for j, i in enumerate(idx):
            for k, kp in enumerate(chans[i].keyframe_points):
                kp.co[1] = sm[k, j]; kp.handle_left[1] = sm[k, j]; kp.handle_right[1] = sm[k, j]
smooth_curves(rig, [f'pose.bones["{n}"].rotation_quaternion' for n in KEYED] + ['pose.bones["pelvis"].location'], 1.3)
fc_contact = round(TC * FPS_OUT)
smooth_curves(bat, ["location", "rotation_quaternion"], 1.0, keep_frames=(fc_contact,))
FPS_SRC = FPS_OUT
print("ANIM_DONE", n_cap + n_auth + 1, "TC", round(TC, 4))
CAM_TGT = O + S * .45 + UPV * .95
print("CAM_TARGET", tuple(round(v, 3) for v in CAM_TGT), "BOWLER", tuple(round(v, 3) for v in BW), "COVER", tuple(round(v, 3) for v in C), "FACING", tuple(round(v, 3) for v in FW))


scene.frame_set(round(TC * FPS_OUT)); upd()
sw = sweet.matrix_world.translation
print("SWEET_AT_CONTACT", tuple(round(v, 3) for v in sw), "TC", round(TC, 4))
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, "batter.blend"))

if "--previews" in ARGS:
    bpy.ops.object.light_add(type="SUN", rotation=(math.radians(50), 0, math.radians(-30)))
    bpy.context.active_object.data.energy = 3.2
    world = bpy.data.worlds.new("w"); scene.world = world; world.use_nodes = True
    world.node_tree.nodes["Background"].inputs[0].default_value = (0.96, 0.95, 0.92, 1)
    world.node_tree.nodes["Background"].inputs[1].default_value = 0.9
    bpy.ops.mesh.primitive_plane_add(size=30); gp = bpy.context.active_object
    gp.data.materials.append(mat("floor", (0.96, 0.95, 0.92), 0.9))
    tgt = bpy.data.objects.new("camtgt", None); scene.collection.objects.link(tgt); tgt.location = CAM_TGT
    bpy.ops.object.camera_add(location=CAM_TGT + nz(BW * .9 + FW * .35) * 6.6 + UPV * .6)
    cam = bpy.context.active_object; cam.data.lens = 70
    tr = cam.constraints.new("TRACK_TO"); tr.target = tgt; tr.track_axis = "TRACK_NEGATIVE_Z"; tr.up_axis = "UP_Y"
    scene.camera = cam
    scene.render.engine = "BLENDER_EEVEE"
    scene.render.resolution_x, scene.render.resolution_y = 560, 700
    k0t = n_cap / FPS_OUT
    times = [0.1, .32, 1.02, 1.3, 1.44, 1.57, TC, TC + .1, TC + .38, TC + 1.2]
    for i, t in enumerate(times):
        scene.frame_set(round(t * FPS_OUT))
        scene.render.filepath = os.path.join(OUT, f"cv_{i:02d}.png")
        bpy.ops.render.render(write_still=True)
    # Close-up of the held finish
    cam.data.lens = 80; scene.render.resolution_x, scene.render.resolution_y = 800, 1000
    scene.frame_set(scene.frame_end); scene.render.filepath = os.path.join(OUT, "cv_finish.png")
    bpy.ops.render.render(write_still=True)
    cam.location = CAM_TGT + FW * 6.6 + UPV * .3
    scene.frame_set(scene.frame_end); scene.render.filepath = os.path.join(OUT, "cv_finish_side.png")
    bpy.ops.render.render(write_still=True)
    scene.frame_set(round(TC * FPS_OUT)); scene.render.filepath = os.path.join(OUT, "cv_contact.png")
    bpy.ops.render.render(write_still=True)
    print("PREVIEWS_DONE")
