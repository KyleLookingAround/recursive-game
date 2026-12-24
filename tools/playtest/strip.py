# Pictures side by side, each as wide as asked, on one sheet:  python3 tools/playtest/strip.py out.png 480 a.png b.png c.png
import sys
from PIL import Image
out, wid, *files = sys.argv[1:]; W = int(wid); gap = 8
ims = [Image.open(f).convert('RGB') for f in files]
ims = [i.resize((W, int(i.height * W / i.width))) for i in ims]
sheet = Image.new('RGB', (len(ims) * (W + gap) - gap, max(i.height for i in ims)), (255, 255, 255))
for n, i in enumerate(ims): sheet.paste(i, (n * (W + gap), 0))
sheet.save(out)
