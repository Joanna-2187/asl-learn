// Records a captioned 60-120 second demo video of asl-learn.
//
//   cd demo && npm install && node record-demo.mjs
//
// What it does:
//   1. Starts the Vite dev server for the app (from the repo root).
//   2. Makes a placeholder webcam feed with ffmpeg and gives it to Chrome as a fake camera.
//   3. Drives the app with Playwright and captures frames with Chrome's screencast.
//   4. Writes captions.srt from the scene timings, synthesizes quiet background music,
//      and burns both into asl-learn-demo.mp4.
//   5. Checks the length with ffprobe and fails if it is outside 60-120 seconds.
//
// Needs: Node 22, ffmpeg + ffprobe on PATH, and Google Chrome (or set CHROME_PATH).

import { spawn, execFileSync } from 'node:child_process'
import { existsSync, statSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright-core'

const DEMO_DIR = dirname(fileURLToPath(import.meta.url))
const ROOT = join(DEMO_DIR, '..')
const PORT = 5199
const URL = `http://localhost:${PORT}/`
const OUT_MP4 = join(DEMO_DIR, 'asl-learn-demo.mp4')
const OUT_SRT = join(DEMO_DIR, 'captions.srt')
const WORK = mkdtempSync(join(tmpdir(), 'asl-demo-'))
const W = 1280
const H = 720

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

// ---------- 1. dev server ----------
function startServer() {
  const proc = spawn('npx', ['vite', '--port', String(PORT), '--strictPort'], { cwd: ROOT, stdio: 'pipe', detached: true })
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('Vite did not start in 30 s')), 30000)
    proc.stdout.on('data', (d) => {
      if (String(d).includes('Local:')) {
        clearTimeout(timer)
        resolve(proc)
      }
    })
    proc.on('exit', (code) => reject(new Error(`Vite exited with code ${code}`)))
  })
}

// ---------- 2. placeholder camera ----------
// The app mirrors the webcam, so the text is pre-flipped to read correctly on screen.
function makeFakeCamera() {
  const y4m = join(WORK, 'camera.y4m')
  const font = 'fontsize=26:fontcolor=white:x=(w-text_w)/2'
  execFileSync('ffmpeg', [
    '-y', '-loglevel', 'error',
    '-f', 'lavfi', '-i', 'color=c=0x1e293b:s=640x480:r=15:d=2',
    '-vf',
    [
      `drawtext=text='Placeholder camera feed':${font}:y=200`,
      `drawtext=text='(automated recording)':fontsize=20:fontcolor=0x94a3b8:x=(w-text_w)/2:y=245`,
      'hflip',
    ].join(','),
    '-pix_fmt', 'yuv420p', y4m,
  ])
  return y4m
}

// ---------- 3. browser walkthrough ----------
const captions = [] // { start, end, text } in seconds
let t0 = 0
const now = () => (Date.now() - t0) / 1000

async function scene(text, seconds, action) {
  const start = now()
  if (action) await action()
  const left = seconds * 1000 - (now() - start) * 1000
  if (left > 0) await sleep(left)
  captions.push({ start, end: now(), text })
}

async function spotlight(page, locator) {
  await page.evaluate(() => document.querySelectorAll('[data-demo-spot]').forEach((el) => {
    el.style.outline = ''
    el.removeAttribute('data-demo-spot')
  }))
  if (!locator) return
  await locator.first().scrollIntoViewIfNeeded()
  await locator.first().evaluate((el) => {
    el.setAttribute('data-demo-spot', '')
    el.style.outline = '3px solid #facc15'
    el.style.outlineOffset = '4px'
  })
}

async function smoothScroll(page, y) {
  await page.evaluate((top) => window.scrollTo({ top, behavior: 'smooth' }), y)
  await sleep(900)
}

