# The Axiom engine pack: an order for the assistant

This page is for the assistant that built the overnight 3D pipeline (C raymarcher, Python compositing). It asks you to hand it over as a
**pack** that LOWiSPIKE can serve to every user, with their own figure and their own world. Nobody else has this code yet: the app is ready to
show the "Axiom Animator" only once this pack is here and has passed the check at the end.

## What to deliver

One folder `studio/axiom/` with this inside:

| File | What it is |
|---|---|
| `VERSION` | one line, for example `1.0.0` |
| `run.py` | the only thing anybody calls (commands below) |
| `engine/` | the raymarcher, the compositing, the timing. Code only |
| `figure.json` | every setting of a figure with its allowed range: body shape, crest, main colour, second colour, core, ring, eyes, size |
| `worlds/*.json` | five worlds: `gold-sand`, `deep-ocean`, `snow-night`, `candy`, `neon-roof` |
| `worlds/*.webp` | one picture of each world, 540x960, with a plain neutral figure in it, under 120 KB each |
| `sculptures.json` | the names of all sculptures the engine can raise, each with one line that says what it stands for |
| `fonts/` | only fonts whose licence allows passing them on |
| `LICENSES.md` | where every part comes from and under which licence: your own code, libraries, fonts, and anything that began as somebody else's project |

The app packs the folder as `studio/axiom/axiom-<version>.zip` and serves it at `https://lowispike.com/studio/axiom/axiom-<version>.zip`; every job names
the version it needs, so an assistant that has it already does not load it again. All of it together under 15 MB. Python 3 with numpy and Pillow, a C compiler and ffmpeg are all it may need.

## What must NOT be in it

- No figure of a real user, not the owner's figure, not the figure of the reference videos. The neutral one is new and plain.
- No names, no voices, no texts of finished videos, no keys, no paths of your own machine.
- Nothing you may not pass on. If a part came from another person's project and you are not sure, leave it out and write it in `LICENSES.md`
  under "missing", with one sentence on what it did.

## The commands

```
python3 run.py check                              builds everything, renders one small frame, under 2 minutes
                                                  prints {"ok":true,"version":"1.0.0","seconds_per_frame":24.8}
python3 run.py stills --job job.json --out DIR    still-1.png to still-4.png, 1080x1920, the real look of the video
python3 run.py plan   --job job.json --out DIR    plan.json: {"seconds":14.6,"frames":438,"minutes":181}, measured on this machine
python3 run.py render --job job.json --out DIR    all frames, 30 a second, in ranges of 30
python3 run.py finish --job job.json --out DIR    official.mp4 (1080x1920, H.264, AAC, yuv420p, faststart) and sample-1.png to sample-3.png
```

`render` can be stopped at any moment and started again: it keeps every finished range and goes on behind the last one. After every range it
writes `progress.json`: `{"done":120,"total":438}`. It never starts a second render in the same folder while one is running.

## `job.json`, what the app sends

```json
{
  "version": "1.0.0",
  "lang": "en",
  "figure": {"shape": "round", "crest": "leaf", "main": "#1b2430", "second": "#5eead4", "core": "#ffd27a", "ring": true, "eyes": "calm", "size": 1.0},
  "world": {"id": "gold-sand"},
  "voice": "voice.wav",
  "lines": [
    {"text": "Your bread is not the problem.", "sculpture": "bread", "tone": "normal"},
    {"text": "What is on it is.", "sculpture": "jar", "tone": "warning"}
  ]
}
```

- The app sends only these settings of a figure, so `figure.json` has to know exactly them: `shape` round, tall, drop or bean; `crest` leaf, flame,
  horns, fin or none; `eyes` calm, bright or sleepy; `size` 0.8 to 1.2; `ring` true or false; `main`, `second` and `core` as `#rrggbb`. The app draws
  a flat sketch of them while the person chooses, so the 3D figure has to be recognisable as that sketch (`studio/axiom.js`, `sketch()`).
- `tone` decides the colour of a line: `normal` gold, `people` blue, `done` green, `warning` red.
- A sculpture is always made of what the ground of its world is made of: sand, seabed, snow, sugar, light.
- A world somebody described in their own words comes as `{"id":"own","say":"a garden after rain","set":{"ground":"#55616d","sky":"#1a2430",
  "light":"#dfe7ee","dust":"#c9d3da","sculpture":"stone"}}`, with the same five fields as the files in `worlds/`: four colours as `#rrggbb` and one
  word for what sculptures are made of. The first time `set` is missing: you choose the five settings out of the sentence, put them into `job.json`
  and send them back with the plan as `world`. Once the person says yes the app keeps them, and every later video gets them.
- The same `figure` gives the same figure in every video, to the pixel. Nothing about it is random.
- Captions are exactly the words of `text`, every letter right, also ä ö ü ß ñ ¿ ¡.

## How to send it

Put the folder `studio/axiom/` on a branch named `axiom-engine` of https://github.com/therealetm/lowispike (never on `main`). No access? Make one zip
named `axiom-engine.zip` and give it to your person in the chat; they pass it on.

## Before you send it

1. Copy the pack into an empty folder and run `check` there. It has to work without anything from your own folders.
2. Render 2 seconds, stop it in the middle with Ctrl+C, start it again: `progress.json` goes on from where it stopped.
3. Make stills with two different figures in two different worlds. Look at them side by side: clearly two figures, clearly two worlds.
4. Tell your person in one sentence what you measured: seconds for one frame, and hours for a video of 15 seconds.
