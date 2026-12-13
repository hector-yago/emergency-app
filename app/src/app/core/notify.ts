/** Mensajes para avisar a la familia. Sin servidor: la app prepara el texto y lo comparte con el menú de compartir del móvil. */

export interface NoticeTemplates {
  /** Al activar un modo (Alerta o Emergencia) de una emergencia. */
  activar: string;
  /** Al llegar a una fase. */
  fase: string;
  /** Al elegir el punto de encuentro al que se va. */
  punto: string;
}

export const DEFAULT_NOTICES: NoticeTemplates = {
  activar: 'Soy {nombre}, he activado el modo {modo} de la emergencia {emergencia}.',
  fase: 'Soy {nombre}: en la emergencia {emergencia} estoy en la fase «{fase}».',
  punto: 'Soy {nombre}. Por la emergencia {emergencia} voy al punto de encuentro: {punto}.',
};

export const PLACEHOLDERS: { key: string; hint: string }[] = [
  { key: '{nombre}', hint: 'tu nombre' },
  { key: '{modo}', hint: 'Alerta o Emergencia' },
  { key: '{emergencia}', hint: 'la emergencia' },
  { key: '{fase}', hint: 'la fase actual' },
  { key: '{punto}', hint: 'el punto de encuentro elegido' },
];

export interface NoticeCtx {
  nombre: string;
  modo: string;
  emergencia: string;
  fase: string;
  punto: string;
}

/** Sustituye los marcadores {nombre}, {modo}, {emergencia}, {fase} y {punto}. Los desconocidos se dejan tal cual. */
export function renderNotice(template: string, ctx: NoticeCtx): string {
  const out = template.replace(/\{(nombre|modo|emergencia|fase|punto)\}/g, (_m, k: keyof NoticeCtx) => ctx[k]);
  return out.replace(/[ \t]+/g, ' ').replace(/ ([.,;:])/g, '$1').trim();
}

const enc = encodeURIComponent;

/** Enlaces para cuando el móvil o el navegador no tiene el menú de compartir: el mensaje ya escrito, eligiendo el chat. */
export const smsLink = (text: string): string => {
  const ios = typeof navigator !== 'undefined' && /iPhone|iPad|iPod/i.test(navigator.userAgent);
  return `sms:${ios ? '&' : '?'}body=${enc(text)}`;
};
export const whatsappLink = (text: string): string => `https://wa.me/?text=${enc(text)}`;
export const telegramShareLink = (text: string): string => `https://t.me/share/url?url=${enc(text)}`;
