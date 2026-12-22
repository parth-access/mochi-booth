import { useEffect, useMemo, useRef, useState } from 'react'
import { CameraIcon } from '../icons'
import { POSE_COUNT, SCENE, crowdSvg, eyeshineSvg } from '../lib/mochi'
import { renderDesign, type Shot } from '../lib/render'
import { freshDesign } from '../lib/design'
import { shutter, unlockAudio } from '../lib/fx'
import Logo from './Logo'

const FRAMES = ['house', 'noir', 'matcha', 'y2k', 'checker']
const CAPTIONS = ['all of us', 'core memory', 'cafe day', 'xoxo', 'the crew']

/**
 * The first screen: a dark room full of mochi, and a flash you can fire. Each flash takes a real
 * photo of the crowd and prints it into the hanging strip, using the same renderer as the booth.
 */
export default function Room({ samples, onStart }: { samples: Shot[] | null; onStart: () => void }) {
  const [taken, setTaken] = useState(2)
  const [pose, setPose] = useState(2)
  const [flash, setFlash] = useState(0)
  const busy = useRef(false)
  const timers = useRef<number[]>([])
  const strip = useRef<HTMLCanvasElement>(null)

  const fire = (sound: boolean) => {
    // At most one flash per 1.2 s, well under the three-per-second photosensitivity limit.
    if (busy.current) return
    busy.current = true
    if (sound) {
      unlockAudio()
      shutter()
    }
    setFlash((f) => f + 1)
    setTaken((t) => t + 1)
    timers.current.push(
      window.setTimeout(() => (busy.current = false), 1200),
      // They change pose in the dark, once the light has died down.
      window.setTimeout(() => setPose((p) => (p + 1) % POSE_COUNT), 1650),
    )
  }

  useEffect(() => {
    if (!samples) return
    const t = window.setTimeout(() => fire(false), 700)
    return () => clearTimeout(t)
    // once, when the sample photos are ready
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [samples])
  useEffect(() => {
    const list = timers.current
    return () => list.forEach(clearTimeout)
  }, [])

  const run = Math.floor((taken - 1) / 4)
  const filled = ((taken - 1) % 4) + 1
  useEffect(() => {
    const c = strip.current
    if (!c || !samples) return
    const i = run % FRAMES.length
    const img = renderDesign(samples.slice(0, filled), { ...freshDesign('strip4', FRAMES[i]), caption: CAPTIONS[i] }, 0.9)
    c.width = img.width
    c.height = img.height
    c.getContext('2d')!.drawImage(img, 0, 0)
  }, [samples, run, filled])

  const crowd = useMemo(() => crowdSvg(pose, true), [pose])
  const eyes = useMemo(() => eyeshineSvg(pose), [pose])
  const box = { viewBox: `0 0 ${SCENE.w} ${SCENE.h}`, preserveAspectRatio: 'xMidYMax slice' }

  return (
    <section
      className="room relative isolate flex h-[100svh] min-h-[640px] lg:min-h-[720px] flex-col overflow-hidden bg-lit"
      data-flash={flash > 0}
      onClick={() => fire(true)}
    >
      <div aria-hidden className="absolute inset-0 -z-10" style={{ background: 'radial-gradient(75% 80% at 46% 55%, #e8485f 0%, #cf2f49 52%, #8c1630 100%)' }} />
      <svg aria-hidden {...box} className="absolute inset-x-0 bottom-0 -z-10 h-[60%] w-full overflow-visible sm:h-[78%] lg:h-full lg:translate-y-[3%]" dangerouslySetInnerHTML={{ __html: crowd }} />
      <div key={`d${flash}`} aria-hidden className="room-dark absolute inset-0 -z-10 bg-azuki" />
      <svg
        key={`e${flash}`}
        aria-hidden
        {...box}
        className="room-eyes absolute inset-x-0 bottom-0 -z-10 h-[60%] w-full overflow-visible fill-[#ffe9d6] opacity-90 sm:h-[78%] lg:h-full lg:translate-y-[3%]"
        dangerouslySetInnerHTML={{ __html: eyes }}
      />

      <header className="flex items-center px-5 pt-5 sm:px-10 sm:pt-7">
        <Logo />
      </header>

      <div className="max-w-[67%] pr-2 pl-5 pt-7 sm:max-w-none sm:px-10 sm:pt-[5vh]">
        <h1 className="text-[clamp(2.1rem,9.9vw,2.9rem)] sm:text-[clamp(4rem,7.6vw,6rem)] leading-[1.02]">
          Everyone
          <br />
          squish in
        </h1>
        <p className="mt-5 max-w-[25rem] text-[1.02rem] leading-relaxed font-bold sm:mt-8 sm:text-xl sm:leading-relaxed">
          A photobooth in your browser. Pose, flash, decorate, then print it or post it. Free, with no sign-up.
        </p>
      </div>
      <div className="relative z-10 mt-5 flex flex-wrap items-center gap-2 px-5 sm:gap-3 sm:mt-8 sm:px-10" onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          className="btn-mochi px-5 text-[1.05rem] sm:px-10 sm:text-xl"
          onClick={() => {
            unlockAudio()
            onStart()
          }}
        >
          Open the booth
        </button>
        <button type="button" className="btn-soft min-h-14 bg-azuki px-4 text-[0.95rem] sm:px-5 sm:text-base" onClick={() => fire(true)}>
          <CameraIcon size={24} weight="fill" />
          Flash them
        </button>
      </div>

      <canvas
        ref={strip}
        role="img"
        aria-label={`A sample photo strip of mochi characters, ${filled} of 4 photos taken`}
        width={540}
        height={1620}
        className="pointer-events-none absolute -top-3 right-[4vw] w-[25vw] max-w-[116px] border-4 border-rice lg:border-[6px] origin-top rotate-[3deg] shadow-[16px_12px_0_rgb(70_4_20/0.5)] sm:max-w-[190px] lg:right-[7vw] lg:w-[17.5vw] lg:max-w-[max(200px,27svh)]"
      />
    </section>
  )
}
