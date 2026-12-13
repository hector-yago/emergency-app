import { AppState, CustomEmergency, EmergencyEdit, Phase } from './models';
import { phaseItems } from './content';
import { kitExists } from './kit';
import { SourceId } from './sources';
import { THREATS, Threat, phaseNames } from './threats';

/** Emergencias que forman parte del plan por defecto: las más probables en Guadalajara. */
export const DEFAULT_PLAN: string[] = [
  'apagon', 'agua', 'inundacion', 'calor', 'frio', 'incendio_vivienda', 'terremoto', 'pandemia',
];

/** Emergencias en las que, por defecto, suele hacer falta salir de casa (el usuario puede cambiarlo). */
export const LEAVE_DEFAULT = new Set(['incendio_vivienda', 'incendio_forestal', 'gas', 'evacuacion', 'quimico', 'nuclear', 'volcan']);

/** Emergencia ya combinada: valores por defecto + ediciones del usuario. */
export interface Emergency {
  id: string;
  icon: string;
  name: string;
  summary: string;
  /** Qué hacer respecto a salir de casa. */
  leave: string;
  /** Si en esta emergencia puede hacer falta salir de casa. */
  leaveNeeded: boolean;
  /** Kit elegido para llevar al salir (null si no hay o ya no existe). */
  kit: string | null;
  /** Puntos de encuentro propuestos (solo los que existen). */
  points: string[];
  leaveNotify: boolean;
  leaveMessage: string;
  alerta: Phase[];
  emergencia: Phase[];
  material: string[];
  custom: boolean;
  /** El usuario ha cambiado algo respecto a los valores por defecto. */
  edited: boolean;
  inPlan: boolean;
  refs?: SourceId[];
  source?: string;
  unsourced?: string;
}

const WHEN: Record<string, string> = {
  Antes: 'Cuando hay un aviso o un riesgo próximo.',
  Durante: 'Cuando está ocurriendo.',
  Después: 'Cuando el peligro ha pasado.',
};

export const slug = (s: string): string =>
  s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'fase';

export function newPhase(name = 'Nueva fase'): Phase {
  return { id: 'f' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), name, when: '', notes: '', steps: [], notify: false, message: '' };
}

/** Fases por defecto de una emergencia integrada: «Antes» pasa a ser la fase de alerta; el resto, de emergencia. */
export function defaultPhases(t: Threat, s: AppState): { alerta: Phase[]; emergencia: Phase[] } {
  // Por defecto se propone avisar a la familia en la primera fase de cada modo (al activarlo).
  const mk = (name: string, i: number): Phase => ({
    id: slug(name), name, when: WHEN[name] ?? '', notes: '', steps: phaseItems(t, name, s), notify: i === 0, message: '',
  });
  const names = phaseNames(t);
  const hasAlert = names.includes('Antes');
  return {
    alerta: hasAlert ? [mk('Antes', 0)] : [],
    emergencia: names.filter((n) => n !== 'Antes').map((n, i) => mk(n, i)),
  };
}

const samePhases = (a: Phase[], b: Phase[]): boolean => JSON.stringify(a) === JSON.stringify(b);

const differs = (t: Threat, e: EmergencyEdit, d: { alerta: Phase[]; emergencia: Phase[] }): boolean =>
  !!(
    (e.alerta && !samePhases(e.alerta, d.alerta)) ||
    (e.emergencia && !samePhases(e.emergencia, d.emergencia)) ||
    (e.material && e.material.length > 0) ||
    (e.icon !== undefined && e.icon !== t.icon) ||
    (e.name !== undefined && e.name !== t.name) ||
    (e.summary !== undefined && e.summary !== t.summary) ||
    (e.leaveText !== undefined && e.leaveText !== t.leave) ||
    (e.leaveNeeded !== undefined && e.leaveNeeded !== LEAVE_DEFAULT.has(t.id)) ||
    (e.kit != null) ||
    (e.points !== undefined && e.points.length > 0) ||
    (e.leaveNotify !== undefined && e.leaveNotify !== true) ||
    (e.leaveMessage !== undefined && e.leaveMessage !== '')
  );

/** ¿Difiere de los valores por defecto? (para mostrar «Personalizada» solo si hay cambios reales). */
export const isCustomized = (t: Threat, s: AppState): boolean => !!s.edits[t.id] && differs(t, s.edits[t.id], defaultPhases(t, s));

const livePoints = (s: AppState, ids: string[]): string[] => ids.filter((id) => s.points.some((p) => p.id === id));

const OWN_LEAVE = 'Sigue las indicaciones de las autoridades. Si hay que salir, usa tu plan de salida asistida.';

/** Todas las emergencias (integradas no eliminadas y propias) con las ediciones del usuario aplicadas. */
export function resolveAll(s: AppState): Emergency[] {
  const plan = new Set(s.inPlan);
  const gone = new Set(s.removed);
  const built = THREATS.filter((t) => !gone.has(t.id)).map((t): Emergency => {
    const d = defaultPhases(t, s);
    const e = s.edits[t.id] ?? {};
    return {
      id: t.id, icon: e.icon ?? t.icon, name: e.name ?? t.name, summary: e.summary ?? t.summary,
      leave: e.leaveText ?? t.leave,
      leaveNeeded: e.leaveNeeded ?? LEAVE_DEFAULT.has(t.id),
      kit: kitExists(s, e.kit ?? null) ? (e.kit ?? null) : null,
      points: livePoints(s, e.points ?? []),
      leaveNotify: e.leaveNotify ?? true,
      leaveMessage: e.leaveMessage ?? '',
      alerta: e.alerta ?? d.alerta,
      emergencia: e.emergencia ?? d.emergencia,
      material: e.material ?? [],
      custom: false,
      edited: differs(t, e, d),
      inPlan: plan.has(t.id),
      refs: t.refs, source: t.source, unsourced: t.unsourced,
    };
  });
  const own = s.emergencies.map((c: CustomEmergency): Emergency => ({
    id: c.id, icon: c.icon, name: c.name, summary: c.summary,
    leave: c.leaveText || OWN_LEAVE, leaveNeeded: c.leaveNeeded,
    kit: kitExists(s, c.kit) ? c.kit : null,
    points: livePoints(s, c.points),
    leaveNotify: c.leaveNotify,
    leaveMessage: c.leaveMessage,
    alerta: c.alerta, emergencia: c.emergencia, material: c.material,
    custom: true, edited: false, inPlan: plan.has(c.id),
  }));
  return built.concat(own);
}

export const emergencyById = (s: AppState, id: string | null): Emergency | undefined =>
  id ? resolveAll(s).find((e) => e.id === id) : undefined;

/** Emergencias integradas que el usuario ha eliminado (para poder restaurarlas). */
export const removedEmergencies = (s: AppState): Threat[] => THREATS.filter((t) => s.removed.includes(t.id));

/** Hay que salir de casa y no se ha elegido ningún kit: la emergencia no puede darse por completada. */
export const needsKit = (e: Emergency): boolean => e.leaveNeeded && !e.kit;

export const checkKey = (id: string, kind: 'alerta' | 'emergencia', phaseId: string, i: number): string =>
  `${id}:${kind}:${phaseId}:${i}`;
export const materialKey = (id: string, i: number): string => `${id}:material:${i}`;