async function record(camera) {
  const browser = await chromium.launch({
    ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' }),
    args: [
      '--use-fake-ui-for-media-stream',
      '--use-fake-device-for-media-stream',
      `--use-file-for-fake-video-capture=${camera}`,
    ],
  })
  const context = await browser.newContext({ viewport: { width: W, height: H }, permissions: ['camera'] })
  const page = await context.newPage()
  const model = join(ROOT, 'public/mediapipe/hand_landmarker.task')
  if (!existsSync(model) || statSync(model).size < 1_000_000) {
    // Without the model (e.g. the download was blocked), MediaPipe prints a long error in the
    // webcam panel. Hide it so the recording shows the app as a normal install looks.
    console.warn('hand_landmarker.task is missing; run `npm run setup:mediapipe` for live tracking.')
    await page.addInitScript(() => {
      new MutationObserver(() => {
        for (const el of document.querySelectorAll('span.text-amber-300')) {
          if (el.textContent?.startsWith('Model error')) el.style.display = 'none'
        }
      }).observe(document, { childList: true, subtree: true, characterData: true })
    })
  }
  await page.goto(URL)

  // Capture frames with Chrome's screencast (no extra Playwright download needed).
  const frames = [] // { t: epoch seconds, file }
  const cdp = await context.newCDPSession(page)
  cdp.on('Page.screencastFrame', ({ data, sessionId }) => {
    const file = join(WORK, `f${String(frames.length).padStart(5, '0')}.jpg`)
    writeFileSync(file, Buffer.from(data, 'base64'))
    frames.push({ t: Date.now() / 1000, file }) // receipt time, same clock as the captions
    cdp.send('Page.screencastFrameAck', { sessionId }).catch(() => {})
  })
  t0 = Date.now()
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 90, maxWidth: W, maxHeight: H })
  await page.getByRole('heading', { name: 'ASL Practice' }).waitFor()
  const btn = (name) => page.getByRole('button', { name, exact: true })

  await scene('asl-learn: learn ASL fingerspelling with your webcam, right in the browser.', 6)

  await scene('The webcam panel tracks your hand with MediaPipe. Your video never leaves your device.', 8, () =>
    spotlight(page, page.getByRole('heading', { name: 'Webcam' }).locator('xpath=../..')))
  await scene('(This automated recording uses a placeholder camera, so no hand is being scored.)', 4)

  await scene('Each sign has a reference picture of the handshape...', 6, () =>
    spotlight(page, page.getByRole('heading', { name: 'Letter A' }).locator('xpath=../..')))

  await scene('...plus handshape and palm tips written for that letter.', 5, async () => {
    await spotlight(page, page.getByText('Handshape tip').locator('xpath=../..'))
  })

  await scene('Live feedback scores your sign. Record an attempt with "Mark pass" or "Mark try again".', 7, async () => {
    await spotlight(page, btn('Mark pass').locator('xpath=../..'))
    await sleep(2500)
    await btn('Mark pass').click()
  })

  await scene('Pick any of the 26 letters from the sign picker. J and Z move, so you grade those yourself.', 8, async () => {
    await spotlight(page, null)
    await page.getByRole('heading', { name: 'Signs' }).scrollIntoViewIfNeeded()
    for (const l of ['B', 'C', 'L', 'Y']) {
      await btn(l).click()
      await sleep(1500)
    }
  })

  await scene('Settings: a left-hand mode and an optional ghost overlay of the target handshape.', 6, async () => {
    await smoothScroll(page, 0)
    await spotlight(page, page.getByText('Ghost overlay').locator('xpath=../..'))
    await page.getByLabel('I sign with my left hand').check()
    await sleep(1500)
    await page.getByLabel('Ghost overlay').check()
    await sleep(1500)
    await page.getByLabel('I sign with my left hand').uncheck()
  })

  await scene('Beyond the alphabet: numbers 0 to 10...', 5, async () => {
    await spotlight(page, null)
    await page.getByRole('heading', { name: 'Signs' }).scrollIntoViewIfNeeded()
    await page.getByRole('tab', { name: 'Numbers' }).click()
    await sleep(1200)
    await smoothScroll(page, 230)
  })

  await scene('...family signs, with animated references from Lifeprint...', 6, async () => {
    await page.getByRole('heading', { name: 'Signs' }).scrollIntoViewIfNeeded()
    await page.getByRole('tab', { name: 'Family' }).click()
    await sleep(1000)
    await smoothScroll(page, 230)
  })

  await scene('...and time-of-day signs.', 4, async () => {
    await page.getByRole('heading', { name: 'Signs' }).scrollIntoViewIfNeeded()
    await page.getByRole('tab', { name: 'Time of Day' }).click()
    await sleep(1000)
    await smoothScroll(page, 230)
  })

  await scene('Review mode uses spaced repetition (FSRS) to bring back letters right before you forget them.', 8, async () => {
    await smoothScroll(page, 0)
    await btn('Review').click()
    await sleep(2500)
    const startBtn = btn('Start review')
    if (await startBtn.isEnabled()) await startBtn.click()
  })

  await scene('Sign each letter from memory. The reference stays hidden until you ask for it.', 6, async () => {
    const show = btn('Show reference')
    await sleep(2500)
    if (await show.count()) await show.click()
  })

  await scene('The look-alike drill mixes letters that are easy to confuse, like A, S, E, T, M and N.', 8, async () => {
    await btn('Look-alike drill').click()
    await sleep(2500)
    await btn('A / S / E / T / M / N').click()
  })

  await scene('Feedback tells you which letter your hand drifted toward.', 5)

  await scene('Progress is saved in your browser, and you can download or restore it.', 6, async () => {
    await btn('About').click()
  })

  await scene('asl-learn  ·  github.com/Joanna-2187/asl-learn', 5)

  await cdp.send('Page.stopScreencast')
  const tEnd = Date.now() / 1000
  await context.close()
  await browser.close()

  // Turn the timestamped frames into an ffmpeg concat list, aligned to t0.
  const start = t0 / 1000
  const lines = []
  frames.forEach((f, i) => {
    const from = Math.max(f.t, start)
    const to = i + 1 < frames.length ? Math.max(frames[i + 1].t, start) : tEnd
    if (to - from <= 0 && i + 1 < frames.length) return
    if (lines.length === 0 && f.t > start) lines.push(`file '${f.file}'`, `duration ${(f.t - start).toFixed(3)}`)
    lines.push(`file '${f.file}'`, `duration ${Math.max(to - from, 0.001).toFixed(3)}`)
  })
  lines.push(`file '${frames.at(-1).file}'`)
  const list = join(WORK, 'frames.txt')
  writeFileSync(list, lines.join('\n') + '\n')
  return list
}

