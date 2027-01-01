#!/usr/bin/env python3
"""Packs studio/axiom/ as studio/axiom/axiom-<VERSION>.zip, the file every job names (connect-core.js AX.pack). Run it after every change of the
engine, with a new VERSION. The same content always gives the same file."""
import os, zipfile
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'studio', 'axiom')
V = open(os.path.join(R, 'VERSION')).read().strip()
L = []
for d, ds, fs in os.walk(R):
    ds[:] = sorted(x for x in ds if x != '__pycache__')
    L += [os.path.join(d, f) for f in sorted(fs) if not f.endswith(('.zip', '.pyc')) and not (d.endswith('engine') and '.' not in f)]
with zipfile.ZipFile(os.path.join(R, 'axiom-%s.zip' % V), 'w', zipfile.ZIP_DEFLATED, compresslevel=9) as z:
    for p in L:
        i = zipfile.ZipInfo('axiom-%s/%s' % (V, os.path.relpath(p, R).replace(os.sep, '/')), (2027, 1, 1, 0, 0, 0)); i.compress_type = zipfile.ZIP_DEFLATED; i.external_attr = 0o644 << 16
        z.writestr(i, open(p, 'rb').read())
print(V, len(L), 'files')
