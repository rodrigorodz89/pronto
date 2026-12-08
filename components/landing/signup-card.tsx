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
    // min-w-0 + a link that wraps: a long host must never widen the page on a phone
    <div className="relative min-w-0">
      <div className="absolute -top-3 left-6 rounded-md border border-[#E9B872]/40 bg-[#161514] px-3 py-1 text-[11px] font-bold uppercase tracking-[0.18em] text-[#E9B872]">
        Comece por aqui
      </div>
      <div className="rounded-lg border border-[#F4F1EC]/10 bg-[#F4F1EC] p-6 pt-8 text-[#161514] shadow-[0_30px_70px_-30px_rgba(233,184,114,0.35)]">
        <p className="mb-4 flex items-center justify-center gap-1.5 text-xs text-[#161514]/60">
          <Clock className="h-3.5 w-3.5" /> Pronto em 2 minutos
        </p>
        <label className="text-xs font-semibold text-[#161514]/70" htmlFor="lp-nome">Nome da barbearia</label>
        <input
          id="lp-nome"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Ex.: Barbearia do Zé"
          className="mt-1 w-full rounded-md border border-[#161514]/15 bg-white px-4 py-3 text-sm outline-none focus:border-[#56633A]"
        />
        <div className="mt-3 rounded-md border border-dashed border-[#161514]/25 bg-white/60 px-4 py-3 text-xs">
          <span className="text-[#161514]/55">Seu link de agendamento:</span>
          <div className="mt-0.5 break-all font-mono text-[13px] font-semibold text-[#56633A]">
            {host}/book/<span className="text-[#9A4129]">{slug}</span>
          </div>
        </div>
        <Link href="/register" className={`${btnRed} mt-4 w-full py-3.5 text-base`}>
          Começar grátis <ArrowRight className="h-4 w-4" />
        </Link>
        <div className="mt-3 flex flex-wrap justify-center gap-x-4 gap-y-1 text-xs text-[#161514]/70">
          <span className="whitespace-nowrap">✓ Conta criada na hora</span>
          <span className="whitespace-nowrap">✓ Sem cartão de crédito</span>
        </div>
        <p className="mt-4 text-center text-xs text-[#161514]/60">
          Já tem conta? <Link href="/login" className="font-semibold text-[#161514] underline">Entrar</Link>
        </p>
      </div>
    </div>
  )
}
