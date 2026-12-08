'use client'

import Link from 'next/link'
import { useState } from 'react'
import { ArrowRight } from 'lucide-react'
import { btnRedOnDark, hl } from './theme'

const TABS = {
  agenda: {
    label: 'Agenda',
    tag: 'Agenda que não falha',
    title: ['A agenda que', 'se enche sozinha'],
    body: 'O cliente marca pelo link, o sistema confirma e lembra pelo WhatsApp da barbearia. Você só precisa cortar.',
    items: [
      ['Agendamento online 24h', 'Serviço, barbeiro e horário escolhidos pelo próprio cliente, a qualquer hora.'],
      ['Lembretes automáticos', 'Confirmação na hora e lembrete 24 horas e 1 hora antes do horário.'],
      ['Sem horário duplicado', 'Dois clientes nunca caem no mesmo horário do mesmo barbeiro.'],
      ['Barbeiro à escolha do cliente', 'O cliente escolhe o profissional ou deixa qualquer um; cada horário fica no nome de quem atende.'],
    ],
  },
  vendas: {
    label: 'Vendas',
    tag: 'Caixa na mão',
    title: ['Cada real que entra,', 'no lugar certo'],
    body: 'Do corte ao produto da vitrine: o caixa registra, divide a comissão e mostra o dia fechado.',
    items: [
      ['Caixa rápido', 'Venda em poucos toques: dinheiro, cartão ou Pix com QR Code e copia e cola. Se a internet cair, a venda fica guardada e sincroniza depois.'],
      ['Comissão por barbeiro', 'Percentual por profissional, calculado sozinho a cada atendimento.'],
      ['Clube de assinatura', 'Planos mensais com uso descontado no caixa e cobrança da mensalidade pelo WhatsApp, com Pix.'],
      ['Estoque de produtos', 'Pomadas, óleos e shampoos vendidos no caixa, com leitura de código de barras e aviso de estoque baixo.'],
    ],
  },
  gestao: {
    label: 'Gestão',
    tag: 'Números claros',
    title: ['Decida com números,', 'não no chute'],
    body: 'Receita por período, comissão por barbeiro, serviços mais vendidos e formas de pagamento, sem planilha.',
    items: [
      ['Relatórios', 'Receita por dia, ticket médio, comissões, serviços mais vendidos e melhores clientes.'],
      ['Fidelidade', 'Você define quantas visitas valem o prêmio; o caixa avisa quando o cliente completa a cartela.'],
      ['Ficha de cada cliente', 'Histórico de visitas, quanto gastou, aniversário, etiquetas e observações.'],
      ['Convite de retorno', 'Quem não aparece há 30 dias recebe um convite para voltar; aniversariante recebe os parabéns.'],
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
            className={`rounded-full border px-5 py-2 text-sm font-bold transition ${
              tab === k ? 'border-[#E9B872] bg-[#E9B872] text-[#161514]' : 'border-[#F4F1EC]/20 text-[#F4F1EC]/80 hover:border-[#F4F1EC]/50'
            }`}
          >
            {TABS[k].label}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-2">
        <div>
          <span className="inline-flex items-center gap-2 rounded-full border border-white/40 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#E9B872]">
            <span className="h-2 w-2 rounded-full bg-[#B4543A]" /> {t.tag}
          </span>
          <h3 className="mt-4 font-display text-4xl font-bold leading-tight text-[#F4F1EC] md:text-5xl">
            {t.title[0]}<br /><span className={hl}>{t.title[1]}</span>
          </h3>
          <p className="mt-4 max-w-md text-[#F4F1EC]/70">{t.body}</p>
          <Link href="/register" className={`${btnRedOnDark} mt-6`}>Começar agora <ArrowRight className="h-4 w-4" /></Link>
        </div>
        <ol className="space-y-5">
          {t.items.map(([title, body], i) => (
            <li key={title} className="flex gap-4">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/60 font-bold text-white">{i + 1}</span>
              <span>
                <span className="block font-bold text-[#F4F1EC]">{title}</span>
                <span className="block text-sm text-[#F4F1EC]/60">{body}</span>
              </span>
            </li>
          ))}
        </ol>
      </div>
    </div>
  )
}
