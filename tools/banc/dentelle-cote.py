# côte à côte à la même définition : images entières, puis un recadrage agrandi de chacune (x, y, l, h en pixels de l'image)
import sys
from PIL import Image, ImageDraw
sortie = sys.argv[1]; specs = sys.argv[2:]   # chemin:x,y,l,h:facteur
ims = []
for s in specs:
    p, boite, f = s.split(':'); x, y, l, h = map(int, boite.split(',')); f = float(f)
    im = Image.open(p).convert('RGB')
    rec = im.crop((x, y, x + l, y + h)).resize((int(l * f), int(h * f)), Image.NEAREST)
    ims.append((im, rec, (x, y, l, h)))
W = sum(max(a.width, b.width) for a, b, _ in ims) + 10 * (len(ims) - 1)
H = max(a.height for a, _, _ in ims) + 10 + max(b.height for _, b, _ in ims)
out = Image.new('RGB', (W, H), (12, 14, 18)); X = 0
for a, b, (x, y, l, h) in ims:
    d = ImageDraw.Draw(a); d.rectangle((x, y, x + l, y + h), outline=(90, 200, 255), width=2)
    out.paste(a, (X, 0)); out.paste(b, (X, a.height + 10)); X += max(a.width, b.width) + 10
out.save(sortie, quality=88); print(out.size)
