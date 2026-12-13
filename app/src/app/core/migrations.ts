/**
 * Migraciones del documento guardado (ver standards/ingenieria/datos-y-migraciones/almacen-documento.md).
 * Cada paso N → N+1 es una función pura e idempotente que no elimina datos del usuario.
 * Un paso publicado no se edita: se añade otro y se sube SCHEMA_VERSION.
 */

/** Versión del esquema que entiende esta app. Sube en el mismo cambio que la forma de los datos. */
export const SCHEMA_VERSION = 3;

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

/** Emoji que la app usaba como icono (sin selector de variación) y su clave del catálogo (ux/iconos). */
export const LEGACY_ICONS: Record<string, string> = {
  "⚡": "zap",
  "💧": "droplet",
  "📵": "phoneoff",
  "🖥": "monitor",
  "🛒": "cart",
  "🌊": "waves",
  "🥵": "thermometer",
  "❄": "snowflake",
  "⛈": "cloudlightning",
  "🌲": "trees",
  "🌍": "globe",
  "🌋": "mountain",
  "🔥": "flame",
  "🧯": "shield",
  "☁": "cloud",
  "🏚": "building",
  "☣": "flask",
  "☢": "radiation",
  "🦠": "bug",
  "⚠": "alert",
  "🚨": "siren",
  "🛑": "octagon",
  "🚗": "car",
  "🏠": "home",
  "📦": "archive",
  "🎒": "briefcase",
  "👪": "users",
  "🏢": "building",
  "📇": "pin",
  "🪪": "idcard",
  "🧑": "user",
  "🧒": "user",
  "👧": "user",
  "🍼": "baby",
  "♿": "accessibility",
  "🐕": "paw",
  "🏥": "cross",
  "🩺": "stethoscope",
  "💊": "pill",
  "🚒": "flame",
  "👮": "shield",
  "🫀": "heart",
  "🚰": "droplet",
  "⛽": "fuel",
  "🏛": "landmark",
  "⭐": "star",
};

const iconKey = (v: unknown): unknown => (typeof v === 'string' && Object.hasOwn(LEGACY_ICONS, v.replaceAll('\uFE0F', '')) ? LEGACY_ICONS[v.replaceAll('\uFE0F', '')] : v);

function mapIcons(list: unknown): unknown {
  return Array.isArray(list) ? list.map((x) => (isDoc(x) && 'icon' in x ? { ...x, icon: iconKey(x['icon']) } : x)) : list;
}

/** 2 → 3: los emoji de icono de la app pasan a claves del catálogo; los que escribió el usuario se conservan. */
export function migrate2to3(doc: Doc): Doc {
  const out: Doc = { ...doc, v: 3 };
  if (Array.isArray(doc['emergencies'])) out['emergencies'] = mapIcons(doc['emergencies']);
  if (Array.isArray(doc['kits'])) out['kits'] = mapIcons(doc['kits']);
  if (isDoc(doc['edits'])) {
    out['edits'] = Object.fromEntries(Object.entries(doc['edits']).map(([id, e]) => [id, isDoc(e) && 'icon' in e ? { ...e, icon: iconKey(e['icon']) } : e]));
  }
  return out;
}

/** Paso desde la versión indicada hasta la siguiente. */
export const STEPS: Record<number, (doc: Doc) => Doc> = { 1: migrate1to2, 2: migrate2to3 };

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
