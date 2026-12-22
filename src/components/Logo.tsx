import { mochiSvg } from '../lib/mochi'
import { BRAND } from '../config'

const MARK = mochiSvg({ flavour: 'rice', hat: 'strawberry', eyes: 'dot', mouth: 'cat' })

export default function Logo() {
  return (
    <span className="flex items-center gap-2 select-none">
      <svg aria-hidden viewBox="-112 -216 224 226" className="h-10 w-10" dangerouslySetInnerHTML={{ __html: MARK }} />
      <span className="font-pop text-xl leading-none">{BRAND.name}</span>
    </span>
  )
}
