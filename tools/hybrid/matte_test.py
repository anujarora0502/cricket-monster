import sys, time
from rembg import remove, new_session
from PIL import Image
for model in sys.argv[1:]:
    s = new_session(model)
    for name in ("test_contact", "test_stance"):
        im = Image.open(f"frames/{name}.png").convert("RGB")
        t = time.time()
        out = remove(im, session=s)
        out.save(f"frames/{name}_{model}.png")
        print(model, name, round(time.time() - t, 1), "s")
