import { requestPersistence } from './ui';

describe('requestPersistence', () => {
  it('concedido si ya estaba persistido o si el navegador lo concede', async () => {
    expect(await requestPersistence({ persisted: async () => true, persist: async () => false })).toBe('concedido');
    expect(await requestPersistence({ persisted: async () => false, persist: async () => true })).toBe('concedido');
  });
  it('no concedido si el navegador lo deniega', async () => {
    expect(await requestPersistence({ persisted: async () => false, persist: async () => false })).toBe('no-concedido');
  });
  it('no disponible si falta la API o lanza', async () => {
    expect(await requestPersistence(undefined)).toBe('no-disponible');
    expect(await requestPersistence({ persisted: async () => false, persist: async () => { throw new Error('x'); } })).toBe('no-disponible');
  });
});
