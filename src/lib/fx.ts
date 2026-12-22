// Tiny synthesized sounds (no audio files) + haptics + pose prompts.

let ac: AudioContext | null = null
function audio() {
  if (!ac) {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    if (!AC) return null
    ac = new AC()
  }
  if (ac.state === 'suspended') ac.resume().catch(() => {})
  return ac
}

/** Call inside a tap handler so iOS unlocks audio. */
export function unlockAudio() {
  audio()
}

function tone(freq: number, dur: number, type: OscillatorType, vol: number, when = 0) {
  const a = audio()
  if (!a) return
  const t = a.currentTime + when
  const o = a.createOscillator()
  const g = a.createGain()
  o.type = type
  o.frequency.setValueAtTime(freq, t)
  g.gain.setValueAtTime(0, t)
  g.gain.linearRampToValueAtTime(vol, t + 0.01)
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  o.connect(g).connect(a.destination)
  o.start(t)
  o.stop(t + dur + 0.02)
}

export function beep() {
  tone(880, 0.12, 'sine', 0.08)
}

export function shutter() {
  const a = audio()
  if (!a) return
  const len = Math.floor(a.sampleRate * 0.09)
  const buf = a.createBuffer(1, len, a.sampleRate)
  const d = buf.getChannelData(0)
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3)
  const src = a.createBufferSource()
  const g = a.createGain()
  g.gain.value = 0.35
  src.buffer = buf
  src.connect(g).connect(a.destination)
  src.start()
  tone(1400, 0.05, 'square', 0.03, 0.02)
}

export function sparkleSound() {
  ;[1318, 1568, 2093].forEach((f, i) => tone(f, 0.18, 'sine', 0.05, i * 0.07))
}

export function buzz(ms = 20) {
  try {
    navigator.vibrate?.(ms)
  } catch {
    /* not supported */
  }
}

export const POSES = [
  'peace signs',
  'pout like you mean it',
  'squish your own cheeks',
  'finger hearts',
  'you just heard gossip',
  'blow a kiss',
  'serve a side eye',
  'bunny ears on someone',
  'biggest cheesiest grin',
  'hide behind your hands',
  'chin on your fists',
  'too cool for this photo',
  'make a heart together',
  'wink, badly',
  'everyone squish in',
  'fake laugh until it is real',
  'thinking very hard',
  'cat paws',
  'point at the cutest one',
  'look at each other',
  'melt off the bottom of the frame',
  'album cover, no smiling',
]

export function pickPoses(n: number) {
  const pool = [...POSES]
  const out: string[] = []
  for (let i = 0; i < n && pool.length; i++) out.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0])
  return out
}
