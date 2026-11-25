# Hero batter (Blender)

The home-page batter is a realistic human generated with MPFB (MakeHuman for Blender), dressed in cricket kit and animated on its skeleton.

```bash
B=/Applications/Blender.app/Contents/MacOS/Blender
$B -b --python tools/blender/build_batter.py -- out --previews   # builds out/batter.blend (+ preview renders)
$B -b out/batter.blend --python tools/blender/export.py -- out/batter_raw.glb
npx @gltf-transform/cli optimize out/batter_raw.glb assets/3d/batter.glb \
  --compress meshopt --texture-compress webp --texture-size 1024 --simplify false --flatten false --join false --prune false
```

Needs Blender 5.x with the MPFB extension and its system assets (skins, clothes, eyes). Keep `--prune false`: the web scene reads the `SweetSpot` node to time the ball onto the bat. Contact is at 2.12 s (`TC` in both files).
