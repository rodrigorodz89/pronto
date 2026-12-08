'use client'

import Link from 'next/link'
import { useState } from 'react'
import { Check, Minus } from 'lucide-react'
import { btnRed, btnRedOnDark } from './theme'

// Demonstration prices (Rodrigo, 07/12/2026: "mesmos preços por enquanto").
const PLANS = [
  {
    name: 'Starter', note: 'Essencial', price: 29.9,
    pitch: 'Para organizar agenda, clientes e caixa gastando pouco.',
    head: 'Para começar:',
    yes: ['Página de agendamento online 24h', 'Agenda e cadastro de clientes', 'Caixa com Pix (QR Code)', 'Confirmação por e-mail'],
    no: ['WhatsApp da barbearia', 'Clube e fidelidade'],
  },
  {
    name: 'Pro', note: 'Mais escolhido', price: 39.9, featured: true,
    pitch: 'Para o cliente não faltar e voltar sempre: WhatsApp, clube e fidelidade.',
    head: 'Tudo do Starter, e mais:',
    yes: ['Confirmação no WhatsApp do cliente', 'Lembretes 24 horas e 1 hora antes', 'Comissão por barbeiro', 'Clube de assinatura com cobrança por Pix', 'Programa de fidelidade', 'Relatórios'],
    no: ['Estoque de produtos'],
  },
  {
    name: 'Premium', note: 'Completo', price: 99.9,
    pitch: 'Tudo o que o sistema faz, para a barbearia que também vende produtos.',
    head: 'Tudo do Pro, e mais:',
    yes: ['Estoque com código de barras e aviso de estoque baixo', 'Importação de clientes e produtos por planilha', 'Convite de retorno e parabéns automáticos', 'Aviso de novo agendamento no seu WhatsApp'],
    no: [],
  },
]

const brl = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })

export function Pricing() {
  const [annual, setAnnual] = useState(false)
  return (
    <div>
      <div className="mb-10 flex items-center justify-center gap-3">
        <div className="inline-flex rounded-full border-2 border-[#0B1B3F] bg-[#FFFFFF] p-1">
          {[false, true].map((a) => (
            <button
              key={String(a)}
              type="button"
              onClick={() => setAnnual(a)}
              className={`rounded-full px-5 py-1.5 text-sm font-bold transition ${annual === a ? 'bg-[#0B1B3F] text-[#FFFFFF]' : 'text-[#0B1B3F]/70'}`}
            >
              {a ? 'Anual' : 'Mensal'}
            </button>
          ))}
        </div>
        <span className="rounded-full bg-[#D0142C] px-2.5 py-1 text-xs font-bold text-white">-20% no anual</span>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {PLANS.map((p) => {
          const monthly = annual ? p.price * 0.8 : p.price
          return (
            <div
              key={p.name}
              className={`relative flex flex-col rounded-2xl border-2 border-[#0B1B3F] p-6 ${
                p.featured ? 'bg-[#0B1B3F] text-white shadow-[8px_8px_0_#D0142C] lg:-translate-y-3' : 'bg-[#FFFFFF] text-[#0B1B3F] shadow-[5px_5px_0_#0B1B3F]'
              }`}
            >
              {p.featured && <div className="landing-pole absolute inset-x-0 top-0 h-2 rounded-t-[14px]" />}
              <div className="flex items-center justify-between">
                <h3 className="font-display text-2xl font-bold">{p.name}</h3>
                <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide ${p.featured ? 'bg-[#D0142C] text-white' : 'bg-[#0B1B3F]/10 text-[#0B1B3F]/70'}`}>{p.note}</span>
              </div>
              <p className={`mt-2 text-sm ${p.featured ? 'text-[#FFFFFF]/70' : 'text-[#0B1B3F]/65'}`}>{p.pitch}</p>
              <div className="mt-5 flex items-end gap-1">
                <span className="text-4xl font-bold">{brl(monthly)}</span>
                <span className={`pb-1 text-sm ${p.featured ? 'text-[#FFFFFF]/60' : 'text-[#0B1B3F]/55'}`}>/mês</span>
              </div>
              <p className={`text-xs ${p.featured ? 'text-[#FFFFFF]/55' : 'text-[#0B1B3F]/50'}`}>
                {annual ? `${brl(monthly * 12)} por ano` : 'cobrança mensal'}
              </p>
              <Link href="/register" className={`${p.featured ? btnRedOnDark : btnRed} mt-5 w-full`}>Criar conta grátis</Link>
              <p className={`mt-6 text-xs font-bold uppercase tracking-wider ${p.featured ? 'text-[#BFD0FF]' : 'text-[#0B1B3F]/60'}`}>{p.head}</p>
              <ul className="mt-3 space-y-2 text-sm">
                {p.yes.map((f) => (
                  <li key={f} className="flex gap-2"><Check className={`mt-0.5 h-4 w-4 shrink-0 ${p.featured ? 'text-[#BFD0FF]' : 'text-[#123A9C]'}`} />{f}</li>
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
