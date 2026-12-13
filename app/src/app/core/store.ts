import { Injectable, effect, signal } from '@angular/core';
import { DEFAULT_PLAN, slug } from './emergencies';
import { DEFAULT_NOTICES, NoticeTemplates } from './notify';
import { AppState, BaseKit, CardData, CardField, CustomEmergency, CustomItem, CustomKit, CustomTimer, EmergencyEdit, HouseholdKey, HomeType, KitType, MeetingPoint, Mode, Phase, PlanData, PrepState, ThemePref } from './models';
import { fmtQ, kitItems } from './kit';
import { SCHEMA_VERSION, docVersion, migrate } from './migrations';
import { clearSnapshots, saveDaily, savePre } from './snapshots';

export { SCHEMA_VERSION };
export const STORAGE_KEY = 'emergency-app:v1';

export const DEFAULT_STATE: AppState = {
  v: SCHEMA_VERSION,
  hh: { adultos: 2, jovenes: 0, ninos: 0, bebes: 0, movred: 0, mascotas: 0 },
  home: 'piso',
  floor: 1,
  car: true,
  kitType: 'home72',
  checks: {},
  kit: {},
  custom: [],
  hidden: {},
  qty: {},
  saver: false,
  theme: 'auto',
  homePos: null,
  plan: { notify: '', assist: '' },
  timers: {},
  mode: 'prep',
  active: null,
  prep: { hogar: false, vivienda: false, contactos: false, tarjeta: false, revisadas: {} },
  edits: {},
  emergencies: [],
  inPlan: DEFAULT_PLAN,
  removed: [],
  kits: [],
  card: { nombre: '', nacimiento: '', sangre: '', alergias: '', medicacion: '', enfermedades: '', ayudas: '', sanidad: '', contactos: '', notas: '' },
  points: [],
  me: '',
  goingTo: null,
  timerDefs: [],
  timerPaused: {},
  notices: { ...DEFAULT_NOTICES },
  lastExport: null,
};

export type ImportScope = 'emergencias' | 'todo';

const isObj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x);
const clamp = (n: unknown, min: number, max: number, def: number): number =>
  typeof n === 'number' && isFinite(n) ? Math.min(max, Math.max(min, Math.round(n))) : def;
const str = (x: unknown, max: number): string => (typeof x === 'string' ? x.slice(0, max) : '');
const boolMap = (x: unknown): Record<string, boolean> =>
  isObj(x) ? (Object.fromEntries(Object.entries(x).filter(([, v]) => v === true)) as Record<string, boolean>) : {};

const validPos = (x: unknown): { lat: number; lon: number } | null => {
  if (!isObj(x)) return null;
  const { lat, lon } = x;
  return typeof lat === 'number' && typeof lon === 'number' && Math.abs(lat) <= 90 && Math.abs(lon) <= 180 && isFinite(lat) && isFinite(lon)
    ? { lat, lon }
    : null;
};

const cleanPhases = (x: unknown): Phase[] =>
  Array.isArray(x)
    ? (x as unknown[]).filter(isObj).slice(0, 12).map((p, i): Phase => ({
        id: str(p['id'], 40) || slug(str(p['name'], 60)) + i,
        name: str(p['name'], 60) || 'Fase',
        when: str(p['when'], 300),
        notes: str(p['notes'], 1000),
        steps: Array.isArray(p['steps']) ? (p['steps'] as unknown[]).filter((s): s is string => typeof s === 'string').slice(0, 60).map((s) => s.slice(0, 400)) : [],
        notify: typeof p['notify'] === 'boolean' ? p['notify'] : i === 0,
        message: str(p['message'], 400),
      }))
    : [];
const cleanLines = (x: unknown): string[] =>
  Array.isArray(x) ? (x as unknown[]).filter((s): s is string => typeof s === 'string' && !!s.trim()).slice(0, 60).map((s) => s.slice(0, 120)) : [];

