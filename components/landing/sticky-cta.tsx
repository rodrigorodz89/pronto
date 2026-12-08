'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { btnRed } from './theme'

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
      <div className="flex w-full max-w-xl items-center justify-between gap-4 rounded-lg border border-[#161514]/15 bg-[#F4F1EC] px-5 py-3 shadow-[0_18px_40px_-22px_rgba(0,0,0,0.55)]">
        <div>
          <div className="text-sm font-bold text-[#161514]">Sua barbearia online hoje</div>
          <div className="text-xs text-[#161514]/60">Em 2 minutos. Sem cartão.</div>
        </div>
        <Link href="/register" className={`${btnRed} whitespace-nowrap`}>Criar conta grátis</Link>
      </div>
    </div>
  )
}
