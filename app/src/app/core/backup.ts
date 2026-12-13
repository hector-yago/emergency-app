import { AppState } from './models';

/** Días sin copia completa a partir de los cuales se avisa (regla de privacidad). */
export const BACKUP_MAX_DAYS = 14;

/** ¿Hay datos personales que solo existen en este dispositivo? */
export function hasPersonalData(s: AppState): boolean {
  return !!s.me.trim() || s.points.length > 0 || Object.values(s.card).some((v) => v.trim() !== '');
}

/**
 * Días desde la última copia completa si toca avisar; null si no hace falta.
 * `Infinity` = hay datos personales y nunca se ha exportado una copia completa.
 */
export function backupOverdueDays(s: AppState, now: number = Date.now()): number | null {
  if (!hasPersonalData(s)) return null;
  if (s.lastExport === null) return Infinity;
  const days = Math.floor((now - s.lastExport) / 86_400_000);
  return days > BACKUP_MAX_DAYS ? days : null;
}

export function backupMessage(days: number): string {
  return days === Infinity
    ? 'Aún no has hecho ninguna copia completa de tus datos personales. Si el navegador borra los datos, se perderán.'
    : `Hace ${days} días que no haces una copia completa de tus datos personales.`;
}