// Landing page palette (fork Duollab): classic barbershop — black, dark wood,
// cream, gold/caramel leather — plus the barber-pole red, white and blue.
export const C = {
  ink: '#14110F',
  wood: '#2A1A12',
  wood2: '#3D2618',
  cream: '#F4ECDF',
  paper: '#FBF7F0',
  gold: '#C8A04A',
  goldDark: '#A8832F',
  caramel: '#B0703A',
  red: '#B3261E',
  blue: '#1F3A93',
} as const

export const DEMO_SLUG = process.env.NEXT_PUBLIC_DEMO_SLUG ?? 'barbearia-demo'

/** Thick outline + offset shadow used by the cards and buttons. */
export const cardCls = 'rounded-2xl border-2 border-[#14110F] bg-[#FBF7F0] shadow-[5px_5px_0_#14110F]'
export const btnGold =
  'inline-flex items-center justify-center gap-2 rounded-xl border-2 border-[#14110F] bg-[#C8A04A] px-5 py-3 text-sm font-bold text-[#14110F] shadow-[3px_3px_0_#14110F] transition hover:-translate-y-0.5 hover:shadow-[5px_5px_0_#14110F] active:translate-y-0 active:shadow-[2px_2px_0_#14110F]'
export const btnDark =
  'inline-flex items-center justify-center gap-2 rounded-xl border-2 border-[#F4ECDF]/25 bg-white/5 px-5 py-3 text-sm font-bold text-[#F4ECDF] transition hover:bg-white/10'
