import { distance } from '../lib/geometry.ts'
import type { LandmarkList, ScoreResult } from '../lib/types.ts'

/**
 * Rule-based scoring for the number signs 1-9. There is no landmark dataset for digits, so instead of templates
 * each number is described by which fingers are up or down and which fingertip the thumb touches. All measures
 * are distances divided by palm size, so hand size and camera distance don't matter.
 * (0 reuses the letter O template; 10 is a motion sign and stays self-graded.)
 */

type FingerName = 'index' | 'middle' | 'ring' | 'pinky'
type FingerState = 'up' | 'down' | 'touch'
type ThumbState = 'out' | 'tucked' | 'touch'

interface NumberSpec {
  fingers: Record<FingerName, FingerState>
  thumb: ThumbState
}

const SPECS: Record<string, NumberSpec> = {
  '1': { fingers: { index: 'up', middle: 'down', ring: 'down', pinky: 'down' }, thumb: 'tucked' },
  '2': { fingers: { index: 'up', middle: 'up', ring: 'down', pinky: 'down' }, thumb: 'tucked' },
  '3': { fingers: { index: 'up', middle: 'up', ring: 'down', pinky: 'down' }, thumb: 'out' },
  '4': { fingers: { index: 'up', middle: 'up', ring: 'up', pinky: 'up' }, thumb: 'tucked' },
  '5': { fingers: { index: 'up', middle: 'up', ring: 'up', pinky: 'up' }, thumb: 'out' },
  '6': { fingers: { index: 'up', middle: 'up', ring: 'up', pinky: 'touch' }, thumb: 'touch' },
  '7': { fingers: { index: 'up', middle: 'up', ring: 'touch', pinky: 'up' }, thumb: 'touch' },
  '8': { fingers: { index: 'up', middle: 'touch', ring: 'up', pinky: 'up' }, thumb: 'touch' },
  '9': { fingers: { index: 'touch', middle: 'up', ring: 'up', pinky: 'up' }, thumb: 'touch' },
}

/** Numbers that are scored from the camera with these rules. */
export const SCORED_NUMBERS = Object.keys(SPECS)

// Thresholds sit in the gaps measured on real hands (see numberScore.test.ts): extended fingertips reach >= 1.4 palm
// lengths from the wrist, curled ones <= 0.97; a touching thumb tip is <= 0.2 from the fingertip, others >= 0.48.
const UP_MIN = 1.25
const DOWN_MAX = 1.1
const TOUCH_MAX = 0.35
const THUMB_OUT_MIN = 0.95
const THUMB_TUCK_MAX = 0.8

const FINGERS: Record<FingerName, { mcp: number; tip: number }> = {
  index: { mcp: 5, tip: 8 },
  middle: { mcp: 9, tip: 12 },
  ring: { mcp: 13, tip: 16 },
  pinky: { mcp: 17, tip: 20 },
}
const FINGER_NAMES = Object.keys(FINGERS) as FingerName[]

interface Check {
  /** Slack in palm lengths; negative means the sign is off. */
  slack: number
  hint: string
}

function measure(p: LandmarkList) {
  const palm = distance(p[0], p[9]) || 1e-6
  const reach = {} as Record<FingerName, number>
  const touch = {} as Record<FingerName, number>
  for (const n of FINGER_NAMES) {
    reach[n] = distance(p[0], p[FINGERS[n].tip]) / palm
    touch[n] = distance(p[4], p[FINGERS[n].tip]) / palm
  }
  // Thumb tip to the base of the pinky: large when the thumb is out to the side, small when it is across the palm.
  const thumbSpread = distance(p[4], p[17]) / palm
  return { reach, touch, thumbSpread }
}

function checksFor(spec: NumberSpec, m: ReturnType<typeof measure>): Check[] {
  const checks: Check[] = []
  for (const n of FINGER_NAMES) {
    const state = spec.fingers[n]
    if (state === 'up') {
      checks.push({ slack: m.reach[n] - UP_MIN, hint: `straighten your ${n} finger` })
      // A raised finger must not be the one the thumb is touching (that is what tells 4 and 7 apart).
      checks.push({ slack: m.touch[n] - TOUCH_MAX, hint: `move your thumb away from your ${n} fingertip` })
    } else if (state === 'down') checks.push({ slack: DOWN_MAX - m.reach[n], hint: `curl your ${n} finger down` })
    else checks.push({ slack: TOUCH_MAX - m.touch[n], hint: `touch your thumb tip to your ${n} fingertip` })
  }
  if (spec.thumb === 'out') checks.push({ slack: m.thumbSpread - THUMB_OUT_MIN, hint: 'stretch your thumb out to the side' })
  else if (spec.thumb === 'tucked') checks.push({ slack: THUMB_TUCK_MAX - m.thumbSpread, hint: 'tuck your thumb in across your palm' })
  return checks
}

