import type { LetterTarget, SignDef } from '../lib/types.ts'
import { ALL_LETTERS } from './letters.ts'
import { DAYTIME_SIGNS } from './daytime.ts'
import { FAMILY_SIGNS } from './family.ts'
import { NUMBER_SIGNS } from './numbers.ts'

export type CategoryId = 'alphabet' | 'numbers' | 'family' | 'daytime'

/** A sign plus where it lives in the index. */
export interface Sign extends LetterTarget {
  category: CategoryId
  /** URL prefix (no extension) of this sign's reference media. */
  refBase: string
  /** Photo frames played as a loop (see SignDef.frames). */
  frames?: number
}

export interface Category {
  id: CategoryId
  label: string
  blurb: string
  /** Tailwind grid classes for the sign picker; short labels fit more columns. */
  gridClass: string
  signs: Sign[]
}

function fromDefs(category: Exclude<CategoryId, 'alphabet'>, defs: SignDef[]): Sign[] {
  return defs.map((d) => ({
    letter: `${category}:${d.slug}`,
    label: d.label,
    description: d.description,
    handshapeTip: d.handshapeTip,
    palmTip: d.palmTip,
    // Signs are self-graded unless their data file says the camera can score them.
    motion: !d.scored,
    category,
    refBase: `${import.meta.env.BASE_URL}references/${category}/${d.slug}`,
    frames: d.frames,
  }))
}

const ALPHABET: Sign[] = ALL_LETTERS.map((l) => ({ ...l, category: 'alphabet', refBase: `${import.meta.env.BASE_URL}references/${l.letter}` }))

/** Display order of the index. To add a category: add its id above, a data file, and an entry here. */
export const CATEGORIES: Category[] = [
  { id: 'alphabet', label: 'Alphabet', blurb: 'Fingerspelling, A to Z. Camera-scored except J and Z.', gridClass: 'grid-cols-6 sm:grid-cols-8', signs: ALPHABET },
  { id: 'numbers', label: 'Numbers', blurb: 'Counting signs. Self-graded against the reference.', gridClass: 'grid-cols-4 sm:grid-cols-6', signs: fromDefs('numbers', NUMBER_SIGNS) },
  { id: 'family', label: 'Family', blurb: 'Family members. Self-graded against the reference.', gridClass: 'grid-cols-2 sm:grid-cols-3', signs: fromDefs('family', FAMILY_SIGNS) },
  { id: 'daytime', label: 'Time of Day', blurb: 'Times of day. Self-graded against the reference.', gridClass: 'grid-cols-2 sm:grid-cols-3', signs: fromDefs('daytime', DAYTIME_SIGNS) },
]

export const CATEGORIES_BY_ID = Object.fromEntries(CATEGORIES.map((c) => [c.id, c])) as Record<CategoryId, Category>

export const ALL_SIGNS: Sign[] = CATEGORIES.flatMap((c) => c.signs)
export const SIGNS_BY_ID = Object.fromEntries(ALL_SIGNS.map((s) => [s.letter, s])) as Record<string, Sign>
export const SIGN_ORDER = ALL_SIGNS.map((s) => s.letter)
