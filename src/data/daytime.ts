import type { SignDef } from '../lib/types.ts'

/**
 * Daytime signs. Add entries here and they appear in the app automatically.
 * Reference media: line drawing in public/references/daytime/line/<slug>.gif (shown first), then either
 * photo frames in frames/<slug>/1.jpg..N.jpg (set `frames: N`) or <slug>.png / .mp4.
 * All follow the sun: your non-dominant arm is the horizon and your dominant hand is the sun.
 * They involve movement, so they are self-graded.
 */
export const DAYTIME_SIGNS: SignDef[] = [
  {
    slug: 'morning',
    frames: 2,
    label: 'Morning',
    description: 'Put your non-dominant hand in the crook of your dominant elbow. Raise your dominant forearm from flat to upright, like the sun rising.',
    handshapeTip: 'Dominant hand flat, fingers together.',
    palmTip: 'Dominant palm faces you as it rises.',
  },
  {
    slug: 'noon',
    label: 'Noon',
    description: 'Hold your non-dominant arm flat in front of you. Rest your dominant elbow on its back and point your dominant forearm straight up, like the sun overhead.',
    handshapeTip: 'Dominant hand flat, fingers together and pointing up.',
    palmTip: 'Dominant palm faces sideways (or forward).',
  },
  {
    slug: 'afternoon',
    frames: 4,
    label: 'Afternoon',
    description: 'Like Noon, but tilt your dominant forearm forward and down at about 45 degrees, like the sun starting to set. You can bounce it slightly.',
    handshapeTip: 'Dominant hand flat, fingers together.',
    palmTip: 'Dominant palm faces forward and a little down.',
  },
  {
    slug: 'night',
    frames: 2,
    label: 'Night / Evening',
    description: 'Hold your non-dominant arm flat in front of you. Bend your dominant hand down over the back of that wrist and tap it, like the sun dropping below the horizon. Evening is often signed the same way.',
    handshapeTip: 'Dominant hand bent at the knuckles, fingers together.',
    palmTip: 'Dominant palm faces down.',
  },
  {
    slug: 'midnight',
    frames: 4,
    label: 'Midnight',
    description: 'Hold your non-dominant arm flat in front of you. Point your dominant forearm straight down beneath it, like the sun on the other side of the earth.',
    handshapeTip: 'Dominant hand flat, fingers together and pointing down.',
    palmTip: 'Dominant palm faces sideways.',
  },
]
