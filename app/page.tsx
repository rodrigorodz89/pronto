import type { Metadata } from 'next'
import Link from 'next/link'
import { headers } from 'next/headers'
import { Roboto, Sora } from 'next/font/google'
import {
  ArrowRight, BarChart3, CalendarCheck, CalendarX2, CircleDollarSign, Clock, Crown, Gift,
  MessageCircle, MessagesSquare, NotebookPen, Package, QrCode, Scissors, Star, Users, Wallet, WifiOff,
} from 'lucide-react'
import { PoleIcon, PoleStripe } from '@/components/landing/barber-pole'
import { SignupCard } from '@/components/landing/signup-card'
import { HowItWorks } from '@/components/landing/how-it-works'
import { FeatureTabs } from '@/components/landing/feature-tabs'
import { Pricing } from '@/components/landing/pricing'
import { StickyCta } from '@/components/landing/sticky-cta'
import { DEMO_SLUG, btnGhost, btnRed, btnRedOnDark, cardCls, hl, hlLight } from '@/components/landing/theme'

// Presentation page (fork Duollab). Layout in the style of a modern barbershop
// SaaS landing; palette: industrial (matte black, burnt cement, terracotta, warm light, moss green); the barber pole keeps red, blue and white. Type: Clash Grotesk
// (titles), Sora (text), Roboto (numbers). Every text describes something this
// system does; no made-up numbers, ratings or testimonials.

const sora = Sora({ subsets: ['latin'], weight: ['300', '400', '500', '600', '700'], variable: '--font-sora' })
const roboto = Roboto({ subsets: ['latin'], weight: ['400', '500', '700'], variable: '--font-roboto' })
const CLASH = 'https://api.fontshare.com/v2/css?f[]=clash-grotesk@500,600,700&display=swap'

export const metadata: Metadata = {
  title: 'Duollab Barber — Sistema para barbearia com agenda online e WhatsApp',
  description:
    'Agenda online 24h, confirmação e lembretes pelo WhatsApp da barbearia, caixa com Pix, comissão por barbeiro, clube de assinatura, fidelidade, estoque e relatórios.',
}

const PAINS = [
  ['Bloqueei o horário e o cliente simplesmente não apareceu.', 'Cada falta é uma cadeira vazia que não volta.'],
  ['Paro o corte o dia inteiro para responder se tem horário.', 'Mensagem sem resposta é cliente que vai para o concorrente.'],
  ['A agenda está no caderno, no WhatsApp e na cabeça.', 'Uma hora dois clientes caem no mesmo horário.'],
  ['No fim do mês não sei quanto entrou nem quanto pagar de comissão.', 'Sem números, toda decisão é no chute.'],
]

const TURN = [
  ['O cliente marca sozinho', 'Pelo link da barbearia, 24 horas por dia, sem ninguém parar o corte para responder.'],
  ['Uma agenda só', 'Sai o caderno: todos os agendamentos num calendário, com o barbeiro de cada horário.'],
  ['Menos faltas', 'Confirmação na hora e lembretes 24 horas e 1 hora antes, saindo do WhatsApp da própria barbearia.'],
  ['Comissão sem calculadora', 'O percentual de cada barbeiro é aplicado sozinho a cada venda fechada no caixa.'],
  ['Dinheiro às claras', 'Receita do período separada por Pix, cartão e dinheiro, com o ticket médio.'],
  ['Cliente que volta', 'Clube de assinatura, cartela de fidelidade e convite de retorno para quem sumiu há 30 dias.'],
]

const ECOSYSTEM = [
  { icon: CalendarCheck, title: 'Agendamento online 24h', body: 'Página da barbearia, com a sua logo e as suas cores, onde o cliente marca sozinho.' },
  { icon: MessageCircle, title: 'WhatsApp da barbearia', body: 'Confirmação, lembretes e agradecimento saindo do seu próprio número, conectado por QR Code.' },
  { icon: Users, title: 'Clientes', body: 'Ficha com histórico de visitas, total gasto, aniversário e etiquetas. Importação por planilha.' },
  { icon: Wallet, title: 'Caixa, Pix e comissões', body: 'Venda em poucos toques, QR Code do Pix com a sua chave e comissão por barbeiro.' },
  { icon: Crown, title: 'Clube e fidelidade', body: 'Planos mensais com uso no caixa e cartela de selos com prêmio: receita todo mês.' },
  { icon: BarChart3, title: 'Relatórios e estoque', body: 'Receita por dia, serviço e forma de pagamento; produtos com aviso de estoque baixo.' },
]

