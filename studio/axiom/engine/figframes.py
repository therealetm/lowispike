# figframes.py - renders the figure layer (raymarch.c + post.py) for single frames
# into <workdir>/fr/NNNNN.png (RGBA, premultiplied), the layer comp.py composites.
import os, subprocess, sys, tempfile
import numpy as np
from PIL import Image

ENG = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, ENG)
from post import post  # noqa: E402

W, H = 1080, 1920


def fig_frame(f, workdir, spp=None, w=W, h=H):
    dst = os.path.join(workdir, 'fr', f'{f:05d}.png')
    if os.path.exists(dst) and w == W and h == H:
        return dst
    os.makedirs(os.path.join(workdir, 'fr'), exist_ok=True)
    spp = int(spp or os.environ.get('AXIOM_SPP', '4'))
    tmp = os.path.join(tempfile.mkdtemp(prefix='axfig_'), 'f')
    subprocess.run([os.path.join(ENG, 'raymarch'), str(f), os.path.join(workdir, 'params.f32'),
                    tmp + '.b', tmp + '.e', tmp + '.a', str(w), str(h), str(spp)],
                   check=True, env=os.environ.copy())
    img, a = post(tmp + '.b', tmp + '.e', tmp + '.a', w, h)
    rgba = np.dstack([(img >> 8).astype(np.uint8), a])
    out = dst if (w, h) == (W, H) else dst + f'.{w}x{h}.png'
    Image.fromarray(rgba, 'RGBA').save(out + '.tmp', format='PNG')
    os.replace(out + '.tmp', out)
    for e in ('.b', '.e', '.a'):
        os.remove(tmp + e)
    return dst
