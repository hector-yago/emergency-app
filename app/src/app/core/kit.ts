import { AppState, BaseKit, Household, KitItem, KitType } from './models';

type Ctx = Pick<AppState, 'home' | 'floor' | 'car'>;

interface KitDef {
  id: string;
  n: string;
  u: string;
  note: string;
  /** Cantidad para kit de casa de `d` días. */
  f: (h: Household, d: number) => number;
  /** Cantidad en la mochila ligera; si no existe, no entra en la mochila. */
  b?: (h: Household) => number;
  /** Condición para que el elemento aparezca. */
  c?: (h: Household, s: Ctx) => boolean;
}

export const KIT_TYPES: { id: BaseKit; label: string; days: number; icon: string }[] = [
  { id: 'home72', label: 'Casa 72 h', days: 3, icon: 'home' },
  { id: 'home14', label: 'Casa 2 semanas', days: 14, icon: 'archive' },
  { id: 'bag', label: 'Mochila ligera', days: 3, icon: 'briefcase' },
];

/** Kit disponible (integrado o propio) con la plantilla en la que se basa. */
export interface KitInfo {
  id: KitType;
  label: string;
  icon: string;
  base: BaseKit;
  custom: boolean;
}

export const kitList = (s: Pick<AppState, 'kits'>): KitInfo[] => [
  ...KIT_TYPES.map((k): KitInfo => ({ id: k.id, label: k.label, icon: k.icon, base: k.id, custom: false })),
  ...s.kits.map((k): KitInfo => ({ id: k.id, label: k.name, icon: k.icon, base: k.base, custom: true })),
];

export const kitBase = (s: Pick<AppState, 'kits'>, type: KitType): BaseKit =>
  KIT_TYPES.find((k) => k.id === type)?.id ?? s.kits.find((k) => k.id === type)?.base ?? 'home72';

export const kitExists = (s: Pick<AppState, 'kits'>, type: string | null): boolean =>
  !!type && kitList(s).some((k) => k.id === type);

export const people = (h: Household): number => h.adultos + h.jovenes + h.ninos + h.bebes + h.movred;
export const kcalDia = (h: Household): number =>
  h.adultos * 2000 + h.jovenes * 2400 + h.ninos * 1500 + h.movred * 1800;

/** Días de autonomía con las existencias indicadas (agua a 3,5 L/persona/día; comida a las kcal diarias del hogar). */
export function autonomia(h: Household, aguaL: number, comidaKcal: number): { agua: number; comida: number } {
  const p = people(h), k = kcalDia(h);
  const d = (x: number, per: number): number => (x > 0 && per > 0 ? Math.floor((x / per) * 10) / 10 : 0);
  return { agua: d(aguaL, p * 3.5), comida: d(comidaKcal, k) };
}

