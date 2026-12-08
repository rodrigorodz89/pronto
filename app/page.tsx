import type { Metadata } from 'next'
import Link from 'next/link'
import { headers } from 'next/headers'
import { Playfair_Display } from 'next/font/google'
import {
  ArrowRight, BarChart3, CalendarCheck, CalendarX2, CircleDollarSign, Clock, Crown, Gift,
  MessageCircle, MessagesSquare, NotebookPen, QrCode, Scissors, Star, Users, Wallet,
} from 'lucide-react'
import { PoleIcon, PoleStripe } from '@/components/landing/barber-pole'
import { SignupCard } from '@/components/landing/signup-card'
import { HowItWorks } from '@/components/landing/how-it-works'
import { FeatureTabs } from '@/components/landing/feature-tabs'
import { Pricing } from '@/components/landing/pricing'
import { StickyCta } from '@/components/landing/sticky-cta'
import { DEMO_SLUG, btnDark, btnGold, cardCls } from '@/components/landing/theme'

// Presentation page (fork Duollab). Layout in the style of a modern barbershop
// SaaS landing; palette: classic barbershop (black, dark wood, cream, gold,
// caramel) + barber-pole red/white/blue. Texts are ours; no made-up numbers,
// ratings or testimonials.

const display = Playfair_Display({ subsets: ['latin'], weight: ['700', '800', '900'], variable: '--font-display' })

export const metadata: Metadata = {
  title: 'Duollab Barber — Sistema para barbearia com agenda online e WhatsApp',
  description:
    'Agenda online 24h, confirmação e lembrete pelo WhatsApp da barbearia, caixa com Pix, comissão por barbeiro, clube de assinatura, fidelidade e relatórios.',
}

const PAINS = [
  ['Bloqueei o horário e o cliente simplesmente não apareceu.', 'Cada falta é uma cadeira vazia que não volta.'],
  ['Paro o corte o dia inteiro para responder se tem horário.', 'Mensagem sem resposta é cliente que vai para o concorrente.'],
  ['A agenda está no caderno, no WhatsApp e na cabeça.', 'Uma hora dois clientes caem no mesmo horário.'],
  ['No fim do mês não sei quanto entrou nem quanto pagar de comissão.', 'Sem números, toda decisão é no chute.'],
]

const TURN = [
  ['Uma agenda só', 'Sai o caderno: a equipe inteira vê a mesma agenda, atualizada na hora.'],
  ['O cliente marca sozinho', 'Pelo link da barbearia, 24 horas por dia, sem ninguém parar o corte.'],
  ['Menos faltas', 'Confirmação e lembrete automáticos saem do WhatsApp da própria barbearia.'],
  ['Comissão sem calculadora', 'O percentual de cada barbeiro é calculado sozinho a cada atendimento.'],
  ['Dinheiro às claras', 'Caixa do dia fechado, com Pix, cartão e dinheiro separados.'],
  ['Cliente que volta', 'Clube de assinatura, fidelidade e convite de retorno para quem sumiu.'],
]

const ECOSYSTEM = [
  { icon: CalendarCheck, title: 'Agendamento online 24h', body: 'Página da barbearia onde o cliente marca sozinho, a qualquer hora.' },
  { icon: MessageCircle, title: 'WhatsApp da barbearia', body: 'Confirmação e lembrete saindo do seu próprio número, conectado por QR Code.' },
  { icon: Users, title: 'Agenda da equipe', body: 'Cada barbeiro com a sua agenda, horários e folgas.' },
  { icon: Wallet, title: 'Caixa e comissões', body: 'Caixa do dia e comissão por profissional, sem planilha.' },
  { icon: Crown, title: 'Assinatura e fidelidade', body: 'Planos mensais e recompensa por visitas: receita todo mês.' },
  { icon: BarChart3, title: 'Relatórios e estoque', body: 'Faturamento por barbeiro, serviço e pagamento; estoque de produtos.' },
]

