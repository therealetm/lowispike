# post_mascot.py - RECREATED (missing from the Axiom kit; rebuilt from the call-site contract in one.py).
#
# Contract (from change_axiom/one.py):
#   img, a = post(beauty_path, emission_path, alpha_path, W, H)
#   - inputs are FILE PATHS to raw float32 dumps written by render3.c:
#       beauty   : H*W*3 float32, linear HDR RGB (emission already added in by the shader)
#       emission : H*W*3 float32, linear HDR RGB (emitters only: eyes, core, rings, seam, crest line)
#       alpha    : H*W   float32, coverage fraction 0..1 (SPP-averaged)
#   - returns (img, a): img = uint16 (H, W, 3) RGB, a = uint8 (H, W) alpha.
#     one.py does (img >> 8) -> uint8 and stacks it with `a` into an RGBA PNG.
#
# Why premultiplied: comp4.py composites with  img = (img + back) * (1 - ma) + mrgb,
# i.e. mrgb is ADDED at full strength wherever the PNG is, not scaled by ma. That only
# produces a correct over-composite if the stored RGB is premultiplied by alpha.
# So this module returns display-ready, gamma-encoded, alpha-premultiplied RGB.
#
# Look choices (the "premium finish" guess, tuned in rounds against the reference):
#   1. Bloom: the emission buffer is blurred at two scales and added back into the
#      beauty before tonemapping, so eyes/core/rings get a real glow that lives in
#      the mascot layer (comp adds its own teal rim + bead glow on top).
#   2. Exposure 1.25 (render3's studio lighting is dim by design; the reference
#      mascot reads bright against the dark set).
#   3. ACES filmic tonemap (Narkowicz fit) per channel, then sRGB gamma encode.
#      ACES keeps the gold/violet emitter colours saturated instead of blowing to white.
#   4. Premultiply by coverage alpha AFTER tonemapping (display-space premultiply,
#      matching how comp consumes it).
import numpy as np, os as _os, sys as _sys
_sys.path.insert(0, _os.path.dirname(_os.path.abspath(__file__)))
import cv2

EXPOSURE = 1.0
BLOOM_SMALL = 0.35   # tight halo around emitters (sigma ~2 px)
BLOOM_LARGE = 0.20   # wide soft glow (sigma ~10 px)
BLOOM_DIRECT = 0.15  # extra unblurred emission push


def _aces(x):
    # Narkowicz ACES filmic approximation
    return np.clip((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0)


def post(beauty_path, emission_path, alpha_path, W, H):
    b = np.fromfile(beauty_path, np.float32).reshape(H, W, 3).astype(np.float32)
    e = np.fromfile(emission_path, np.float32).reshape(H, W, 3).astype(np.float32)
    a = np.fromfile(alpha_path, np.float32).reshape(H, W).astype(np.float32)
    a = np.clip(a, 0.0, 1.0)

    # bloom from the emission buffer only, so diffuse shading never blooms
    e_small = cv2.GaussianBlur(e, (0, 0), 2.0)
    e_large = cv2.GaussianBlur(e, (0, 0), 10.0)
    hdr = b + e * BLOOM_DIRECT + e_small * BLOOM_SMALL + e_large * BLOOM_LARGE

    hdr = np.maximum(hdr, 0.0) * EXPOSURE
    rgb = _aces(hdr)
    rgb = np.power(rgb, 1.0 / 2.2)          # linear -> sRGB-ish display
    rgb = rgb * a[..., None]                # premultiply (see header)
    img = np.clip(rgb * 65535.0 + 0.5, 0, 65535).astype(np.uint16)
    alpha = np.clip(a * 255.0 + 0.5, 0, 255).astype(np.uint8)
    return img, alpha
