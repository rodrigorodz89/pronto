import { getTranslations } from 'next-intl/server'
import Link from 'next/link'

export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  const t = await getTranslations('brand')
  return (
    <div data-painel="escuro" className="min-h-screen bg-[#0B0C0E] flex items-center justify-center px-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <Link href="/" className="text-2xl font-bold no-underline text-gray-900" style={{ letterSpacing: '-0.5px' }}>Duollab Barber<span style={{ color: '#22C55E' }}>.</span></Link>
          <p className="text-sm text-gray-500 mt-1">{t('tagline')}</p>
        </div>
        {children}
      </div>
    </div>
  )
}
