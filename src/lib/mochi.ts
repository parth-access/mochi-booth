// The mochi crowd. Every character is authored SVG, built as strings so the same drawing can be
// placed in the page, rasterised into sample "photos", and pre-rendered as stickers.

export type Flavour = 'rice' | 'sakura' | 'matcha' | 'ube' | 'kinako' | 'soda' | 'goma'
type Eyes = 'dot' | 'happy' | 'wink' | 'wide' | 'closed' | 'side'
type Mouth = 'smile' | 'open' | 'o' | 'tongue' | 'cat' | 'kiss' | 'flat'
type Hat = 'none' | 'strawberry' | 'leaf' | 'bow' | 'shades' | 'phones' | 'beret'
type Arms = 'none' | 'up' | 'cheeks' | 'peace' | 'wave'

export interface Mochi {
  flavour: Flavour
  eyes: Eyes
  mouth: Mouth
  hat?: Hat
  arms?: Arms
}

interface Placed extends Mochi {
  x: number
  y: number
  s: number
  rot?: number
  /** Squash: 1 = resting, above 1 = wider and lower. */
  q?: number
}

const TONES: Record<Flavour, { hi: string; mid: string; lo: string; ink: string; blush: string }> = {
  rice: { hi: '#ffffff', mid: '#fff1e4', lo: '#efcfc0', ink: '#3b0f1a', blush: '#ff9fb0' },
  sakura: { hi: '#ffe3ea', mid: '#ffb3c7', lo: '#ee7f9e', ink: '#4a0f20', blush: '#ff6d92' },
  matcha: { hi: '#eaf5b0', mid: '#c0d664', lo: '#8fa838', ink: '#2a330a', blush: '#f29a86' },
  ube: { hi: '#e3d6ff', mid: '#b49bf0', lo: '#8468cf', ink: '#24124f', blush: '#f08fc4' },
  kinako: { hi: '#ffe6b0', mid: '#f0bd62', lo: '#cc8e32', ink: '#43270a', blush: '#f2805f' },
  soda: { hi: '#dcf6fb', mid: '#94d6e6', lo: '#5aa9c2', ink: '#0d3340', blush: '#ff9db4' },
  goma: { hi: '#8d7f88', mid: '#5c4f5a', lo: '#3a2f39', ink: '#fff1e4', blush: '#e0708e' },
}

// Body: a hand-pressed rice cake, 200 wide and 160 tall, sitting on y = 0. Slightly lopsided on purpose.
const BODY = 'M-98,-34 C-104,-86 -78,-146 -14,-158 C52,-168 96,-120 101,-58 C104,-16 90,4 46,6 C12,8 -34,8 -62,4 C-86,0 -96,-12 -98,-34 Z'

function eyes(kind: Eyes, ink: string, lit: string) {
  const dot = (x: number) => `<ellipse cx="${x}" cy="-84" rx="8.5" ry="11" fill="${ink}"/><circle cx="${x + 3}" cy="-88" r="3.4" fill="${lit}"/>`
  const arc = (x: number, d = -1) =>
    `<path d="M${x - 12},-82 Q${x},${-82 + d * 16} ${x + 12},-82" fill="none" stroke="${ink}" stroke-width="6" stroke-linecap="round"/>`
  if (kind === 'happy') return arc(-34) + arc(34)
  if (kind === 'closed') return arc(-34, 1) + arc(34, 1)
  if (kind === 'wink') return dot(-34) + arc(34)
  if (kind === 'side')
    return [-34, 34].map((x) => `<ellipse cx="${x}" cy="-84" rx="13" ry="12" fill="${lit}"/><path d="M${x - 14},-88 Q${x},-98 ${x + 14},-88" fill="none" stroke="${ink}" stroke-width="6" stroke-linecap="round"/><circle cx="${x + 6}" cy="-82" r="7" fill="${ink}"/>`).join('')
  if (kind === 'wide')
    return [-34, 34].map((x) => `<circle cx="${x}" cy="-86" r="15" fill="${lit}"/><circle cx="${x}" cy="-86" r="9" fill="${ink}"/><circle cx="${x + 3}" cy="-90" r="3.4" fill="${lit}"/>`).join('')
  return dot(-34) + dot(34)
}

