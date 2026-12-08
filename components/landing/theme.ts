// Landing page palette (fork Duollab): industrial / modern. Matte black, burnt
// cement, exposed brick (terracotta), warm light and moss-green details. Red,
// blue and white live only in the animated barber pole (app/globals.css).
export const C = {
  black: '#161514',
  concrete: '#262523',
  cement: '#E3E0DA',
  cementDark: '#D3CFC8',
  paper: '#F1EFEA',
  brick: '#B4543A',
  brickText: '#9A4129',
  light: '#E9B872',
  moss: '#56633A',
} as const

export const DEMO_SLUG = process.env.NEXT_PUBLIC_DEMO_SLUG ?? 'barbearia-demo'

/** Card on a cement background: thin line, soft shadow. */
export const cardCls = 'rounded-lg border border-[#161514]/10 bg-[#F1EFEA] shadow-[0_18px_40px_-26px_rgba(0,0,0,0.45)]'
/** Main call to action (terracotta). */
export const btnRed =
  'inline-flex items-center justify-center gap-2 rounded-md bg-[#B4543A] px-5 py-3 text-sm font-bold text-[#F4F1EC] shadow-[0_10px_24px_-12px_rgba(180,84,58,0.9)] transition hover:bg-[#9E4630] active:translate-y-px'
export const btnRedOnDark = btnRed
export const btnGhost =
  'inline-flex items-center justify-center gap-2 rounded-md border border-[#F4F1EC]/20 bg-[#F4F1EC]/5 px-5 py-3 text-sm font-bold text-[#F4F1EC] transition hover:bg-[#F4F1EC]/10'
/** Highlighted words of a headline on a dark background: warm light. */
export const hl = 'text-[#E9B872]'
/** Same on a cement background: brick. */
export const hlLight = 'text-[#9A4129]'
