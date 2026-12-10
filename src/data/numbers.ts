import type { SignDef } from '../lib/types.ts'

/**
 * Numbers signs. Add entries here and they appear in the app automatically.
 * Reference media goes in public/references/numbers/<slug>.png (or .svg / .mp4).
 * 0 reuses the letter O drawing and template, since the sign is the same handshape.
 * All are camera-scored (src/scoring/numberScore.ts). 10 needs the twist as well as the thumbs-up shape.
 */
export const NUMBER_SIGNS: SignDef[] = [
  { slug: '0', label: '0', scored: true, description: 'Same as the letter O: curve your fingers and touch your thumb to your fingertips to make a round "O".' },
  { slug: '1', label: '1', scored: true, description: 'Point your index finger up. Curl the other fingers into your palm and rest your thumb across them.' },
  { slug: '2', label: '2', scored: true, description: 'Hold up your index and middle fingers, slightly apart. Fold the other fingers down and hold them with your thumb.' },
  { slug: '3', label: '3', scored: true, description: 'Extend your thumb, index and middle fingers. Fold your ring and pinky fingers down.' },
  { slug: '4', label: '4', scored: true, description: 'Hold up your four fingers, spread apart. Tuck your thumb across your palm.' },
  { slug: '5', label: '5', scored: true, description: 'Spread all five fingers, thumb included, with your palm facing out.' },
  { slug: '6', label: '6', scored: true, description: 'Touch your thumb to your pinky. Keep your index, middle and ring fingers up.' },
  { slug: '7', label: '7', scored: true, description: 'Touch your thumb to your ring finger. Keep your index, middle and pinky fingers up.' },
  { slug: '8', label: '8', scored: true, description: 'Touch your thumb to your middle finger. Keep your index, ring and pinky fingers up.' },
  { slug: '9', label: '9', scored: true, description: 'Touch your thumb to your index finger. Keep your middle, ring and pinky fingers up.' },
  { slug: '10', label: '10', scored: true, description: 'Make a thumbs-up with a fist (like the letter A), then shake or twist your wrist a little.' },
]