function mouth(kind: Mouth, ink: string) {
  const line = (d: string) => `<path d="${d}" fill="none" stroke="${ink}" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round"/>`
  switch (kind) {
    case 'open':
      return `<path d="M-17,-66 Q0,-61 17,-66 Q16,-40 0,-40 Q-16,-40 -17,-66 Z" fill="${ink}"/><path d="M-9,-45 Q0,-55 9,-45 Q5,-40 0,-40 Q-5,-40 -9,-45 Z" fill="#ff6d86"/>`
    case 'o':
      return `<ellipse cx="0" cy="-56" rx="8" ry="10" fill="${ink}"/>`
    case 'tongue':
      return line('M-14,-64 Q0,-52 14,-64') + `<path d="M0,-58 q12,-3 11,9 q-1,9 -8,8 q-7,-1 -7,-15 Z" fill="#ff6d86" stroke="${ink}" stroke-width="3"/>`
    case 'cat':
      return line('M-16,-64 Q-8,-52 0,-63 Q8,-52 16,-64')
    case 'kiss':
      return line('M-3,-70 Q9,-67 0,-61 Q10,-57 -3,-51')
    case 'flat':
      return line('M-10,-59 L11,-61')
    default:
      return line('M-13,-65 Q0,-52 13,-65')
  }
}

function hat(kind: Hat | undefined) {
  switch (kind) {
    case 'strawberry':
      return `<g transform="translate(-10 -150) rotate(-7)"><path d="M-34,-20 C-34,-52 34,-52 34,-20 C34,6 12,24 0,24 C-12,24 -34,6 -34,-20 Z" fill="#e4304c"/><path d="M-26,-24 C-24,-40 -10,-42 -6,-42" fill="none" stroke="#ff8c9b" stroke-width="6" stroke-linecap="round"/>${[[-16, -12], [2, -22], [18, -8], [-2, 2], [14, -28], [-22, -28]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="2" ry="3.4" fill="#ffd98a"/>`).join('')}<path d="M0,-40 C-10,-60 -34,-54 -32,-40 C-18,-42 -10,-36 0,-34 C10,-36 18,-42 32,-40 C34,-54 10,-60 0,-40 Z" fill="#6f9a2e"/><path d="M0,-42 q2,-14 9,-18" fill="none" stroke="#4f7420" stroke-width="5" stroke-linecap="round"/></g>`
    case 'leaf':
      return `<path d="M-101,-44 C-70,-24 60,-20 103,-50 C106,-16 92,6 46,8 C12,10 -34,10 -62,6 C-90,2 -100,-14 -101,-44 Z" fill="#6f8f34"/><path d="M-96,-30 C-50,-8 50,-6 98,-34 M-60,-22 l-6,22 M-20,-16 l-3,22 M22,-15 l4,21 M62,-21 l9,20" fill="none" stroke="#4f6c20" stroke-width="3.5" stroke-linecap="round"/>`
    case 'bow':
      return `<g transform="translate(44 -142) rotate(18)"><path d="M0,0 C-16,-32 -50,-30 -46,-2 C-44,24 -16,18 0,4 Z" fill="#e4304c"/><path d="M0,0 C16,-32 50,-30 46,-2 C44,24 16,18 0,4 Z" fill="#e4304c"/><path d="M-36,-12 q12,2 26,12 M36,-12 q-12,2 -26,12" fill="none" stroke="#a5162f" stroke-width="4" stroke-linecap="round"/><ellipse cx="0" cy="1" rx="10" ry="12" fill="#ff5a70"/></g>`
    case 'shades':
      return `<path d="M-64,-100 H64 V-88 C64,-64 16,-64 12,-90 H-12 C-16,-64 -64,-64 -64,-88 Z" fill="#1b060b" stroke="#1b060b" stroke-width="5" stroke-linejoin="round"/><path d="M-54,-92 l16,0 l-10,16 M26,-92 l16,0 l-10,16" fill="none" stroke="#fff5ec" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" opacity=".9"/>`
    case 'phones':
      return `<path d="M-94,-82 C-92,-190 88,-198 98,-84" fill="none" stroke="#fff5ec" stroke-width="13" stroke-linecap="round"/><rect x="-112" y="-104" width="30" height="50" rx="14" fill="#e4304c"/><rect x="86" y="-108" width="30" height="50" rx="14" fill="#e4304c"/>`
    case 'beret':
      return `<path d="M-72,-134 C-86,-176 -20,-196 30,-186 C76,-178 92,-146 62,-136 C20,-150 -30,-148 -72,-134 Z" fill="#3f4f9e"/><path d="M-60,-140 C-24,-152 22,-153 56,-141" fill="none" stroke="#2a3673" stroke-width="7" stroke-linecap="round"/><path d="M0,-188 q-1,-10 6,-14" stroke="#2a3673" stroke-width="7" stroke-linecap="round" fill="none"/>`
    default:
      return ''
  }
}

