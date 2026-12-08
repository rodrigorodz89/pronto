'use client'

import { useEffect, useState } from 'react'
import { Check, ChevronRight, Clock, QrCode } from 'lucide-react'

const STEPS = [
  { n: '01', title: 'Escolhe o serviço', body: 'Corte, barba ou o combo da casa, com preço e duração à vista.' },
  { n: '02', title: 'Escolhe barbeiro e horário', body: 'Só aparecem os horários livres de verdade. Pode escolher o profissional ou deixar qualquer um.' },
  { n: '03', title: 'Recebe a confirmação no WhatsApp', body: 'A mensagem sai do número da barbearia. Os lembretes chegam 24 horas e 1 hora antes.' },
  { n: '04', title: 'Paga como preferir', body: 'Na barbearia: dinheiro, cartão ou Pix com QR Code gerado pelo caixa.' },
]

const SERVICES = [
  { name: 'Corte', min: 30, price: 'R$ 45' },
  { name: 'Barba', min: 20, price: 'R$ 35' },
  { name: 'Corte + Barba', min: 50, price: 'R$ 70' },
]

function Phone({ step }: { step: number }) {
  return (
    <div className="mx-auto w-[270px] rounded-[2.2rem] border-[3px] border-[#161514] bg-[#161514] p-2 shadow-[0_30px_60px_-28px_rgba(0,0,0,0.7)]">
      <div className="h-[500px] overflow-hidden rounded-[1.7rem] bg-[#F4F1EC] text-[#161514]">
        <div className="bg-[#262523] px-4 pb-4 pt-6 text-[#F4F1EC]">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-full border border-white font-display text-sm font-bold text-white">BZ</div>
            <div>
              <div className="text-sm font-bold">Barbearia do Zé</div>
              <div className="text-[11px] text-[#F4F1EC]/60">Aberto hoje · 09:00–20:00</div>
            </div>
          </div>
        </div>
        <div className="landing-pole h-1.5" />
        <div className="p-4">
          {step === 0 && (
            <>
              <p className="mb-3 text-xs font-bold uppercase tracking-wider text-[#161514]/50">Escolha o serviço</p>
              {SERVICES.map((s, i) => (
                <div key={s.name} className={`mb-2 flex items-center justify-between rounded-md border px-3 py-3 text-sm ${i === 2 ? 'border-[#56633A] bg-[#56633A]/10' : 'border-[#161514]/10'}`}>
                  <div>
                    <div className="font-semibold">{s.name}</div>
                    <div className="flex items-center gap-1 text-[11px] text-[#161514]/55"><Clock className="h-3 w-3" />{s.min} min</div>
                  </div>
                  <div className="flex items-center gap-1 font-bold">{s.price}<ChevronRight className="h-4 w-4 text-[#161514]/40" /></div>
                </div>
              ))}
            </>
          )}
          {step === 1 && (
            <>
              <p className="mb-2 text-xs font-bold uppercase tracking-wider text-[#161514]/50">Profissional</p>
              <div className="mb-4 flex gap-2">
                {['Rafael', 'Diego', 'Qualquer'].map((b, i) => (
                  <span key={b} className={`rounded-full border px-3 py-1 text-xs font-semibold ${i === 0 ? 'border-[#161514] bg-[#161514] text-[#F4F1EC]' : 'border-[#161514]/15'}`}>{b}</span>
                ))}
              </div>
              <p className="mb-2 text-xs font-bold uppercase tracking-wider text-[#161514]/50">Amanhã</p>
              <div className="grid grid-cols-3 gap-2">
                {['09:00', '09:30', '10:30', '11:00', '14:00', '15:30'].map((h, i) => (
                  <span key={h} className={`rounded-lg border py-2 text-center text-xs font-semibold ${i === 2 ? 'border-[#B4543A] bg-[#B4543A] text-white' : 'border-[#161514]/10'}`}>{h}</span>
                ))}
              </div>
            </>
          )}
          {step === 2 && (
            <div className="-m-4 h-[420px] bg-[#E9E1D3] p-4">
              <div className="mb-2 text-center text-[10px] text-[#161514]/50">WhatsApp · agora</div>
              <div className="max-w-[90%] rounded-md rounded-tl-none bg-white p-3 text-xs leading-relaxed shadow-sm">
                <b>Agendamento confirmado ✅</b><br />
                Corte + Barba com Rafael<br />
                Amanhã, às 10:30<br />
                Barbearia do Zé · Rua das Flores, 120
                <div className="mt-1 text-right text-[10px] text-[#161514]/40">10:02</div>
              </div>
              <div className="mt-3 max-w-[90%] rounded-md rounded-tl-none bg-white p-3 text-xs leading-relaxed shadow-sm">
                🔔 Lembrete: seu horário é daqui a 1 hora, às 10:30. Até já!
                <div className="mt-1 text-right text-[10px] text-[#161514]/40">09:30</div>
              </div>
            </div>
          )}
          {step === 3 && (
            <div className="text-center">
              <p className="mb-3 text-xs font-bold uppercase tracking-wider text-[#161514]/50">Pagamento por Pix</p>
              <div className="mx-auto flex h-36 w-36 items-center justify-center rounded-md border border-[#161514]/15 bg-white">
                <QrCode className="h-24 w-24" strokeWidth={1.2} />
              </div>
              <div className="mt-3 text-2xl font-bold">R$ 70,00</div>
              <div className="mt-1 text-xs text-[#161514]/55">Corte + Barba · Rafael</div>
              <div className="mx-auto mt-3 inline-flex items-center gap-1 rounded-full bg-[#56633A] px-3 py-1 text-xs font-semibold text-white">
                <Check className="h-3.5 w-3.5" /> Pix copia e cola
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export function HowItWorks() {
  const [step, setStep] = useState(0)
  const [auto, setAuto] = useState(true)
  useEffect(() => {
    if (!auto) return
    const id = setInterval(() => setStep((s) => (s + 1) % STEPS.length), 3500)
    return () => clearInterval(id)
  }, [auto])

  return (
    <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-2">
      <Phone step={step} />
      <div className="space-y-3">
        {STEPS.map((s, i) => (
          <button
            key={s.n}
            type="button"
            onClick={() => { setStep(i); setAuto(false) }}
            className={`flex w-full gap-4 rounded-lg border p-4 text-left transition ${
              step === i ? 'border-[#161514] bg-[#F4F1EC] shadow-[0_18px_40px_-22px_rgba(0,0,0,0.55)]' : 'border-transparent hover:border-[#161514]/15'
            }`}
          >
            <span className={`font-display text-3xl font-bold ${step === i ? 'text-[#9A4129]' : 'text-[#161514]/20'}`}>{s.n}</span>
            <span>
              <span className="block text-lg font-bold text-[#161514]">{s.title}</span>
              <span className="block text-sm text-[#161514]/65">{s.body}</span>
            </span>
          </button>
        ))}
        <p className="pl-1 text-xs text-[#161514]/50">Toque em um passo para ver no celular.</p>
      </div>
    </div>
  )
}
