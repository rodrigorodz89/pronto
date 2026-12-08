export const MODULES = {
  bookings: {
    label: 'Agenda',
    description: 'Agendamentos, horários e profissionais',
  },
  crm: {
    label: 'Clientes',
    description: 'Fichas, histórico de visitas, etiquetas e observações',
  },
  pos: {
    label: 'Caixa',
    description: 'Vendas, pagamentos e recibos',
  },
  inventory: {
    label: 'Estoque',
    description: 'Produtos, quantidades e alertas de estoque baixo',
  },
  notifications: {
    label: 'Notificações',
    description: 'Lembretes por WhatsApp e e-mail',
  },
} as const

export type ModuleKey = keyof typeof MODULES

export function isModuleEnabled(enabledModules: string[], module: ModuleKey): boolean {
  return enabledModules.includes(module)
}