function arms(kind: Arms | undefined, t: (typeof TONES)[Flavour]) {
  const nub = (x: number, y: number, r: number) =>
    `<g transform="translate(${x} ${y}) rotate(${r})"><path d="M-15,18 C-20,-20 -14,-38 1,-38 C16,-38 19,-18 14,18 Z" fill="${t.mid}" stroke="${t.lo}" stroke-width="4"/></g>`
  switch (kind) {
    case 'up':
      return nub(-98, -92, -32) + nub(100, -96, 34)
    case 'wave':
      return nub(102, -98, 30)
    case 'cheeks':
      return [[-62, 24], [64, -24]].map(([x, r]) => `<ellipse cx="${x}" cy="-38" rx="17" ry="23" transform="rotate(${r} ${x} -38)" fill="${t.mid}" stroke="${t.lo}" stroke-width="4"/>`).join('')
    case 'peace':
      return `<g transform="translate(100 -78) rotate(16)"><path d="M-15,24 C-20,-4 -14,-18 1,-18 C16,-18 19,-2 14,24 Z" fill="${t.mid}" stroke="${t.lo}" stroke-width="4"/><rect x="-16" y="-52" width="14" height="44" rx="7" transform="rotate(-14 -9 -10)" fill="${t.mid}" stroke="${t.lo}" stroke-width="4"/><rect x="3" y="-54" width="14" height="46" rx="7" transform="rotate(14 10 -10)" fill="${t.mid}" stroke="${t.lo}" stroke-width="4"/><path d="M-11,-14 C-6,-20 9,-20 13,-13 L10,4 L-9,4 Z" fill="${t.mid}"/></g>`
    default:
      return ''
  }
}

/** One character around its own origin (bottom centre). Direct flash: bright front, dark rim, one hot spot. */
export function mochiSvg(m: Mochi) {
  const t = TONES[m.flavour]
  const lit = m.flavour === 'goma' ? '#fff1e4' : '#ffffff'
  const ink = t.ink
  const seeds =
    m.flavour === 'goma' || m.flavour === 'kinako'
      ? [[-70, -52], [-52, -120], [66, -110], [78, -54], [-8, -138], [38, -26], [-44, -22], [16, -122]]
          .map(([x, y], i) => `<ellipse cx="${x}" cy="${y}" rx="3" ry="4.6" transform="rotate(${i * 47} ${x} ${y})" fill="${m.flavour === 'goma' ? '#1f161d' : '#a86a1c'}"/>`)
          .join('')
      : ''
  const behind = m.arms === 'up' || m.arms === 'wave' || m.arms === 'peace' ? arms(m.arms, t) : ''
  const front = m.arms === 'cheeks' ? arms(m.arms, t) : ''
  return (
    behind +
    `<path d="${BODY}" fill="${t.lo}"/>` +
    `<path d="M-90,-40 C-94,-86 -70,-138 -14,-149 C44,-158 84,-114 88,-62 C90,-26 74,-10 36,-8 C4,-6 -34,-6 -56,-10 C-80,-14 -88,-22 -90,-40 Z" fill="${t.mid}"/>` +
    `<path d="M-74,-76 C-72,-112 -48,-138 -16,-141 C-2,-142 -4,-130 -18,-126 C-44,-118 -58,-98 -62,-74 C-64,-64 -74,-66 -74,-76 Z" fill="${t.hi}"/>` +
    seeds +
    `<ellipse cx="-58" cy="-62" rx="14" ry="8.5" fill="${t.blush}" opacity=".75"/><ellipse cx="59" cy="-62" rx="14" ry="8.5" fill="${t.blush}" opacity=".75"/>` +
    (m.hat === 'shades' ? '' : eyes(m.eyes, ink, lit)) +
    mouth(m.mouth, ink) +
    hat(m.hat) +
    front
  )
}

