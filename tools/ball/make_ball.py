# Cricket Monster brand ball: a white T20 ball with a raised, stitched primary seam.
# Run inside Blender 5.x:  exec(open(r"<repo>/tools/ball/make_ball.py").read())
# Builds its own scene "BallScene" (leaves other scenes alone), then renders:
#   out/still.png         512 px still (logo, wordmark, favicon source)
#   out/spin_00..23.png   256 px, one full turn of backspin in 24 frames
import bpy, math, os

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)) if "__file__" in dir() else BALL_DIR, "out")
os.makedirs(OUT, exist_ok=True)

# --- scene -------------------------------------------------------------------
old = bpy.data.scenes.get("BallScene")
if old:
    for o in list(old.objects):
        bpy.data.objects.remove(o, do_unlink=True)
    bpy.data.scenes.remove(old)
sc = bpy.data.scenes.new("BallScene")
bpy.context.window.scene = sc
try:
    sc.render.engine = "CYCLES"
except TypeError as e:
    print(e)
sc.cycles.samples = 96
sc.cycles.use_denoising = True
sc.render.film_transparent = True
sc.render.image_settings.file_format = "PNG"
sc.render.image_settings.color_mode = "RGBA"
sc.view_settings.view_transform = "AgX"
sc.view_settings.look = "AgX - Medium High Contrast" if "AgX - Medium High Contrast" in [
    i.identifier for i in bpy.types.ColorManagedViewSettings.bl_rna.properties["look"].enum_items_static] else "None"

def link(o):
    sc.collection.objects.link(o)
    return o

