'use client'

import Link from 'next/link'
import { useState } from 'react'
import { Check, Minus } from 'lucide-react'
import { btnGold } from './theme'

// Demonstration prices (Rodrigo, 07/12/2026: "mesmos preços por enquanto").
const PLANS = [
  {
    name: 'Starter', note: 'Até 3 profissionais', price: 29.9,
    pitch: 'Para organizar agenda, clientes e caixa gastando pouco.',
    head: 'Para começar:',
    yes: ['Confirmação por e-mail', 'Bloqueio de horários e folgas', 'Caixa com Pix e comissões'],
    no: ['WhatsApp para o cliente', 'Lembrete automático'],
  },
  {
    name: 'Pro', note: 'Mais escolhido', price: 39.9, featured: true,
    pitch: 'Para o cliente não faltar: confirmação e lembrete no WhatsApp.',
    head: 'Tudo do Starter, e mais:',
    yes: ['Confirmação no WhatsApp do cliente', 'Lembretes 24 horas e 1 hora antes', 'Programa de fidelidade', 'Clube de assinatura', 'Estoque de produtos', 'Relatórios completos'],
    no: ['Implantação assistida'],
  },
  {
    name: 'Premium', note: 'Tudo incluso', price: 99.9,
    pitch: 'A gente coloca a sua barbearia no ar e treina a equipe com você.',
    head: 'Tudo do Pro, e mais:',
    yes: ['Importação dos seus clientes e serviços', 'Treinamento da equipe', 'Convite de retorno e aniversários automáticos', 'Suporte prioritário pelo WhatsApp'],
    no: [],
  },
]

const brl = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })

export function Pricing() {
  const [annual, setAnnual] = useState(false)
  return (
    <div>
      <div className="mb-10 flex items-center justify-center gap-3">
        <div className="inline-flex rounded-full border-2 border-[#14110F] bg-[#FBF7F0] p-1">
          {[false, true].map((a) => (
            <button
              key={String(a)}
              type="button"
              onClick={() => setAnnual(a)}
              className={`rounded-full px-5 py-1.5 text-sm font-bold transition ${annual === a ? 'bg-[#14110F] text-[#F4ECDF]' : 'text-[#14110F]/70'}`}
            >
              {a ? 'Anual' : 'Mensal'}
            </button>
          ))}
        </div>
        <span className="rounded-full bg-[#B3261E] px-2.5 py-1 text-xs font-bold text-white">-20% no anual</span>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {PLANS.map((p) => {
          const monthly = annual ? p.price * 0.8 : p.price
          return (
            <div
              key={p.name}
              className={`relative flex flex-col rounded-2xl border-2 border-[#14110F] p-6 ${
                p.featured ? 'bg-[#2A1A12] text-[#F4ECDF] shadow-[8px_8px_0_#C8A04A] lg:-translate-y-3' : 'bg-[#FBF7F0] text-[#14110F] shadow-[5px_5px_0_#14110F]'
              }`}
            >
              {p.featured && <div className="landing-pole absolute inset-x-0 top-0 h-2 rounded-t-[14px]" />}
              <div className="flex items-center justify-between">
                <h3 className="font-serif text-2xl font-black">{p.name}</h3>
                <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide ${p.featured ? 'bg-[#C8A04A] text-[#14110F]' : 'bg-[#14110F]/8 text-[#14110F]/70'}`}>{p.note}</span>
              </div>
              <p className={`mt-2 text-sm ${p.featured ? 'text-[#F4ECDF]/70' : 'text-[#14110F]/65'}`}>{p.pitch}</p>
              <div className="mt-5 flex items-end gap-1">
                <span className="text-4xl font-black">{brl(monthly)}</span>
                <span className={`pb-1 text-sm ${p.featured ? 'text-[#F4ECDF]/60' : 'text-[#14110F]/55'}`}>/mês</span>
              </div>
              <p className={`text-xs ${p.featured ? 'text-[#F4ECDF]/55' : 'text-[#14110F]/50'}`}>
                para 1 profissional{annual ? ` · ${brl(monthly * 12)} por ano` : ''}
              </p>
              <Link href="/register" className={`${btnGold} mt-5 w-full`}>Testar 14 dias grátis</Link>
              <p className={`mt-6 text-xs font-bold uppercase tracking-wider ${p.featured ? 'text-[#C8A04A]' : 'text-[#14110F]/60'}`}>{p.head}</p>
              <ul className="mt-3 space-y-2 text-sm">
                {p.yes.map((f) => (
                  <li key={f} className="flex gap-2"><Check className={`mt-0.5 h-4 w-4 shrink-0 ${p.featured ? 'text-[#C8A04A]' : 'text-[#1F3A93]'}`} />{f}</li>
                ))}
                {p.no.map((f) => (
                  <li key={f} className="flex gap-2 opacity-45"><Minus className="mt-0.5 h-4 w-4 shrink-0" />{f}</li>
                ))}
              </ul>
            </div>
          )
        })}
      </div>
    </div>
  )
}