// ---------- 4. captions + encode ----------
function srtTime(s) {
  const ms = Math.max(0, Math.round(s * 1000))
  const p = (n, w = 2) => String(n).padStart(w, '0')
  return `${p(Math.floor(ms / 3600000))}:${p(Math.floor(ms / 60000) % 60)}:${p(Math.floor(ms / 1000) % 60)},${p(ms % 1000, 3)}`
}

function writeSrt() {
  const body = captions
    .map((c, i) => `${i + 1}\n${srtTime(c.start)} --> ${srtTime(c.end)}\n${c.text}\n`)
    .join('\n')
  writeFileSync(OUT_SRT, body)
}

function encode(frameList, music) {
  // Copy the SRT next to the input so the subtitles filter gets a plain path with no escaping.
  const srt = join(WORK, 'captions.srt')
  writeFileSync(srt, readFileSync(OUT_SRT, 'utf8'))
  const style = 'FontName=Inter,FontSize=20,PrimaryColour=&H00FFFFFF,BackColour=&H99000000,BorderStyle=3,Outline=6,Shadow=0,MarginV=24'
  execFileSync('ffmpeg', [
    '-y', '-loglevel', 'error',
    '-f', 'concat', '-safe', '0', '-i', frameList,
    '-i', music,
    '-vf', `scale=${W}:${H}:force_original_aspect_ratio=decrease,pad=${W}:${H}:(ow-iw)/2:(oh-ih)/2,fps=30,subtitles=captions.srt:force_style='${style}'`,
    '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '23', '-pix_fmt', 'yuv420p',
    '-c:a', 'aac', '-b:a', '128k', '-af', 'volume=0.6', '-shortest',
    '-movflags', '+faststart',
    'out.mp4',
  ], { cwd: WORK })
  renameSync(join(WORK, 'out.mp4'), OUT_MP4)
}

