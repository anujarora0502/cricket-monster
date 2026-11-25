import sys, json, cv2, numpy as np, mediapipe as mp
from mediapipe.tasks.python import vision, BaseOptions
video, model, out = sys.argv[1], sys.argv[2], sys.argv[3]
opts = vision.PoseLandmarkerOptions(base_options=BaseOptions(model_asset_path=model), running_mode=vision.RunningMode.VIDEO,
    num_poses=1, min_pose_detection_confidence=.5, min_tracking_confidence=.5)
lm = vision.PoseLandmarker.create_from_options(opts)
cap = cv2.VideoCapture(video); fps = cap.get(cv2.CAP_PROP_FPS); frames = []; i = 0
W, H = int(cap.get(3)), int(cap.get(4))
overlay = []
while True:
    ok, img = cap.read()
    if not ok: break
    rgb = cv2.cvtColor(img, cv2.COLOR_BGR2RGB)
    res = lm.detect_for_video(mp.Image(image_format=mp.ImageFormat.SRGB, data=rgb), int(i * 1000 / fps))
    if res.pose_world_landmarks:
        w = [[p.x, p.y, p.z, p.visibility] for p in res.pose_world_landmarks[0]]
        n = [[p.x, p.y, p.z] for p in res.pose_landmarks[0]]
    else:
        w, n = None, None
    frames.append({"w": w, "n": n})
    if i % 6 == 0 and n:
        for a, b in [(11,12),(11,13),(13,15),(12,14),(14,16),(11,23),(12,24),(23,24),(23,25),(25,27),(24,26),(26,28),(27,31),(28,32),(15,19),(16,20)]:
            cv2.line(img, (int(n[a][0]*W), int(n[a][1]*H)), (int(n[b][0]*W), int(n[b][1]*H)), (0,255,255), 6)
        overlay.append(cv2.resize(img, (W//6, H//6)))
    i += 1
json.dump({"fps": fps, "frames": frames, "w": W, "h": H}, open(out, "w"))
rows = [np.hstack(overlay[k:k+8] + [np.zeros_like(overlay[0])] * (8 - len(overlay[k:k+8]))) for k in range(0, len(overlay), 8)]
cv2.imwrite(out.replace(".json", "_overlay.png"), np.vstack(rows))
print("frames", len(frames), "tracked", sum(1 for f in frames if f["w"]), "fps", fps)
