import { DEFAULT_STATE, normalize } from './store';
import { backupFileName, backupOverdueDays, madridDay } from './backup';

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
describe('nombre de la copia', () => {
  it('usa el día de Europe/Madrid, no el UTC', () => {
    const t = Date.UTC(2026, 11, 13, 23, 30); // 00:30 del 14 en Madrid (invierno, UTC+1)
    expect(madridDay(t)).toBe('2026-12-14');
    expect(backupFileName('todo', t)).toBe('emergency-app-completa-2026-12-14.json');
    expect(backupFileName('emergencias', Date.UTC(2026, 6, 1, 22, 30))).toBe('emergency-app-emergencias-2026-07-02.json');
  });
});
