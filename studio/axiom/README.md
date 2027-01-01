# The Axiom engine pack

Needs Python 3 with numpy and Pillow, gcc and ffmpeg. Nothing is downloaded. Put `job.json` and the voice file it names into one folder.

    python3 run.py check                              builds everything, one small frame
    python3 run.py stills --job job.json --out DIR    still-1.png to still-4.png
    python3 run.py plan   --job job.json --out DIR    plan.json: seconds, frames, minutes, measured here (the number of `check` is only rough)
    python3 run.py render --job job.json --out DIR    all frames; progress.json after every 30. Stopped? Start it again: it goes on
    python3 run.py finish --job job.json --out DIR    official.mp4 and sample-1.png to sample-3.png

- A new DIR for every job, and again when the figure, the world, a line or the voice was changed: finished frames are kept in it.
- `job.json`: `figure` and `world` exactly as the app sends them, `voice` (a file next to it) and `lines`, each with `text`, `sculpture` (a name
  out of `sculptures.json`) and `tone` (normal, people, done, warning). Leave a short pause between two lines in the voice: the timing comes from it.
- Short lines look best: up to 40 letters.
- Licences: `LICENSES.md`.

1.0.1: long lines stay inside the picture, the horizon has the colour of its world, a stopped render leaves no broken frame.
