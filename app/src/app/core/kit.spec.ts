import { KIT_TYPES, fmtQ, kitItems, kitProgress, qstep, visibleKit } from './kit';
import { AppState } from './models';
import { DEFAULT_STATE } from './store';

const base = (over: Partial<AppState> = {}): AppState => ({ ...structuredClone(DEFAULT_STATE), ...over });
const find = (s: AppState, id: string) => kitItems(s).find((i) => i.id === id);

describe('kit', () => {
  it('calcula el agua por personas y días (3,5 L/persona/día)', () => {
    const s = base({ hh: { ...DEFAULT_STATE.hh, adultos: 2, ninos: 1 } });
    expect(find(s, 'agua')?.q).toBe(31.5); // 3 personas · 3 días
    expect(find(base({ kitType: 'home14' , hh: { ...DEFAULT_STATE.hh, adultos: 1 } }), 'agua')?.q).toBe(49);
  });

  it('la mochila solo incluye elementos ligeros y agua para beber', () => {
    const s = base({ kitType: 'bag', hh: { ...DEFAULT_STATE.hh, adultos: 2 } });
    expect(find(s, 'agua')?.q).toBe(3);
    expect(find(s, 'extintor')).toBeUndefined();
    expect(find(s, 'cocina')).toBeUndefined();
  });

  it('añade elementos según el hogar', () => {
    const s = base({ hh: { ...DEFAULT_STATE.hh, bebes: 1, mascotas: 2, movred: 1 } });
    expect(find(s, 'panales')?.q).toBe(24);
    expect(find(s, 'pienso')?.q).toBe(2.4);
    expect(find(s, 'apoyo')).toBeDefined();
    expect(find(base(), 'panales')).toBeUndefined();
  });

  it('añade elementos según vivienda y coche', () => {
    expect(find(base({ home: 'piso', floor: 4 }), 'escaleras')).toBeDefined();
    expect(find(base({ home: 'piso', floor: 1 }), 'escaleras')).toBeUndefined();
    expect(find(base({ home: 'casa' }), 'butano')).toBeDefined();
    expect(find(base({ car: false }), 'coche')).toBeUndefined();
  });

  it('respeta cantidades editadas, elementos propios y ocultos', () => {
    const s = base({
      qty: { 'home72:agua': 50 },
      custom: [{ id: 'c1', n: 'Gafas', u: 'uds', q: 2 }],
      hidden: { radio: true },
    });
    expect(find(s, 'agua')?.q).toBe(50);
    expect(find(s, 'c1')).toMatchObject({ n: 'Gafas', q: 2, custom: true });
    expect(visibleKit(s).some((i) => i.id === 'radio')).toBe(false);
    expect(kitItems(s).some((i) => i.id === 'radio')).toBe(true);
  });

  it('calcula el progreso solo con elementos visibles', () => {
    const s = base({ hidden: { radio: true }, kit: { 'home72:agua': true } });
    const total = visibleKit(s).length;
    expect(kitProgress(s)).toEqual({ got: 1, total, pct: Math.round((1 / total) * 100) });
  });

  it('expone utilidades de formato y tipos de kit', () => {
    expect(fmtQ(1.26)).toBe(1.3);
    expect(qstep('kcal')).toBe(500);
    expect(qstep('uds')).toBe(1);
    expect(KIT_TYPES.map((k) => k.id)).toEqual(['home72', 'home14', 'bag']);
  });
});
