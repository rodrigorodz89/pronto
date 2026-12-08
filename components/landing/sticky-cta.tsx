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
      <div className="flex w-full max-w-xl items-center justify-between gap-4 rounded-2xl border-2 border-[#0B1B3F] bg-[#FFFFFF] px-5 py-3 shadow-[5px_5px_0_#0B1B3F]">
        <div>
          <div className="text-sm font-bold text-[#0B1B3F]">Sua barbearia online hoje</div>
          <div className="text-xs text-[#0B1B3F]/60">Em 2 minutos. Sem cartão.</div>
        </div>
        <Link href="/register" className={`${btnRed} whitespace-nowrap`}>Criar conta grátis</Link>
      </div>
    </div>
  )
}
