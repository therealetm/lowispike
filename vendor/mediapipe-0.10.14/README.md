# MediaPipe Tasks Vision 0.10.14 (vendored, unmodified)

- Source: npm `@mediapipe/tasks-vision@0.10.14` (vision_bundle.mjs and wasm/), Apache-2.0, (c) Google LLC.
- Model: `pose_landmarker_lite.task` from https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task (Apache-2.0).
- Model (9 Dec 2026): `face_landmarker.task` from https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task (Apache-2.0, 3.7 MB; face mesh with irises and eye scores). Used only by ride-hands-free.js (Home > two taps on the companion > Play without hands: Head and Eyes), loaded only after Start there.
- Model (9 Dec 2026, second round): `hand_landmarker.task` from https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task (Apache-2.0, 7.8 MB; 21 points per hand, up to two hands). Used only by ride-hands-free.js for Hand and Finger (the high-five lock-in, then the palm or the fingertip), loaded only after Start there. Hand no longer uses the pose model.
- Otherwise used only by mirror-move.js (Move > Mirror mode), loaded after the user taps "Turn on camera". Everything runs on the device; no frame leaves the phone.
- Not in sw.js STATIC on purpose (about 24 MB); the browser HTTP cache keeps it after the first use.
- Do not hand-edit. To upgrade, replace the whole folder and update MP_BASE in mirror-move.js.
