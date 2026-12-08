// Landing page palette (fork Duollab): the barber pole — red, blue and white.
export const C = {
  navy: '#0B1B3F',
  blue: '#123A9C',
  red: '#D0142C',
  white: '#FFFFFF',
  ice: '#EEF2FB',
  sky: '#BFD0FF',
} as const

export const DEMO_SLUG = process.env.NEXT_PUBLIC_DEMO_SLUG ?? 'barbearia-demo'

/** Thick outline + offset shadow used by the cards and buttons. */
export const cardCls = 'rounded-2xl border-2 border-[#0B1B3F] bg-white shadow-[5px_5px_0_#0B1B3F]'
export const btnRed =
  'inline-flex items-center justify-center gap-2 rounded-xl border-2 border-[#0B1B3F] bg-[#D0142C] px-5 py-3 text-sm font-bold text-white shadow-[3px_3px_0_#0B1B3F] transition hover:-translate-y-0.5 hover:shadow-[5px_5px_0_#0B1B3F] active:translate-y-0 active:shadow-[2px_2px_0_#0B1B3F]'
/** Same button on a dark (navy/blue) background: white outline and shadow. */
export const btnRedOnDark =
  'inline-flex items-center justify-center gap-2 rounded-xl border-2 border-white bg-[#D0142C] px-5 py-3 text-sm font-bold text-white shadow-[3px_3px_0_#FFFFFF] transition hover:-translate-y-0.5 hover:shadow-[5px_5px_0_#FFFFFF] active:translate-y-0 active:shadow-[2px_2px_0_#FFFFFF]'
export const btnGhost =
  'inline-flex items-center justify-center gap-2 rounded-xl border-2 border-white/30 bg-white/5 px-5 py-3 text-sm font-bold text-white transition hover:bg-white/10'
/** Highlighted words of a headline: white on a red strip. */
export const hl = 'bg-[#D0142C] px-2 text-white [box-decoration-break:clone] [-webkit-box-decoration-break:clone]'
