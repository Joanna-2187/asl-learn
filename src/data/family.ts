import type { SignDef } from '../lib/types.ts'

/**
 * Family signs. Add entries here and they appear in the app automatically.
 * Reference media: line drawing in public/references/family/line/<slug>.gif (shown first), then either
 * photo frames in frames/<slug>/1.jpg..N.jpg (set `frames: N`) or <slug>.png / .mp4.
 * All involve movement or a location on the face, so they are self-graded.
 * Male relatives are signed near the forehead, female relatives near the chin or cheek.
 */
export const FAMILY_SIGNS: SignDef[] = [
  {
    slug: 'mom',
    frames: 2,
    label: 'Mom',
    description: 'Spread all five fingers (a "5" hand) and tap your thumb on your chin twice.',
    handshapeTip: 'Fingers stay spread and relaxed; only the thumb touches.',
    palmTip: 'Palm faces sideways, toward your non-dominant side.',
  },
  {
    slug: 'dad',
    frames: 2,
    label: 'Dad',
    description: 'Spread all five fingers (a "5" hand) and tap your thumb on your forehead twice.',
    handshapeTip: 'Same handshape as Mom, just higher: forehead for male, chin for female.',
    palmTip: 'Palm faces sideways, toward your non-dominant side.',
  },
  {
    slug: 'brother',
    frames: 2,
    label: 'Brother',
    description: 'Make an "L" with both hands. Start your dominant "L" at your forehead, then bring it down to rest on top of your other "L" in front of you.',
    handshapeTip: 'Both hands: thumb up, index finger pointing forward.',
    palmTip: 'Both palms face sideways; the top hand lands on the bottom hand.',
  },
  {
    slug: 'sister',
    frames: 2,
    label: 'Sister',
    description: 'Make an "L" with both hands. Start your dominant "L" with the thumb along your jaw, then bring it down to rest on top of your other "L" in front of you.',
    handshapeTip: 'Both hands: thumb up, index finger pointing forward.',
    palmTip: 'Same as Brother, but starting at the jaw instead of the forehead.',
  },
  {
    slug: 'baby',
    frames: 3,
    label: 'Baby',
    description: 'Cradle your arms in front of you, one forearm resting on the other with both palms up, and rock them side to side.',
    handshapeTip: 'Flat hands, fingers together.',
    palmTip: 'Both palms face up, like holding a baby.',
  },
  {
    slug: 'aunt',
    frames: 2,
    label: 'Aunt',
    description: 'Make an "A" handshape beside your cheek, near the corner of your mouth, and shake it a little.',
    handshapeTip: 'Fist with the thumb resting along the side of the index finger.',
    palmTip: 'Palm faces forward, close to the cheek but not touching.',
  },
  {
    slug: 'uncle',
    frames: 3,
    label: 'Uncle',
    description: 'Make a "U" handshape beside your temple and shake it a little or make small circles.',
    handshapeTip: 'Index and middle fingers up and together; other fingers folded with the thumb.',
    palmTip: 'Palm faces forward, near the side of the forehead.',
  },
  {
    slug: 'grandpa',
    frames: 4,
    label: 'Grandpa',
    description: 'Start with the Dad sign (thumb of a "5" hand on your forehead), then move the hand forward in two small arcs.',
    handshapeTip: 'Keep the "5" hand throughout; the two bounces show a generation back.',
    palmTip: 'Palm faces sideways as the hand moves away from you.',
  },
  {
    slug: 'grandma',
    frames: 3,
    label: 'Grandma',
    description: 'Start with the Mom sign (thumb of a "5" hand on your chin), then move the hand forward in two small arcs.',
    handshapeTip: 'Keep the "5" hand throughout; the two bounces show a generation back.',
    palmTip: 'Palm faces sideways as the hand moves away from you.',
  },
]