// ---------- 4b. background music ----------
// A soft, original chord loop synthesized here (no licensed audio): pad + arpeggio + bass,
// C - Am - F - G, about 84 BPM, mixed quietly under the captions.
function makeMusic(seconds, fadeEnd = seconds) {
  const rate = 44100
  const n = Math.ceil(seconds * rate)
  const left = new Float32Array(n)
  const right = new Float32Array(n)
  const hz = (midi) => 440 * 2 ** ((midi - 69) / 12)
  const chords = [
    [60, 64, 67, 71], // Cmaj7
    [57, 60, 64, 67], // Am7
    [53, 57, 60, 64], // Fmaj7
    [55, 59, 62, 65], // G7
  ]
  const beat = 60 / 84
  const bar = beat * 4
  const add = (buf, i, v) => { if (i >= 0 && i < n) buf[i] += v }

  for (let barStart = 0, b = 0; barStart < seconds; barStart += bar, b++) {
    const chord = chords[b % chords.length]
    // Pad: slightly detuned sines, slow attack and release, spread left/right.
    const len = Math.floor((bar + 1) * rate)
    const s0 = Math.floor(barStart * rate)
    chord.forEach((m, k) => {
      const f = hz(m)
      const pan = 0.3 + 0.4 * (k / 3)
      for (let j = 0; j < len; j++) {
        const t = j / rate
        const env = Math.min(1, t / 0.8) * Math.min(1, Math.max(0, (bar + 1 - t) / 1.0))
        const v = 0.05 * env * (Math.sin(2 * Math.PI * f * t) + 0.6 * Math.sin(2 * Math.PI * f * 1.003 * t))
        add(left, s0 + j, v * (1 - pan))
        add(right, s0 + j, v * pan)
      }
    })
    // Bass: root note an octave down on beats 1 and 3.
    for (const at of [0, 2]) {
      const f = hz(chord[0] - 24)
      const st = Math.floor((barStart + at * beat) * rate)
      for (let j = 0; j < Math.floor(beat * 2 * rate); j++) {
        const t = j / rate
        const v = 0.12 * Math.exp(-t * 1.5) * Math.min(1, t / 0.01) * Math.sin(2 * Math.PI * f * t)
        add(left, st + j, v)
        add(right, st + j, v)
      }
    }
    // Arpeggio: eighth-note plucks up and down the chord, an octave up.
    const pattern = [0, 1, 2, 3, 2, 1, 0, 2]
    pattern.forEach((idx, e) => {
      const f = hz(chord[idx] + 12)
      const st = Math.floor((barStart + e * beat / 2) * rate)
      const pan = e % 2 ? 0.65 : 0.35
      for (let j = 0; j < Math.floor(0.9 * rate); j++) {
        const t = j / rate
        const env = Math.exp(-t * 5) * Math.min(1, t / 0.005)
        const v = 0.06 * env * (Math.sin(2 * Math.PI * f * t) + 0.25 * Math.sin(4 * Math.PI * f * t))
        add(left, st + j, v * (1 - pan))
        add(right, st + j, v * pan)
      }
    })
  }

  // Normalize, fade in over 2 s and out over the 3 s before fadeEnd, write a 16-bit stereo WAV.
  let peak = 0
  for (let i = 0; i < n; i++) peak = Math.max(peak, Math.abs(left[i]), Math.abs(right[i]))
  const gain = 0.5 / peak
  const data = Buffer.alloc(n * 4)
  for (let i = 0; i < n; i++) {
    const t = i / rate
    const fade = Math.max(0, Math.min(1, t / 2, (fadeEnd - t) / 3))
    data.writeInt16LE(Math.round(Math.max(-1, Math.min(1, left[i] * gain * fade)) * 32767), i * 4)
    data.writeInt16LE(Math.round(Math.max(-1, Math.min(1, right[i] * gain * fade)) * 32767), i * 4 + 2)
  }
  const header = Buffer.alloc(44)
  header.write('RIFF', 0); header.writeUInt32LE(36 + data.length, 4); header.write('WAVE', 8)
  header.write('fmt ', 12); header.writeUInt32LE(16, 16); header.writeUInt16LE(1, 20); header.writeUInt16LE(2, 22)
  header.writeUInt32LE(rate, 24); header.writeUInt32LE(rate * 4, 28); header.writeUInt16LE(4, 32); header.writeUInt16LE(16, 34)
  header.write('data', 36); header.writeUInt32LE(data.length, 40)
  const wav = join(WORK, 'music.wav')
  writeFileSync(wav, Buffer.concat([header, data]))
  return wav
}

// ---------- 5. length check ----------
function checkLength() {
  const out = execFileSync('ffprobe', [
    '-v', 'error', '-show_entries', 'format=duration', '-of', 'default=nw=1:nk=1', OUT_MP4,
  ]).toString().trim()
  const seconds = Number(out)
  console.log(`ffprobe duration: ${seconds.toFixed(2)} s`)
  if (!(seconds >= 60 && seconds <= 120)) {
    throw new Error(`Video is ${seconds.toFixed(1)} s; it must be between 60 and 120 s.`)
  }
}

const server = await startServer()
try {
  const camera = makeFakeCamera()
  const frameList = await record(camera)
  writeSrt()
  // The music runs a little past the video (-shortest trims it) and fades out as the last caption ends.
  const lastCaption = captions.at(-1).end
  encode(frameList, makeMusic(lastCaption + 4, lastCaption))
  checkLength()
  console.log(`Wrote ${OUT_MP4} and ${OUT_SRT}`)
} finally {
  try { process.kill(-server.pid) } catch { server.kill() }
  rmSync(WORK, { recursive: true, force: true })
}
