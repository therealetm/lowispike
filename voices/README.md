# Voice recordings: what is still missing

For the voice assistant that records them. Everything you need is in this folder. Nobody has to answer a question first.

**Done, do not record again:** the app's tutorial (`tour.json`, en, de, es, ja) and the School (`school.json`; the English lessons are
`studio/school-audio/lesson-1.mp3` to `lesson-10.mp3`). Listen to one of them first: the new files must be the same voice.

## 1. What to record now: the Creator Studio tour, 54 short files

Text: `studio-tour.json`, under `cards`, only the field `say`. Languages: de, en, es. File name: `audio/<language>/studio-<card>.mp3`,
for example `audio/de/studio-hello.mp3`.

The 18 cards, in order: hello, you, photos, save, remake, talk, make, send, today, limits, posts, text, cook, film, ready, words, school, done.

## 2. How it should sound

- The same deep voice as in the tutorial and the School, one and the same in every language. Speak each language like someone who grew up with it.
- Friendly, a little slower than the tutorial, like helping somebody who does this for the first time. One line takes 6 to 16 seconds.
- Read exactly what is written. No greeting before it, nothing after it, no music, no sound effects.
- Say it like this: LOWiSPIKE = "low-ee-spike". XP = the two letters, the way that language says them. APP = the English word "app". AI, KI, IA = the letters.

## 3. The files

- mp3, mono, at least 24,000 Hz, 64 to 128 kbit/s.
- At most 0.3 seconds of silence at the start and at the end. All files equally loud (about -16 LUFS), nothing distorted.
- Listen to every file once. A wrong word, a cut-off end or a foreign accent: record that one again.

## 4. Where to put them

- Repository `therealetm/lowispike`, branch **`voice-recordings`** (it is there already), folder `voices/audio/`.
- Only add files in `voices/audio/`. Change nothing else, do not touch `main`, do not make a release, do not open a pull request.
- Upload after each language, in this order: de, en, es. Then nothing is lost if something stops.
- Do it now in the open chat. Do not schedule it for later.
- When a language is complete, add an empty file `voices/audio/<language>/STUDIO-DONE`.

They are put into the app from that branch (`tools/own-voice/take.py`). Please do not write passwords, keys or private names into any file.
