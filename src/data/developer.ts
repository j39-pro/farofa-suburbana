import type { DeveloperRuntimeConfig } from '../types/order';

export const DEVELOPER_NAME = 'Julio Cesar Araujo Miceli';
export const DEVELOPER_BRAND = 'J9 tek';
export const DEVELOPER_BRAND_TAGLINE = 'Design & Soluções';
export const DEVELOPER_BRAND_FULL = 'J9 tek — Design & Soluções';
export const DEVELOPER_BRAND_MARK = 'J9 TEK®';
export const DEVELOPER_CNPJ = '62.771.846/0001-82';
export const DEVELOPER_WHATSAPP_DISPLAY = '(21) 97947-9148';
export const DEVELOPER_WHATSAPP_DIGITS = '5521979479148';

export function buildDeveloperWhatsappUrl(sourceAppName?: string): string {
  const refApp = (sourceAppName || 'Farofa Suburbana').trim();
  const message = `Olá, J9 tek — Design & Soluções! Vi o aplicativo da ${refApp} e gostei muito do trabalho. Tenho uma ideia de projeto/app e gostaria de conversar sobre como podemos desenvolver juntos!`;
  return `https://wa.me/${DEVELOPER_WHATSAPP_DIGITS}?text=${encodeURIComponent(message)}`;
}

export const AUTHORIZED_DEVELOPER_EMAILS = [
  'jc18.pro@gmail.com',
  'j39.pro@gmail.com',
  'j9.pro@yahoo.com',
] as const;

export function isAuthorizedDeveloperEmail(email?: string | null): boolean {
  if (!email) return false;
  const normalized = email.trim().toLowerCase();
  return (AUTHORIZED_DEVELOPER_EMAILS as readonly string[]).includes(normalized);
}

export const DEFAULT_DEVELOPER_RUNTIME_CONFIG: DeveloperRuntimeConfig = {
  maintenanceMode: false,
  maintenanceTitle: 'Atualização rápida no cardápio',
  maintenanceMessage:
    'Estamos fazendo uma melhoria técnica rápida para atender você ainda melhor. Voltamos em instantes!',
  subscriptionSuspended: false,
  subscriptionNotice:
    'Licença operacional temporariamente aguardando regularização comercial junto à J9 tek — Design & Soluções. A vitrine pública continua funcionando normalmente.',
  enableVoiceAssistant: true,
  enablePixReceiptValidation: true,
  enableBirthdayBenefit: true,
  enableConfetti: true,
  enableOrderSoundFx: true,
  blockScreenCapture: false,
  appVersion: '8.4.0-j9',
  updatedByEmail: 'j39.pro@gmail.com',
};
