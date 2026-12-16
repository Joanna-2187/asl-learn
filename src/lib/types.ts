export interface Point3D {
  x: number
  y: number
  z: number
}

export type LandmarkList = Point3D[]

/** Unique sign id. Alphabet signs use the bare letter ('A'); other categories use 'category:slug' (e.g. 'numbers:1'). */
export interface LetterTarget {
  letter: string
  label: string
  description: string
  handshapeTip?: string
  palmTip?: string
  referenceImage?: string
  referenceVideo?: string
  /** Self-graded signs (J, Z and every non-alphabet sign) are practised with the reference only; no automatic scoring yet. */
  motion?: boolean
}

export interface ParameterFeedback {
  ok: boolean
  message: string
}

export interface ScoreResult {
  handDetected: boolean
  handshape: ParameterFeedback
  pass: boolean
  /** How well the sign is told apart from look-alike letters. */
  lookalike?: ParameterFeedback
  /** Gap between the nearest look-alike and the target (higher is clearer). */
  margin?: number
}

export interface AttemptRecord {
  t: string
  pass: boolean
}

/** Serialized ts-fsrs card (dates as ISO strings so it survives JSON). */
export interface StoredCard {
  due: string
  stability: number
  difficulty: number
  scheduled_days: number
  learning_steps: number
  reps: number
  lapses: number
  state: number
  last_review: string | null
}

export interface LetterProgress {
  attempts: number
  passes: number
  lastResult: 'pass' | 'try-again' | null
  lastPracticedAt: string | null
  /** Most recent attempts, capped (see MAX_RECENT_ATTEMPTS). */
  recent: AttemptRecord[]
  card: StoredCard | null
}

export type ProgressMap = Record<string, LetterProgress>

/** What you write in a category data file; signs.ts turns it into a full Sign. */
export interface SignDef {
  /** Short unique name inside its category, also the reference file name (public/references/<category>/<slug>.png). */
  slug: string
  label: string
  description: string
  handshapeTip?: string
  palmTip?: string
  /** True when the camera can score this sign. Everything else is self-graded. */
  scored?: boolean
  /** Number of photo frames in public/references/<category>/frames/<slug>/1.jpg..N.jpg, played as a loop. */
  frames?: number
}