# --- material ------------------------------------------------------------------
def make_material(ball_obj):
    m = bpy.data.materials.get("BallLeather") or bpy.data.materials.new("BallLeather")
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    N = nt.nodes.new
    L = nt.links.new

    out = N("ShaderNodeOutputMaterial")
    bsdf = N("ShaderNodeBsdfPrincipled")
    L(bsdf.outputs[0], out.inputs["Surface"])

    tc = N("ShaderNodeTexCoord"); tc.object = ball_obj
    sep = N("ShaderNodeSeparateXYZ"); L(tc.outputs["Object"], sep.inputs[0])
    X, Y, Z = sep.outputs[0], sep.outputs[1], sep.outputs[2]

    def math(op, a, b=None, v=None):
        n = N("ShaderNodeMath"); n.operation = op
        for i, s in enumerate((a, b)):
            if s is None: continue
            if isinstance(s, (int, float)): n.inputs[i].default_value = s
            else: L(s, n.inputs[i])
        return n.outputs[0]

    theta = math("ARCTAN2", Y, X)
    # stitch rows either side of the seam (seam is the z = 0 great circle)
    rows = [(-0.034, 0.008, 1.0), (-0.013, 0.007, 1.0), (0.013, 0.007, 1.0), (0.034, 0.008, 1.0),
            (-0.062, 0.0045, 0.55), (0.062, 0.0045, 0.55)]
    stitch = None
    for c, w, k in rows:
        d = math("ABSOLUTE", math("SUBTRACT", Z, c))
        band = math("LESS_THAN", d, w)
        slant = 1 if c > 0 else -1
        phase = math("ADD", math("MULTIPLY", theta, 72.0), math("MULTIPLY", Z, 260.0 * slant))
        dash = math("GREATER_THAN", math("SINE", phase), -0.25)
        row = math("MULTIPLY", math("MULTIPLY", band, dash), k)
        stitch = row if stitch is None else math("MAXIMUM", stitch, row)

    # quarter seam: a faint pressed line on one hemisphere
    qs = math("MULTIPLY", math("LESS_THAN", math("ABSOLUTE", X), 0.006), math("GREATER_THAN", Z, 0.09))
    qs = math("MULTIPLY", qs, 0.35)

    # leather colour with gentle scuffing
    scuff = N("ShaderNodeTexNoise"); scuff.inputs["Scale"].default_value = 3.5
    scuff.inputs["Detail"].default_value = 6
    L(tc.outputs["Object"], scuff.inputs["Vector"])
    ramp = N("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.52; ramp.color_ramp.elements[0].color = (0.93, 0.92, 0.89, 1)
    ramp.color_ramp.elements[1].position = 0.75; ramp.color_ramp.elements[1].color = (0.80, 0.78, 0.73, 1)
    L(scuff.outputs["Fac"], ramp.inputs[0])

    mix = N("ShaderNodeMix"); mix.data_type = "RGBA"
    L(stitch, mix.inputs["Factor"])
    L(ramp.outputs["Color"], mix.inputs[6])
    mix.inputs[7].default_value = (0.035, 0.035, 0.04, 1)
    mixq = N("ShaderNodeMix"); mixq.data_type = "RGBA"
    L(qs, mixq.inputs["Factor"])
    L(mix.outputs[2], mixq.inputs[6])
    mixq.inputs[7].default_value = (0.55, 0.53, 0.5, 1)
    L(mixq.outputs[2], bsdf.inputs["Base Color"])

    rough = math("ADD", 0.38, math("MULTIPLY", stitch, 0.35))
    L(rough, bsdf.inputs["Roughness"])
    bsdf.inputs["Coat Weight"].default_value = 0.35
    bsdf.inputs["Coat Roughness"].default_value = 0.22

    grain = N("ShaderNodeTexNoise"); grain.inputs["Scale"].default_value = 420
    grain.inputs["Detail"].default_value = 4
    L(tc.outputs["Object"], grain.inputs["Vector"])
    h = math("ADD", math("MULTIPLY", grain.outputs["Fac"], 0.25), math("SUBTRACT", stitch, qs))
    bump = N("ShaderNodeBump"); bump.inputs["Strength"].default_value = 0.35
    bump.inputs["Distance"].default_value = 0.01
    L(h, bump.inputs["Height"])
    L(bump.outputs["Normal"], bsdf.inputs["Normal"])
    return m

# --- geometry ------------------------------------------------------------------
root = link(bpy.data.objects.new("BallRoot", None))
me = bpy.data.meshes.new("BallMesh")
ball = link(bpy.data.objects.new("Ball", me))
import bmesh
bm = bmesh.new()
bmesh.ops.create_uvsphere(bm, u_segments=160, v_segments=96, radius=1.0)
for f in bm.faces: f.smooth = True
bm.to_mesh(me); bm.free()
ball.parent = root

bpy.ops.object.select_all(action="DESELECT") if bpy.context.mode == "OBJECT" else None
tm = bpy.data.meshes.new("SeamMesh")
seam = link(bpy.data.objects.new("Seam", tm))
bm = bmesh.new()
# a flattened ridge: torus, major 0.985, minor 0.045, squashed in z
maj, mi, U, V = 0.982, 0.04, 320, 24
verts = []
for i in range(U):
    a = 2 * math.pi * i / U
    ring = []
    for j in range(V):
        b = 2 * math.pi * j / V
        r = maj + mi * math.cos(b)
        ring.append(bm.verts.new((r * math.cos(a), r * math.sin(a), mi * 0.95 * math.sin(b))))
    verts.append(ring)
for i in range(U):
    for j in range(V):
        bm.faces.new((verts[i][j], verts[(i + 1) % U][j], verts[(i + 1) % U][(j + 1) % V], verts[i][(j + 1) % V]))
for f in bm.faces: f.smooth = True
bm.to_mesh(tm); bm.free()
seam.parent = root

mat = make_material(ball)
ball.data.materials.append(mat)
seam.data.materials.append(mat)

# seam tilted across the face so it reads at a glance
root.rotation_euler = (math.radians(18), math.radians(-32), 0)

# --- light and camera ---------------------------------------------------------------
def area(name, loc, size, energy, color=(1, 1, 1)):
    d = bpy.data.lights.new(name, "AREA"); d.size = size; d.energy = energy; d.color = color
    o = link(bpy.data.objects.new(name, d)); o.location = loc
    c = o.constraints.new("TRACK_TO"); c.target = root
    return o

area("Key", (-3.2, -3.0, 3.6), 3.0, 900, (1.0, 0.97, 0.92))
area("Fill", (3.0, -3.0, -1.2), 4.0, 320, (0.85, 0.9, 1.0))
area("Rim", (2.0, 3.5, 2.8), 1.5, 500)

w = bpy.data.worlds.new("BallWorld"); sc.world = w
w.use_nodes = True
bg = next(n for n in w.node_tree.nodes if n.type == "BACKGROUND")
bg.inputs["Color"].default_value = (0.05, 0.055, 0.06, 1); bg.inputs["Strength"].default_value = 0.6

cd = bpy.data.cameras.new("BallCam"); cd.type = "ORTHO"; cd.ortho_scale = 2.16
cam = link(bpy.data.objects.new("BallCam", cd)); cam.location = (0, -8, 0); cam.rotation_euler = (math.radians(90), 0, 0)
sc.camera = cam
sc.render.resolution_x = sc.render.resolution_y = 512
sc.render.resolution_percentage = 100
print("ball scene ready ->", OUT)

def render_still():
    sc.render.resolution_x = sc.render.resolution_y = 512
    sc.render.filepath = os.path.join(OUT, "still.png")
    bpy.ops.render.render(write_still=True, scene=sc.name)

def render_spin(frames=24):
    sc.render.resolution_x = sc.render.resolution_y = 256
    sc.cycles.samples = 48
    base = root.rotation_euler.copy()
    for i in range(frames):
        # backspin about the camera's horizontal axis: the seam tumbles over the top
        root.rotation_euler = (base.x - 2 * math.pi * i / frames, base.y, base.z)
        sc.render.filepath = os.path.join(OUT, f"spin_{i:02d}.png")
        bpy.ops.render.render(write_still=True, scene=sc.name)
    root.rotation_euler = base
    sc.cycles.samples = 96