const SCENES = [
  { icon: Clock, tag: 'Agenda 24h', title: 'Mais horários marcados, sem você mexer um dedo', body: 'São 23h e um cliente marca um corte para amanhã às 9h. Você acorda com o horário preenchido.' },
  { icon: Users, tag: 'Equipe', title: 'Equipe organizada, agenda sem conflito', body: 'Três barbeiros, três agendas. Quem está no balcão enxerga todas numa tela só.' },
  { icon: MessageCircle, tag: 'WhatsApp', title: 'Menos faltas, sem ligar para ninguém', body: 'O lembrete chega no WhatsApp do cliente antes do horário, saindo do número da barbearia.' },
  { icon: Crown, tag: 'Assinatura', title: 'Receita previsível todo mês', body: 'Plano VIP com 4 cortes e 2 barbas por R$ 150: 30 assinantes são R$ 4.500 garantidos no mês.' },
  { icon: CircleDollarSign, tag: 'Comissões', title: 'Acerto sem planilha e sem discussão', body: 'Rafael ganha 50% nos cortes, Diego 40%. O sistema calcula, e cada um vê o próprio extrato.' },
  { icon: BarChart3, tag: 'Relatórios', title: 'Saiba de onde vem o faturamento', body: 'Descubra que as barbas são 30% da receita e só 15% dos horários: hora de divulgá-las.' },
]

const FAQ = [
  ['Preciso de cartão de crédito para testar?', 'Não. São 14 dias grátis com tudo liberado, sem pedir cartão. Se gostar, você escolhe um plano no fim do teste.'],
  ['Quanto tempo leva para configurar?', 'Poucos minutos: nome da barbearia, horários, serviços e barbeiros. A página de agendamento já fica no ar para divulgar no Instagram, no WhatsApp e no Google.'],
  ['Como funciona o WhatsApp?', 'Você conecta o número da própria barbearia lendo um QR Code nas Configurações. A partir daí, confirmações, lembretes e avisos saem desse número, com o nome da barbearia.'],
  ['O cliente precisa baixar aplicativo ou criar conta?', 'Não. Ele abre o link no celular, escolhe serviço, barbeiro e horário e informa nome e telefone. Na próxima vez, é reconhecido pelo telefone.'],
  ['Consigo receber por Pix?', 'Sim. No caixa, o sistema gera o QR Code e o Pix copia e cola com a chave da barbearia. A confirmação do recebimento é feita por você, no app do banco.'],
  ['Como funciona a comissão?', 'Você define o percentual de cada barbeiro. A cada atendimento fechado no caixa, a comissão é calculada e aparece no relatório do período.'],
  ['Posso cancelar quando quiser?', 'Sim, sem multa e sem fidelidade. Os seus dados continuam guardados se quiser voltar.'],
]

function SectionTitle({ kicker, title, sub, dark = false }: { kicker?: string; title: React.ReactNode; sub?: string; dark?: boolean }) {
  return (
    <div className="mx-auto mb-12 max-w-3xl text-center">
      {kicker && <p className={`mb-3 text-xs font-bold uppercase tracking-[0.2em] ${dark ? 'text-[#C8A04A]' : 'text-[#B0703A]'}`}>{kicker}</p>}
      <h2 className={`font-serif text-3xl font-black leading-tight md:text-5xl ${dark ? 'text-[#F4ECDF]' : 'text-[#14110F]'}`}>{title}</h2>
      {sub && <p className={`mx-auto mt-4 max-w-2xl ${dark ? 'text-[#F4ECDF]/65' : 'text-[#14110F]/65'}`}>{sub}</p>}
    </div>
  )
}

