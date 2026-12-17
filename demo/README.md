# Demo video

`asl-learn-demo.mp4` (about 1:43, captions burned in, quiet background music) is made by `record-demo.mjs`.

```bash
npm install            # in the repo root, once
cd demo
npm install
npm run record         # writes asl-learn-demo.mp4 and captions.srt, then checks the length with ffprobe
```

Needs Node 22, `ffmpeg`/`ffprobe` on your PATH (`brew install ffmpeg`), and Google Chrome
(or set `CHROME_PATH` to a Chrome/Chromium binary).

The script starts the Vite dev server, gives Chrome a placeholder camera feed made with ffmpeg,
drives the app with Playwright, captures frames with Chrome's screencast, writes `captions.srt`
from the scene timings, synthesizes an original background track in code (no licensed audio), burns the captions in and mixes the music with ffmpeg, and fails if the video is not 60 to 120 seconds long.
