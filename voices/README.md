# Voice recordings: what to record and where to put it

For the voice assistant that records them. Everything you need is in this folder. Nobody has to answer a question first.

## 1. What to record (107 short files)

| What | Text | Languages | File name |
|---|---|---|---|
| The tutorial, 8 lines | `tour.json`, under `cards` | en, de, es, ja | `audio/<language>/tour-<card>.mp3`, for example `audio/de/tour-hello.mp3` |
| The School, 10 lessons | `school.json`, under `lessons`, only the field `say` | de, es, ja | `audio/<language>/lesson-<number>.mp3`, for example `audio/ja/lesson-3.mp3` |
| The Creator Studio tour, 15 lines | `studio-tour.json`, under `cards`, only the field `say` | en, de, es | `audio/<language>/studio-<card>.mp3`, for example `audio/de/studio-hello.mp3` |

The English lessons are recorded already (`studio/school-audio/lesson-1.mp3` to `lesson-10.mp3`). Do not record them again. Use the same voice as there.

The tutorial's cards, in order: hello, scan, today, kitchen, workout, community, studio, done.
The Studio tour's cards, in order: hello, you, photos, save, remake, talk, make, send, text, cook, film, ready, words, school, done.

## 2. How it should sound

- Your own voice, one and the same in all four languages. Speak each language like someone who grew up with it.
- Tutorial: friendly and awake, like showing a friend around. All eight lines of one language together take at most 60 seconds.
- Creator Studio tour: the same friendly voice, a little slower, like helping somebody who does this for the first time. One line takes 6 to 14 seconds.
- School: calm and clear, like a voice note to a friend. One lesson takes 35 to 65 seconds. A short breath between paragraphs.
- Read exactly what is written. No greeting before it, nothing after it, no music, no sound effects.
- Say it like this: LOWiSPIKE = "low-ee-spike". XP = the two letters, the way that language says them. APP = the English word "app". AI, KI, IA = the letters.

## 3. The files

- mp3, mono, at least 24,000 Hz, 64 to 128 kbit/s.
- At most 0.3 seconds of silence at the start and at the end. All files equally loud (about -16 LUFS), nothing distorted.
- Listen to every file once. A wrong word, a cut-off end or a foreign accent: record that one again.

## 4. Where to put them

- Repository `therealetm/lowispike`, branch **`voice-recordings`** (make it from `main`), folder `voices/audio/`.
- Only add files in `voices/audio/`. Change nothing else, do not touch `main`, do not make a release, do not open a pull request.
- Upload after each language, in this order: de, en, es, ja. Then nothing is lost if something stops.
- Do it now in the open chat. Do not schedule it for later.
- When a language is complete, add an empty file `voices/audio/<language>/DONE`. When all four are complete, you are finished.

The app picks the files up from that branch by itself and puts them in. Please do not write passwords, keys or private names into any file.
