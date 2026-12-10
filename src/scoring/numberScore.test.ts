import { describe, expect, it } from 'vitest'
import fixtures from './numberFixtures.json'
import { SCORED_NUMBERS, createTenScorer, scoreNumber } from './numberScore.ts'

// Real hands: MediaPipe world landmarks taken from the reference photos of 1-9.
const hand = (n: string) => (fixtures as Record<string, number[][]>)[n].map(([x, y, z]) => ({ x, y, z }))

describe('scoreNumber', () => {
  it('passes each reference hand for its own number', () => {
    for (const n of SCORED_NUMBERS) expect(scoreNumber(hand(n), n).pass, `number ${n}`).toBe(true)
  })

  it('rejects every reference hand for every other number', () => {
    for (const shown of SCORED_NUMBERS) {
      for (const target of SCORED_NUMBERS) {
        if (shown !== target) expect(scoreNumber(hand(shown), target).pass, `showing ${shown} for ${target}`).toBe(false)
      }
    }
  })

  it('says what to change and what it looks like instead', () => {
    const r = scoreNumber(hand('3'), '2')
    expect(r.handshape.message).toContain('tuck your thumb')
    expect(r.handshape.message).toContain('looks more like 3')
    expect(scoreNumber(hand('4'), '9').handshape.message).toContain('touch your thumb tip to your index fingertip')
  })

  it('handles a missing hand', () => {
    expect(scoreNumber(null, '1').handDetected).toBe(false)
  })
})

describe('createTenScorer', () => {
  /** Rotate the hand about the camera axis by `deg` degrees, like a wrist twist seen from the front. */
  const twisted = (deg: number) => {
    const r = (deg * Math.PI) / 180
    return hand('10').map((p) => ({ x: p.x * Math.cos(r) - p.y * Math.sin(r), y: p.x * Math.sin(r) + p.y * Math.cos(r), z: p.z }))
  }

  it('does not pass a still thumbs-up, and asks for the twist', () => {
    const score = createTenScorer()
    let r = score(hand('10'), 0)
    for (let t = 33; t <= 1500; t += 33) r = score(hand('10'), t)
    expect(r.pass).toBe(false)
    expect(r.handshape.message).toContain('twist')
  })

  it('passes once the thumbs-up twists', () => {
    const score = createTenScorer()
    let r = score(twisted(-35), 0)
    for (let t = 33; t <= 600; t += 33) r = score(twisted(-35 + (70 * t) / 600), t)
    expect(r.pass).toBe(true)
  })

  it('forgets an old twist and rejects other hand shapes', () => {
    const score = createTenScorer()
    score(twisted(-35), 0)
    score(twisted(35), 300)
    expect(score(twisted(35), 2500).pass).toBe(false)
    const open = score(hand('5'), 2600)
    expect(open.pass).toBe(false)
    expect(open.handshape.message).toContain('thumbs-up')
  })
})
