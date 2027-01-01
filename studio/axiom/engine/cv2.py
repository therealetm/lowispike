# cv2.py - minimal OpenCV compatibility shim for the Axiom engine pack.
# The pack may only rely on Python 3 + numpy + Pillow, so the compositing code
# (written against a handful of cv2 helpers) runs against this shim instead.
# Only the functions the engine actually uses are implemented, with the same
# call signatures and BGR channel conventions as OpenCV.
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

INTER_LINEAR = 1
INTER_NEAREST = 0
INTER_AREA = 3
BORDER_REFLECT = 4
IMREAD_UNCHANGED = -1
IMREAD_COLOR = 1
COLOR_BGRA2RGBA = 0
COLOR_RGBA2BGRA = 1
COLOR_RGB2BGR = 2
COLOR_BGR2RGB = 3
COLOR_RGBA2BGR = 4
COLOR_BGR2RGBA = 5
CV_32F = 5
LINE_AA = 16
RETR_LIST = 1
CHAIN_APPROX_NONE = 1


def _gauss_kernel(sigma):
    if sigma <= 0:
        sigma = 0.8
    r = max(1, int(np.ceil(sigma * 3)))
    x = np.arange(-r, r + 1, dtype=np.float64)
    k = np.exp(-(x ** 2) / (2 * sigma * sigma))
    return (k / k.sum()).astype(np.float32), r


def _blur_axis(a, k, r, axis):
    pad = [(0, 0)] * a.ndim
    pad[axis] = (r, r)
    ap = np.pad(a, pad, mode='edge')
    out = np.zeros_like(a)
    n = a.shape[axis]
    for i, w in enumerate(k):
        sl = [slice(None)] * a.ndim
        sl[axis] = slice(i, i + n)
        out += ap[tuple(sl)] * w
    return out


def GaussianBlur(src, ksize, sigmaX, sigmaY=0):
    if sigmaY == 0:
        sigmaY = sigmaX
    a = src.astype(np.float32, copy=False)
    k, r = _gauss_kernel(sigmaX)
    a = _blur_axis(a, k, r, 1)
    k, r = _gauss_kernel(sigmaY)
    a = _blur_axis(a, k, r, 0)
    return a


def blur(src, ksize):
    kx, ky = int(ksize[0]), int(ksize[1])
    a = src.astype(np.float32, copy=False)
    for axis, kk in ((1, kx), (0, ky)):
        if kk <= 1:
            continue
        r = kk // 2
        pad = [(0, 0)] * a.ndim
        pad[axis] = (r, r + (kk % 2 == 0))
        ap = np.pad(a, pad, mode='edge')
        n = a.shape[axis]
        cs = np.cumsum(ap, axis=axis, dtype=np.float64)
        cs = np.concatenate([np.zeros_like(np.take(cs, [0], axis=axis)), cs], axis=axis)
        hi = [slice(None)] * a.ndim; lo = [slice(None)] * a.ndim
        hi[axis] = slice(kk, kk + n); lo[axis] = slice(0, n)
        a = ((cs[tuple(hi)] - cs[tuple(lo)]) / kk).astype(np.float32)
    return a


def _pil_resize(a, size, nearest=False, area=False):
    w, h = int(size[0]), int(size[1])
    res = Image.NEAREST if nearest else (Image.BOX if area else Image.BILINEAR)
    if a.ndim == 2:
        im = Image.fromarray(a.astype(np.float32), mode='F')
        return np.asarray(im.resize((w, h), res)).astype(np.float32)
    chans = [np.asarray(Image.fromarray(a[..., i].astype(np.float32), mode='F').resize((w, h), res)) for i in range(a.shape[2])]
    return np.stack(chans, -1).astype(np.float32)


def resize(src, dsize, interpolation=INTER_LINEAR):
    return _pil_resize(src, dsize, nearest=(interpolation == INTER_NEAREST), area=(interpolation == INTER_AREA))


def getRotationMatrix2D(center, angle, scale):
    a = np.deg2rad(angle)
    al = scale * np.cos(a); be = scale * np.sin(a)
    cx, cy = float(center[0]), float(center[1])
    return np.array([[al, be, (1 - al) * cx - be * cy], [-be, al, be * cx + (1 - al) * cy]], np.float64)


