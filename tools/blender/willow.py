"""Build a full-size cricket blade in bat-local metres. The handle runs along -Z."""
import bpy
import numpy as np


# Toe of the blade below the top-hand pivot. With the handle above the hands this makes a
# full-size bat of about 0.96 m (a Short Handle is 0.965 m) on a 1.75 m batter.
TOE = .90
SHOULDER = .206


def make_blade(bat):
    # Distance from the top-hand pivot, half width, front camber and spine depth.
    # Drawn for a toe at .820 and stretched below the shoulders to TOE.
    profile = [
        (.206, .014, .013, .014), (.228, .026, .016, .019),
        (.259, .049, .019, .025), (.280, .0535, .020, .030),
        (.480, .054, .020, .041), (.670, .054, .021, .045),
        (.770, .0535, .019, .031), (.805, .051, .017, .022),
        (.820, .044, .015, .018),
    ]
    vertices = []
    stretch = (TOE - SHOULDER) / (.820 - SHOULDER)
    profile = [(l if l <= SHOULDER else SHOULDER + (l - SHOULDER) * stretch, w, f, b) for l, w, f, b in profile]
    for length, width, face, back in profile:
        for x, y in [(0, -face), (.88, -face+.002), (1, -face+.006),
                     (1, .008), (.76, .019), (0, back), (-.76, .019),
                     (-1, .008), (-1, -face+.006), (-.88, -face+.002)]:
            vertices.append((width*x, y, -length))
    faces = [tuple(range(10))]
    for row in range(len(profile)-1):
        for i in range(10):
            j = (i+1) % 10
            faces.append((row*10+i, (row+1)*10+i, (row+1)*10+j, row*10+j))
    faces.append(tuple(reversed(range(len(vertices)-10, len(vertices)))))
    mesh = bpy.data.meshes.new("Pressed willow")
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    blade = bpy.data.objects.new("bat_blade", mesh)
    bpy.context.collection.objects.link(blade)
    blade.parent = bat
    uv = mesh.uv_layers.new(name="Blade")
    for loop in mesh.loops:
        x, _, z = vertices[loop.vertex_index]
        uv.data[loop.index].uv = (x/.108+.5, (z+TOE)/(TOE-SHOULDER))

    # Narrow lengthwise growth rings and a shoulder decal baked into one texture.
    y, x = np.mgrid[0:512, 0:128]
    phase = x/13 + .09*np.sin(y/115+x/48)
    grain = np.exp(-((phase-np.round(phase))/.063)**2)
    tone = 1 - .15*grain + .022*np.sin(x/11+y/270)
    rgb = tone[:,:,None]*np.array([.81,.60,.36])
    diagonal = y + .8*x
    rgb[(diagonal>423)&(diagonal<485)] = [.023,.065,.13]
    rgb[(diagonal>494)&(diagonal<506)] = [.74,.22,.055]
    pixels = np.ones((512,128,4),dtype=np.float32)
    pixels[:,:,:3] = rgb
    image = bpy.data.images.new("Willow grain and shoulder flashes",128,512)
    image.pixels.foreach_set(pixels.ravel())
    image.pack()
    material = bpy.data.materials.new("Oiled willow")
    material.use_nodes = True
    bsdf = material.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Roughness"].default_value = .57
    texture = material.node_tree.nodes.new("ShaderNodeTexImage")
    texture.image = image
    material.node_tree.links.new(texture.outputs["Color"],bsdf.inputs["Base Color"])
    mesh.materials.append(material)
    return blade
