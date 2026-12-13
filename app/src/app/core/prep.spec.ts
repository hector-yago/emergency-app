import { kitItems, kitKey } from './kit';
import { AppState } from './models';
import { BASE_SECTIONS, currentPrepPhase, planEmergencies, prepOverall, prepPhases } from './prep';
import { DEFAULT_STATE } from './store';

const fresh = (): AppState => structuredClone(DEFAULT_STATE);

/** Estado con todo completado. */
function complete(): AppState {
  const s = fresh();
  for (const b of BASE_SECTIONS) s.prep[b.key] = true;
  for (const i of kitItems(s, 'home72')) s.kit[kitKey('home72', i.id)] = true;
  for (const e of planEmergencies(s)) s.prep.revisadas[e.id] = true;
  // el incendio en casa exige salir: sin kit no se completa
  s.kits = [{ id: 'k1', name: 'Mochila', icon: '🎒', base: 'bag' }];
  s.edits['incendio_vivienda'] = { kit: 'k1' };
  return s;
}

describe('fases de preparación', () => {
  it('empieza en la fase 1 con 0 %', () => {
    const s = fresh();
    expect(currentPrepPhase(s)).toBe(1);
    const o = prepOverall(s);
    expect(o.pct).toBe(0);
    expect(o.complete).toBe(false);
    expect(prepPhases(s).map((p) => p.id)).toEqual([1, 2, 3]);
  });

  it('avanza a la fase 2 al completar la base del hogar', () => {
    const s = fresh();
    for (const b of BASE_SECTIONS) s.prep[b.key] = true;
    expect(prepPhases(s)[0].complete).toBe(true);
    expect(currentPrepPhase(s)).toBe(2);
  });

  it('la fase 2 se completa con el kit de 72 h y la 3 con las emergencias revisadas', () => {
    const s = fresh();
    for (const b of BASE_SECTIONS) s.prep[b.key] = true;
    for (const i of kitItems(s, 'home72')) s.kit[kitKey('home72', i.id)] = true;
    expect(prepPhases(s)[1].complete).toBe(true);
    expect(currentPrepPhase(s)).toBe(3);
    s.prep.revisadas['apagon'] = true;
    expect(prepPhases(s)[2].done).toBe(1);
  });

  it('con todo completo está al 100 % y no hay fase pendiente', () => {
    const s = complete();
    expect(currentPrepPhase(s)).toBeNull();
    expect(prepOverall(s)).toMatchObject({ pct: 100, complete: true });
  });

  it('volver a cambiar algo anterior reabre su fase', () => {
    const s = complete();
    s.prep.hogar = false;
    expect(currentPrepPhase(s)).toBe(1);
    expect(prepOverall(s).complete).toBe(false);
  });

  it('solo cuentan las emergencias del plan', () => {
    const s = complete();
    s.inPlan = s.inPlan.filter((id) => id !== 'apagon');
    expect(planEmergencies(s).some((e) => e.id === 'apagon')).toBe(false);
    s.inPlan = [];
    expect(prepPhases(s)[2]).toMatchObject({ total: 0, complete: true, pct: 100 });
  });
});