function cleanEdits(x: unknown): Record<string, EmergencyEdit> {
  if (!isObj(x)) return {};
  const out: Record<string, EmergencyEdit> = {};
  for (const [id, v] of Object.entries(x).slice(0, 100)) {
    if (!isObj(v)) continue;
    const e: EmergencyEdit = {};
    if (Array.isArray(v['alerta'])) e.alerta = cleanPhases(v['alerta']);
    if (Array.isArray(v['emergencia'])) e.emergencia = cleanPhases(v['emergencia']);
    if (Array.isArray(v['material'])) e.material = cleanLines(v['material']);
    if (Array.isArray(v['points'])) e.points = cleanIds(v['points']);
    if (typeof v['leaveNotify'] === 'boolean') e.leaveNotify = v['leaveNotify'];
    if (typeof v['leaveMessage'] === 'string') e.leaveMessage = str(v['leaveMessage'], 400);
    if (typeof v['icon'] === 'string') e.icon = str(v['icon'], 24);
    if (typeof v['name'] === 'string') e.name = str(v['name'], 60);
    if (typeof v['summary'] === 'string') e.summary = str(v['summary'], 300);
    if (typeof v['leaveText'] === 'string') e.leaveText = str(v['leaveText'], 1000);
    if (typeof v['leaveNeeded'] === 'boolean') e.leaveNeeded = v['leaveNeeded'];
    if (v['kit'] === null || typeof v['kit'] === 'string') e.kit = v['kit'] === null ? null : str(v['kit'], 40);
    out[id.slice(0, 40)] = e;
  }
  return out;
}

const cleanCustomEmergencies = (x: unknown): CustomEmergency[] =>
  Array.isArray(x)
    ? (x as unknown[]).filter(isObj).slice(0, 50).map((c): CustomEmergency => ({
        id: str(c['id'], 40) || 'x' + Math.random().toString(36).slice(2, 9),
        icon: str(c['icon'], 24) || 'alert',
        name: str(c['name'], 60) || 'Emergencia',
        summary: str(c['summary'], 300),
        leaveText: str(c['leaveText'], 1000),
        leaveNeeded: c['leaveNeeded'] === true,
        points: cleanIds(c['points']),
        leaveNotify: c['leaveNotify'] !== false,
        leaveMessage: str(c['leaveMessage'], 400),
        kit: typeof c['kit'] === 'string' ? str(c['kit'], 40) : null,
        alerta: cleanPhases(c['alerta']),
        emergencia: cleanPhases(c['emergencia']),
        material: cleanLines(c['material']),
      }))
    : [];

const CARD_FIELDS: CardField[] = ['nombre', 'nacimiento', 'sangre', 'alergias', 'medicacion', 'enfermedades', 'ayudas', 'sanidad', 'contactos', 'notas'];
const cleanCard = (x: unknown): CardData => {
  const c = isObj(x) ? x : {};
  const out = Object.fromEntries(CARD_FIELDS.map((f) => [f, str(c[f], f === 'nombre' || f === 'nacimiento' || f === 'sangre' ? 120 : 1000)])) as unknown as CardData;
  return out;
};
const cleanPoints = (x: unknown): MeetingPoint[] =>
  Array.isArray(x)
    ? (x as unknown[]).filter(isObj).slice(0, 30).map((p): MeetingPoint => ({
        id: str(p['id'], 40) || 'p' + Math.random().toString(36).slice(2, 9),
        name: str(p['name'], 60) || 'Punto de encuentro',
        notes: str(p['notes'], 500),
      }))
    : [];
const cleanTimers = (x: unknown): CustomTimer[] =>
  Array.isArray(x)
    ? (x as unknown[]).filter(isObj).slice(0, 30).map((d): CustomTimer => ({
        id: str(d['id'], 40) || 't' + Math.random().toString(36).slice(2, 9),
        label: str(d['label'], 60) || 'Temporizador',
        minutes: clamp(d['minutes'], 1, 60 * 24 * 14, 60),
      }))
    : [];
const cleanIds = (x: unknown): string[] =>
  Array.isArray(x) ? (x as unknown[]).filter((i): i is string => typeof i === 'string').slice(0, 30).map((i) => i.slice(0, 40)) : [];

const BASE_KITS: BaseKit[] = ['home72', 'home14', 'bag'];
const cleanKits = (x: unknown): CustomKit[] =>
  Array.isArray(x)
    ? (x as unknown[]).filter(isObj).slice(0, 20).map((k): CustomKit => ({
        id: str(k['id'], 40) || 'k' + Math.random().toString(36).slice(2, 9),
        name: str(k['name'], 60) || 'Kit',
        icon: str(k['icon'], 24) || 'briefcase',
        base: BASE_KITS.includes(k['base'] as BaseKit) ? (k['base'] as BaseKit) : 'home72',
      }))
    : [];

function cleanPrep(x: unknown): PrepState {
  const p = isObj(x) ? x : {};
  return { hogar: p['hogar'] === true, vivienda: p['vivienda'] === true, contactos: p['contactos'] === true, tarjeta: p['tarjeta'] === true, revisadas: boolMap(p['revisadas']) };
}

