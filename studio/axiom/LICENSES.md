# Licences — what is in this pack and where it came from

## Our own code (LOWiSPIKE project, written for this pack and the pipeline it generalises)

- `run.py` — the pack entry point, written for this pack.
- `engine/storybuild.py`, `engine/figframes.py` — written for this pack.
- `engine/raymarch.c` — the 3D figure raymarcher of the Axiom pipeline, rebuilt and
  proven on the assistant's machine, generalised for this pack (figure shape, crest,
  colours and size are read from a config file; the figure in this pack is a new,
  plain, neutral figure — no real user's figure is included).
- `engine/sand.c` — the dune-and-sculpture raymarcher of the same pipeline,
  generalised for this pack (the world palette is read from a config file).
- `engine/anim.py`, `engine/plan.py`, `engine/meta.py`, `engine/nanites.py`,
  `engine/comp.py`, `engine/comp_head.py`, `engine/sandplan.py`, `engine/post.py` —
  the animation, planning, caption-swarm and compositing modules of the same
  pipeline, adapted for the pack: all paths come from the job's out dir, and the
  figure's own colours come from the job.
- `engine/cv2.py` — a small compatibility shim written for this pack so the
  compositing code runs on numpy + Pillow only.
- `figure.json`, `worlds/*.json`, `sculptures.json` — data written for this pack.

## Libraries (not included, used at run time)

- Python 3 with **numpy** (BSD-3-Clause) and **Pillow** (HPND/MIT-style licence) —
  installed on the machine that runs the pack, not shipped in it.
- A C compiler (gcc) and **ffmpeg** — installed on the machine, not shipped.

## Fonts (included, SIL Open Font License 1.1)

- `fonts/Anton-Regular.ttf` — Anton, Copyright 2020 The Anton Project Authors.
  Licence text: `fonts/OFL-Anton.txt`. Source: https://github.com/googlefonts/AntonFont
- `fonts/Montserrat.ttf` — Montserrat, Copyright 2024 The Montserrat.Git Project
  Authors. Licence text: `fonts/OFL-Montserrat.txt`.
  Source: https://github.com/JulietaUla/Montserrat

Both files hold the Latin letters only (taken from the packages `@fontsource/anton` 6.0.3 and `@fontsource-variable/montserrat` 6.0.2 and
saved as TTF): every letter of English, German and Spanish is in them.

## Pictures

- `worlds/*.webp` — one picture of each world, rendered with this pack, without a figure.

## missing

Parts of the original research pipeline that are **not** in this pack, and why:

- The Kokoro TTS voice model and its voices — the pack never synthesises voice;
  the app sends one finished `voice.wav` per job. (Licence of the model was never
  verified for passing on.)
- The OpenCV library — replaced by `engine/cv2.py`, our own numpy/Pillow shim,
  so the pack needs no library whose licence had to be checked for shipping.
- The original kit's per-video project files (finished videos' scripts, voice
  takes, timelines and the reference figure's settings) — they belong to finished
  videos and to a real person's figure, so they stay out on purpose.
- The flat 2D "nanite skill" mascot engine that shipped inside the original
  kit as a separate product — it is a different product with its own terms and
  is not part of the Axiom Animator.
