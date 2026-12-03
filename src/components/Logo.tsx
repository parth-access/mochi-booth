import { BRAND } from '../config'

export default function Logo({ small = false }: { small?: boolean }) {
  return (
    <div className="flex items-center gap-2 select-none">
      <span
        aria-hidden
        className={`grid place-items-center rounded-2xl bg-berry text-white shadow-[0_3px_0_0_var(--color-cherry)] ${
          small ? 'h-8 w-8 text-base' : 'h-10 w-10 text-xl'
        }`}
      >
        🎀
      </span>
      <span className={`font-serif italic leading-none ${small ? 'text-2xl' : 'text-3xl'}`}>{BRAND.name}</span>
    </div>
  )
}