/** Valida y completa datos externos (localStorage o archivo importado). Nunca lanza. */
export function normalize(input: unknown): AppState {
  const d = DEFAULT_STATE;
  if (!isObj(input)) return structuredClone(d);
  const raw = migrate(input);
  const hh = isObj(raw['hh']) ? raw['hh'] : {};
  const plan = isObj(raw['plan']) ? raw['plan'] : {};
  const out: AppState = {
    v: SCHEMA_VERSION,
    hh: {
      adultos: clamp(hh['adultos'], 0, 12, d.hh.adultos),
      jovenes: clamp(hh['jovenes'], 0, 12, 0),
      ninos: clamp(hh['ninos'], 0, 12, 0),
      bebes: clamp(hh['bebes'], 0, 12, 0),
      movred: clamp(hh['movred'], 0, 12, 0),
      mascotas: clamp(hh['mascotas'], 0, 6, 0),
    },
    home: d.home,
    floor: d.floor,
    car: typeof raw['car'] === 'boolean' ? raw['car'] : d.car,
    kitType: d.kitType,
    checks: boolMap(raw['checks']),
    kit: boolMap(raw['kit']),
    custom: Array.isArray(raw['custom'])
      ? (raw['custom'] as unknown[]).filter(isObj).slice(0, 100).map((c): CustomItem => ({
          id: str(c['id'], 40) || 'c' + Math.random().toString(36).slice(2, 9),
          n: str(c['n'], 60) || 'Elemento',
          u: str(c['u'], 10) || 'uds',
          q: clamp(c['q'], 0, 100000, 1),
        }))
      : [],
    hidden: boolMap(raw['hidden']),
    qty: isObj(raw['qty'])
      ? (Object.fromEntries(Object.entries(raw['qty']).filter(([, v]) => typeof v === 'number' && isFinite(v))) as Record<string, number>)
      : {},
    saver: raw['saver'] === true,
    theme: raw['theme'] === 'light' || raw['theme'] === 'dark' ? raw['theme'] : 'auto',
    homePos: validPos(raw['homePos']),
    plan: {
      notify: str(plan['notify'], 2000),
      assist: str(plan['assist'], 2000),
    },
    timers: isObj(raw['timers'])
      ? (Object.fromEntries(
          Object.entries(raw['timers']).filter(([, v]) => v === null || (typeof v === 'number' && isFinite(v))),
        ) as Record<string, number | null>)
      : {},
    mode: 'prep',
    active: null,
    prep: structuredClone(d.prep),
    edits: {},
    emergencies: [],
    inPlan: [],
    removed: [],
    kits: [],
    card: structuredClone(d.card),
    points: [],
    me: '',
    goingTo: null,
    timerDefs: [],
    timerPaused: {},
    notices: { ...DEFAULT_NOTICES },
    lastExport: typeof raw['lastExport'] === 'number' && isFinite(raw['lastExport']) && raw['lastExport'] > 0 && raw['lastExport'] <= Date.now() + 86_400_000 ? raw['lastExport'] : null,
  };
  const modes: Mode[] = ['prep', 'alerta', 'emergencia'];
  out.mode = modes.includes(raw['mode'] as Mode) ? (raw['mode'] as Mode) : 'prep';
  out.active = typeof raw['active'] === 'string' ? raw['active'].slice(0, 40) : null;
  out.prep = cleanPrep(raw['prep']);
  out.edits = cleanEdits(raw['edits']);
  out.emergencies = cleanCustomEmergencies(raw['emergencies']);
  const rh = raw['home'];
  if (rh === 'piso' || rh === 'casa') out.home = rh;
  if (typeof raw['floor'] === 'number') out.floor = clamp(raw['floor'], 0, 60, d.floor);
  out.card = cleanCard(raw['card']);
  out.points = cleanPoints(raw['points']);
  out.me = str(raw['me'], 60);
  out.goingTo = typeof raw['goingTo'] === 'string' && out.points.some((p) => p.id === raw['goingTo']) ? (raw['goingTo'] as string) : null;
  out.timerDefs = cleanTimers(raw['timerDefs']);
  out.timerPaused = isObj(raw['timerPaused'])
    ? (Object.fromEntries(Object.entries(raw['timerPaused']).filter(([, v]) => typeof v === 'number' && isFinite(v) && v >= 0)) as Record<string, number>)
    : {};
  const nt = isObj(raw['notices']) ? raw['notices'] : {};
  out.notices = {
    activar: str(nt['activar'], 400) || DEFAULT_NOTICES.activar,
    fase: str(nt['fase'], 400) || DEFAULT_NOTICES.fase,
    punto: str(nt['punto'], 400) || DEFAULT_NOTICES.punto,
  };
  out.kits = cleanKits(raw['kits']);
  const kt = raw['kitType'];
  out.kitType = typeof kt === 'string' && (BASE_KITS.includes(kt as BaseKit) || out.kits.some((k) => k.id === kt)) ? kt : d.kitType;
  out.removed = Array.isArray(raw['removed']) ? (raw['removed'] as unknown[]).filter((i): i is string => typeof i === 'string').slice(0, 100) : [];
  out.inPlan = Array.isArray(raw['inPlan'])
    ? (raw['inPlan'] as unknown[]).filter((i): i is string => typeof i === 'string').slice(0, 100)
    : [...DEFAULT_PLAN, ...out.emergencies.map((e) => e.id)];
  if (out.hh.adultos + out.hh.jovenes + out.hh.ninos + out.hh.bebes + out.hh.movred < 1) out.hh.adultos = 1;
  return out;
}