/** The whole outline in one colour: the hard shadow a flash throws on the wall behind. */
const shadowOf = (m: Mochi) => {
  const extra = m.hat === 'strawberry' ? '<circle cx="-12" cy="-172" r="33"/>' : m.hat === 'beret' ? '<ellipse cx="0" cy="-160" rx="76" ry="30"/>' : m.hat === 'phones' ? '<path d="M-94,-82 C-92,-190 88,-198 98,-84"/>' : ''
  const arm = m.arms === 'up' ? '<ellipse cx="-98" cy="-98" rx="22" ry="40" transform="rotate(-34 -98 -98)"/><ellipse cx="98" cy="-100" rx="22" ry="42" transform="rotate(34 98 -100)"/>' : m.arms === 'wave' || m.arms === 'peace' ? '<ellipse cx="98" cy="-98" rx="24" ry="44" transform="rotate(28 98 -98)"/>' : ''
  return `<path d="${BODY}"/>${extra}${arm}`
}

// Four group photos. Same six friends, different chaos.
const CREW: Record<string, Pick<Mochi, 'flavour' | 'hat'>> = {
  strawberry: { flavour: 'rice', hat: 'strawberry' },
  sakura: { flavour: 'sakura', hat: 'leaf' },
  matcha: { flavour: 'matcha', hat: 'beret' },
  ube: { flavour: 'ube', hat: 'bow' },
  kinako: { flavour: 'kinako', hat: 'phones' },
  goma: { flavour: 'goma', hat: 'shades' },
  soda: { flavour: 'soda' },
}

type Pose = [keyof typeof CREW, number, number, number, Eyes, Mouth, Arms?, number?, number?][]

const POSES: Pose[] = [
  [
    ['ube', 370, 640, 1.35, 'happy', 'smile', 'none', -5],
    ['soda', 1190, 660, 1.3, 'wide', 'o', 'none', 6],
    ['goma', 800, 610, 1.3, 'dot', 'flat', 'peace', 2],
    ['matcha', 190, 905, 1.9, 'dot', 'smile', 'wave', -3],
    ['sakura', 1020, 915, 1.95, 'happy', 'open', 'none', 4],
    ['kinako', 1420, 900, 1.8, 'closed', 'cat', 'none', 5],
    ['strawberry', 610, 925, 2.15, 'dot', 'cat', 'peace', -4],
  ],
  [
    ['ube', 400, 610, 1.35, 'side', 'flat', 'none', 5],
    ['soda', 1150, 600, 1.35, 'happy', 'open', 'up', -6],
    ['goma', 780, 640, 1.35, 'dot', 'tongue', 'none', -5],
    ['matcha', 200, 910, 1.9, 'closed', 'kiss', 'none', 6],
    ['sakura', 1010, 925, 2.0, 'side', 'flat', 'none', -5],
    ['kinako', 1410, 900, 1.85, 'happy', 'open', 'up', -6],
    ['strawberry', 600, 920, 2.1, 'side', 'o', 'cheeks', 5],
  ],
  [
    ['ube', 380, 590, 1.35, 'closed', 'kiss', 'none', 9],
    ['soda', 1200, 640, 1.3, 'wink', 'tongue', 'peace', 4],
    ['goma', 820, 590, 1.3, 'dot', 'open', 'up', 0],
    ['matcha', 210, 900, 1.9, 'wide', 'o', 'up', 4],
    ['sakura', 1030, 915, 1.95, 'closed', 'kiss', 'cheeks', -10],
    ['kinako', 1420, 905, 1.8, 'wink', 'smile', 'none', -8],
    ['strawberry', 620, 920, 2.1, 'happy', 'open', 'up', 6],
  ],
  [
    ['ube', 360, 640, 1.35, 'wide', 'open', 'up', -6],
    ['soda', 1180, 610, 1.35, 'closed', 'smile', 'none', 10],
    ['goma', 790, 620, 1.35, 'dot', 'smile', 'none', 6],
    ['matcha', 190, 905, 1.95, 'happy', 'tongue', 'peace', 8],
    ['sakura', 1000, 920, 1.95, 'wink', 'cat', 'peace', 5],
    ['kinako', 1430, 900, 1.8, 'wide', 'o', 'none', 4],
    ['strawberry', 600, 925, 2.15, 'closed', 'smile', 'none', -8, 1.05],
  ],
]

