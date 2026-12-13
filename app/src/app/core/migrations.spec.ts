import doc2json from './fixtures/doc-v2.json';
import doc1 from './fixtures/doc-v1.json';
import { SCHEMA_VERSION, migrate, migrate1to2, migrate2to3 } from './migrations';
import { normalize } from './store';

describe('migraciones del documento', () => {
  it('paso 1→2: convierte vivienda, tarjeta y punto de encuentro sin perder datos', () => {
    const out = migrate1to2(doc1);
    expect(out['v']).toBe(2);
    expect(out['home']).toBe('piso');
    expect(out['floor']).toBe(4);
    expect(out['card']).toEqual({ notas: 'Alergia a la penicilina' });
    expect(out['points']).toEqual([{ id: 'p-antiguo', name: 'Punto de encuentro', notes: 'Plaza del barrio' }]);
    expect(out['plan']).toEqual({ notify: 'Avisar a la vecina', assist: '' });
    expect(out['hh']).toEqual(doc1.hh);
    expect(out['saver']).toBe(true);
  });

  it('paso 1→2: es idempotente y no modifica el original', () => {
    const copy = structuredClone(doc1);
    const once = migrate1to2(doc1);
    expect(doc1).toEqual(copy);
    expect(migrate1to2(once)).toEqual(once);
  });

  it('paso 1→2: no pisa floor, card ni points ya existentes', () => {
    const out = migrate1to2({ v: 1, home: 'piso1', floor: 7, card: { nombre: 'A' }, points: [], plan: { card: 'x', meeting: 'y' } });
    expect(out['floor']).toBe(7);
    expect(out['card']).toEqual({ nombre: 'A' });
    expect(out['points']).toEqual([]);
  });

  it('migrate lleva un documento sin versión hasta la actual y deja intacto uno más nuevo', () => {
    expect(migrate({ home: 'chalet' })).toMatchObject({ v: SCHEMA_VERSION, home: 'casa' });
    const future = { v: SCHEMA_VERSION + 1, home: 'chalet' };
    expect(migrate(future)).toBe(future);
  });

  it('normalize de un documento v1 da un estado actual completo', () => {
    const s = normalize(doc1);
    expect(s.v).toBe(SCHEMA_VERSION);
    expect(s.home).toBe('piso');
    expect(s.floor).toBe(4);
    expect(s.card.notas).toBe('Alergia a la penicilina');
    expect(s.points[0].notes).toBe('Plaza del barrio');
  });
});

describe('paso 2→3 (iconos del catálogo)', () => {
  const doc2 = doc2json as Record<string, unknown>;

  it('convierte los emoji de la app en claves y conserva los del usuario', () => {
    const out = migrate2to3(doc2) as { v: number; edits: Record<string, { icon: string; name?: string }>; emergencies: { icon: string }[]; kits: { icon: string }[] };
    expect(out.v).toBe(3);
    expect(out.edits['incendio'].icon).toBe('flame');
    expect(out.edits['apagon']).toEqual({ icon: '🪲', name: 'Corte' });
    expect(out.emergencies.map((e) => e.icon)).toEqual(['alert', '🌪️']);
    expect(out.kits.map((k) => k.icon)).toEqual(['briefcase', '🧰']);
  });

  it('es idempotente y no modifica el original', () => {
    const copy = structuredClone(doc2);
    const once = migrate2to3(doc2);
    expect(doc2).toEqual(copy);
    expect(migrate2to3(once)).toEqual({ ...once });
  });

  it('migrate y normalize llevan un documento v2 a la versión actual', () => {
    const s = normalize(doc2);
    expect(s.v).toBe(SCHEMA_VERSION);
    expect(s.kits[0].icon).toBe('briefcase');
    expect(s.emergencies[0].icon).toBe('alert');
  });
});
