import { TestBed } from '@angular/core/testing';
import { Store, normalize } from './store';

describe('Store: modos, emergencias y copias', () => {
  let store: Store;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({});
    store = TestBed.inject(Store);
  });

  it('cambia de modo y borra la emergencia activa al volver a Preparación', () => {
    store.setMode('alerta', 'inundacion');
    expect(store.state()).toMatchObject({ mode: 'alerta', active: 'inundacion' });
    store.setMode('prep', 'inundacion');
    expect(store.state()).toMatchObject({ mode: 'prep', active: null });
  });

  it('marca apartados de la fase 1 y emergencias revisadas', () => {
    store.setPrepFlag('hogar', true);
    store.setReviewed('apagon', true);
    expect(store.state().prep.hogar).toBe(true);
    expect(store.state().prep.revisadas['apagon']).toBe(true);
    store.setReviewed('apagon', false);
    expect(store.state().prep.revisadas['apagon']).toBe(false);
  });

  it('crea, edita y elimina una emergencia propia', () => {
    expect(store.addEmergency('🌪️', '   ')).toBeNull();
    const id = store.addEmergency('🌪️', 'Tornado')!;
    expect(store.state().inPlan).toContain(id);
    const e = store.state().emergencies[0];
    expect(e).toMatchObject({ icon: '🌪️', name: 'Tornado' });
    expect(e.alerta).toHaveLength(1);
    expect(e.emergencia).toHaveLength(1);
    store.setInfo(id, { name: 'Tornado fuerte', icon: '🌀' });
    expect(store.state().emergencies[0]).toMatchObject({ name: 'Tornado fuerte', icon: '🌀' });
    store.setPhases(id, 'emergencia', [{ id: 'a', name: 'Ya', when: 'ahora', notes: '', steps: ['Refúgiate'], notify: false, message: '' }]);
    store.setMaterial(id, ['Casco', '  ', 'Linterna']);
    expect(store.state().emergencies[0].emergencia[0].steps).toEqual(['Refúgiate']);
    expect(store.state().emergencies[0].material).toEqual(['Casco', 'Linterna']);
    store.setMode('emergencia', id);
    store.setReviewed(id, true);
    store.deleteEmergency(id);
    expect(store.state().emergencies).toHaveLength(0);
    expect(store.state().inPlan).not.toContain(id);
    expect(store.state().prep.revisadas[id]).toBeUndefined();
    expect(store.state()).toMatchObject({ mode: 'prep', active: null });
  });

  it('edita una emergencia integrada, borra sus marcas y se puede restaurar', () => {
    store.toggleCheck('apagon:emergencia:ahora:0', true);
    store.toggleCheck('inundacion:alerta:antes:0', true);
    store.setPhases('apagon', 'emergencia', [{ id: 'x', name: 'Mía', when: '', notes: '', steps: ['a'], notify: false, message: '' }]);
    expect(store.state().edits['apagon'].emergencia).toHaveLength(1);
    expect(store.state().checks['apagon:emergencia:ahora:0']).toBeUndefined();
    expect(store.state().checks['inundacion:alerta:antes:0']).toBe(true);
    store.resetEmergency('apagon');
    expect(store.state().edits['apagon']).toBeUndefined();
  });

  it('añade y quita emergencias del plan sin duplicar', () => {
    store.setInPlan('volcan', true);
    store.setInPlan('volcan', true);
    expect(store.state().inPlan.filter((x) => x === 'volcan')).toHaveLength(1);
    store.setInPlan('volcan', false);
    expect(store.state().inPlan).not.toContain('volcan');
  });

  it('exporta solo emergencias sin datos personales', () => {
    store.setCard('notas', 'dato personal');
    store.setHome('casa');
    store.addEmergency('🌪️', 'Tornado');
    const json = store.exportJson('emergencias');
    const data = JSON.parse(json);
    expect(data.kind).toBe('emergencies');
    expect(data.emergencies).toHaveLength(1);
    expect(json).not.toContain('dato personal');
    expect(data.home).toBeUndefined();
  });

  it('importa solo emergencias sin tocar los datos de Hoy', () => {
    const id = store.addEmergency('🌪️', 'Tornado')!;
    store.setPhases('apagon', 'emergencia', [{ id: 'x', name: 'Mía', when: '', notes: '', steps: ['a'], notify: false, message: '' }]);
    const json = store.exportJson('emergencias');
    store.resetAll();
    store.setHome('casa');
    store.setCard('notas', 'mis datos');
    expect(store.importJson(json, 'emergencias')).toBeNull();
    expect(store.state().emergencies.map((e) => e.id)).toEqual([id]);
    expect(store.state().edits['apagon'].emergencia![0].name).toBe('Mía');
    expect(store.state().home).toBe('casa');
    expect(store.state().card.notas).toBe('mis datos');
  });

  it('importar solo emergencias desde una copia completa ignora los datos de Hoy', () => {
    store.setFloor(3);
    store.setHome('casa');
    store.setCard('notas', 'dato');
    const full = store.exportJson('todo');
    store.resetAll();
    expect(store.importJson(full, 'emergencias')).toBeNull();
    expect(store.state().home).toBe('piso');
    expect(store.state().card.notas).toBe('');
  });

  it('importa también los datos de Hoy y conserva el ahorro de batería del dispositivo', () => {
    store.setHome('casa');
    store.setPrepFlag('hogar', true);
    const full = store.exportJson('todo');
    store.resetAll();
    store.setSaver(true);
    expect(store.importJson(full, 'todo')).toBeNull();
    expect(store.state().home).toBe('casa');
    expect(store.state().prep.hogar).toBe(true);
    expect(store.state().saver).toBe(true);
  });

  it('rechaza importar con «todo» un archivo que solo trae emergencias', () => {
    const only = store.exportJson('emergencias');
    expect(store.importJson(only, 'todo')).toContain('solo contiene emergencias');
  });

  it('normaliza copias antiguas sin los campos nuevos', () => {
    const s = normalize({ v: 1, hh: { adultos: 2 }, home: 'chalet' });
    expect(s.mode).toBe('prep');
    expect(s.prep.hogar).toBe(false);
    expect(s.inPlan).toContain('apagon');
    expect(s.edits).toEqual({});
  });

  it('sanea emergencias y ediciones importadas', () => {
    const s = normalize({
      mode: 'otro',
      edits: { apagon: { emergencia: [{ name: 'N'.repeat(200), steps: [1, 'ok', 'x'.repeat(900)] }, 'basura'] }, malo: 5 },
      emergencies: [{ name: 'T', alerta: 'no', emergencia: [{}] }, 7],
      inPlan: ['apagon', 3],
    });
    expect(s.mode).toBe('prep');
    expect(s.edits['apagon'].emergencia).toHaveLength(1);
    expect(s.edits['apagon'].emergencia![0].name).toHaveLength(60);
    expect(s.edits['apagon'].emergencia![0].steps).toHaveLength(2);
    expect(s.edits['apagon'].emergencia![0].steps[1]).toHaveLength(400);
    expect(s.edits['malo']).toBeUndefined();
    expect(s.emergencies).toHaveLength(1);
    expect(s.emergencies[0].alerta).toEqual([]);
    expect(s.emergencies[0].emergencia[0].name).toBe('Fase');
    expect(s.inPlan).toEqual(['apagon']);
  });
});