export const KIT: KitDef[] = [
  { id: 'agua', n: 'Agua potable', u: 'L', f: (h, d) => people(h) * 3.5 * d, b: (h) => people(h) * 1.5,
    note: '1,5 L para beber + 2 L para cocina e higiene por persona y día (mochila: solo beber)' },
  { id: 'comida', n: 'Comida sin cocinado', u: 'kcal', f: (h, d) => kcalDia(h) * d, b: (h) => kcalDia(h),
    note: 'Latas con abre fácil, galletas, frutos secos (mochila: 1 día)' },
  { id: 'radio', n: 'Radio a pilas + pilas', u: 'uds', f: () => 1, note: 'Para información oficial' },
  { id: 'linterna', n: 'Linternas / frontales', u: 'uds', f: (h) => people(h),
    b: (h) => Math.max(1, h.adultos + h.jovenes + h.movred), note: 'Mejor frontal; evita velas' },
  { id: 'bateria', n: 'Batería externa del móvil', u: 'uds', f: (h) => Math.ceil(people(h) / 2), b: () => 1,
    note: 'Cargada al 100 %' },
  { id: 'efectivo', n: 'Efectivo en billetes pequeños', u: '€', f: (h) => people(h) * 50, b: () => 100,
    note: 'Por si fallan los pagos electrónicos' },
  { id: 'medic', n: 'Medicación personal', u: 'días', f: (_h, d) => d + 7, b: () => 7, note: 'Más una semana de margen' },
  { id: 'botiquin', n: 'Botiquín básico + manual', u: 'uds', f: () => 1, b: () => 1, note: 'Versión pequeña en la mochila' },
  { id: 'higiene', n: 'Higiene y bolsas de residuos', u: 'paq', f: (h, d) => Math.ceil((people(h) * d) / 6), b: () => 1,
    note: 'Papel higiénico, jabón, gel, toallitas' },
  { id: 'abrigo', n: 'Manta térmica / abrigo', u: 'uds', f: (h) => people(h), b: (h) => people(h),
    note: 'Imprescindible en invierno' },
  { id: 'docs', n: 'Copias de documentos y recetas', u: 'juego', f: () => 1, b: () => 1, note: 'En papel y en pendrive' },
  { id: 'extintor', n: 'Extintor y cinta americana', u: 'uds', f: () => 1, note: 'Revisa la caducidad del extintor' },
  { id: 'cocina', n: 'Cocina de gas + cartucho', u: 'uds', f: () => 1,
    note: 'Solo con ventilación: riesgo de monóxido de carbono' },
  { id: 'panales', n: 'Pañales y toallitas', u: 'uds', f: (h, d) => h.bebes * d * 8, b: (h) => h.bebes * 24,
    c: (h) => h.bebes > 0, note: 'Unos 8 al día por bebé' },
  { id: 'leche', n: 'Leche infantil / papillas', u: 'días', f: (h, d) => h.bebes * (d + 3), b: (h) => h.bebes * 3,
    c: (h) => h.bebes > 0, note: 'Prepárala con agua embotellada' },
  { id: 'juegos', n: 'Cartas, libros o juegos sin pantalla', u: 'uds', f: (h) => h.ninos + h.jovenes,
    c: (h) => h.ninos + h.jovenes > 0, note: 'Reducen el estrés y ahorran batería' },
  { id: 'apoyo', n: 'Productos de apoyo y sus pilas', u: 'juego', f: (h) => h.movred, b: (h) => h.movred,
    c: (h) => h.movred > 0, note: 'Bastón o andador, audífono, oxígeno… según necesidad' },
  { id: 'cronica', n: 'Medicación crónica + copia de receta', u: 'días', f: (_h, d) => d + 14, b: () => 7,
    c: (h) => h.movred > 0, note: 'Margen de dos semanas en casa' },
  { id: 'pienso', n: 'Pienso para mascotas', u: 'kg', f: (h, d) => h.mascotas * 0.4 * d, b: (h) => h.mascotas * 0.8,
    c: (h) => h.mascotas > 0, note: 'Aprox. 400 g por mascota y día' },
  { id: 'aguamasc', n: 'Agua para mascotas', u: 'L', f: (h, d) => h.mascotas * d,
    c: (h) => h.mascotas > 0, note: '1 L por mascota y día' },
  { id: 'transportin', n: 'Correa o transportín y cartilla', u: 'uds', f: (h) => h.mascotas, b: (h) => h.mascotas,
    c: (h) => h.mascotas > 0, note: 'Cartilla y chip al día' },
  { id: 'escaleras', n: 'Frontal + guantes para escaleras a oscuras', u: 'juego', f: () => 1, b: () => 1,
    c: (_h, s) => s.home === 'piso' && s.floor >= 3, note: 'Piso alto: sin ascensor en un apagón' },
  { id: 'butano', n: 'Garrafa de butano de repuesto + regulador', u: 'uds', f: () => 1,
    c: (_h, s) => s.home === 'casa', note: 'Guárdala en un exterior ventilado' },
  { id: 'coche', n: 'Cargador de coche y kit mínimo en el maletero', u: 'juego', f: () => 1, b: () => 1,
    c: (_h, s) => s.car, note: 'Y depósito al menos a la mitad ante avisos' },
];

export const qstep = (unit: string): number => (unit === 'kcal' ? 500 : 1);
export const fmtQ = (x: number): number => Math.round(x * 10) / 10;

export const kitDays = (t: BaseKit): number => KIT_TYPES.find((k) => k.id === t)!.days;
export const kitKey = (t: KitType, id: string): string => `${t}:${id}`;

/** Lista completa del kit (incluye ocultos) para el tipo indicado. */
export function kitItems(s: AppState, type: KitType = s.kitType): KitItem[] {
  const tpl = kitBase(s, type);
  const d = kitDays(tpl);
  const bag = tpl === 'bag';
  const base: KitItem[] = KIT.filter((k) => (!k.c || k.c(s.hh, s)) && (!bag || !!k.b)).map((k) => {
    const raw = bag ? k.b!(s.hh) : k.f(s.hh, d);
    const calc = k.u === 'L' || k.u === 'kg' ? fmtQ(raw) : Math.ceil(raw);
    return { id: k.id, n: k.n, u: k.u, note: k.note, custom: false, q: s.qty[kitKey(type, k.id)] ?? calc };
  });
  const own: KitItem[] = s.custom.map((c) => ({
    id: c.id, n: c.n, u: c.u, note: 'Elemento propio', custom: true, q: s.qty[kitKey(type, c.id)] ?? c.q,
  }));
  return base.concat(own);
}

export const visibleKit = (s: AppState, type: KitType = s.kitType): KitItem[] =>
  kitItems(s, type).filter((i) => !s.hidden[i.id]);

export function kitProgress(s: AppState, type: KitType = s.kitType): { got: number; total: number; pct: number } {
  const v = visibleKit(s, type);
  const got = v.filter((i) => s.kit[kitKey(type, i.id)]).length;
  return { got, total: v.length, pct: v.length ? Math.round((got / v.length) * 100) : 0 };
}
