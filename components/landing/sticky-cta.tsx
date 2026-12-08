'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { btnGold } from './theme'

// Bottom bar that appears after the hero is scrolled past.
export function StickyCta() {
  const [show, setShow] = useState(false)
  useEffect(() => {
    const on = () => setShow(window.scrollY > 700)
    on()
    window.addEventListener('scroll', on, { passive: true })
    return () => window.removeEventListener('scroll', on)
  }, [])
  return (
    <div
      className={`fixed inset-x-0 bottom-4 z-40 flex justify-center px-4 transition-all duration-300 ${show ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-24 opacity-0'}`}
    >
      <div className="flex w-full max-w-xl items-center justify-between gap-4 rounded-2xl border-2 border-[#14110F] bg-[#FBF7F0] px-5 py-3 shadow-[5px_5px_0_#14110F]">
        <div>
          <div className="text-sm font-bold text-[#14110F]">Começar grátis</div>
          <div className="text-xs text-[#14110F]/60">14 dias de teste. Sem cartão.</div>
        </div>
        <Link href="/register" className={`${btnGold} whitespace-nowrap`}>Começar grátis</Link>
      </div>
    </div>
  )
}
