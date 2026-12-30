# The films of the world inside you: how they are made

The four films in `media/inside/` are drawn by a program, not by a video service: [Bloodshot](https://github.com/anomalyco/bloodshot) (MIT,
Copyright (c) 2026 Anomaly), version 0.1.0, commit `b5e6d4b28e773123d965c2938b0b653e05031fe1`. Nothing of Bloodshot itself is in this
repository or in the app: only our own scene files (`scene/*.blood`) and the finished films.

1. Clone Bloodshot at that commit, copy `scene/` to `src/examples/studies/inside/`, build: `./scripts/bloodshot build inside`.
2. Without a graphics card: `BLOODSHOT_TRACE=cpu`. About 6 to 9 seconds per picture on two processor cores, 20 to 30 minutes per film.
3. `render.sh NAME CLIP FRAMES SPP SIZE` draws the pictures and cleans them (`dnseq.py`, Open Image Denoise); `calm.py` evens out what still
   shimmers; `enc.sh` makes the `.mp4` (720 x 900, 30 pictures a second, no sound, at most 900 KB) and the first picture. Copy the scripts into a working folder; `F` is that
   folder, and it needs an `env.sh` with the paths of your compiler and Bloodshot.

| Film | Clip | Pictures | Samples | Size |
|---|---|---|---|---|
| door | 0 | 210 | 7 | 1 |
| rush | 1 | 180 | 4 | 0.8 |
| move | 2 | 180 | 4 | 0.9 |
| slow | 3 | 210 | 6 | 1 |

At least 4 samples per picture: below that, soft lights flicker. `<name>.jpg` is the first picture (what stands there while the film
loads), `<name>-s.jpg` the one that tells the story by itself (the row on the meal page, Reduce Motion). After a new film, raise `V` in
`inside-film.js`.
