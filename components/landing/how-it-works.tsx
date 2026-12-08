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
    <div className="mx-auto w-[270px] rounded-[2.2rem] border-[3px] border-[#0B1B3F] bg-[#0B1B3F] p-2 shadow-[8px_8px_0_#D0142C]">
      <div className="h-[500px] overflow-hidden rounded-[1.7rem] bg-[#FFFFFF] text-[#0B1B3F]">
        <div className="bg-[#123A9C] px-4 pb-4 pt-6 text-[#FFFFFF]">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-white font-display text-sm font-bold text-white">BZ</div>
            <div>
              <div className="text-sm font-bold">Barbearia do Zé</div>
              <div className="text-[11px] text-[#FFFFFF]/60">Aberto hoje · 09:00–20:00</div>
            </div>
          </div>
        </div>
        <div className="landing-pole h-1.5" />
        <div className="p-4">
          {step === 0 && (
            <>
              <p className="mb-3 text-xs font-bold uppercase tracking-wider text-[#0B1B3F]/50">Escolha o serviço</p>
              {SERVICES.map((s, i) => (
                <div key={s.name} className={`mb-2 flex items-center justify-between rounded-xl border-2 px-3 py-3 text-sm ${i === 2 ? 'border-[#123A9C] bg-[#123A9C]/10' : 'border-[#0B1B3F]/10'}`}>
                  <div>
                    <div className="font-semibold">{s.name}</div>
                    <div className="flex items-center gap-1 text-[11px] text-[#0B1B3F]/55"><Clock className="h-3 w-3" />{s.min} min</div>
                  </div>
                  <div className="flex items-center gap-1 font-bold">{s.price}<ChevronRight className="h-4 w-4 text-[#0B1B3F]/40" /></div>
                </div>
              ))}
            </>
          )}
          {step === 1 && (
            <>
              <p className="mb-2 text-xs font-bold uppercase tracking-wider text-[#0B1B3F]/50">Profissional</p>
              <div className="mb-4 flex gap-2">
                {['Rafael', 'Diego', 'Qualquer'].map((b, i) => (
                  <span key={b} className={`rounded-full border-2 px-3 py-1 text-xs font-semibold ${i === 0 ? 'border-[#0B1B3F] bg-[#0B1B3F] text-[#FFFFFF]' : 'border-[#0B1B3F]/15'}`}>{b}</span>
                ))}
              </div>
              <p className="mb-2 text-xs font-bold uppercase tracking-wider text-[#0B1B3F]/50">Amanhã</p>
              <div className="grid grid-cols-3 gap-2">
                {['09:00', '09:30', '10:30', '11:00', '14:00', '15:30'].map((h, i) => (
                  <span key={h} className={`rounded-lg border-2 py-2 text-center text-xs font-semibold ${i === 2 ? 'border-[#D0142C] bg-[#D0142C] text-white' : 'border-[#0B1B3F]/10'}`}>{h}</span>
                ))}
              </div>
            </>
          )}
          {step === 2 && (
            <div className="-m-4 h-[420px] bg-[#E9E1D3] p-4">
              <div className="mb-2 text-center text-[10px] text-[#0B1B3F]/50">WhatsApp · agora</div>
              <div className="max-w-[90%] rounded-xl rounded-tl-none bg-white p-3 text-xs leading-relaxed shadow-sm">
                <b>Agendamento confirmado ✅</b><br />
                Corte + Barba com Rafael<br />
                Amanhã, às 10:30<br />
                Barbearia do Zé · Rua das Flores, 120
                <div className="mt-1 text-right text-[10px] text-[#0B1B3F]/40">10:02</div>
              </div>
              <div className="mt-3 max-w-[90%] rounded-xl rounded-tl-none bg-white p-3 text-xs leading-relaxed shadow-sm">
                🔔 Lembrete: seu horário é daqui a 1 hora, às 10:30. Até já!
                <div className="mt-1 text-right text-[10px] text-[#0B1B3F]/40">09:30</div>
              </div>
            </div>
          )}
          {step === 3 && (
            <div className="text-center">
              <p className="mb-3 text-xs font-bold uppercase tracking-wider text-[#0B1B3F]/50">Pagamento por Pix</p>
              <div className="mx-auto flex h-36 w-36 items-center justify-center rounded-xl border-2 border-[#0B1B3F] bg-white">
                <QrCode className="h-24 w-24" strokeWidth={1.2} />
              </div>
              <div className="mt-3 text-2xl font-bold">R$ 70,00</div>
              <div className="mt-1 text-xs text-[#0B1B3F]/55">Corte + Barba · Rafael</div>
              <div className="mx-auto mt-3 inline-flex items-center gap-1 rounded-full bg-[#123A9C] px-3 py-1 text-xs font-semibold text-white">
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
    <div className="grid items-center gap-12 lg:grid-cols-2">
      <Phone step={step} />
      <div className="space-y-3">
        {STEPS.map((s, i) => (
          <button
            key={s.n}
            type="button"
            onClick={() => { setStep(i); setAuto(false) }}
            className={`flex w-full gap-4 rounded-2xl border-2 p-4 text-left transition ${
              step === i ? 'border-[#0B1B3F] bg-[#FFFFFF] shadow-[5px_5px_0_#0B1B3F]' : 'border-transparent hover:border-[#0B1B3F]/15'
            }`}
          >
            <span className={`font-display text-3xl font-bold ${step === i ? 'text-[#D0142C]' : 'text-[#0B1B3F]/20'}`}>{s.n}</span>
            <span>
              <span className="block text-lg font-bold text-[#0B1B3F]">{s.title}</span>
              <span className="block text-sm text-[#0B1B3F]/65">{s.body}</span>
            </span>
          </button>
        ))}
        <p className="pl-1 text-xs text-[#0B1B3F]/50">Toque em um passo para ver no celular.</p>
      </div>
    </div>
  )
}
