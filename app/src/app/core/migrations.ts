/**
 * Migraciones del documento guardado (ver standards/ingenieria/datos-y-migraciones/almacen-documento.md).
 * Cada paso N → N+1 es una función pura e idempotente que no elimina datos del usuario.
 * Un paso publicado no se edita: se añade otro y se sube SCHEMA_VERSION.
 */

/** Versión del esquema que entiende esta app. Sube en el mismo cambio que la forma de los datos. */
export const SCHEMA_VERSION = 2;

type Doc = Record<string, unknown>;
const isDoc = (x: unknown): x is Doc => !!x && typeof x === 'object' && !Array.isArray(x);

/** 1 → 2: formatos antiguos de vivienda (piso1, piso4, chalet) y de plan (card, meeting) pasan a sus campos actuales. */
export function migrate1to2(doc: Doc): Doc {
  const out: Doc = { ...doc, v: 2 };
  const plan: Doc = isDoc(doc['plan']) ? { ...doc['plan'] } : {};
  const home = doc['home'];
  const hasFloor = typeof doc['floor'] === 'number';
  if (home === 'piso1') { out['home'] = 'piso'; if (!hasFloor) out['floor'] = 1; }
  else if (home === 'piso4') { out['home'] = 'piso'; if (!hasFloor) out['floor'] = 4; }
  else if (home === 'chalet') out['home'] = 'casa';
  if (!isDoc(doc['card']) && typeof plan['card'] === 'string' && plan['card']) out['card'] = { notas: plan['card'].slice(0, 1000) };
  if (!Array.isArray(doc['points']) && typeof plan['meeting'] === 'string' && plan['meeting']) {
    out['points'] = [{ id: 'p-antiguo', name: 'Punto de encuentro', notes: plan['meeting'].slice(0, 500) }];
  }
  delete plan['card'];
  delete plan['meeting'];
  if (isDoc(doc['plan'])) out['plan'] = plan;
  return out;
}

/** Paso desde la versión indicada hasta la siguiente. */
export const STEPS: Record<number, (doc: Doc) => Doc> = { 1: migrate1to2 };

/** Versión de un documento; sin campo o inválida cuenta como 1 (la primera). */
export const docVersion = (doc: Doc): number => (typeof doc['v'] === 'number' && Number.isInteger(doc['v']) && doc['v'] >= 1 ? doc['v'] : 1);

/** Aplica los pasos necesarios hasta SCHEMA_VERSION. Un documento de versión mayor se devuelve sin tocar. */
export function migrate(doc: Doc): Doc {
  let cur = doc;
  for (let v = docVersion(doc); v < SCHEMA_VERSION; v++) {
    const step = STEPS[v];
    if (!step) break;
    cur = step(cur);
  }
  return cur;
}
