import { DEFAULT_STATE } from './store';
import { AppState } from './models';
import { DEFAULT_PLAN, defaultPhases, emergencyById, isCustomized, newPhase, resolveAll, slug } from './emergencies';
import { THREATS, threatById } from './threats';

const state = (p: Partial<AppState> = {}): AppState => ({ ...structuredClone(DEFAULT_STATE), ...p });

describe('emergencias', () => {
  it('hay una emergencia por amenaza integrada y las del plan por defecto existen', () => {
    const all = resolveAll(state());
    expect(all).toHaveLength(THREATS.length);
    for (const id of DEFAULT_PLAN) expect(all.find((e) => e.id === id), id).toBeTruthy();
    expect(all.filter((e) => e.inPlan).map((e) => e.id).sort()).toEqual([...DEFAULT_PLAN].sort());
  });

  it('«Antes» pasa a ser la fase de alerta y el resto, de emergencia', () => {
    const d = defaultPhases(threatById('inundacion'), state());
    expect(d.alerta.map((p) => p.name)).toEqual(['Antes']);
    expect(d.emergencia.map((p) => p.name)).toEqual(['Durante', 'Después']);
    expect(d.alerta[0].when).toContain('aviso');
    expect(d.alerta[0].steps.length).toBeGreaterThan(1);
  });

  it('si no hay «Antes», no se inventa una fase de alerta', () => {
    const d = defaultPhases(threatById('apagon'), state());
    expect(d.alerta).toEqual([]);
    expect(d.emergencia[0].name).toBe('Ahora');
  });

  it('las ediciones sustituyen a los valores por defecto y se detectan como personalizadas', () => {
    const base = state();
    expect(isCustomized(threatById('apagon'), base)).toBe(false);
    const edited = state({ edits: { apagon: { emergencia: [{ ...newPhase('Solo una'), steps: ['x'] }] } } });
    const e = emergencyById(edited, 'apagon')!;
    expect(e.emergencia.map((p) => p.name)).toEqual(['Solo una']);
    expect(e.edited).toBe(true);
    expect(isCustomized(threatById('apagon'), edited)).toBe(true);
    // una edición idéntica al valor por defecto no cuenta como personalizada
    const same = state({ edits: { apagon: { emergencia: defaultPhases(threatById('apagon'), base).emergencia } } });
    expect(emergencyById(same, 'apagon')!.edited).toBe(false);
  });

  it('incluye las emergencias propias', () => {
    const s = state({
      emergencies: [{ id: 'x1', icon: '🌪️', name: 'Tornado', summary: '', leaveText: '', leaveNeeded: false, kit: null, points: [], leaveNotify: true, leaveMessage: '', alerta: [newPhase('Aviso')], emergencia: [], material: ['Casco'] }],
      inPlan: ['x1'],
    });
    const e = emergencyById(s, 'x1')!;
    expect(e).toMatchObject({ custom: true, inPlan: true, name: 'Tornado', material: ['Casco'] });
    expect(emergencyById(s, 'no-existe')).toBeUndefined();
    expect(emergencyById(s, null)).toBeUndefined();
  });

  it('genera identificadores de fase', () => {
    expect(slug('Primeras 4 h')).toBe('primeras-4-h');
    expect(slug('¡¡')).toBe('fase');
    expect(newPhase().id).toMatch(/^f/);
  });
});