const SCENES = [
  { icon: Clock, tag: 'Agenda 24h', title: 'Horário marcado enquanto você dorme', body: 'São 23h e um cliente marca um corte para amanhã às 9h pelo link. Você acorda com o horário preenchido.' },
  { icon: MessageCircle, tag: 'WhatsApp', title: 'Menos faltas, sem ligar para ninguém', body: 'O lembrete chega no WhatsApp do cliente 24 horas e 1 hora antes, saindo do número da barbearia.' },
  { icon: Crown, tag: 'Clube', title: 'Receita que entra todo mês', body: 'Um plano de 4 cortes por R$ 120: com 30 assinantes são R$ 3.600 no mês. No vencimento, a cobrança vai pelo WhatsApp com o Pix copia e cola.' },
  { icon: CircleDollarSign, tag: 'Comissões', title: 'Acerto sem planilha e sem discussão', body: 'Rafael tem 50%, Diego 40%. O sistema calcula a cada venda e o relatório mostra quanto pagar a cada um.' },
  { icon: Gift, tag: 'Fidelidade', title: 'O décimo corte é por conta da casa', body: 'Cada venda paga vale um selo. Quando a cartela fecha, o caixa avisa e aplica o prêmio que você definiu.' },
  { icon: WifiOff, tag: 'Caixa', title: 'A internet caiu? O caixa continua', body: 'As vendas ficam guardadas no aparelho e são enviadas sozinhas quando a conexão volta.' },
]

const FAQ = [
  ['Preciso de cartão de crédito para criar a conta?', 'Não. Você cria a conta com e-mail e senha e já entra no painel.'],
  ['Quanto tempo leva para configurar?', 'Poucos minutos: nome da barbearia, horários de funcionamento, serviços e barbeiros. A página de agendamento já fica no ar para você divulgar no Instagram e no WhatsApp.'],
  ['Como funciona o WhatsApp?', 'Você conecta o número da própria barbearia lendo um QR Code (ou com um código) nas Configurações. A partir daí, confirmação, lembretes, agradecimento, convite de retorno e parabéns saem desse número.'],
  ['O cliente precisa baixar aplicativo ou criar conta?', 'Não. Ele abre o link no celular, escolhe serviço, barbeiro e horário e informa nome e telefone.'],
  ['Consigo receber por Pix?', 'Sim. Você cadastra a chave Pix da barbearia e o caixa gera o QR Code e o Pix copia e cola com o valor da venda. O dinheiro cai direto na sua conta; a confirmação do recebimento é feita por você, no app do banco.'],
  ['Como funciona a comissão?', 'Você define o percentual de cada barbeiro. A cada venda fechada no caixa a comissão é calculada e guardada, e o relatório soma tudo por período. No uso da assinatura, a base é o preço do serviço.'],
  ['Como funciona o clube de assinatura?', 'Você cria os planos (mensalidade, usos por mês e serviços incluídos) e cadastra os assinantes. No caixa, o uso é descontado do plano. No vencimento, a mensalidade é cobrada pelo WhatsApp com Pix, e você marca quando receber.'],
  ['E se a internet cair no meio do atendimento?', 'O caixa continua registrando as vendas e sincroniza sozinho quando a conexão volta.'],
]

function SectionTitle({ kicker, title, sub, dark = false }: { kicker?: string; title: React.ReactNode; sub?: string; dark?: boolean }) {
  return (
    <div className="mx-auto mb-12 max-w-3xl text-center">
      {kicker && <p className={`mb-3 text-xs font-bold uppercase tracking-[0.2em] ${dark ? 'text-[#E9B872]' : 'text-[#9A4129]'}`}>{kicker}</p>}
      <h2 className={`font-display text-3xl font-bold leading-tight md:text-5xl ${dark ? 'text-white' : 'text-[#161514]'}`}>{title}</h2>
      {sub && <p className={`mx-auto mt-4 max-w-2xl ${dark ? 'text-white/70' : 'text-[#161514]/65'}`}>{sub}</p>}
    </div>
  )
}

const darkCard = 'rounded-lg border border-[#F4F1EC]/10 bg-[#161514] p-5 text-[#F4F1EC]'

