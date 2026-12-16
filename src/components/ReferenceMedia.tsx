import { useEffect, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import type { Sign } from '../data/signs.ts'

const FRAME_MS = 600

/** Loops photo frames (frames/<slug>/1.jpg..N.jpg). All frames stay mounted so the loop doesn't flicker while loading. */
function FrameLoop({ sign, count, flipStyle, onMissing }: { sign: Sign; count: number; flipStyle?: CSSProperties; onMissing?: () => void }) {
  const [frame, setFrame] = useState(0)
  const dir = sign.refBase.replace(`/${sign.category}/`, `/${sign.category}/frames/`)

  useEffect(() => {
    if (count < 2) return
    const id = setInterval(() => setFrame((f) => (f + 1) % count), FRAME_MS)
    return () => clearInterval(id)
  }, [count])

  return (
    <div className="relative h-48 w-full overflow-hidden rounded-lg border border-slate-700 bg-slate-900">
      {Array.from({ length: count }, (_, i) => (
        <img
          key={i}
          src={`${dir}/${i + 1}.jpg`}
          alt={i === frame ? `ASL reference for ${sign.label}, frame ${i + 1} of ${count}` : ''}
          className={`absolute inset-0 h-full w-full object-contain ${i === frame ? '' : 'invisible'}`}
          style={flipStyle}
          onError={i === 0 ? onMissing : undefined}
        />
      ))}
    </div>
  )
}

function PrimaryMedia({ sign, mirrored, onMissing }: { sign: Sign; mirrored: boolean; onMissing?: () => void }) {
  const flipStyle = mirrored ? { transform: 'scaleX(-1)' } : undefined
  const [imageError, setImageError] = useState(false)
  const [videoError, setVideoError] = useState(false)
  const base = sign.refBase

  if (sign.frames) {
    return <FrameLoop sign={sign} count={sign.frames} flipStyle={flipStyle} onMissing={onMissing} />
  }
  if (!imageError) {
    return (
      <img
        src={`${base}.png`}
        alt={`ASL reference for ${sign.label}`}
        className="h-48 w-full rounded-lg border border-slate-700 bg-slate-900 object-contain"
        style={flipStyle}
        onError={() => setImageError(true)}
      />
    )
  }
  if (!videoError) {
    return (
      <video
        src={`${base}.mp4`}
        className="h-48 w-full rounded-lg border border-slate-700 bg-slate-900 object-contain"
        style={flipStyle}
        controls
        playsInline
        muted
        loop
        onError={() => {
          setVideoError(true)
          onMissing?.()
        }}
      />
    )
  }
  return (
    <div className="flex h-48 w-full items-center justify-center rounded-lg border border-dashed border-slate-700 bg-slate-900/60 px-4 text-center text-sm text-slate-400">
      No reference media found at <code className="mx-1 text-slate-300">public{base}.png</code> or <code className="mx-1 text-slate-300">.mp4</code>. Use the guidance below.
    </div>
  )
}

/** Remounts per letter so slider position and load errors reset without effects. */
export function ReferenceMedia({ sign }: { sign: Sign }) {
  return <ReferenceSlider key={sign.letter} sign={sign} />
}

/** The extra slide per category: animated example for the alphabet, a black-and-white drawing for the rest. */
function secondaryFor(sign: Sign) {
  const lineBase = sign.refBase.replace(`/${sign.category}/`, `/${sign.category}/line/`)
  switch (sign.category) {
    case 'alphabet':
      return { src: `${import.meta.env.BASE_URL}references/secondary/${sign.letter}.gif`, bg: 'bg-black', caption: 'Animated example · asl.gs (Dr. Bill Vicars)', alt: `Animated fingerspelling of ${sign.label}` }
    case 'numbers':
      return { src: `${lineBase}.png`, bg: 'bg-white p-2', caption: 'Black-and-white drawing · EnchantedLearning.com', alt: `Line drawing of ASL ${sign.label}` }
    case 'family':
    case 'daytime':
      return { src: `${lineBase}.gif`, bg: 'bg-white p-2', caption: 'Black-and-white drawing · Lifeprint.com (Dr. Bill Vicars)', alt: `Line drawing of ASL ${sign.label}` }
  }
}

function ReferenceSlider({ sign }: { sign: Sign }) {
  // A missing file just hides its slide (e.g. number 10 has no drawing, noon has nothing yet).
  const secondary = secondaryFor(sign)
  const [gifError, setGifError] = useState(false)
  // Outside the alphabet the drawing leads; the photo follows and is dropped if it doesn't exist.
  const drawingFirst = sign.category !== 'alphabet'
  const [primaryMissing, setPrimaryMissing] = useState(false)
  const [index, setIndex] = useState(0)
  const [mirrored, setMirrored] = useState(false)
  const scroller = useRef<HTMLDivElement>(null)
  // Keep the primary slide when there's no drawing either, so its "no media" message still shows.
  const showSecondary = !gifError
  const showPrimary = !(drawingFirst && primaryMissing && showSecondary)
  const slides = Number(showPrimary) + Number(showSecondary)

  const goTo = (i: number) => {
    const el = scroller.current
    if (!el) return
    const next = Math.max(0, Math.min(slides - 1, i))
    el.scrollTo({ left: next * el.clientWidth, behavior: 'smooth' })
    setIndex(next)
  }

  return (
    <div>
      <div className="mb-2 flex justify-end">
        <button
          type="button"
          aria-pressed={mirrored}
          onClick={() => setMirrored((m) => !m)}
          className={`rounded-md border px-2 py-1 text-xs ${mirrored ? 'border-sky-400 bg-sky-500/20 text-sky-200' : 'border-slate-700 text-slate-300'}`}
        >
          ⇋ Mirror
        </button>
      </div>
      <div
        ref={scroller}
        className="flex snap-x snap-mandatory overflow-x-auto rounded-lg [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        onScroll={(e) => {
          const el = e.currentTarget
          setIndex(Math.round(el.scrollLeft / el.clientWidth))
        }}
      >
        {showPrimary && (
          <div className={`w-full shrink-0 snap-center ${drawingFirst ? 'order-2' : ''}`}>
            <PrimaryMedia sign={sign} mirrored={mirrored} onMissing={drawingFirst ? () => setPrimaryMissing(true) : undefined} />
          </div>
        )}
        {showSecondary && (
          <figure className={`w-full shrink-0 snap-center ${drawingFirst ? 'order-1' : ''}`}>
            <img
              src={secondary.src}
              alt={secondary.alt}
              className={`h-48 w-full rounded-lg border border-slate-700 object-contain ${secondary.bg}`}
              style={mirrored ? { transform: 'scaleX(-1)' } : undefined}
              onError={() => setGifError(true)}
            />
            <figcaption className="mt-1 text-center text-xs text-slate-500">{secondary.caption}</figcaption>
          </figure>
        )}
      </div>
      {slides > 1 && (
        <div className="mt-2 flex items-center justify-center gap-3">
          <button
            type="button"
            aria-label="Previous reference"
            disabled={index === 0}
            onClick={() => goTo(index - 1)}
            className="rounded-full border border-slate-700 px-2 text-slate-300 disabled:opacity-30"
          >
            ‹
          </button>
          {Array.from({ length: slides }, (_, i) => (
            <button
              key={i}
              type="button"
              aria-label={`Show reference ${i + 1} of ${slides}`}
              aria-current={i === index}
              onClick={() => goTo(i)}
              className={`h-2.5 rounded-full transition-all ${i === index ? 'w-6 bg-slate-200' : 'w-2.5 bg-slate-600'}`}
            />
          ))}
          <button
            type="button"
            aria-label="Next reference"
            disabled={index === slides - 1}
            onClick={() => goTo(index + 1)}
            className="rounded-full border border-slate-700 px-2 text-slate-300 disabled:opacity-30"
          >
            ›
          </button>
        </div>
      )}
    </div>
  )
}
