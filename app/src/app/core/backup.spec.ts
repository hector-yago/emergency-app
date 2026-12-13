import { DEFAULT_STATE, normalize } from './store';
import { backupOverdueDays } from './backup';

describe('aviso de copia', () => {
  const day = 86_400_000;
  const now = Date.UTC(2026, 11, 13);
  const withName = { ...structuredClone(DEFAULT_STATE), me: 'Ana' };

  it('no avisa sin datos personales', () => {
    expect(backupOverdueDays(structuredClone(DEFAULT_STATE), now)).toBeNull();
  });
  it('avisa si hay datos y nunca se exportó', () => {
    expect(backupOverdueDays(withName, now)).toBe(Infinity);
  });
  it('avisa solo pasados 14 días', () => {
    expect(backupOverdueDays({ ...withName, lastExport: now - 14 * day }, now)).toBeNull();
    expect(backupOverdueDays({ ...withName, lastExport: now - 15 * day }, now)).toBe(15);
  });
  it('normalize descarta fechas no válidas', () => {
    expect(normalize({ lastExport: 'x' }).lastExport).toBeNull();
    expect(normalize({ lastExport: Date.now() + 9e12 }).lastExport).toBeNull();
    expect(normalize({ lastExport: 1700000000000 }).lastExport).toBe(1700000000000);
  });
});