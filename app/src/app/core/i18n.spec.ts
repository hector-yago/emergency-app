import { t } from './i18n';

describe('t()', () => {
  it('devuelve el texto de la clave', () => {
    expect(t('comun.acciones.guardar')).toBe('Guardar');
    expect(t('app.nav.hoy')).toBe('Hoy');
  });

  it('sustituye parámetros y deja los que faltan', () => {
    expect(t('app.estado.bateria', { pct: 80 })).toBe('Batería 80 %');
    expect(t('app.estado.bateria', {})).toBe('Batería {pct} %');
  });

  it('una clave inexistente no compila y en ejecución devuelve la propia clave', () => {
    // @ts-expect-error la clave no existe en es.json
    expect(t('app.no.existe')).toBe('app.no.existe');
  });
});
