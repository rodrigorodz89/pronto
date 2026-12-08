'use client'

import Link from 'next/link'
import { useState } from 'react'
import { ArrowRight, Clock } from 'lucide-react'
import { btnRed } from './theme'

function toSlug(v: string) {
  return v
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
    .slice(0, 40)
}

// Hero card: shows the barbershop's own booking link as the name is typed.
// Nothing typed here leaves the page — the account is created on /register.
export function SignupCard({ host }: { host: string }) {
  const [name, setName] = useState('')
  const slug = toSlug(name) || 'suabarbearia'
  return (
    <div className="relative">
      <div className="absolute -top-4 left-6 rotate-[-3deg] rounded-lg border-2 border-[#0B1B3F] bg-[#123A9C] px-3 py-1 text-xs font-bold uppercase tracking-wider text-white shadow-[3px_3px_0_#0B1B3F]">
        Comece por aqui
      </div>
      <div className="rounded-2xl border-2 border-[#0B1B3F] bg-[#FFFFFF] p-6 pt-8 text-[#0B1B3F] shadow-[8px_8px_0_#D0142C]">
        <p className="mb-4 flex items-center justify-center gap-1.5 text-xs text-[#0B1B3F]/60">
          <Clock className="h-3.5 w-3.5" /> Pronto em 2 minutos
        </p>
        <label className="text-xs font-semibold text-[#0B1B3F]/70" htmlFor="lp-nome">Nome da barbearia</label>
        <input
          id="lp-nome"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Ex.: Barbearia do Zé"
          className="mt-1 w-full rounded-xl border-2 border-[#0B1B3F]/15 bg-white px-4 py-3 text-sm outline-none focus:border-[#123A9C]"
        />
        <div className="mt-3 rounded-xl border border-dashed border-[#0B1B3F]/25 bg-white/60 px-4 py-3 text-xs">
          <span className="text-[#0B1B3F]/55">Seu link de agendamento:</span>
          <div className="mt-0.5 truncate font-mono text-[13px] font-semibold text-[#123A9C]">
            {host}/book/<span className="text-[#D0142C]">{slug}</span>
          </div>
        </div>
        <Link href="/register" className={`${btnRed} mt-4 w-full py-3.5 text-base`}>
          Começar grátis <ArrowRight className="h-4 w-4" />
        </Link>
        <div className="mt-3 flex justify-center gap-4 text-xs text-[#0B1B3F]/70">
          <span>✓ Conta criada na hora</span>
          <span>✓ Sem cartão de crédito</span>
        </div>
        <p className="mt-4 text-center text-xs text-[#0B1B3F]/60">
          Já tem conta? <Link href="/login" className="font-semibold text-[#0B1B3F] underline">Entrar</Link>
        </p>
      </div>
    </div>
  )
}
