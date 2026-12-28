# décode des JPEG en RGBA brut (w, h dans le nom) pour la mesure hors ligne ; usage : decode.py sortie_dir fichier...
import sys, os
from PIL import Image
out = sys.argv[1]
for f in sys.argv[2:]:
    im = Image.open(f).convert('RGBA')
    w, h = im.size
    b = os.path.splitext(os.path.basename(f))[0]
    p = os.path.join(out, f"{b}.{w}x{h}.rgba")
    open(p, 'wb').write(im.tobytes())
    print(p)