export default async function LandingPage() {
  const h = await headers()
  const host = h.get('x-forwarded-host') ?? h.get('host') ?? 'barbearia-demo.duollab.com'

  return (
    <div className={`landing ${sora.variable} ${roboto.variable} landing-cement min-h-screen bg-[#E3E0DA] text-[#161514]`}>
      <link rel="preconnect" href="https://api.fontshare.com" />
      <link rel="stylesheet" href={CLASH} precedence="default" />

      {/* ── Nav ─────────────────────────────────────────────── */}
      <header className="sticky top-0 z-50 border-b border-[#F4F1EC]/10 bg-[#161514]/95 text-[#F4F1EC] backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-md bg-[#B4543A]">
              <Scissors className="h-4 w-4 text-white" />
            </span>
            <span className="whitespace-nowrap font-display text-lg font-bold sm:text-xl">Duollab <span className="text-[#E9B872]">Barber</span></span>
          </Link>
          <nav className="hidden items-center gap-7 text-sm font-semibold text-[#F4F1EC]/70 md:flex">
            <a href="#funcionalidades" className="hover:text-[#F4F1EC]">Funcionalidades</a>
            <a href="#como-funciona" className="hover:text-[#F4F1EC]">Como funciona</a>
            <a href="#precos" className="hover:text-[#F4F1EC]">Preços</a>
            <a href="#perguntas" className="hover:text-[#F4F1EC]">Dúvidas</a>
          </nav>
          <div className="flex items-center gap-3">
            <Link href="/login" className="hidden text-sm font-semibold sm:inline">Entrar</Link>
            <Link href="/register" className={`${btnRed} whitespace-nowrap px-3 py-2 sm:px-4`}><span className="sm:hidden">Criar conta</span><span className="hidden sm:inline">Criar conta grátis</span></Link>
          </div>
        </div>
      </header>

      {/* ── Hero ────────────────────────────────────────────── */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#161514] via-[#1C1B19] to-[#262523] text-[#F4F1EC]">
        <div className="landing-pattern absolute inset-0" />
        <div className="landing-glow absolute inset-0" />
        <div className="relative mx-auto grid max-w-6xl grid-cols-1 items-center gap-12 px-5 py-16 lg:grid-cols-[1.15fr_1fr] lg:py-24">
          <div className="min-w-0">
            <span className="inline-flex items-center gap-2 rounded-full border border-[#F4F1EC]/15 bg-[#F4F1EC]/5 px-3 py-1.5 text-xs font-semibold text-[#F4F1EC]/85">
              <PoleIcon className="scale-75" /> Feito para barbearias
            </span>
            <h1 className="mt-6 font-display text-[2.6rem] font-bold leading-[1.12] md:text-6xl">
              Seu cliente agenda sozinho. O WhatsApp <span className={hl}>confirma e lembra.</span>
            </h1>
            <p className="mt-6 max-w-xl text-lg font-light text-white/85">
              Página de agendamento 24 horas, confirmação e lembretes pelo número da própria barbearia, caixa com Pix,
              comissão por barbeiro, clube de assinatura e fidelidade em um só sistema.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/register" className={btnRedOnDark}>Criar conta grátis <ArrowRight className="h-4 w-4" /></Link>
              <a href="#como-funciona" className={btnGhost}>Ver como funciona</a>
            </div>
            <ul className="mt-8 grid grid-cols-1 gap-2 text-sm text-white/90 sm:grid-cols-2">
              {['Agendamento online 24h pelo link', 'Confirmação e lembretes no WhatsApp', 'Caixa com Pix, cartão e dinheiro', 'Comissão, clube, fidelidade e relatórios'].map((i) => (
                <li key={i} className="flex items-center gap-2"><span className="flex h-4 w-4 items-center justify-center rounded-full bg-[#6B7A45] text-[10px] font-bold text-[#F4F1EC]">✓</span>{i}</li>
              ))}
            </ul>
            <p className="mt-6 text-xs text-white/60">Conta criada em 2 minutos · Sem cartão de crédito</p>
          </div>
          <SignupCard host={host} />
        </div>
        <PoleStripe height={12} />
      </section>

      {/* ── Pains ───────────────────────────────────────────── */}
      <section className="px-5 py-20">
        <SectionTitle kicker="Se você tem barbearia, já passou por isso" title="A bagunça da agenda custa dinheiro todo dia" />
        <div className="mx-auto grid max-w-6xl grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {PAINS.map(([q, a], i) => (
            <div key={q} className={`${cardCls} p-5`}>
              {[CalendarX2, MessagesSquare, NotebookPen, CircleDollarSign].map((I, j) => j === i && <I key={j} className="mb-4 h-7 w-7 text-[#9A4129]" />)}
              <p className="font-semibold leading-snug">“{q}”</p>
              <p className="mt-3 text-sm text-[#161514]/60">{a}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── The turn ───────────────────────────────────────── */}
      <section className="border-y border-[#161514]/15 bg-[#D3CFC8] px-5 py-20">
        <div className="mx-auto grid max-w-6xl grid-cols-1 gap-12 lg:grid-cols-2">
          <div className="lg:sticky lg:top-28 lg:self-start">
            <p className="mb-3 text-xs font-bold uppercase tracking-[0.2em] text-[#9A4129]">A virada</p>
            <h2 className="font-display text-4xl font-bold leading-tight md:text-5xl">
              Do caos no WhatsApp à <span className={hlLight}>agenda no automático</span>
            </h2>
            <p className="mt-5 max-w-md text-[#161514]/65">Menos correria, mais controle. Veja o que muda na rotina da barbearia, ponto por ponto.</p>
            <Link href="/register" className={`${btnRed} mt-7`}>Criar conta grátis <ArrowRight className="h-4 w-4" /></Link>
            <div className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-xs text-[#161514]/60">
              <span>✓ Conta criada na hora</span><span>✓ Sem cartão de crédito</span><span>✓ Seus dados são seus</span>
            </div>
          </div>
          <ol className="space-y-6">
            {TURN.map(([t, b], i) => (
              <li key={t} className="flex gap-4">
                <span className={`font-num flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#161514]/15 font-bold text-[#F4F1EC] ${i % 2 ? 'bg-[#56633A]' : 'bg-[#B4543A]'}`}>{i + 1}</span>
                <span>
                  <span className="block text-lg font-bold">{t}</span>
                  <span className="block text-[#161514]/65">{b}</span>
                </span>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ── How it works ───────────────────────────────────── */}
      <section id="como-funciona" className="scroll-mt-20 px-5 py-20">
        <SectionTitle kicker="Como funciona" title="Marcar horário nunca foi tão fácil" sub="Do serviço ao pagamento, é isto que o seu cliente vê no celular." />
        <div className="mx-auto max-w-5xl">
          <HowItWorks />
          <div className={`${cardCls} mx-auto mt-12 flex max-w-xl flex-col items-center gap-3 p-5 text-center sm:flex-row sm:justify-between sm:text-left`}>
            <div>
              <div className="font-bold">Quer ver funcionando de verdade?</div>
              <div className="text-sm text-[#161514]/60">Abra a nossa barbearia de demonstração e faça um agendamento.</div>
            </div>
            <Link href={`/book/${DEMO_SLUG}`} className={`${btnRed} whitespace-nowrap`}>Abrir demonstração ↗</Link>
          </div>
        </div>
      </section>

      {/* ── Ecosystem ──────────────────────────────────────── */}
      <section id="funcionalidades" className="scroll-mt-20 border-t border-[#161514]/15 bg-[#D3CFC8] px-5 py-20">
        <SectionTitle kicker="Tudo conectado" title="A barbearia inteira num só sistema" sub="Agenda, WhatsApp, caixa, clientes e estoque conversando entre si. Mais controle, menos retrabalho." />
        <div className="mx-auto grid max-w-6xl grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {ECOSYSTEM.map(({ icon: I, title, body }, i) => (
            <div key={title} className={`${cardCls} p-6`}>
              <div className="flex items-center justify-between">
                <span className={`flex h-11 w-11 items-center justify-center rounded-md border border-[#161514]/15 ${i % 2 ? 'bg-[#B4543A]' : 'bg-[#56633A]'}`}><I className="h-5 w-5 text-white" /></span>
                <span className="font-num text-3xl font-bold text-[#161514]/10">0{i + 1}</span>
              </div>
              <h3 className="mt-4 text-lg font-bold">{title}</h3>
              <p className="mt-1 text-sm text-[#161514]/65">{body}</p>
            </div>
          ))}
        </div>
        <div className="mt-10 text-center">
          <Link href="/register" className={btnRed}>Conectar minha barbearia <ArrowRight className="h-4 w-4" /></Link>
        </div>
      </section>

      {/* ── Tabs (dark) ────────────────────────────────────── */}
      <section className="relative bg-[#161514] px-5 py-20">
        <div className="landing-pattern absolute inset-0 opacity-60" />
        <div className="landing-glow absolute inset-0 opacity-70" />
        <div className="relative mx-auto max-w-6xl"><FeatureTabs /></div>
      </section>
      <PoleStripe height={10} />

      {/* ── Scenes ─────────────────────────────────────────── */}
      <section className="px-5 py-20">
        <SectionTitle kicker="Resultado na prática" title="Cada recurso existe por um motivo" sub="Encher a agenda, reduzir as faltas e colocar o caixa sob controle." />
        <div className="mx-auto grid max-w-6xl grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {SCENES.map(({ icon: I, tag, title, body }, i) => (
            <div key={title} className={`${cardCls} p-6`}>
              <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-white ${i % 2 ? 'bg-[#B4543A]' : 'bg-[#56633A]'}`}><I className="h-3.5 w-3.5" />{tag}</span>
              <h3 className="mt-4 font-display text-xl font-bold leading-snug">{title}</h3>
              <p className="mt-2 text-sm text-[#161514]/65">{body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── Inside the app ─────────────────────────────────── */}
      <section className="bg-[#262523] px-5 py-20">
        <SectionTitle dark kicker="Por dentro do sistema" title="Do agendamento ao caixa, tudo num lugar só" />
        <div className="mx-auto grid max-w-6xl grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
          <div className={darkCard}>
            <p className="text-xs font-bold uppercase tracking-wider text-[#E9B872]">Relatórios</p>
            <div className="mt-4 grid grid-cols-2 gap-3">
              {[['R$ 1.240', 'Receita'], ['18', 'Vendas'], ['R$ 68,90', 'Ticket médio'], ['R$ 496', 'Comissões']].map(([v, l]) => (
                <div key={l} className="rounded-md bg-white/10 p-3"><div className="font-num text-lg font-bold">{v}</div><div className="text-[11px] text-white/60">{l}</div></div>
              ))}
            </div>
            <p className="mt-4 text-sm text-white/70">Receita, vendas, ticket médio e comissões do período que você escolher.</p>
          </div>
          <div className={darkCard}>
            <p className="text-xs font-bold uppercase tracking-wider text-[#E9B872]">Agenda</p>
            <div className="mt-4 space-y-1.5 text-[12px]">
              {[['09:00', 'Corte', 'Rafael'], ['09:30', 'Barba', 'Diego'], ['10:30', 'Corte + Barba', 'Rafael'], ['11:00', 'Sobrancelha', 'Caio']].map(([hh, s, b]) => (
                <div key={hh} className="flex items-center gap-2 rounded-lg bg-white/10 px-2.5 py-2">
                  <span className="font-num font-bold">{hh}</span><span className="flex-1 truncate">{s}</span><span className="text-white/60">{b}</span>
                </div>
              ))}
            </div>
            <p className="mt-4 text-sm text-white/70">Cada horário com o serviço e o barbeiro, sem dois clientes no mesmo lugar.</p>
          </div>
          <div className={darkCard}>
            <p className="text-xs font-bold uppercase tracking-wider text-[#E9B872]">Comissões</p>
            <div className="mt-4 space-y-2 text-sm">
              {[['Rafael', '50%', 'R$ 412'], ['Diego', '40%', 'R$ 296'], ['Caio', '40%', 'R$ 188']].map(([n, p, v]) => (
                <div key={n} className="flex items-center justify-between rounded-lg bg-white/10 px-3 py-2"><span>{n} <span className="text-white/50">· {p}</span></span><b className="font-num">{v}</b></div>
              ))}
            </div>
            <p className="mt-4 text-sm text-white/70">Quanto cada barbeiro produziu e quanto recebe, pronto no fim do mês.</p>
          </div>
          <div className={darkCard}>
            <p className="text-xs font-bold uppercase tracking-wider text-[#E9B872]">Fidelidade e clube</p>
            <div className="mt-4 flex flex-wrap gap-1.5">
              {Array.from({ length: 10 }).map((_, i) => (
                <span key={i} className={`flex h-6 w-6 items-center justify-center rounded-full border ${i < 7 ? 'border-[#E9B872] bg-[#E9B872] text-[#161514]' : 'border-[#F4F1EC]/25'}`}>{i < 7 ? <Star className="h-3 w-3" /> : i === 9 ? <Gift className="h-3 w-3 text-white" /> : null}</span>
              ))}
            </div>
            <div className="mt-3 rounded-lg bg-white/10 px-3 py-2 text-sm">Clube Corte · <b>3 de 4 usos</b> no mês</div>
            <p className="mt-4 text-sm text-white/70">Cartela de selos e assinatura, tudo aparecendo no caixa na hora da venda.</p>
          </div>
        </div>
      </section>

      {/* ── Pix highlight ──────────────────────────────────── */}
      <section className="px-5 py-20">
        <div className={`${cardCls} mx-auto grid max-w-5xl items-center gap-8 overflow-hidden p-8 md:grid-cols-[auto_1fr]`}>
          <div className="mx-auto flex h-40 w-40 items-center justify-center rounded-lg border border-[#161514]/10 bg-[#F4F1EC]">
            <QrCode className="h-28 w-28" strokeWidth={1.1} />
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#56633A]">Pix no caixa</p>
            <h2 className="mt-2 font-display text-3xl font-bold leading-tight md:text-4xl">Cobrou, gerou o QR Code. Sem maquininha para o Pix.</h2>
            <p className="mt-3 text-[#161514]/65">
              O caixa gera o QR Code e o Pix copia e cola com a chave da barbearia e o valor certo. O dinheiro cai direto
              na sua conta, sem intermediário e sem taxa nossa. A mesma chave cobra a mensalidade do clube pelo WhatsApp.
            </p>
            <div className="mt-4 flex flex-wrap gap-2 text-xs font-semibold">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#D3CFC8] px-3 py-1"><Wallet className="h-3.5 w-3.5 text-[#56633A]" />Dinheiro, cartão e Pix</span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#D3CFC8] px-3 py-1"><Package className="h-3.5 w-3.5 text-[#56633A]" />Serviços e produtos na mesma venda</span>
            </div>
          </div>
        </div>
      </section>

      {/* ── Pricing ────────────────────────────────────────── */}
      <section id="precos" className="scroll-mt-20 border-t border-[#161514]/15 bg-[#D3CFC8] px-5 py-20">
        <SectionTitle kicker="Preços" title="Planos para todo tamanho de barbearia" sub="Crie a conta sem cartão de crédito e escolha o plano depois." />
        <div className="mx-auto max-w-6xl"><Pricing /></div>
        <div className="mx-auto mt-10 flex max-w-4xl flex-wrap justify-center gap-x-8 gap-y-2 text-sm text-[#161514]/65">
          <span>✓ Conta criada na hora</span><span>✓ Sem cartão de crédito</span><span>🔒 Conexão segura</span>
        </div>
        <p className="mt-3 text-center text-xs text-[#161514]/45">Valores de demonstração.</p>
      </section>

      {/* ── FAQ ────────────────────────────────────────────── */}
      <section id="perguntas" className="scroll-mt-20 px-5 py-20">
        <SectionTitle kicker="Dúvidas" title="Perguntas frequentes" />
        <div className="mx-auto max-w-3xl space-y-3">
          {FAQ.map(([q, a]) => (
            <details key={q} className={`${cardCls} group p-5 [&_summary::-webkit-details-marker]:hidden`}>
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-bold">
                {q}
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#161514]/15 text-lg leading-none transition group-open:rotate-45 group-open:bg-[#B4543A] group-open:text-white">+</span>
              </summary>
              <p className="mt-3 text-[#161514]/70">{a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* ── Final CTA ──────────────────────────────────────── */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#161514] to-[#262523] px-5 py-20 text-center text-[#F4F1EC]">
        <div className="landing-pattern absolute inset-0" />
        <div className="landing-glow absolute inset-0" />
        <div className="relative mx-auto max-w-2xl">
          <PoleIcon className="mb-6 scale-150" />
          <h2 className="font-display text-4xl font-bold leading-tight md:text-5xl">Sua cadeira cheia, <span className={hl}>sua agenda no automático</span></h2>
          <p className="mt-5 text-white/75">Crie a conta, cadastre os serviços e mande o link para os clientes ainda hoje.</p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link href="/register" className={btnRedOnDark}>Criar conta grátis <ArrowRight className="h-4 w-4" /></Link>
            <Link href={`/book/${DEMO_SLUG}`} className={btnGhost}>Ver demonstração</Link>
          </div>
        </div>
      </section>
      <PoleStripe height={8} />
      <footer className="bg-[#0D0C0B] px-5 py-8 text-center text-xs text-white/50">
        Duollab Barber · um produto Duollab · © {new Date().getFullYear()}
      </footer>

      <StickyCta />
    </div>
  )
}
