import { TestBed } from '@angular/core/testing';
import { App } from './app';
import { Flashlight, cardinal } from './core/flashlight';
import { PHONES } from './core/content';
import { Ui } from './core/ui';

type Nav = Record<string, unknown>;
const nav = navigator as unknown as Nav;
const define = (k: string, v: unknown): void => { Object.defineProperty(navigator, k, { value: v, configurable: true }); };
const undefine = (k: string): void => { delete nav[k]; };

/** Un «flash» simulado: cámara con linterna (torch) disponible. */
function fakeTorch(opts: { supported?: boolean; torchCap?: boolean; reject?: boolean } = {}) {
  const track = {
    stop: vi.fn(),
    getCapabilities: () => (opts.torchCap === false ? {} : { torch: true }),
    applyConstraints: vi.fn().mockResolvedValue(undefined),
  };
  const stream = { getVideoTracks: () => [track], getTracks: () => [track] };
  const getUserMedia = opts.reject ? vi.fn().mockRejectedValue(new Error('denegado')) : vi.fn().mockResolvedValue(stream);
  define('mediaDevices', { getSupportedConstraints: () => (opts.supported === false ? {} : { torch: true }), getUserMedia });
  const release = vi.fn().mockResolvedValue(undefined);
  define('wakeLock', { request: vi.fn().mockResolvedValue({ release }) });
  return { track, getUserMedia, release };
}

describe('Flashlight (servicio)', () => {
  let fl: Flashlight;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    fl = TestBed.inject(Flashlight);
  });
  afterEach(() => { undefine('mediaDevices'); undefine('wakeLock'); });

  it('calcula el cardinal de un rumbo', () => {
    expect([0, 44, 46, 90, 135, 180, 225, 270, 315, 359, 360, -90].map(cardinal))
      .toEqual(['N', 'NE', 'NE', 'E', 'SE', 'S', 'SO', 'O', 'NO', 'N', 'N', 'O']);
  });

  it('sin APIs (iPhone, PC) funciona sin errores y sin flash', async () => {
    undefine('mediaDevices');
    undefine('wakeLock');
    await fl.start();
    expect(fl.led()).toBe(false);
    await fl.stop();
  });

  it('con flash disponible lo enciende, mantiene la pantalla despierta y todo se libera al apagar', async () => {
    const m = fakeTorch();
    await fl.start();
    expect(m.getUserMedia).toHaveBeenCalled();
    expect(m.track.applyConstraints).toHaveBeenCalledWith({ advanced: [{ torch: true }] });
    expect(fl.led()).toBe(true);
    await fl.stop();
    expect(fl.led()).toBe(false);
    expect(m.track.stop).toHaveBeenCalled();
    expect(m.release).toHaveBeenCalled();
  });

  it('si el navegador no soporta torch no pide permiso de cámara', async () => {
    const m = fakeTorch({ supported: false });
    await fl.start();
    expect(m.getUserMedia).not.toHaveBeenCalled();
    expect(fl.led()).toBe(false);
  });

  it('si la cámara no tiene flash la libera y deja la luz de pantalla', async () => {
    const m = fakeTorch({ torchCap: false });
    await fl.start();
    expect(fl.led()).toBe(false);
    expect(m.track.stop).toHaveBeenCalled();
  });

  it('si se deniega la cámara no falla', async () => {
    fakeTorch({ reject: true });
    await expect(fl.start()).resolves.toBeUndefined();
    expect(fl.led()).toBe(false);
  });
});

