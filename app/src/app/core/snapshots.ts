/**
 * Copias automáticas del documento en localStorage, en claves aparte de STORAGE_KEY:
 * una «previa» antes de importar, restaurar o migrar, y una diaria de las que se conservan las últimas 7.
 */
import { madridDay } from './backup';

export const PRE_KEY = 'emergency-app:snap:pre';
export const DAILY_PREFIX = 'emergency-app:snap:day:';
export const DAILY_KEEP = 7;

/** Subconjunto de Storage que usan las copias (permite un adaptador en memoria en tests). */
export type KeyValue = Pick<Storage, 'getItem' | 'setItem' | 'removeItem' | 'key' | 'length'>;

const store = (): KeyValue | null => {
  try { return localStorage; } catch { return null; }
};

/** Guarda la copia previa (sustituye la anterior). Nunca lanza. */
export function savePre(text: string, kv: KeyValue | null = store()): void {
  try { kv?.setItem(PRE_KEY, text); } catch { /* sin espacio: la operación sigue */ }
}

/** Claves de copias diarias, de la más antigua a la más reciente. */
export function dailyKeys(kv: KeyValue | null = store()): string[] {
  if (!kv) return [];
  const keys: string[] = [];
  try {
    for (let i = 0; i < kv.length; i++) {
      const k = kv.key(i);
      if (k?.startsWith(DAILY_PREFIX)) keys.push(k);
    }
  } catch { /* se devuelve lo reunido */ }
  return keys.sort();
}

/** Guarda la copia del día (una por día de Madrid) y conserva solo las últimas 7. Devuelve true si creó una nueva. */
export function saveDaily(text: string, now: number = Date.now(), kv: KeyValue | null = store()): boolean {
  if (!kv) return false;
  const key = DAILY_PREFIX + madridDay(now);
  try {
    if (kv.getItem(key) !== null) return false;
    kv.setItem(key, text);
    for (const old of dailyKeys(kv).slice(0, -DAILY_KEEP)) kv.removeItem(old);
    return true;
  } catch {
    return false;
  }
}

/** Borra todas las copias automáticas (al eliminar todos los datos del usuario). */
export function clearSnapshots(kv: KeyValue | null = store()): void {
  if (!kv) return;
  try {
    for (const k of dailyKeys(kv)) kv.removeItem(k);
    kv.removeItem(PRE_KEY);
  } catch { /* almacenamiento bloqueado */ }
}
