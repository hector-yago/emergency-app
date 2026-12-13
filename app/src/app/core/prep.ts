import { Emergency, needsKit, resolveAll } from './emergencies';
import { kitProgress } from './kit';
import { AppState, PrepState } from './models';

export type PrepPhaseId = 1 | 2 | 3;

export interface PrepPhase {
  id: PrepPhaseId;
  title: string;
  hint: string;
  done: number;
  total: number;
  pct: number;
  complete: boolean;
}

export const BASE_SECTIONS: { key: keyof Omit<PrepState, 'revisadas'>; icon: string; title: string; hint: string }[] = [
  { key: 'hogar', icon: 'users', title: 'Mi hogar', hint: 'Quiénes sois: de aquí salen las cantidades' },
  { key: 'vivienda', icon: 'building', title: 'Vivienda', hint: 'Tipo de vivienda y coche' },
  { key: 'contactos', icon: 'pin', title: 'Puntos de encuentro', hint: 'Tu nombre y dónde quedáis' },
  { key: 'tarjeta', icon: 'idcard', title: 'Tarjeta de emergencia', hint: 'Datos médicos y contactos' },
];

const mk = (id: PrepPhaseId, title: string, hint: string, done: number, total: number): PrepPhase => ({
  id, title, hint, done, total,
  pct: total ? Math.round((done / total) * 100) : 100,
  complete: done >= total,
});

/** Emergencias de mi plan (las que hay que revisar en la fase 3). */
export const planEmergencies = (s: AppState) => resolveAll(s).filter((e) => e.inPlan);

/** Una emergencia está completa si se ha revisado y, cuando hay que salir de casa, tiene un kit elegido. */
export const emergencyDone = (s: AppState, e: Emergency): boolean => !!s.prep.revisadas[e.id] && !needsKit(e);

/** Avance de las tres fases de Preparación. Todo se deriva del estado: no hay nada que sincronizar. */
export function prepPhases(s: AppState): PrepPhase[] {
  const base = BASE_SECTIONS.filter((b) => s.prep[b.key]).length;
  const kit = kitProgress(s, 'home72');
  const mine = planEmergencies(s);
  const rev = mine.filter((e) => emergencyDone(s, e)).length;
  return [
    mk(1, 'Base del hogar', 'Tu hogar, vivienda, puntos de encuentro y tarjeta', base, BASE_SECTIONS.length),
    mk(2, 'Material común', 'Lo que conviene tener siempre en casa', kit.got, kit.total),
    mk(3, 'Por emergencia', 'Fases y material de cada emergencia de tu plan', rev, mine.length),
  ];
}

/** Primera fase sin completar, o null si todo está completo. */
export const currentPrepPhase = (s: AppState): PrepPhaseId | null => prepPhases(s).find((p) => !p.complete)?.id ?? null;

/** Porcentaje global: elementos hechos entre elementos totales de las tres fases. */
export function prepOverall(s: AppState): { done: number; total: number; pct: number; complete: boolean } {
  const ph = prepPhases(s);
  const done = ph.reduce((a, p) => a + p.done, 0);
  const total = ph.reduce((a, p) => a + p.total, 0);
  return { done, total, pct: total ? Math.round((done / total) * 100) : 100, complete: ph.every((p) => p.complete) };
}