describe('Linterna, brújula y teléfonos (pantallas)', () => {
  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({ imports: [App] }).compileComponents();
  });
  afterEach(() => {
    undefine('mediaDevices');
    undefine('wakeLock');
    delete (window as unknown as Nav)['DeviceOrientationEvent'];
  });

  const setup = async () => {
    const f = TestBed.createComponent(App);
    await f.whenStable();
    const root = f.nativeElement as HTMLElement;
    const settle = async () => { await f.whenStable(); TestBed.tick(); await f.whenStable(); };
    const click = (sel: string, contains = ''): void => {
      const b = [...root.querySelectorAll<HTMLElement>(sel)].find((x) => (x.textContent ?? '').includes(contains));
      if (!b) throw new Error(`no hay ${sel} con «${contains}»`);
      b.click();
    };
    const text = () => (root.textContent ?? '').replace(/\s+/g, ' ');
    const orient = (type: string, props: Record<string, unknown>): void => {
      window.dispatchEvent(Object.assign(new Event(type), props));
    };
    TestBed.inject(Ui).openGuide('tools');
    await settle();
    return { f, root, settle, click, text, orient };
  };

  it('la linterna enciende la luz de pantalla y avisa de que en iPhone no hay flash', async () => {
    const { root, settle, click, text } = await setup();
    click('app-tools button.tile', 'Linterna');
    await settle();
    expect(root.querySelector('.fl')).not.toBeNull();
    expect(text()).toContain('LINTERNA');
    expect(text()).toContain('no puede encender el flash del móvil en iPhone');
    expect(root.querySelector('.fl')?.classList.contains('led')).toBe(false);
    click('.fl button', 'Apagar');
    await settle();
    expect(root.querySelector('.fl')).toBeNull();
  });

  it('si el móvil permite el flash LED, se enciende y la pantalla se queda oscura', async () => {
    const m = fakeTorch();
    const { root, settle, click, text } = await setup();
    click('app-tools button.tile', 'Linterna');
    await new Promise((r) => setTimeout(r, 20));
    await settle();
    expect(text()).toContain('FLASH ENCENDIDO');
    expect(root.querySelector('.fl')?.classList.contains('led')).toBe(true);
    expect(text()).not.toContain('no puede encender el flash');
    click('.fl button', 'Apagar');
    await new Promise((r) => setTimeout(r, 20));
    await settle();
    expect(m.track.stop).toHaveBeenCalled();
    expect(root.querySelector('.fl')).toBeNull();
  });

  it('el SOS visual sigue funcionando', async () => {
    const { root, settle, click, text } = await setup();
    click('app-tools button.tile', 'SOS visual');
    await settle();
    expect(root.querySelector('.fl.sos')).not.toBeNull();
    expect(text()).toContain('SOS');
    click('.fl button', 'Apagar');
    await settle();
  });

  it('la brújula ya no está deshabilitada', async () => {
    const { root, text } = await setup();
    const tile = [...root.querySelectorAll<HTMLButtonElement>('app-tools button.tile')].find((b) => b.textContent?.includes('Brújula'))!;
    expect(tile.disabled).toBe(false);
    expect(text()).not.toContain('solo en móvil');
  });

  it('brújula en iPhone: pide permiso y usa webkitCompassHeading', async () => {
    const requestPermission = vi.fn().mockResolvedValue('granted');
    (window as unknown as Nav)['DeviceOrientationEvent'] = { requestPermission };
    const { root, settle, click, text, orient } = await setup();
    click('app-tools button.tile', 'Brújula');
    await settle();
    expect(requestPermission).toHaveBeenCalled();
    expect(text()).toContain('Esperando datos del sensor');
    orient('deviceorientation', { webkitCompassHeading: 92.4, alpha: 12, absolute: false });
    await settle();
    expect(text()).toContain('92° E');
    expect(root.querySelector('app-tools svg[role="img"][aria-label^="Brújula"]')?.getAttribute('aria-label')).toBe('Brújula: 92 grados, E');
    expect(root.querySelector('app-tools svg g')?.getAttribute('transform')).toBe('rotate(-92)');
    orient('deviceorientation', { webkitCompassHeading: 359.6 });
    await settle();
    expect(text()).toContain('0° N');
    // cerrar deja de escuchar
    click('app-tools button', 'Cerrar brújula');
    await settle();
    expect(root.querySelector('app-tools .compass')).toBeNull();
    orient('deviceorientation', { webkitCompassHeading: 180 });
    await settle();
    expect(text()).not.toContain('180°');
  });

  it('brújula en iPhone sin permiso: lo explica', async () => {
    (window as unknown as Nav)['DeviceOrientationEvent'] = { requestPermission: vi.fn().mockResolvedValue('denied') };
    const { settle, click, text } = await setup();
    click('app-tools button.tile', 'Brújula');
    await settle();
    expect(text()).toContain('No hay permiso para el sensor de orientación');
    expect(text()).toContain('Movimiento y orientación');
    (window as unknown as Nav)['DeviceOrientationEvent'] = { requestPermission: vi.fn().mockRejectedValue(new Error('x')) };
    click('app-tools button', 'Cerrar brújula');
    await settle();
    click('app-tools button.tile', 'Brújula');
    await settle();
    expect(text()).toContain('No hay permiso');
  });

  it('brújula en Android: usa el ángulo absoluto e ignora el relativo', async () => {
    (window as unknown as Nav)['DeviceOrientationEvent'] = function DeviceOrientationEvent() { /* sin requestPermission */ };
    const { settle, click, text, orient } = await setup();
    click('app-tools button.tile', 'Brújula');
    await settle();
    orient('deviceorientation', { alpha: 40, absolute: false }); // relativo: se ignora
    await settle();
    expect(text()).toContain('Esperando datos');
    orient('deviceorientationabsolute', { alpha: 270, absolute: true });
    await settle();
    expect(text()).toContain('90° E');
    orient('deviceorientationabsolute', { alpha: 0, absolute: true });
    await settle();
    expect(text()).toContain('0° N');
    orient('deviceorientationabsolute', { alpha: 135, absolute: true });
    await settle();
    expect(text()).toContain('225° SO');
  });

  it('sin sensor (PC): lo dice en lugar de quedarse deshabilitada', async () => {
    const { settle, click, text } = await setup();
    click('app-tools button.tile', 'Brújula');
    await settle();
    expect(text()).toContain('no tiene brújula');
  });

  it('si el sensor no envía datos en 3 s, avisa', async () => {
    (window as unknown as Nav)['DeviceOrientationEvent'] = function DeviceOrientationEvent() { /* sin datos */ };
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    try {
      const { f, root, click } = await setup();
      click('app-tools button.tile', 'Brújula');
      await Promise.resolve();
      vi.advanceTimersByTime(3100);
      await f.whenStable();
      TestBed.tick();
      await f.whenStable();
      expect(root.textContent).toContain('no tiene brújula o no envía datos');
    } finally {
      vi.useRealTimers();
    }
  });

  it('los teléfonos: texto a la izquierda y número en su propio elemento de una línea', async () => {
    const { root, settle } = await setup();
    TestBed.inject(Ui).go('guias');
    await settle();
    const rows = [...root.querySelectorAll('app-guides .phone-row')];
    expect(rows).toHaveLength(PHONES.length);
    for (const [i, r] of rows.entries()) {
      expect(r.querySelector('.pl')?.textContent?.trim()).toBe(PHONES[i].label);
      expect(r.querySelector('.pn')?.textContent?.trim()).toBe(PHONES[i].number);
      expect(r.querySelector('.pn')?.children.length).toBe(0);
    }
    expect(root.querySelector('app-guides a[href^="tel:"]')).toBeNull();
  });
});