/** Por qué no se pudo cargar el documento guardado: `ilegible` (JSON roto) o `nuevo` (versión de esquema mayor). */
export type LoadProblem = 'ilegible' | 'nuevo';

export interface LoadResult { state: AppState; problem: LoadProblem | null; }

/** Lee el documento guardado. Si es ilegible o de un esquema más nuevo, no lo toca: devuelve el estado por defecto y el problema. */
export function load(): LoadResult {
  let t: string | null = null;
  try {
    t = localStorage.getItem(STORAGE_KEY);
  } catch {
    return { state: structuredClone(DEFAULT_STATE), problem: null };
  }
  if (!t) return { state: structuredClone(DEFAULT_STATE), problem: null };
  try {
    const raw: unknown = JSON.parse(t);
    if (!isObj(raw)) return { state: structuredClone(DEFAULT_STATE), problem: 'ilegible' };
    if (typeof raw['v'] === 'number' && raw['v'] > SCHEMA_VERSION) return { state: structuredClone(DEFAULT_STATE), problem: 'nuevo' };
    if (docVersion(raw) < SCHEMA_VERSION) savePre(t);
    return { state: normalize(raw), problem: null };
  } catch {
    return { state: structuredClone(DEFAULT_STATE), problem: 'ilegible' };
  }
}

/** Estado persistente de la app: todo se guarda solo en este dispositivo. */
@Injectable({ providedIn: 'root' })
export class Store {
  private readonly loaded = load();
  readonly state = signal<AppState>(this.loaded.state);
  /** Con problema de carga, no se escribe en localStorage para conservar el original. */
  readonly loadProblem = signal<LoadProblem | null>(this.loaded.problem);