export const POSE_COUNT = POSES.length
export const SCENE = { w: 1600, h: 900 }

/** On the home screen the back row slides right, out from behind the headline and buttons. */
const HERO_X: Partial<Record<keyof typeof CREW, number>> = { goma: 715, ube: 1035 }

function people(pose: number, hero = false): Placed[] {
  // Soda would stand behind the hanging strip there, so it sits that one out.
  const line = POSES[pose % POSES.length].filter(([who]) => !hero || who !== 'soda')
  return line.map(([who, x, y, s, e, m, a, rot, q]) => ({ ...CREW[who], x: (hero && HERO_X[who]) || x, y, s, eyes: e, mouth: m, arms: a, rot, q }))
}

const place = (p: Placed, dx = 0, dy = 0) => `translate(${p.x + dx} ${p.y + dy}) rotate(${p.rot ?? 0}) scale(${p.s * (p.q ?? 1)} ${p.s / (p.q ?? 1)})`

/** The crowd, without a wall. `cls` lets the page animate each friend. */
export function crowdSvg(pose: number, hero = false) {
  return people(pose, hero)
    .map(
      (p, i) =>
        `<g fill="#5e0a1d" opacity=".62" transform="${place(p, 34 * p.s, 16)}">${shadowOf(p)}</g><g transform="${place(p)}"><g class="mochi" style="animation-delay:${-i * 0.73}s">${mochiSvg(p)}</g></g>`,
    )
    .join('')
}

/** Eyeshine: what you see of them before the flash. */
export function eyeshineSvg(pose: number) {
  return people(pose, true)
    .filter((p) => p.hat !== 'shades' && (p.eyes === 'dot' || p.eyes === 'wide' || p.eyes === 'side'))
    .map((p) => `<g transform="${place(p)}"><circle cx="-34" cy="-85" r="7"/><circle cx="34" cy="-85" r="7"/></g>`)
    .join('')
}

/** A finished flash photo: lit wall, light falling off at the corners, the crowd. */
export function photoSvg(pose: number, w = 1040, h = 720) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMax slice"><defs><radialGradient id="f" cx=".45" cy=".55" r=".75"><stop offset="0" stop-color="#e8485f"/><stop offset=".55" stop-color="#cf2f49"/><stop offset="1" stop-color="#8c1630"/></radialGradient></defs><rect y="-900" width="1600" height="1800" fill="url(#f)"/>${crowdSvg(pose)}</svg>`
}

export const SOLO: { id: string; name: string; m: Mochi }[] = [
  { id: 'm-ichigo', name: 'Ichigo mochi', m: { flavour: 'rice', hat: 'strawberry', eyes: 'dot', mouth: 'cat' } },
  { id: 'm-sakura', name: 'Sakura mochi', m: { flavour: 'sakura', hat: 'leaf', eyes: 'happy', mouth: 'open' } },
  { id: 'm-matcha', name: 'Matcha mochi', m: { flavour: 'matcha', hat: 'beret', eyes: 'closed', mouth: 'smile' } },
  { id: 'm-ube', name: 'Ube mochi', m: { flavour: 'ube', hat: 'bow', eyes: 'wink', mouth: 'tongue' } },
  { id: 'm-kinako', name: 'Kinako mochi', m: { flavour: 'kinako', hat: 'phones', eyes: 'happy', mouth: 'smile' } },
  { id: 'm-goma', name: 'Goma mochi', m: { flavour: 'goma', hat: 'shades', eyes: 'dot', mouth: 'flat' } },
  { id: 'm-soda', name: 'Soda mochi', m: { flavour: 'soda', eyes: 'wide', mouth: 'o', arms: 'cheeks' } },
  { id: 'm-shy', name: 'Shy mochi', m: { flavour: 'sakura', eyes: 'side', mouth: 'flat', arms: 'cheeks' } },
  { id: 'm-yay', name: 'Yay mochi', m: { flavour: 'rice', eyes: 'happy', mouth: 'open', arms: 'up' } },
  { id: 'm-peace', name: 'Peace mochi', m: { flavour: 'kinako', eyes: 'wink', mouth: 'cat', arms: 'peace' } },
]

/** Solo character sized for the 100×100 sticker box. */
export const soloSticker = (m: Mochi) => `<g transform="translate(48.5 88) scale(.375)">${mochiSvg(m)}</g>`
