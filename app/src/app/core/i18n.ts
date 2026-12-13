import es from '../../i18n/es.json';

/** Rutas con punto de todas las claves de texto de `src/i18n/es.json` (área.pantalla.elemento). */
type Paths<T> = {
  [K in keyof T & string]: T[K] extends string ? K : `${K}.${Paths<T[K]>}`;
}[keyof T & string];

export type TextKey = Paths<typeof es>;

/**
 * Texto visible en castellano. `t('app.nav.hoy')`; con parámetros, `t('app.estado.bateria', { pct: 80 })`
 * sustituye `{pct}`. Una clave que no exista no compila; `scripts/i18n.test.mjs` revisa además todo el código.
 */
export function t(key: TextKey, params?: Record<string, string | number | null | undefined>): string {
  let node: unknown = es;
  for (const part of key.split('.')) node = (node as Record<string, unknown> | undefined)?.[part];
  const text = typeof node === 'string' ? node : key;
  return params ? text.replace(/\{(\w+)\}/g, (m, name: string) => (name in params ? String(params[name] ?? '') : m)) : text;
}
