/**
 * Dark panel theme (fork Duollab), in the style of the public booking page
 * (app/book/[slug], inspired by BarberLab — see NOTICE).
 *
 * The panel paints itself with hundreds of fixed gray/blue/white utilities.
 * Rather than rewriting every screen (and diverging from upstream on each
 * merge), the palettes below become CSS variables:
 *  - by default they hold Tailwind's own colors, so nothing else changes;
 *  - inside the panel (an element with data-painel="escuro" on the page) they
 *    switch to dark values: gray is inverted onto the dark scale, blue becomes
 *    the green accent, and light tints (bg-red-50, border-green-200…) become
 *    dark tints of the same hue.
 * `html:has(...)` puts the variables on the root, so dialogs rendered in
 * portals get them too.
 */
import colors from 'tailwindcss/colors'
import plugin from 'tailwindcss/plugin'

type Scale = Record<string, string>
const SHADES = ['50', '100', '200', '300', '400', '500', '600', '700', '800', '900', '950'] as const

export const PAINEL = '[data-painel="escuro"]'
const SCOPE = `html:has(${PAINEL})`

// The public page's palette.
export const DARK = {
  page: '#0B0C0E',
  surface: '#121316',
  raised: '#1A1B1F',
  border: '#2A2C32',
  muted: '#71717A',
  text: '#F4F4F5',
  accent: '#22C55E',
}

const hex = (h: string) => {
  const n = parseInt(h.replace('#', ''), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}
const rgb = (h: string) => hex(h).join(' ')
const mix = (a: string, b: string, t: number) => {
  const [x, y] = [hex(a), hex(b)]
  return x.map((v, i) => Math.round(v * t + y[i] * (1 - t))).join(' ')
}
const hsl = (h: string) => {
  const [r, g, b] = hex(h).map((v) => v / 255)
  const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2
  let hue = 0, s = 0
  if (max !== min) {
    const d = max - min
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
    hue = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4
    hue *= 60
  }
  return `${hue.toFixed(1)} ${(s * 100).toFixed(1)}% ${(l * 100).toFixed(1)}%`
}

// Gray onto the dark scale: light shades (backgrounds, borders) become dark,
// dark shades (text) become light.
const GRAY_DARK: Scale = {
  '50': '#16171A', '100': '#1D1F24', '200': '#2A2C32', '300': '#3A3D44', '400': '#71717A',
  '500': '#9A9AA3', '600': '#B4B4BC', '700': '#D4D4D8', '800': '#E4E4E7', '900': '#F4F4F5', '950': '#FAFAFA',
}

// A colored family on dark: tints become the hue mixed into the surface,
// strong shades become lighter so text stays readable.
function darkFamily(f: Scale): Record<string, string> {
  const base = f['500']
  return {
    '50': mix(base, DARK.surface, 0.12),
    '100': mix(base, DARK.surface, 0.18),
    '200': mix(base, DARK.surface, 0.32),
    '300': mix(base, DARK.surface, 0.5),
    '400': rgb(f['400']),
    '500': rgb(f['500']),
    '600': rgb(f['500']),
    '700': rgb(f['400']),
    '800': rgb(f['300']),
    '900': rgb(f['200']),
    '950': rgb(f['100']),
  }
}

const TINTED = ['red', 'green', 'emerald', 'teal', 'amber', 'yellow', 'orange', 'purple', 'violet', 'indigo', 'sky', 'pink', 'rose'] as const
const FAMILIES = ['gray', 'blue', ...TINTED] as const

const palette = colors as unknown as Record<string, Scale>

/** theme.extend.colors: each family reads its variables. */
export const painelColors = Object.fromEntries(
  FAMILIES.map((fam) => [fam, Object.fromEntries(SHADES.map((s) => [s, `rgb(var(--c-${fam}-${s}) / <alpha-value>)`]))]),
)

const lightVars: Record<string, string> = {}
const darkVars: Record<string, string> = {}
for (const fam of FAMILIES) {
  const dark = fam === 'gray'
    ? Object.fromEntries(SHADES.map((s) => [s, rgb(GRAY_DARK[s])]))
    : darkFamily(palette[fam === 'blue' ? 'green' : fam]) // blue = the green accent
  for (const s of SHADES) {
    lightVars[`--c-${fam}-${s}`] = rgb(palette[fam][s])
    darkVars[`--c-${fam}-${s}`] = dark[s]
  }
}

export const painelTheme = plugin(({ addBase }) => {
  addBase({
    ':root': lightVars,
    [SCOPE]: {
      ...darkVars,
      colorScheme: 'dark',
      // shadcn/ui tokens (components/ui)
      '--background': hsl(DARK.page),
      '--foreground': hsl(DARK.text),
      '--card': hsl(DARK.surface),
      '--card-foreground': hsl(DARK.text),
      '--popover': hsl(DARK.surface),
      '--popover-foreground': hsl(DARK.text),
      '--primary': hsl(DARK.accent),
      '--primary-foreground': hsl('#FFFFFF'),
      '--secondary': hsl(DARK.raised),
      '--secondary-foreground': hsl(DARK.text),
      '--muted': hsl(DARK.raised),
      '--muted-foreground': hsl('#9A9AA3'),
      '--accent': hsl(DARK.raised),
      '--accent-foreground': hsl(DARK.text),
      '--destructive': hsl('#EF4444'),
      '--destructive-foreground': hsl('#FFFFFF'),
      '--border': hsl(DARK.border),
      '--input': hsl(DARK.border),
      '--ring': hsl(DARK.accent),
    },
    [`${SCOPE} body`]: { backgroundColor: DARK.page, color: DARK.text },
    // White cards/backgrounds become the dark surface (text-white stays white).
    [`${SCOPE} .bg-white`]: { backgroundColor: DARK.surface },
    [`${SCOPE} .hover\\:bg-white:hover`]: { backgroundColor: DARK.raised },
    [`${SCOPE} .from-white`]: {
      '--tw-gradient-from': `${DARK.surface} var(--tw-gradient-from-position)`,
      '--tw-gradient-to': 'rgb(18 19 22 / 0) var(--tw-gradient-to-position)',
      '--tw-gradient-stops': 'var(--tw-gradient-from), var(--tw-gradient-to)',
    },
    [`${SCOPE} .ring-offset-white`]: { '--tw-ring-offset-color': DARK.surface },
    // Native fields without a background class: the raised surface instead of
    // the browser's gray. :where() keeps it below any utility class.
    [`:where(${SCOPE}) :where(input:not([type=checkbox],[type=radio],[type=range],[type=color]), select, textarea)`]: {
      backgroundColor: DARK.raised,
    },
    [`${SCOPE} ::selection`]: { backgroundColor: 'rgb(34 197 94 / 0.35)' },
  })
})
