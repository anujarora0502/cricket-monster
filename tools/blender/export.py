import bpy, sys
out = sys.argv[sys.argv.index("--") + 1]
keep = set()
rig = bpy.data.objects["Human.rig"]
keep.update(o.name for o in bpy.data.objects["Bat"].children_recursive)
for o in bpy.data.objects:
    if o == rig or o.parent == rig or o.name in ("Bat", "SweetSpot") or (o.parent and o.parent.name == "Bat") or (o.parent and o.parent.name.startswith("Human")):
        keep.add(o.name)
    if o.type == "MESH" and any(m.type == "ARMATURE" and m.object == rig for m in o.modifiers):
        keep.add(o.name)
bpy.ops.object.select_all(action="DESELECT")
for n in keep:
    bpy.data.objects[n].select_set(True)
print("EXPORTING", sorted(keep))
bpy.ops.export_scene.gltf(filepath=out, export_format="GLB", use_selection=True, export_apply=True,
    export_animations=True, export_animation_mode="SCENE", export_morph=False, export_skins=True,
    export_yup=True, export_image_format="JPEG", export_jpeg_quality=82, export_force_sampling=True, export_frame_range=True)
print("EXPORTED", out)
