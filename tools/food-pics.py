#!/usr/bin/env python3
"""New food pictures (docs/FOOD-PICTURES.md): fy-img/new/<id>.jpg -> fy-img/<id>.webp, and the ids for HAVE in eat-pics.js.
   Run in the repository: python3 -I tools/food-pics.py. A picture that was uploaded as base64 text (1 Jan 2027: all of the first 30) is unpacked."""
import base64, glob, io, os, re
from PIL import Image
known = set(re.findall(r'^\d+\. `(\w+)`', open('docs/FOOD-PICTURES.md', encoding='utf8').read(), re.M))
have = []
for f in sorted(glob.glob('fy-img/new/*.jpg')):
    name, b = os.path.basename(f)[:-4], open(f, 'rb').read()
    for _ in range(3):
        if b[:3] == b'\xff\xd8\xff' or b[:4] in (b'\x89PNG', b'RIFF'): break
        b = base64.b64decode(b.strip(), validate=True)
    im = Image.open(io.BytesIO(b)).convert('RGB')
    if name not in known or im.width != im.height or im.width < 720: print('left out', name, im.size); continue
    im.resize((720, 720), Image.LANCZOS).save('fy-img/' + name + '.webp', 'WEBP', quality=80, method=6); have.append(name)
print(len(have), "const HAVE = ['" + "', '".join(have) + "'];")
