import { TestBed } from '@angular/core/testing';
import { DEFAULT_STATE, SCHEMA_VERSION, STORAGE_KEY, Store, normalize } from './store';

describe('normalize', () => {
  it('el tema es auto por defecto y solo acepta claro u oscuro', () => {
    expect(normalize({}).theme).toBe('auto');
    expect(normalize({ theme: 'dark' }).theme).toBe('dark');
    expect(normalize({ theme: 'light' }).theme).toBe('light');
    expect(normalize({ theme: 'rojo' }).theme).toBe('auto');
  });

  it('devuelve el estado por defecto ante datos no válidos', () => {
    expect(normalize(null)).toEqual(DEFAULT_STATE);
    expect(normalize('x')).toEqual(DEFAULT_STATE);
    expect(normalize([1, 2])).toEqual(DEFAULT_STATE);
  });

  it('corrige valores fuera de rango y tipos incorrectos', () => {
    const s = normalize({
      hh: { adultos: 99, jovenes: -4, ninos: 'x', mascotas: 50 },
      home: 'castillo',
      kitType: 'otro',
      custom: [{ n: 'A'.repeat(200), u: 'u'.repeat(50), q: 1e12 }, 'basura'],
      qty: { ok: 3, mal: 'x' },
      timers: { a: 123, b: 'x', c: null },
    });
    expect(s.hh.adultos).toBe(12);
    expect(s.hh.jovenes).toBe(0);
    expect(s.hh.ninos).toBe(0);
    expect(s.hh.mascotas).toBe(6);
    expect(s.home).toBe('piso');
    expect(s.floor).toBe(1);
    expect(s.kitType).toBe('home72');
    expect(s.custom).toHaveLength(1);
    expect(s.custom[0].n).toHaveLength(60);
    expect(s.custom[0].u).toHaveLength(10);
    expect(s.custom[0].q).toBe(100000);
    expect(s.qty).toEqual({ ok: 3 });
    expect(s.timers).toEqual({ a: 123, c: null });
  });

  it('garantiza al menos una persona', () => {
    const s = normalize({ hh: { adultos: 0 } });
    expect(s.hh.adultos).toBe(1);
  });
});

describe('Store', () => {
  let store: Store;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({});
    store = TestBed.inject(Store);
  });

  it('cambia el hogar con límites y reinicia cantidades editadas', () => {
    store.state.update((s) => ({ ...s, qty: { 'home72:agua': 9 } }));
    store.changeHousehold('ninos', 1);
    expect(store.state().hh.ninos).toBe(1);
    expect(store.state().qty).toEqual({});
    store.changeHousehold('ninos', -5);
    expect(store.state().hh.ninos).toBe(0);
    store.changeHousehold('mascotas', 100);
    expect(store.state().hh.mascotas).toBe(6);
  });

  it('no permite dejar el hogar sin personas', () => {
    store.changeHousehold('adultos', -10);
    expect(store.state().hh.adultos).toBe(1);
  });

  it('añade, ajusta, oculta y elimina elementos del kit', () => {
    expect(store.addCustom('  ', 'uds', 1)).toBe(false);
    expect(store.addCustom('Gafas', '', 0)).toBe(true);
    const c = store.state().custom[0];
    expect(c).toMatchObject({ n: 'Gafas', u: 'uds', q: 1 });
    store.adjustQty(c.id, 2);
    expect(store.state().qty[`home72:${c.id}`]).toBe(3);
    store.hideItem('radio');
    expect(store.state().hidden['radio']).toBe(true);
    store.restoreHidden();
    expect(store.state().hidden).toEqual({});
    store.deleteCustom(c.id);
    expect(store.state().custom).toHaveLength(0);
  });

  it('exporta e importa datos y rechaza JSON inválido', () => {
    store.setHome('casa');
    store.setCard('notas', 'dato de prueba');
    const json = store.exportJson();
    store.resetAll();
    expect(store.state().home).toBe('piso');
    expect(store.importJson(json)).toBeNull();
    expect(store.state().home).toBe('casa');
    expect(store.state().card.notas).toBe('dato de prueba');
    expect(store.importJson('no es json')).toBeTruthy();
    expect(store.importJson('[1,2]')).toBeTruthy();
  });

  it('gestiona temporizadores', () => {
    store.startTimer('nevera', 1000);
    expect(store.state().timers['nevera']).toBeGreaterThan(Date.now() - 1);
    store.stopTimer('nevera');
    expect(store.state().timers['nevera']).toBeNull();
  });

  it('persiste en localStorage', () => {
    store.setSaver(true);
    TestBed.tick();
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY)!).saver).toBe(true);
  });
});

describe('Store: documento ilegible o de esquema más nuevo', () => {
  const make = (raw: string): Store => {
    localStorage.clear();
    localStorage.setItem(STORAGE_KEY, raw);
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({});
    return TestBed.inject(Store);
  };

  it('JSON ilegible: no se sobrescribe y se avisa', () => {
    const store = make('{roto');
    expect(store.loadProblem()).toBe('ilegible');
    store.setSaver(true);
    TestBed.tick();
    expect(localStorage.getItem(STORAGE_KEY)).toBe('{roto');
  });

  it('esquema mayor: no se sobrescribe y se avisa', () => {
    const raw = JSON.stringify({ v: 99, saver: true });
    const store = make(raw);
    expect(store.loadProblem()).toBe('nuevo');
    store.setSaver(true);
    TestBed.tick();
    expect(localStorage.getItem(STORAGE_KEY)).toBe(raw);
  });

  it('empezar de cero conserva el original aparte y vuelve a guardar', () => {
    const store = make('{roto');
    store.discardUnreadable();
    TestBed.tick();
    expect(localStorage.getItem(STORAGE_KEY + ':recuperado')).toBe('{roto');
    expect(store.loadProblem()).toBeNull();
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY)!).v).toBe(SCHEMA_VERSION);
  });
});
