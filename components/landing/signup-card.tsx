'use client'

import Link from 'next/link'
import { useState } from 'react'
import { ArrowRight, Clock } from 'lucide-react'
import { btnGold } from './theme'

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
      <div className="absolute -top-4 left-6 rotate-[-3deg] rounded-lg border-2 border-[#14110F] bg-[#B3261E] px-3 py-1 text-xs font-bold uppercase tracking-wider text-white shadow-[3px_3px_0_#14110F]">
        Comece por aqui
      </div>
      <div className="rounded-2xl border-2 border-[#14110F] bg-[#F4ECDF] p-6 pt-8 text-[#14110F] shadow-[8px_8px_0_#C8A04A]">
        <p className="mb-4 flex items-center justify-center gap-1.5 text-xs text-[#14110F]/60">
          <Clock className="h-3.5 w-3.5" /> Pronto em 2 minutos
        </p>
        <label className="text-xs font-semibold text-[#14110F]/70" htmlFor="lp-nome">Nome da barbearia</label>
        <input
          id="lp-nome"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Ex.: Barbearia do Zé"
          className="mt-1 w-full rounded-xl border-2 border-[#14110F]/15 bg-white px-4 py-3 text-sm outline-none focus:border-[#C8A04A]"
        />
        <div className="mt-3 rounded-xl border border-dashed border-[#14110F]/25 bg-white/60 px-4 py-3 text-xs">
          <span className="text-[#14110F]/55">Seu link de agendamento:</span>
          <div className="mt-0.5 truncate font-mono text-[13px] font-semibold text-[#1F3A93]">
            {host}/book/<span className="text-[#B3261E]">{slug}</span>
          </div>
        </div>
        <Link href="/register" className={`${btnGold} mt-4 w-full py-3.5 text-base`}>
          Começar grátis <ArrowRight className="h-4 w-4" />
        </Link>
        <div className="mt-3 flex justify-center gap-4 text-xs text-[#14110F]/70">
          <span>✓ 14 dias grátis</span>
          <span>✓ Sem cartão de crédito</span>
        </div>
        <p className="mt-4 text-center text-xs text-[#14110F]/60">
          Já tem conta? <Link href="/login" className="font-semibold text-[#14110F] underline">Entrar</Link>
        </p>
      </div>
    </div>
  )
}
