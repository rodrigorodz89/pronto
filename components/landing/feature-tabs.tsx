'use client'

import Link from 'next/link'
import { useState } from 'react'
import { ArrowRight } from 'lucide-react'
import { btnGold } from './theme'

const TABS = {
  agenda: {
    label: 'Agenda',
    tag: 'Agenda que não falha',
    title: ['A agenda que', 'se enche sozinha'],
    body: 'O cliente marca pelo link, o sistema confirma e lembra pelo WhatsApp. Você só precisa cortar.',
    items: [
      ['Agendamento online 24h', 'Serviço, barbeiro e horário escolhidos pelo próprio cliente, a qualquer hora.'],
      ['Lembretes automáticos', 'Confirmação na hora e lembrete 24 horas e 1 hora antes do horário.'],
      ['Sem horário duplicado', 'Dois clientes nunca caem no mesmo horário do mesmo barbeiro.'],
      ['Jornada de cada barbeiro', 'Horários, folgas e intervalos de cada profissional respeitados.'],
    ],
  },
  vendas: {
    label: 'Vendas',
    tag: 'Caixa na mão',
    title: ['Cada real que entra,', 'no lugar certo'],
    body: 'Do corte ao produto da vitrine: o caixa registra, divide a comissão e mostra o dia fechado.',
    items: [
      ['Caixa rápido', 'Venda em poucos toques: dinheiro, cartão ou Pix com QR Code e copia e cola.'],
      ['Comissão por barbeiro', 'Percentual por profissional, calculado sozinho a cada atendimento.'],
      ['Clube de assinatura', 'Planos mensais de cortes e barbas, com uso controlado no caixa.'],
      ['Estoque de produtos', 'Pomadas, óleos e shampoos com aviso de estoque baixo.'],
    ],
  },
  gestao: {
    label: 'Gestão',
    tag: 'Números claros',
    title: ['Decida com números,', 'não no chute'],
    body: 'Faturamento por período, por barbeiro, por serviço e por forma de pagamento, sem planilha.',
    items: [
      ['Relatórios completos', 'Receita, ticket médio, serviços mais vendidos e melhores clientes.'],
      ['Fidelidade', 'A cada tantas visitas, uma recompensa: o cliente volta e indica.'],
      ['Ficha de cada cliente', 'Histórico de visitas, quanto gastou, aniversário e observações.'],
      ['Convite de retorno', 'Quem sumiu há 30 dias recebe um convite para voltar.'],
    ],
  },
} as const

type Key = keyof typeof TABS

export function FeatureTabs() {
  const [tab, setTab] = useState<Key>('agenda')
  const t = TABS[tab]
  return (
    <div>
      <div className="mb-10 flex justify-center gap-2">
        {(Object.keys(TABS) as Key[]).map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => setTab(k)}
            className={`rounded-full border-2 px-5 py-2 text-sm font-bold transition ${
              tab === k ? 'border-[#C8A04A] bg-[#C8A04A] text-[#14110F]' : 'border-[#F4ECDF]/20 text-[#F4ECDF]/80 hover:border-[#F4ECDF]/50'
            }`}
          >
            {TABS[k].label}
          </button>
        ))}
      </div>
      <div className="grid gap-10 lg:grid-cols-2">
        <div>
          <span className="inline-flex items-center gap-2 rounded-full border border-[#C8A04A]/50 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#C8A04A]">
            <span className="h-2 w-2 rounded-full bg-[#B3261E]" /> {t.tag}
          </span>
          <h3 className="mt-4 font-serif text-4xl font-black leading-tight text-[#F4ECDF] md:text-5xl">
            {t.title[0]}<br /><span className="text-[#C8A04A]">{t.title[1]}</span>
          </h3>
          <p className="mt-4 max-w-md text-[#F4ECDF]/70">{t.body}</p>
          <Link href="/register" className={`${btnGold} mt-6`}>Começar agora <ArrowRight className="h-4 w-4" /></Link>
        </div>
        <ol className="space-y-5">
          {t.items.map(([title, body], i) => (
            <li key={title} className="flex gap-4">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border-2 border-[#C8A04A] font-bold text-[#C8A04A]">{i + 1}</span>
              <span>
                <span className="block font-bold text-[#F4ECDF]">{title}</span>
                <span className="block text-sm text-[#F4ECDF]/60">{body}</span>
              </span>
            </li>
          ))}
        </ol>
      </div>
    </div>
  )
}
