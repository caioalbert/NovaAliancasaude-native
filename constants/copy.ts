export const appName = 'Nova Aliança Saúde';
export const appServicesDescription = 'Descontos em telemedicina e farmácias, condições especiais em clínicas de exames e assistência funerária em parceria com o Grupo Zelo. Consulte os benefícios disponíveis no seu plano.';
export const appTagline = 'Sua saúde completa e segura';
export const funeralPartner = 'Grupo Zelo';

/** Número de emergência funerária 24h */
export const FUNERAL_PHONE = '0800 002 4603';
/** Central de emergência Nova Aliança */
export const EMERGENCY_PHONE = '+55 85 8678-8183';
/** Suporte ao cliente (WhatsApp) */
export const SUPPORT_PHONE = '(85) 99145-2514';
export const SUPPORT_WHATSAPP = 'https://wa.me/5585991452514';

export const modules = {
  saude: {
    title: 'Saúde',
    subtitle: 'Plano, benefícios e rede credenciada',
  },
  telemedicina: {
    title: 'Telemedicina',
    subtitle: 'Consultas online — Rapidoc',
  },
  funeraria: {
    title: 'Assistência funerária',
    subtitle: `Cobertura ${funeralPartner}`,
  },
  pagamentos: {
    title: 'Financeiro',
    subtitle: 'Mensalidades e faturas',
  },
  dependentes: {
    title: 'Dependentes',
    subtitle: 'Gerencie os membros do seu plano',
  },
} as const;
