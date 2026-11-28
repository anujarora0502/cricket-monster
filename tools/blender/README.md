# Hero batter: real motion on a 3D human

The home-page batter is a realistic human (MPFB, MakeHuman for Blender) in cricket kit. His movement is **captured from real footage**, not hand-animated:

1. **Footage:** "Dynamic Cricket Practice Session Outdoors" by Gokuldham Nar on Pexels (https://www.pexels.com/video/dynamic-cricket-practice-session-outdoors-32928952/), Pexels License. Not committed; download it to `netswing.mp4`.
2. **Body tracking:** `tools/mocap/track.py` runs MediaPipe Pose (heavy model) on every frame and writes 3D joint positions.
3. **Bat tracking:** `tools/mocap/bat_track.py` segments the bat with YOLO and adds a bat direction per frame.
4. **Retarget:** `tools/blender/build_cover.py` builds the batter and drives his skeleton from the tracked joints, with both gloves locked on the tracked bat. Contact is frame 107 of the clip, checked by eye.
5. **Export:** `export.py`, then gltf-transform.

```bash
python3.12 -m venv mpenv && mpenv/bin/pip install mediapipe opencv-python-headless ultralytics
curl -L -o pose_heavy.task https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_heavy/float16/latest/pose_landmarker_heavy.task
mpenv/bin/python tools/mocap/track.py netswing.mp4 pose_heavy.task netswing.json
mpenv/bin/python tools/mocap/bat_track.py netswing.mp4 netswing.json
B=/Applications/Blender.app/Contents/MacOS/Blender
$B -b --python tools/blender/build_cover.py -- out netswing.json --previews
$B -b out/batter.blend --python tools/blender/export.py -- out/batter_raw.glb
npx @gltf-transform/cli optimize out/batter_raw.glb assets/3d/batter.glb \
  --compress meshopt --texture-compress webp --texture-size 1024 --simplify false --flatten false --join false --prune false
```

Keep `--prune false`: the web scene reads the `SweetSpot` node to land the ball on the bat at contact (`TC = 1.72` s in `scripts/hero3d.js`).

Assets are cached for 24 h, so after rebuilding rename the model to `batter-<first 8 chars of its sha1>.glb` and update `scripts/hero3d.js` and `index.html`.

## Shots

`build_cover.py --shot <name>` builds any of: `pull` (default hero), `leg_six`, `lofted_straight`, `straight_drive`, `cover_drive`, `on_drive`, `cut`, `sweep` (see `shots.py`). All are bundled; preview any with `/?shot=<name>`. The `SHOTS` table at the top of `scripts/hero3d.js` maps each to its model and ball launch (`LAUNCH_DIR_THREE` from the build, plus height).
