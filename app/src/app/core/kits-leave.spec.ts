import { TestBed } from '@angular/core/testing';
import { LEAVE_DEFAULT, emergencyById, needsKit, removedEmergencies, resolveAll } from './emergencies';
import { kitBase, kitExists, kitItems, kitList } from './kit';
import { BASE_SECTIONS, currentPrepPhase, emergencyDone, planEmergencies, prepPhases } from './prep';
import { DEFAULT_STATE, Store, normalize } from './store';
import { THREATS } from './threats';
import { AppState } from './models';

const fresh = (): AppState => structuredClone(DEFAULT_STATE);

describe('kits propios y salir de casa', () => {
  let store: Store;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({});
    store = TestBed.inject(Store);
  });

  it('la lista de kits incluye los integrados y los propios, con su plantilla', () => {
    const id = store.addKit('🧰', 'Kit del coche', 'bag')!;
    const list = kitList(store.state());
    expect(list.map((k) => k.id)).toEqual(['home72', 'home14', 'bag', id]);
    expect(list[3]).toMatchObject({ label: 'Kit del coche', custom: true, base: 'bag' });
    expect(kitBase(store.state(), id)).toBe('bag');
    expect(kitExists(store.state(), id)).toBe(true);
    expect(kitExists(store.state(), 'no-existe')).toBe(false);
    expect(kitExists(store.state(), null)).toBe(false);
    // una mochila propia usa los elementos ligeros de la plantilla
    expect(kitItems(store.state(), id).map((i) => i.id)).toEqual(kitItems(store.state(), 'bag').map((i) => i.id));
    expect(store.addKit('🧰', '  ', 'bag')).toBeNull();
  });

  it('un kit propio tiene sus propias marcas y cantidades', () => {
    const id = store.addKit('🧰', 'Kit', 'home72')!;
    store.setKitType(id);
    store.toggleKit(`${id}:agua`, true);
    store.adjustQty('agua', 5);
    expect(store.state().qty[`${id}:agua`]).toBeGreaterThan(0);
    expect(store.state().kit['home72:agua']).toBeUndefined();
    store.updateKit(id, { name: 'Kit nuevo', icon: '🧯' });
    expect(store.state().kits[0]).toMatchObject({ name: 'Kit nuevo', icon: '🧯' });
  });

  it('eliminar un kit lo quita de las emergencias y limpia sus datos', () => {
    const id = store.addKit('🧰', 'Kit', 'home72')!;
    store.setKitType(id);
    store.toggleKit(`${id}:agua`, true);
    store.setLeave('apagon', { needed: true, kit: id });
    const own = store.addEmergency('🌪️', 'Tornado')!;
    store.setLeave(own, { needed: true, kit: id });
    expect(emergencyById(store.state(), 'apagon')!.kit).toBe(id);
    store.deleteKit(id);
    expect(store.state().kits).toEqual([]);
    expect(store.state().kitType).toBe('home72');
    expect(store.state().kit[`${id}:agua`]).toBeUndefined();
    expect(emergencyById(store.state(), 'apagon')!.kit).toBeNull();
    expect(emergencyById(store.state(), own)!.kit).toBeNull();
  });

  it('las emergencias integradas tienen por defecto si hay que salir y se puede cambiar', () => {
    const s = store.state();
    for (const t of THREATS) expect(emergencyById(s, t.id)!.leaveNeeded, t.id).toBe(LEAVE_DEFAULT.has(t.id));
    expect(emergencyById(s, 'incendio_vivienda')!.leaveNeeded).toBe(true);
    expect(emergencyById(s, 'apagon')!.leaveNeeded).toBe(false);
    store.setLeave('apagon', { needed: true, text: 'Ve a casa de un familiar' });
    expect(emergencyById(store.state(), 'apagon')).toMatchObject({ leaveNeeded: true, leave: 'Ve a casa de un familiar', edited: true });
    store.setLeave('apagon', { needed: false, text: THREATS.find((t) => t.id === 'apagon')!.leave });
    expect(emergencyById(store.state(), 'apagon')!.edited).toBe(false);
  });

  it('si hay que salir y no hay kit, la emergencia no se puede completar', () => {
    const s = fresh();
    s.prep.revisadas['incendio_vivienda'] = true;
    s.prep.revisadas['apagon'] = true;
    const inc = emergencyById(s, 'incendio_vivienda')!;
    expect(needsKit(inc)).toBe(true);
    expect(emergencyDone(s, inc)).toBe(false);
    expect(emergencyDone(s, emergencyById(s, 'apagon')!)).toBe(true);
    s.kits = [{ id: 'k1', name: 'Kit', icon: '🎒', base: 'bag' }];
    s.edits['incendio_vivienda'] = { kit: 'k1' };
    expect(emergencyDone(s, emergencyById(s, 'incendio_vivienda')!)).toBe(true);
    // un kit que ya no existe vuelve a bloquear
    s.kits = [];
    expect(needsKit(emergencyById(s, 'incendio_vivienda')!)).toBe(true);
  });

  it('la fase 3 de preparación no se completa con una emergencia que exige kit sin elegirlo', () => {
    const s = fresh();
    for (const b of BASE_SECTIONS) s.prep[b.key] = true;
    for (const i of kitItems(s, 'home72')) s.kit[`home72:${i.id}`] = true;
    for (const e of planEmergencies(s)) s.prep.revisadas[e.id] = true;
    expect(prepPhases(s)[2]).toMatchObject({ done: planEmergencies(s).length - 1, complete: false });
    expect(currentPrepPhase(s)).toBe(3);
    s.kits = [{ id: 'k1', name: 'Kit', icon: '🎒', base: 'bag' }];
    s.edits['incendio_vivienda'] = { kit: 'k1' };
    expect(currentPrepPhase(s)).toBeNull();
  });

  it('eliminar una emergencia integrada la oculta, se puede restaurar y las propias se borran', () => {
    store.setInfo('apagon', { name: 'Corte de luz' });
    store.deleteEmergency('apagon');
    expect(resolveAll(store.state()).some((e) => e.id === 'apagon')).toBe(false);
    expect(store.state().inPlan).not.toContain('apagon');
    expect(removedEmergencies(store.state()).map((t) => t.id)).toEqual(['apagon']);
    expect(store.state().edits['apagon']).toBeUndefined();
    store.restoreEmergency('apagon');
    expect(emergencyById(store.state(), 'apagon')!.name).toBe('Apagón');
    expect(emergencyById(store.state(), 'apagon')!.inPlan).toBe(false);
    store.setInPlan('apagon', true);
    expect(planEmergencies(store.state()).some((e) => e.id === 'apagon')).toBe(true);
  });

  it('edita icono, título y descripción de una integrada y de una propia', () => {
    store.setInfo('apagon', { icon: '💡', name: 'Corte de luz', summary: 'Sin luz' });
    expect(emergencyById(store.state(), 'apagon')).toMatchObject({ icon: '💡', name: 'Corte de luz', summary: 'Sin luz', edited: true });
    store.setInfo('apagon', { name: '   ' });
    expect(emergencyById(store.state(), 'apagon')!.name).toBe('Corte de luz');
    store.resetEmergency('apagon');
    expect(emergencyById(store.state(), 'apagon')!.name).toBe('Apagón');
    const id = store.addEmergency('🌪️', 'Tornado')!;
    store.setInfo(id, { summary: 'Viento fuerte', icon: '🌀' });
    expect(emergencyById(store.state(), id)).toMatchObject({ summary: 'Viento fuerte', icon: '🌀', name: 'Tornado' });
    store.setLeave(id, { needed: true, text: 'Al sótano', kit: null });
    expect(emergencyById(store.state(), id)).toMatchObject({ leaveNeeded: true, leave: 'Al sótano' });
  });

  it('las copias incluyen kits, emergencias eliminadas y ediciones de salida', () => {
    const k = store.addKit('🧰', 'Kit del coche', 'bag')!;
    store.setLeave('incendio_vivienda', { kit: k });
    store.deleteEmergency('volcan');
    store.setInfo('apagon', { name: 'Corte de luz' });
    const json = store.exportJson('emergencias');
    const data = JSON.parse(json);
    expect(data.kits).toHaveLength(1);
    expect(data.removed).toEqual(['volcan']);
    store.resetAll();
    expect(store.importJson(json, 'emergencias')).toBeNull();
    expect(store.state().kits[0].name).toBe('Kit del coche');
    expect(store.state().removed).toEqual(['volcan']);
    expect(emergencyById(store.state(), 'incendio_vivienda')!.kit).toBe(k);
    expect(emergencyById(store.state(), 'apagon')!.name).toBe('Corte de luz');
  });

  it('normaliza kits, eliminadas y datos de salida de copias externas', () => {
    const s = normalize({
      kits: [{ id: 'k1', name: 'N'.repeat(100), icon: '🎒', base: 'raro' }, 5],
      kitType: 'k1',
      removed: ['apagon', 3],
      edits: { apagon: { kit: 'k1', leaveNeeded: true, leaveText: 'x'.repeat(2000), name: 'A', icon: 'I', summary: 'S' }, agua: { kit: null } },
      emergencies: [{ name: 'T', leaveNeeded: true, kit: 'k1', leaveText: 'hola' }],
    });
    expect(s.kits).toHaveLength(1);
    expect(s.kits[0]).toMatchObject({ base: 'home72' });
    expect(s.kits[0].name).toHaveLength(60);
    expect(s.kitType).toBe('k1');
    expect(s.removed).toEqual(['apagon']);
    expect(s.edits['apagon']).toMatchObject({ kit: 'k1', leaveNeeded: true, name: 'A', icon: 'I', summary: 'S' });
    expect(s.edits['apagon'].leaveText).toHaveLength(1000);
    expect(s.edits['agua'].kit).toBeNull();
    expect(s.emergencies[0]).toMatchObject({ leaveNeeded: true, kit: 'k1', leaveText: 'hola' });
    expect(normalize({ kitType: 'no-existe' }).kitType).toBe('home72');
    expect(normalize({ kitType: 'bag' }).kitType).toBe('bag');
  });
});