  constructor() {
    this.dailyCopy();
    effect(() => {
      const s = this.state();
      if (this.loadProblem()) return;
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(s));
      } catch {
        /* almacenamiento lleno o bloqueado: la app sigue funcionando en memoria */
      }
    });
  }

  /** Copia diaria del documento guardado (últimas 7). */
  private dailyCopy(): void {
    if (this.loadProblem()) return;
    try {
      const t = localStorage.getItem(STORAGE_KEY);
      if (t) saveDaily(t);
    } catch { /* almacenamiento bloqueado */ }
  }

  /** Empieza de cero con datos nuevos; el documento anterior se guarda aparte (clave «:recuperado») antes de sobrescribir. */
  discardUnreadable(): void {
    try {
      const t = localStorage.getItem(STORAGE_KEY);
      if (t) localStorage.setItem(STORAGE_KEY + ':recuperado', t);
    } catch { /* sin espacio: se continúa */ }
    this.state.set(structuredClone(DEFAULT_STATE));
    this.loadProblem.set(null);
  }

  private patch(p: Partial<AppState>): void {
    this.state.update((s) => ({ ...s, ...p }));
  }

  changeHousehold(key: HouseholdKey, delta: number): void {
    this.state.update((s) => {
      const max = key === 'mascotas' ? 6 : 12;
      const hh = { ...s.hh, [key]: Math.min(max, Math.max(0, s.hh[key] + delta)) };
      if (hh.adultos + hh.jovenes + hh.ninos + hh.bebes + hh.movred < 1) hh.adultos = 1;
      return { ...s, hh, qty: {} };
    });
  }

  setHome(home: HomeType): void { this.patch({ home, qty: {} }); }
  setFloor(delta: number): void { this.state.update((s) => ({ ...s, floor: Math.min(60, Math.max(0, s.floor + delta)), qty: {} })); }
  setCar(car: boolean): void { this.patch({ car }); }
  setKitType(kitType: KitType): void { this.patch({ kitType }); }
  setSaver(saver: boolean): void { this.patch({ saver }); }
  setTheme(theme: ThemePref): void { this.patch({ theme }); }
  setHomePos(homePos: { lat: number; lon: number } | null): void { this.patch({ homePos }); }

  toggleCheck(key: string, v: boolean): void {
    this.state.update((s) => ({ ...s, checks: { ...s.checks, [key]: v } }));
  }

  toggleKit(key: string, v: boolean): void {
    this.state.update((s) => ({ ...s, kit: { ...s.kit, [key]: v } }));
  }

  adjustQty(id: string, delta: number): void {
    this.state.update((s) => {
      const cur = kitItems(s).find((i) => i.id === id);
      if (!cur) return s;
      return { ...s, qty: { ...s.qty, [`${s.kitType}:${id}`]: Math.max(0, fmtQ(cur.q + delta)) } };
    });
  }

  hideItem(id: string): void {
    this.state.update((s) => ({ ...s, hidden: { ...s.hidden, [id]: true } }));
  }

  restoreHidden(): void { this.patch({ hidden: {} }); }

  addCustom(name: string, unit: string, q: number): boolean {
    const n = name.trim().slice(0, 60);
    if (!n) return false;
    const item: CustomItem = {
      id: 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
      n,
      u: unit.trim().slice(0, 10) || 'uds',
      q: Math.max(1, Math.round(q) || 1),
    };
    this.state.update((s) => ({ ...s, custom: [...s.custom, item] }));
    return true;
  }

  deleteCustom(id: string): void {
    this.state.update((s) => ({ ...s, custom: s.custom.filter((c) => c.id !== id) }));
  }

  setCard(field: CardField, value: string): void {
    this.state.update((s) => ({ ...s, card: { ...s.card, [field]: value.slice(0, field === 'nombre' || field === 'nacimiento' || field === 'sangre' ? 120 : 1000) } }));
  }

  setMe(name: string): void { this.patch({ me: name.slice(0, 60) }); }

  addPoint(name: string, notes: string): string | null {
    const n = name.trim().slice(0, 60);
    if (!n) return null;
    const id = 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
    this.state.update((s) => ({ ...s, points: [...s.points, { id, name: n, notes: notes.slice(0, 500) }] }));
    return id;
  }

  updatePoint(id: string, p: { name?: string; notes?: string }): void {
    this.state.update((s) => ({
      ...s,
      points: s.points.map((x) => x.id !== id ? x : {
        ...x,
        name: p.name !== undefined ? p.name.trim().slice(0, 60) || x.name : x.name,
        notes: p.notes !== undefined ? p.notes.slice(0, 500) : x.notes,
      }),
    }));
  }

  /** Elimina un punto de encuentro y lo quita de las emergencias que lo proponían. */
  deletePoint(id: string): void {
    this.state.update((s) => ({
      ...s,
      points: s.points.filter((p) => p.id !== id),
      goingTo: s.goingTo === id ? null : s.goingTo,
      edits: Object.fromEntries(Object.entries(s.edits).map(([k, v]) => [k, v.points ? { ...v, points: v.points.filter((x) => x !== id) } : v])),
      emergencies: s.emergencies.map((e) => ({ ...e, points: e.points.filter((x) => x !== id) })),
    }));
  }

  /** Puntos de encuentro propuestos para una emergencia. */
  setEmergencyPoints(id: string, points: string[]): void {
    this.state.update((s) => {
      const clean = cleanIds(points);
      if (s.emergencies.some((e) => e.id === id)) {
        return { ...s, emergencies: s.emergencies.map((e) => (e.id === id ? { ...e, points: clean } : e)) };
      }
      return { ...s, edits: { ...s.edits, [id]: { ...s.edits[id], points: clean } } };
    });
  }

  setGoingTo(goingTo: string | null): void { this.patch({ goingTo }); }

  addTimer(label: string, minutes: number): string | null {
    const l = label.trim().slice(0, 60);
    const m = Math.round(minutes);
    if (!l || !(m >= 1)) return null;
    const id = 't' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
    this.state.update((s) => ({ ...s, timerDefs: [...s.timerDefs, { id, label: l, minutes: Math.min(m, 60 * 24 * 14) }] }));
    return id;
  }

  deleteTimer(id: string): void {
    this.state.update((s) => {
      const timers = { ...s.timers };
      delete timers[id];
      const paused = { ...s.timerPaused };
      delete paused[id];
      return { ...s, timerDefs: s.timerDefs.filter((d) => d.id !== id), timers, timerPaused: paused };
    });
  }

  setPlan(field: keyof PlanData, value: string): void {
    this.state.update((s) => ({ ...s, plan: { ...s.plan, [field]: value.slice(0, 2000) } }));
  }

  /** Inicia el temporizador, o lo reanuda con el tiempo que le quedaba si estaba en pausa. */
  startTimer(id: string, ms: number): void {
    this.state.update((s) => {
      const paused = { ...s.timerPaused };
      const left = paused[id];
      delete paused[id];
      return { ...s, timers: { ...s.timers, [id]: Date.now() + (left ?? ms) }, timerPaused: paused };
    });
  }

  /** Pausa un temporizador en marcha guardando el tiempo que le queda. */
  pauseTimer(id: string): void {
    this.state.update((s) => {
      const end = s.timers[id];
      if (typeof end !== 'number' || end <= Date.now()) return s;
      return { ...s, timers: { ...s.timers, [id]: null }, timerPaused: { ...s.timerPaused, [id]: end - Date.now() } };
    });
  }

  /** Reinicia: lo deja parado con su duración completa. */
  stopTimer(id: string): void {
    this.state.update((s) => {
      const paused = { ...s.timerPaused };
      delete paused[id];
      return { ...s, timers: { ...s.timers, [id]: null }, timerPaused: paused };
    });
  }

  // ---- avisos a la familia ----
  setNotices(p: Partial<NoticeTemplates>): void {
    this.state.update((s) => ({
      ...s,
      notices: {
        activar: p.activar !== undefined ? p.activar.slice(0, 400) : s.notices.activar,
        fase: p.fase !== undefined ? p.fase.slice(0, 400) : s.notices.fase,
        punto: p.punto !== undefined ? p.punto.slice(0, 400) : s.notices.punto,
      },
    }));
  }

  resetNotices(): void { this.patch({ notices: { ...DEFAULT_NOTICES } }); }


  // ---- modo y preparación ----
  setMode(mode: Mode, active: string | null = null): void {
    this.patch({ mode, active: mode === 'prep' ? null : active, goingTo: null });
  }

  setActive(active: string | null): void { this.patch({ active, goingTo: null }); }

  setPrepFlag(key: keyof Omit<PrepState, 'revisadas'>, v: boolean): void {
    this.state.update((s) => ({ ...s, prep: { ...s.prep, [key]: v } }));
  }

  setReviewed(id: string, v: boolean): void {
    this.state.update((s) => ({ ...s, prep: { ...s.prep, revisadas: { ...s.prep.revisadas, [id]: v } } }));
  }

  // ---- emergencias ----
  /** Quita las marcas de pasos de una emergencia (al cambiar sus fases los índices ya no valen). */
  private dropChecks(checks: Record<string, boolean>, id: string): Record<string, boolean> {
    return Object.fromEntries(Object.entries(checks).filter(([k]) => !k.startsWith(id + ':')));
  }

  setPhases(id: string, kind: 'alerta' | 'emergencia', phases: Phase[]): void {
    this.state.update((s) => {
      const clean = cleanPhases(phases);
      const own = s.emergencies.find((e) => e.id === id);
      const checks = this.dropChecks(s.checks, id);
      if (own) {
        return { ...s, checks, emergencies: s.emergencies.map((e) => (e.id === id ? { ...e, [kind]: clean } : e)) };
      }
      return { ...s, checks, edits: { ...s.edits, [id]: { ...s.edits[id], [kind]: clean } } };
    });
  }

  setMaterial(id: string, lines: string[]): void {
    this.state.update((s) => {
      const clean = cleanLines(lines);
      if (s.emergencies.some((e) => e.id === id)) {
        return { ...s, emergencies: s.emergencies.map((e) => (e.id === id ? { ...e, material: clean } : e)) };
      }
      return { ...s, edits: { ...s.edits, [id]: { ...s.edits[id], material: clean } } };
    });
  }

  /** Vuelve una emergencia integrada a sus valores por defecto. */
  resetEmergency(id: string): void {
    this.state.update((s) => {
      const edits = { ...s.edits };
      delete edits[id];
      return { ...s, edits, checks: this.dropChecks(s.checks, id) };
    });
  }

  setInPlan(id: string, v: boolean): void {
    this.state.update((s) => ({
      ...s,
      inPlan: v ? (s.inPlan.includes(id) ? s.inPlan : [...s.inPlan, id]) : s.inPlan.filter((x) => x !== id),
    }));
  }

  /** Crea una emergencia propia (con una fase de alerta y una de emergencia vacías) y la añade al plan. Devuelve su id. */
  addEmergency(icon: string, name: string): string | null {
    const n = name.trim().slice(0, 60);
    if (!n) return null;
    const id = 'x' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
    const ph = (nm: string, when: string): Phase => ({ id: slug(nm), name: nm, when, notes: '', steps: [], notify: true, message: '' });
    const e: CustomEmergency = {
      id, icon: icon.trim().slice(0, 8) || 'alert', name: n, summary: '', leaveText: '', leaveNeeded: false, kit: null, points: [], leaveNotify: true, leaveMessage: '',
      alerta: [ph('Aviso', 'Cuando hay un aviso o un riesgo próximo.')],
      emergencia: [ph('Ahora', 'Cuando está ocurriendo.')],
      material: [],
    };
    this.state.update((s) => ({ ...s, emergencies: [...s.emergencies, e], inPlan: [...s.inPlan, id] }));
    return id;
  }

  /** Cambia icono, título o descripción (de una emergencia propia o de una integrada). */
  setInfo(id: string, p: { icon?: string; name?: string; summary?: string }): void {
    const icon = p.icon !== undefined ? p.icon.trim().slice(0, 8) : undefined;
    const name = p.name !== undefined ? p.name.trim().slice(0, 60) : undefined;
    const summary = p.summary !== undefined ? p.summary.slice(0, 300) : undefined;
    this.state.update((s) => {
      if (s.emergencies.some((e) => e.id === id)) {
        return {
          ...s,
          emergencies: s.emergencies.map((e) => e.id !== id ? e : {
            ...e, icon: icon || e.icon, name: name || e.name, summary: summary ?? e.summary,
          }),
        };
      }
      const cur = s.edits[id] ?? {};
      return {
        ...s,
        edits: {
          ...s.edits,
          [id]: { ...cur, ...(icon ? { icon } : {}), ...(name ? { name } : {}), ...(summary !== undefined ? { summary } : {}) },
        },
      };
    });
  }

  /** Salir de casa: si hace falta, qué hacer (texto) y qué kit llevar. */
  setLeave(id: string, p: { needed?: boolean; text?: string; kit?: string | null; notify?: boolean; message?: string }): void {
    this.state.update((s) => {
      if (s.emergencies.some((e) => e.id === id)) {
        return {
          ...s,
          emergencies: s.emergencies.map((e) => e.id !== id ? e : {
            ...e,
            leaveNeeded: p.needed ?? e.leaveNeeded,
            leaveText: p.text !== undefined ? p.text.slice(0, 1000) : e.leaveText,
            kit: p.kit !== undefined ? p.kit : e.kit,
            leaveNotify: p.notify ?? e.leaveNotify,
            leaveMessage: p.message !== undefined ? p.message.slice(0, 400) : e.leaveMessage,
          }),
        };
      }
      const cur = s.edits[id] ?? {};
      return {
        ...s,
        edits: {
          ...s.edits,
          [id]: {
            ...cur,
            ...(p.needed !== undefined ? { leaveNeeded: p.needed } : {}),
            ...(p.text !== undefined ? { leaveText: p.text.slice(0, 1000) } : {}),
            ...(p.kit !== undefined ? { kit: p.kit } : {}),
            ...(p.notify !== undefined ? { leaveNotify: p.notify } : {}),
            ...(p.message !== undefined ? { leaveMessage: p.message.slice(0, 400) } : {}),
          },
        },
      };
    });
  }

  /** Elimina una emergencia: las propias desaparecen; las integradas se ocultan y se pueden restaurar. */
  deleteEmergency(id: string): void {
    this.state.update((s) => {
      const revisadas = { ...s.prep.revisadas };
      delete revisadas[id];
      const own = s.emergencies.some((e) => e.id === id);
      const edits = { ...s.edits };
      delete edits[id];
      return {
        ...s,
        emergencies: s.emergencies.filter((e) => e.id !== id),
        removed: own || s.removed.includes(id) ? s.removed : [...s.removed, id],
        edits: own ? s.edits : edits,
        inPlan: s.inPlan.filter((x) => x !== id),
        checks: this.dropChecks(s.checks, id),
        prep: { ...s.prep, revisadas },
        active: s.active === id ? null : s.active,
        mode: s.active === id ? 'prep' : s.mode,
      };
    });
  }

  restoreEmergency(id: string): void {
    this.state.update((s) => ({ ...s, removed: s.removed.filter((x) => x !== id) }));
  }

  // ---- kits ----
  addKit(icon: string, name: string, base: BaseKit): string | null {
    const n = name.trim().slice(0, 60);
    if (!n) return null;
    const id = 'k' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
    const kit: CustomKit = { id, name: n, icon: icon.trim().slice(0, 8) || 'briefcase', base: BASE_KITS.includes(base) ? base : 'home72' };
    this.state.update((s) => ({ ...s, kits: [...s.kits, kit] }));
    return id;
  }

  updateKit(id: string, p: { icon?: string; name?: string }): void {
    this.state.update((s) => ({
      ...s,
      kits: s.kits.map((k) => k.id !== id ? k : {
        ...k, icon: p.icon !== undefined ? p.icon.trim().slice(0, 8) || k.icon : k.icon, name: p.name !== undefined ? p.name.trim().slice(0, 60) || k.name : k.name,
      }),
    }));
  }

  /** Elimina un kit propio y lo quita de las emergencias que lo usaban. */
  deleteKit(id: string): void {
    this.state.update((s) => {
      const dropKeys = (m: Record<string, boolean>): Record<string, boolean> => Object.fromEntries(Object.entries(m).filter(([k]) => !k.startsWith(id + ':')));
      const edits = Object.fromEntries(Object.entries(s.edits).map(([k, v]) => [k, v.kit === id ? { ...v, kit: null } : v]));
      return {
        ...s,
        kits: s.kits.filter((k) => k.id !== id),
        kitType: s.kitType === id ? 'home72' : s.kitType,
        kit: dropKeys(s.kit),
        qty: Object.fromEntries(Object.entries(s.qty).filter(([k]) => !k.startsWith(id + ':'))),
        edits,
        emergencies: s.emergencies.map((e) => (e.kit === id ? { ...e, kit: null } : e)),
      };
    });
  }

  // ---- copia de datos ----
  /**
   * Exporta a JSON. «emergencias»: solo las fases definidas (emergencias editadas, propias y mi plan).
   * «todo»: además los datos de Hoy (hogar, preparación, kits, puntos de encuentro y tarjeta, marcas).
   */
  exportJson(scope: ImportScope = 'todo'): string {
    const s = this.state();
    if (scope === 'emergencias') {
      return JSON.stringify({ v: SCHEMA_VERSION, kind: 'emergencies', edits: s.edits, emergencies: s.emergencies, inPlan: s.inPlan, removed: s.removed, kits: s.kits, notices: s.notices }, null, 2);
    }
    return JSON.stringify({ ...s, kind: 'full' }, null, 2);
  }

  /**
   * Importa una copia. «emergencias» solo sustituye las emergencias (y mi plan); «todo» sustituye también los datos de Hoy.
   * Los ajustes del dispositivo (ahorro de batería) no se tocan. Devuelve un texto de error o null si fue bien.
   */
  importJson(text: string, scope: ImportScope = 'todo'): string | null {
    try {
      const data: unknown = JSON.parse(text);
      if (!isObj(data)) return 'El archivo no es una copia válida.';
      if (typeof data['v'] === 'number' && data['v'] > SCHEMA_VERSION) return 'Este archivo es de una versión más nueva de la app. Actualiza la app para importarlo.';
      const incoming = normalize(data);
      const onlyEmergencies = data['kind'] === 'emergencies';
      if (scope === 'todo' && onlyEmergencies) return 'Este archivo solo contiene emergencias. Elige «Solo emergencias» para importarlo.';
      savePre(JSON.stringify(this.state()));
      this.state.update((s) => {
        const emerg = {
          edits: incoming.edits,
          emergencies: incoming.emergencies,
          inPlan: Array.isArray(data['inPlan']) ? incoming.inPlan : s.inPlan,
          removed: incoming.removed,
          kits: incoming.kits,
          notices: isObj(data['notices']) ? incoming.notices : s.notices,
          kitType: incoming.kits.some((k) => k.id === s.kitType) || ['home72', 'home14', 'bag'].includes(s.kitType) ? s.kitType : 'home72',
          checks: Object.fromEntries(Object.entries(s.checks).filter(([k]) => !k.includes(':alerta:') && !k.includes(':emergencia:') && !k.includes(':material:'))),
        };
        if (scope === 'emergencias') {
          const known = new Set(incoming.emergencies.map((e) => e.id));
          return { ...s, ...emerg, prep: { ...s.prep, revisadas: Object.fromEntries(Object.entries(s.prep.revisadas).filter(([k]) => !k.startsWith('x') || known.has(k))) }, active: null, mode: 'prep' };
        }
        return { ...incoming, saver: s.saver, theme: s.theme, lastExport: s.lastExport };
      });
      return null;
    } catch {
      return 'El archivo no es una copia válida.';
    }
  }

  /** Anota que se acaba de exportar una copia completa. */
  markExported(): void { this.patch({ lastExport: Date.now() }); }

  resetAll(): void {
    if (this.loadProblem()) { this.discardUnreadable(); return; }
    clearSnapshots();
    this.state.set(structuredClone(DEFAULT_STATE));
  }
}