def warpAffine(src, M, dsize, flags=INTER_LINEAR, borderMode=BORDER_REFLECT):
    # PIL AFFINE maps output -> input coords: x_in = a*x + b*y + c ; y_in = d*x + e*y + f
    w, h = int(dsize[0]), int(dsize[1])
    Mi = np.linalg.inv(np.vstack([M, [0, 0, 1]]))[:2]
    a, b, c = Mi[0]; d, e, f = Mi[1]
    def one(ch):
        im = Image.fromarray(ch.astype(np.float32), mode='F')
        return np.asarray(im.transform((w, h), Image.AFFINE, (a, b, c, d, e, f), resample=Image.BILINEAR))
    if src.ndim == 2:
        return one(src).astype(np.float32)
    return np.stack([one(src[..., i]) for i in range(src.shape[2])], -1).astype(np.float32)


def circle(img, center, radius, color, thickness=-1):
    x, y = int(center[0]), int(center[1]); r = int(radius)
    H, W = img.shape[:2]
    x0, x1 = max(0, x - r - 1), min(W, x + r + 2); y0, y1 = max(0, y - r - 1), min(H, y + r + 2)
    if x1 <= x0 or y1 <= y0:
        return
    yy, xx = np.mgrid[y0:y1, x0:x1]
    d2 = (xx - x) ** 2 + (yy - y) ** 2
    if thickness < 0:
        m = d2 <= r * r
    else:
        m = (d2 <= r * r) & (d2 >= (r - thickness) ** 2)
    if img.ndim == 2:
        img[y0:y1, x0:x1][m] = color
    else:
        img[y0:y1, x0:x1][m] = color


def line(img, p0, p1, color, thickness=1, lineType=None):
    H, W = img.shape[:2]
    im = Image.fromarray(np.zeros((H, W), np.uint8))
    dr = ImageDraw.Draw(im)
    dr.line([p0[0], p0[1], p1[0], p1[1]], fill=255, width=int(thickness))
    m = np.asarray(im) > 0
    if img.ndim == 2:
        img[m] = color
    else:
        img[m] = color


def cvtColor(img, code):
    if img.ndim == 3 and img.shape[2] >= 3:
        return img[..., [2, 1, 0] + list(range(3, img.shape[2]))].copy()
    return img


def imread(path, flags=IMREAD_UNCHANGED):
    im = Image.open(path)
    if im.mode == 'RGBA':
        a = np.asarray(im).astype(np.float32) if False else np.asarray(im)
        return a[..., [2, 1, 0, 3]].copy()          # BGRA, like OpenCV
    a = np.asarray(im.convert('RGB'))
    return a[..., ::-1].copy()                       # BGR


def imwrite(path, img):
    a = np.clip(img, 0, 255).astype(np.uint8)
    if a.ndim == 3 and a.shape[2] == 3:
        a = a[..., ::-1]                             # BGR -> RGB
    elif a.ndim == 3 and a.shape[2] == 4:
        a = a[..., [2, 1, 0, 3]]
    Image.fromarray(a).save(path)
    return True


def Sobel(src, ddepth, dx, dy, ksize=3):
    a = src.astype(np.float32)
    if dx:
        k = np.array([-1.0, 0.0, 1.0], np.float32)
        g = _blur_axis(a, np.array([1.0, 2.0, 1.0], np.float32) / 4, 1, 0)
        pad = np.pad(g, [(1, 1), (1, 1)] + [(0, 0)] * (a.ndim - 2), mode='edge')
        return pad[1:-1, 2:] - pad[1:-1, :-2] if a.ndim == 2 else (pad[:, 2:] - pad[:, :-2])
    else:
        g = _blur_axis(a, np.array([1.0, 2.0, 1.0], np.float32) / 4, 1, 1)
        pad = np.pad(g, [(1, 1), (1, 1)] + [(0, 0)] * (a.ndim - 2), mode='edge')
        return pad[2:, 1:-1] - pad[:-2, 1:-1] if a.ndim == 2 else (pad[2:] - pad[:-2])


def _morph(img, k, fn):
    im = Image.fromarray(img.astype(np.uint8))
    return np.asarray(im.filter(fn(int(k[0])))).astype(img.dtype)


def erode(img, kernel):
    return _morph(img, (kernel.shape[0], kernel.shape[1]), ImageFilter.MinFilter)


def dilate(img, kernel):
    return _morph(img, (kernel.shape[0], kernel.shape[1]), ImageFilter.MaxFilter)


def findContours(mask, mode, method):
    m = (mask > 0).astype(np.uint8)
    er = _morph(m, (3, 3), ImageFilter.MinFilter)
    b = (m - er) > 0
    ys, xs = np.nonzero(b)
    if len(xs) == 0:
        ys, xs = np.nonzero(m)
    pts = np.stack([xs, ys], -1).astype(np.int32).reshape(-1, 1, 2)
    return [pts], None