export default async function LandingPage() {
  const h = await headers()
  const host = h.get('x-forwarded-host') ?? h.get('host') ?? 'barbearia-demo.duollab.com'

  return (
    <div className={`landing ${display.variable} min-h-screen bg-[#F4ECDF] text-[#14110F]`}>
      {/* ── Nav ─────────────────────────────────────────────── */}
      <header className="sticky top-0 z-50 border-b-2 border-[#14110F] bg-[#FBF7F0]/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg border-2 border-[#14110F] bg-[#2A1A12] shadow-[2px_2px_0_#C8A04A]">
              <Scissors className="h-4 w-4 text-[#C8A04A]" />
            </span>
            <span className="whitespace-nowrap font-serif text-lg font-black sm:text-xl">Duollab <span className="text-[#B3261E]">Barber</span></span>
          </Link>
          <nav className="hidden items-center gap-7 text-sm font-semibold text-[#14110F]/75 md:flex">
            <a href="#funcionalidades" className="hover:text-[#14110F]">Funcionalidades</a>
            <a href="#como-funciona" className="hover:text-[#14110F]">Como funciona</a>
            <a href="#precos" className="hover:text-[#14110F]">Preços</a>
            <a href="#perguntas" className="hover:text-[#14110F]">Dúvidas</a>
          </nav>
          <div className="flex items-center gap-3">
            <Link href="/login" className="hidden text-sm font-semibold sm:inline">Entrar</Link>
            <Link href="/register" className={`${btnGold} whitespace-nowrap px-3 py-2 sm:px-4`}>Começar grátis</Link>
          </div>
        </div>
      </header>

      {/* ── Hero ────────────────────────────────────────────── */}
      <section className="relative overflow-hidden bg-gradient-to-b from-[#14110F] via-[#1C1410] to-[#2A1A12] text-[#F4ECDF]">
        <div className="landing-pattern absolute inset-0" />
        <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-5 py-16 lg:grid-cols-[1.15fr_1fr] lg:py-24">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-[#C8A04A]/40 bg-black/30 px-3 py-1.5 text-xs font-semibold text-[#F4ECDF]/85">
              <PoleIcon className="scale-75" /> Feito para barbearias brasileiras
            </span>
            <h1 className="mt-6 font-serif text-5xl font-black leading-[1.05] md:text-6xl">
              Agenda cheia.<br />Clientes confirmam<br />sozinhos <span className="text-[#C8A04A]">pelo WhatsApp</span>
            </h1>
            <p className="mt-6 max-w-xl text-lg text-[#F4ECDF]/75">
              Agendamento 24 horas e menos faltas com confirmação automática pelo WhatsApp da sua barbearia.
              Agenda, equipe, caixa com Pix e comissões em um só lugar.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/register" className={btnGold}>Começar grátis <ArrowRight className="h-4 w-4" /></Link>
              <a href="#como-funciona" className={btnDark}>Ver como funciona</a>
            </div>
            <ul className="mt-8 grid gap-2 text-sm text-[#F4ECDF]/85 sm:grid-cols-2">
              {['Confirmação automática no WhatsApp', 'Lembrete antes do horário', 'Agenda aberta 24h para o cliente', 'Caixa com Pix e comissão por barbeiro'].map((i) => (
                <li key={i} className="flex items-center gap-2"><span className="text-[#C8A04A]">✓</span>{i}</li>
              ))}
            </ul>
            <p className="mt-6 text-xs text-[#F4ECDF]/50">Grátis por 14 dias · Sem cartão · Cancele quando quiser</p>
          </div>
          <SignupCard host={host} />
        </div>
        <PoleStripe height={12} />
      </section>

      {/* ── Pains ───────────────────────────────────────────── */}
      <section className="px-5 py-20">
        <SectionTitle kicker="Se você tem barbearia, já passou por isso" title="A bagunça da agenda custa dinheiro todo dia" />
        <div className="mx-auto grid max-w-6xl gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {PAINS.map(([q, a], i) => (
            <div key={q} className={`${cardCls} p-5`}>
              {[CalendarX2, MessagesSquare, NotebookPen, CircleDollarSign].map((I, j) => j === i && <I key={j} className="mb-4 h-7 w-7 text-[#B3261E]" />)}
              <p className="font-semibold leading-snug">“{q}”</p>
              <p className="mt-3 text-sm text-[#14110F]/60">{a}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── The turn ───────────────────────────────────────── */}
      <section className="border-y-2 border-[#14110F] bg-[#FBF7F0] px-5 py-20">
        <div className="mx-auto grid max-w-6xl gap-12 lg:grid-cols-2">
          <div className="lg:sticky lg:top-28 lg:self-start">
            <p className="mb-3 text-xs font-bold uppercase tracking-[0.2em] text-[#B0703A]">A virada</p>
            <h2 className="font-serif text-4xl font-black leading-tight md:text-5xl">
              Do caos no WhatsApp à <span className="bg-[#C8A04A]/35 px-1">agenda no automático</span>
            </h2>
            <p className="mt-5 max-w-md text-[#14110F]/65">Menos correria, mais controle. Veja o que muda na rotina da barbearia, ponto por ponto.</p>
            <Link href="/register" className={`${btnGold} mt-7`}>Começar grátis <ArrowRight className="h-4 w-4" /></Link>
            <div className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-xs text-[#14110F]/60">
              <span>✓ Teste grátis por 14 dias</span><span>✓ Sem cartão de crédito</span><span>✓ Cancele quando quiser</span>
            </div>
          </div>
          <ol className="space-y-6">
            {TURN.map(([t, b], i) => (
              <li key={t} className="flex gap-4">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border-2 border-[#14110F] bg-[#C8A04A] font-black shadow-[2px_2px_0_#14110F]">{i + 1}</span>
                <span>
                  <span className="block text-lg font-bold">{t}</span>
                  <span className="block text-[#14110F]/65">{b}</span>
                </span>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ── How it works ───────────────────────────────────── */}
      <section id="como-funciona" className="scroll-mt-20 bg-[#E9DCC6] px-5 py-20">
        <SectionTitle kicker="Como funciona" title="Marcar horário nunca foi tão fácil" sub="Do serviço ao pagamento, é isto que o seu cliente vê no celular." />
        <div className="mx-auto max-w-5xl">
          <HowItWorks />
          <div className={`${cardCls} mx-auto mt-12 flex max-w-xl flex-col items-center gap-3 p-5 text-center sm:flex-row sm:justify-between sm:text-left`}>
            <div>
              <div className="font-bold">Quer ver funcionando de verdade?</div>
              <div className="text-sm text-[#14110F]/60">Abra a nossa barbearia de demonstração e faça um agendamento.</div>
            </div>
            <Link href={`/book/${DEMO_SLUG}`} className={btnGold}>Abrir demonstração ↗</Link>
          </div>
        </div>
      </section>

      {/* ── Ecosystem ──────────────────────────────────────── */}
      <section id="funcionalidades" className="scroll-mt-20 px-5 py-20">
        <SectionTitle kicker="Tudo conectado" title="Raio-x da operação: a barbearia inteira num só sistema" sub="Agenda, WhatsApp, caixa, equipe e clientes conversando entre si. Mais controle, menos retrabalho." />
        <div className="mx-auto grid max-w-6xl gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {ECOSYSTEM.map(({ icon: I, title, body }, i) => (
            <div key={title} className={`${cardCls} p-6`}>
              <div className="flex items-center justify-between">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl border-2 border-[#14110F] bg-[#2A1A12]"><I className="h-5 w-5 text-[#C8A04A]" /></span>
                <span className="font-serif text-3xl font-black text-[#14110F]/10">0{i + 1}</span>
              </div>
              <h3 className="mt-4 text-lg font-bold">{title}</h3>
              <p className="mt-1 text-sm text-[#14110F]/65">{body}</p>
            </div>
          ))}
        </div>
        <div className="mt-10 text-center">
          <Link href="/register" className={btnGold}>Conectar minha barbearia <ArrowRight className="h-4 w-4" /></Link>
        </div>
      </section>

      {/* ── Tabs (dark) ────────────────────────────────────── */}
      <section className="relative bg-[#14110F] px-5 py-20">
        <div className="landing-pattern absolute inset-0 opacity-60" />
        <div className="relative mx-auto max-w-6xl"><FeatureTabs /></div>
      </section>
      <PoleStripe height={10} />

      {/* ── Scenes ─────────────────────────────────────────── */}
      <section className="px-5 py-20">
        <SectionTitle kicker="Resultado na prática" title="Cada recurso existe por um motivo" sub="Encher a agenda, reduzir as faltas e colocar o caixa sob controle." />
        <div className="mx-auto grid max-w-6xl gap-5 md:grid-cols-2 lg:grid-cols-3">
          {SCENES.map(({ icon: I, tag, title, body }) => (
            <div key={title} className={`${cardCls} p-6`}>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#1F3A93] px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-white"><I className="h-3.5 w-3.5" />{tag}</span>
              <h3 className="mt-4 font-serif text-xl font-black leading-snug">{title}</h3>
              <p className="mt-2 text-sm text-[#14110F]/65">{body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── Inside the app ─────────────────────────────────── */}
      <section className="border-y-2 border-[#14110F] bg-[#2A1A12] px-5 py-20">
        <SectionTitle dark kicker="Por dentro do sistema" title="Do agendamento ao caixa, tudo num lugar só" />
        <div className="mx-auto grid max-w-6xl gap-6 md:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border-2 border-[#C8A04A]/40 bg-[#14110F] p-5 text-[#F4ECDF]">
            <p className="text-xs font-bold uppercase tracking-wider text-[#C8A04A]">Painel do dia</p>
            <div className="mt-4 grid grid-cols-2 gap-3">
              {[['R$ 1.240', 'Faturamento'], ['18', 'Atendimentos'], ['R$ 68,90', 'Ticket médio'], ['1', 'Falta']].map(([v, l]) => (
                <div key={l} className="rounded-xl bg-white/5 p-3"><div className="text-lg font-black">{v}</div><div className="text-[11px] text-[#F4ECDF]/55">{l}</div></div>
              ))}
            </div>
            <p className="mt-4 text-sm text-[#F4ECDF]/65">Faturamento, atendimentos e faltas do dia numa tela.</p>
          </div>
          <div className="rounded-2xl border-2 border-[#C8A04A]/40 bg-[#14110F] p-5 text-[#F4ECDF]">
            <p className="text-xs font-bold uppercase tracking-wider text-[#C8A04A]">Agenda da equipe</p>
            <div className="mt-4 grid grid-cols-3 gap-1.5 text-[11px]">
              {['Rafael', 'Diego', 'Caio'].map((b) => <div key={b} className="font-bold">{b}</div>)}
              {['Corte', 'Barba', 'livre', 'livre', 'Corte', 'Corte', 'Combo', 'livre', 'Barba'].map((s, i) => (
                <div key={i} className={`rounded-md px-1.5 py-2 ${s === 'livre' ? 'border border-dashed border-white/15 text-[#F4ECDF]/35' : 'bg-[#C8A04A]/20 text-[#F4ECDF]'}`}>{s}</div>
              ))}
            </div>
            <p className="mt-4 text-sm text-[#F4ECDF]/65">Todos os barbeiros lado a lado, sem choque de horário.</p>
          </div>
          <div className="rounded-2xl border-2 border-[#C8A04A]/40 bg-[#14110F] p-5 text-[#F4ECDF]">
            <p className="text-xs font-bold uppercase tracking-wider text-[#C8A04A]">Comissões</p>
            <div className="mt-4 space-y-2 text-sm">
              {[['Rafael', '50%', 'R$ 412'], ['Diego', '40%', 'R$ 296'], ['Caio', '40%', 'R$ 188']].map(([n, p, v]) => (
                <div key={n} className="flex items-center justify-between rounded-lg bg-white/5 px-3 py-2"><span>{n} <span className="text-[#F4ECDF]/45">· {p}</span></span><b className="text-[#C8A04A]">{v}</b></div>
              ))}
            </div>
            <p className="mt-4 text-sm text-[#F4ECDF]/65">O extrato de cada barbeiro, pronto no fim do mês.</p>
          </div>
          <div className="rounded-2xl border-2 border-[#C8A04A]/40 bg-[#14110F] p-5 text-[#F4ECDF]">
            <p className="text-xs font-bold uppercase tracking-wider text-[#C8A04A]">Fidelidade e clube</p>
            <div className="mt-4 flex gap-1.5">
              {Array.from({ length: 10 }).map((_, i) => (
                <span key={i} className={`flex h-6 w-6 items-center justify-center rounded-full border ${i < 7 ? 'border-[#C8A04A] bg-[#C8A04A] text-[#14110F]' : 'border-white/20'}`}>{i < 7 ? <Star className="h-3 w-3" /> : i === 9 ? <Gift className="h-3 w-3 text-[#C8A04A]" /> : null}</span>
              ))}
            </div>
            <div className="mt-3 rounded-lg bg-white/5 px-3 py-2 text-sm">Plano VIP · <b>3 de 4 cortes</b> usados</div>
            <p className="mt-4 text-sm text-[#F4ECDF]/65">Recompensa por visitas e assinaturas com uso no caixa.</p>
          </div>
        </div>
      </section>

      {/* ── Pix highlight ──────────────────────────────────── */}
      <section className="px-5 py-20">
        <div className={`${cardCls} mx-auto grid max-w-5xl items-center gap-8 overflow-hidden p-8 md:grid-cols-[auto_1fr]`}>
          <div className="mx-auto flex h-40 w-40 items-center justify-center rounded-2xl border-2 border-[#14110F] bg-white shadow-[5px_5px_0_#1F3A93]">
            <QrCode className="h-28 w-28" strokeWidth={1.1} />
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#1F3A93]">Pix no caixa</p>
            <h2 className="mt-2 font-serif text-3xl font-black leading-tight md:text-4xl">Cobrou, gerou o QR Code. Sem maquininha para o Pix.</h2>
            <p className="mt-3 text-[#14110F]/65">
              O caixa gera o QR Code e o Pix copia e cola com a chave da barbearia e o valor certo. O dinheiro cai direto
              na sua conta, sem intermediário e sem taxa nossa.
            </p>
          </div>
        </div>
      </section>

      {/* ── Pricing ────────────────────────────────────────── */}
      <section id="precos" className="scroll-mt-20 border-t-2 border-[#14110F] bg-[#E9DCC6] px-5 py-20">
        <SectionTitle kicker="Preços" title="Planos para todo tamanho de barbearia" sub="14 dias grátis com tudo liberado. Sem cartão de crédito." />
        <div className="mx-auto max-w-6xl"><Pricing /></div>
        <div className="mx-auto mt-10 flex max-w-4xl flex-wrap justify-center gap-x-8 gap-y-2 text-sm text-[#14110F]/65">
          <span>✓ Teste grátis por 14 dias</span><span>✓ Sem cartão de crédito</span><span>✓ Cancele quando quiser</span><span>🔒 Conexão segura</span>
        </div>
      </section>

      {/* ── FAQ ────────────────────────────────────────────── */}
      <section id="perguntas" className="scroll-mt-20 px-5 py-20">
        <SectionTitle kicker="Dúvidas" title="Perguntas frequentes" />
        <div className="mx-auto max-w-3xl space-y-3">
          {FAQ.map(([q, a]) => (
            <details key={q} className={`${cardCls} group p-5 [&_summary::-webkit-details-marker]:hidden`}>
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-bold">
                {q}
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 border-[#14110F] text-lg leading-none transition group-open:rotate-45">+</span>
              </summary>
              <p className="mt-3 text-[#14110F]/70">{a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* ── Final CTA ──────────────────────────────────────── */}
      <section className="relative overflow-hidden bg-[#14110F] px-5 py-20 text-center text-[#F4ECDF]">
        <div className="landing-pattern absolute inset-0" />
        <div className="relative mx-auto max-w-2xl">
          <PoleIcon className="mb-6 scale-150" />
          <h2 className="font-serif text-4xl font-black leading-tight md:text-5xl">Sua cadeira cheia,<br /><span className="text-[#C8A04A]">sua agenda no automático</span></h2>
          <p className="mt-5 text-[#F4ECDF]/70">Crie a conta, cadastre os serviços e mande o link para os clientes ainda hoje.</p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link href="/register" className={btnGold}>Começar grátis <ArrowRight className="h-4 w-4" /></Link>
            <Link href={`/book/${DEMO_SLUG}`} className={btnDark}>Ver demonstração</Link>
          </div>
        </div>
      </section>
      <PoleStripe height={8} />
      <footer className="bg-[#0D0B0A] px-5 py-8 text-center text-xs text-[#F4ECDF]/45">
        Duollab Barber · um produto Duollab · © {new Date().getFullYear()}
      </footer>

      <StickyCta />
    </div>
  )
}