/** Score a hand (MediaPipe world landmarks) against number `slug` ('1' to '9'). */
export function scoreNumber(landmarks: LandmarkList | null | undefined, slug: string): ScoreResult {
  if (!landmarks || landmarks.length < 21) {
    return {
      handDetected: false,
      handshape: { ok: false, message: 'No hand detected. Show your hand clearly in the camera frame.' },
      pass: false,
    }
  }
  const spec = SPECS[slug]
  if (!spec) {
    return { handDetected: true, handshape: { ok: false, message: 'This number is not scored automatically.' }, pass: false }
  }

  const m = measure(landmarks)
  const checks = checksFor(spec, m)
  const failed = checks.filter((c) => c.slack < 0).sort((a, b) => a.slack - b.slack)
  const pass = failed.length === 0

  let message = 'Handshape looks good.'
  if (!pass) {
    message = `Adjust: ${failed.slice(0, 2).map((c) => c.hint).join('; ')}.`
    // Name another number that fits cleanly, which is usually what the learner is actually showing.
    const other = SCORED_NUMBERS.find((s) => s !== slug && checksFor(SPECS[s], m).every((c) => c.slack >= 0))
    if (other) message += ` That looks more like ${other}.`
  }

  const worst = Math.min(...checks.map((c) => c.slack))
  return {
    handDetected: true,
    handshape: { ok: pass, message },
    // Same scale the letter scorer uses for grading: higher means a clearer sign.
    margin: Math.max(0, Math.min(1, worst * 2.5)),
    pass,
  }
}

// ---- 10: thumbs-up with a twist -------------------------------------------------------------------------------

/** Fingers curled into a fist and the thumb sticking out (separates a thumbs-up from the letter A). */
const FIST_REACH_MAX = 1.1
const THUMB_WRIST_MIN = 1.2
const THUMB_AWAY_MIN = 0.5
/** The twist must swing the thumb at least this far (degrees) within the window. */
const TWIST_MIN_DEG = 30
const TWIST_WINDOW_MS = 1500

function thumbsUpChecks(p: LandmarkList): Check[] {
  const m = measure(p)
  const palm = distance(p[0], p[9]) || 1e-6
  const checks: Check[] = FINGER_NAMES.map((n) => ({ slack: FIST_REACH_MAX - m.reach[n], hint: `curl your ${n} finger into your fist` }))
  checks.push({ slack: distance(p[4], p[0]) / palm - THUMB_WRIST_MIN, hint: 'stick your thumb straight up' })
  checks.push({ slack: distance(p[4], p[6]) / palm - THUMB_AWAY_MIN, hint: 'move your thumb away from your fingers' })
  return checks
}

function thumbDirection(p: LandmarkList) {
  const v = { x: p[4].x - p[2].x, y: p[4].y - p[2].y, z: p[4].z - p[2].z }
  const len = Math.hypot(v.x, v.y, v.z) || 1e-6
  return { x: v.x / len, y: v.y / len, z: v.z / len }
}

/**
 * Scorer for 10. It remembers the last second and a half of thumb directions, so call it once per frame with
 * the frame's time. It passes while the hand is a thumbs-up and the thumb has recently swung through a twist.
 */
export function createTenScorer() {
  let history: { t: number; d: { x: number; y: number; z: number } }[] = []
  return (landmarks: LandmarkList | null | undefined, nowMs: number): ScoreResult => {
    if (!landmarks || landmarks.length < 21) {
      history = []
      return scoreNumber(null, '10')
    }
    const failed = thumbsUpChecks(landmarks).filter((c) => c.slack < 0).sort((a, b) => a.slack - b.slack)
    if (failed.length) {
      history = []
      return {
        handDetected: true,
        handshape: { ok: false, message: `Make a thumbs-up: ${failed.slice(0, 2).map((c) => c.hint).join('; ')}.` },
        pass: false,
      }
    }
    history = [...history.filter((h) => nowMs - h.t <= TWIST_WINDOW_MS), { t: nowMs, d: thumbDirection(landmarks) }]
    let swing = 0
    for (let i = 0; i < history.length; i++) {
      for (let j = i + 1; j < history.length; j++) {
        const a = history[i].d
        const b = history[j].d
        const cos = Math.min(1, Math.max(-1, a.x * b.x + a.y * b.y + a.z * b.z))
        swing = Math.max(swing, (Math.acos(cos) * 180) / Math.PI)
      }
    }
    const pass = swing >= TWIST_MIN_DEG
    return {
      handDetected: true,
      handshape: {
        ok: pass,
        message: pass ? 'Thumbs-up with a twist. Looks good.' : 'Good thumbs-up. Now twist your wrist side to side.',
      },
      margin: Math.min(1, swing / (TWIST_MIN_DEG * 2)),
      pass,
    }
  }
}
