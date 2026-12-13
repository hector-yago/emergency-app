import { TestBed } from '@angular/core/testing';
import { DAILY_KEEP, DAILY_PREFIX, PRE_KEY, dailyKeys, saveDaily, savePre } from './snapshots';
import { STORAGE_KEY, Store } from './store';

const DAY = 86_400_000;

describe('copias automáticas', () => {
  beforeEach(() => localStorage.clear());

  it('la copia diaria es una por día y rota a las últimas 7', () => {
    const t0 = Date.UTC(2026, 0, 1, 12);
    for (let i = 0; i < 10; i++) expect(saveDaily('d' + i, t0 + i * DAY)).toBe(true);
    expect(saveDaily('otra', t0 + 9 * DAY)).toBe(false);
    const keys = dailyKeys();
    expect(keys.length).toBe(DAILY_KEEP);
    expect(keys[0]).toBe(DAILY_PREFIX + '2026-01-04');
    expect(localStorage.getItem(keys[6])).toBe('d9');
  });

  it('importar guarda antes el estado actual', () => {
    TestBed.configureTestingModule({});
    const store = TestBed.inject(Store);
    store.setSaver(true);
    expect(store.importJson(JSON.stringify({ v: 2, kind: 'full', saver: false }), 'todo')).toBeNull();
    expect(JSON.parse(localStorage.getItem(PRE_KEY)!).saver).toBe(true);
  });

  it('migrar un documento antiguo guarda antes el original', () => {
    const old = JSON.stringify({ v: 1, home: 'chalet' });
    localStorage.setItem(STORAGE_KEY, old);
    TestBed.configureTestingModule({});
    const store = TestBed.inject(Store);
    expect(store.state().home).toBe('casa');
    expect(localStorage.getItem(PRE_KEY)).toBe(old);
  });

  it('al arrancar crea la copia diaria del documento guardado', () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ v: 2 }));
    TestBed.configureTestingModule({});
    TestBed.inject(Store);
    expect(dailyKeys().length).toBe(1);
  });

  it('eliminar todos los datos borra también las copias', () => {
    TestBed.configureTestingModule({});
    const store = TestBed.inject(Store);
    savePre('x');
    saveDaily('y');
    store.resetAll();
    expect(localStorage.getItem(PRE_KEY)).toBeNull();
    expect(dailyKeys()).toEqual([]);
  });

  it('savePre no lanza si el almacenamiento falla', () => {
    const kv = { getItem: () => null, setItem: () => { throw new Error('lleno'); }, removeItem: () => undefined, key: () => null, length: 0 };
    expect(() => savePre('x', kv)).not.toThrow();
  });
});
