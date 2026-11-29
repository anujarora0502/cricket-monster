# Pass 1: raw masks for every source frame (resumable).
#   isnet/   ISNet general-use mask: batter + bat, but also stumps and nets behind him
#   human/   U2Net human mask: body only, no bat
# clean_mattes.py then removes what stays still (stumps, nets) and keeps body + bat.
import glob, os, time
from rembg import remove, new_session
from PIL import Image

sessions = {"isnet": new_session("isnet-general-use"), "human": new_session("u2net_human_seg")}
files = sorted(glob.glob("src_frames/f_*.png"))
for d in sessions:
    os.makedirs(os.path.join("raw", d), exist_ok=True)
t0 = time.time()
for i, f in enumerate(files):
    im = None
    for d, s in sessions.items():
        out = os.path.join("raw", d, os.path.basename(f))
        if os.path.exists(out):
            continue
        im = im or Image.open(f).convert("RGB")
        remove(im, session=s, only_mask=True).save(out)
    print(f"{i+1}/{len(files)} {time.time()-t0:.0f}s", flush=True)
print("DONE", flush=True)
