import { exitAdvice, phaseItems } from './content';
import { LIBRARY, LIB_CATS } from './library';
import { DEFAULT_STATE } from './store';
import { AppState } from './models';
import { DEFAULT_THREAT, THREATS, THREAT_GROUPS, phaseNames, threatById } from './threats';
import { autonomia } from './kit';

const state = (over: Partial<AppState> = {}): AppState => ({ ...structuredClone(DEFAULT_STATE), ...over });

describe('catálogo de amenazas', () => {
  it('tiene identificadores y nombres únicos y grupos válidos', () => {
    expect(new Set(THREATS.map((t) => t.id)).size).toBe(THREATS.length);
    expect(new Set(THREATS.map((t) => t.name)).size).toBe(THREATS.length);
    const groups = THREAT_GROUPS.map((g) => g.id);
    for (const t of THREATS) expect(groups).toContain(t.group);
    for (const g of THREAT_GROUPS) expect(THREATS.some((t) => t.group === g.id)).toBe(true);
  });

  it('cada amenaza tiene resumen, fuente, consejo de salida y pasos en cada fase', () => {
    for (const t of THREATS) {
      expect(t.summary.length).toBeGreaterThan(10);
      expect(t.source.length).toBeGreaterThan(3);
      expect(t.leave.length).toBeGreaterThan(20);
      expect(phaseNames(t).length).toBeGreaterThanOrEqual(3);
      for (const p of phaseNames(t)) expect(t.phases[p].length, `${t.id}/${p}`).toBeGreaterThanOrEqual(2);
    }
  });

  it('la amenaza por defecto existe y un id desconocido cae en la primera', () => {
    expect(threatById(DEFAULT_THREAT).id).toBe(DEFAULT_THREAT);
    expect(threatById('no-existe')).toBe(THREATS[0]);
  });

  it('adapta los pasos al hogar', () => {
    const inund = threatById('inundacion');
    const base = phaseItems(inund, 'Durante', state()).length;
    const piso4 = phaseItems(inund, 'Durante', state({ home: 'piso', floor: 4 }));
    expect(piso4.length).toBe(base + 1);
    expect(piso4.join(' ')).toContain('piso alto');
    const hh = { ...DEFAULT_STATE.hh, movred: 1, bebes: 1, mascotas: 1 };
    expect(phaseItems(inund, 'Durante', state({ hh })).length).toBe(base + 3);
    expect(phaseItems(threatById('apagon'), 'Primeras 4 h', state({ hh })).length).toBe(threatById('apagon').phases['Primeras 4 h'].length + 3);
    expect(phaseItems(threatById('apagon'), 'Ahora', state({ home: 'casa' })).join(' ')).toContain('gas');
    expect(phaseItems(threatById('apagon'), 'Día 3 o más', state()).join(' ')).toContain('Coche');
    expect(phaseItems(threatById('incendio_forestal'), 'Antes', state({ home: 'casa' })).join(' ')).toContain('casa');
  });

  it('el consejo de salida incluye la advertencia de movilidad reducida en un piso alto', () => {
    const hh = { ...DEFAULT_STATE.hh, movred: 1 };
    expect(exitAdvice(threatById('apagon'), state({ home: 'piso', floor: 4, hh }))).toContain('ayuda a bajar');
    expect(exitAdvice(threatById('apagon'), state())).not.toContain('ayuda a bajar');
  });
});

describe('guías y autonomía', () => {
  it('las guías tienen categoría válida, fuente y texto', () => {
    expect(LIBRARY.length).toBeGreaterThanOrEqual(25);
    for (const e of LIBRARY) {
      expect(LIB_CATS).toContain(e.cat);
      expect(e.source.length).toBeGreaterThan(2);
      expect(e.body.length).toBeGreaterThan(30);
    }
    expect(new Set(LIBRARY.map((e) => e.title)).size).toBe(LIBRARY.length);
  });

  it('calcula días de agua y comida para el hogar', () => {
    const hh = { ...DEFAULT_STATE.hh, adultos: 2 };
    expect(autonomia(hh, 21, 8000)).toEqual({ agua: 3, comida: 2 });
    expect(autonomia(hh, 0, -5)).toEqual({ agua: 0, comida: 0 });
  });
});
