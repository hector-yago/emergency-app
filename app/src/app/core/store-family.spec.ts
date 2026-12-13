import { TestBed } from '@angular/core/testing';
import { emergencyById } from './emergencies';
import { Store, normalize } from './store';
import { TIMERS, formatDuration } from '../screens/tools';

describe('Store: familia, tarjeta, vivienda y temporizadores', () => {
  let store: Store;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({});
    store = TestBed.inject(Store);
  });

  it('gestiona puntos de encuentro y su uso por emergencia', () => {
    expect(store.addPoint(' ', '')).toBeNull();
    const a = store.addPoint('Portal', 'Delante del edificio')!;
    const b = store.addPoint('Plaza', '')!;
    store.setEmergencyPoints('incendio_vivienda', [a]);
    store.setEmergencyPoints('apagon', [a, b]);
    expect(emergencyById(store.state(), 'incendio_vivienda')!.points).toEqual([a]);
    expect(emergencyById(store.state(), 'apagon')!.points).toEqual([a, b]);
    store.updatePoint(b, { name: 'Plaza mayor', notes: 'Junto a la fuente' });
    expect(store.state().points[1]).toMatchObject({ name: 'Plaza mayor', notes: 'Junto a la fuente' });
    const own = store.addEmergency('🌪️', 'Tornado')!;
    store.setEmergencyPoints(own, [b]);
    expect(emergencyById(store.state(), own)!.points).toEqual([b]);
    store.setGoingTo(a);
    expect(store.state().goingTo).toBe(a);
    // borrar un punto lo quita de todas partes
    store.deletePoint(a);
    expect(store.state().points.map((p) => p.id)).toEqual([b]);
    expect(store.state().goingTo).toBeNull();
    expect(emergencyById(store.state(), 'incendio_vivienda')!.points).toEqual([]);
    expect(emergencyById(store.state(), 'apagon')!.points).toEqual([b]);
  });

  it('el punto elegido se borra al cambiar de modo o de emergencia', () => {
    const a = store.addPoint('Portal', '')!;
    store.setMode('emergencia', 'apagon');
    store.setGoingTo(a);
    store.setActive('agua');
    expect(store.state().goingTo).toBeNull();
    store.setGoingTo(a);
    store.setMode('prep');
    expect(store.state().goingTo).toBeNull();
  });

  it('guarda la tarjeta por apartados y tu nombre', () => {
    store.setCard('alergias', 'Penicilina');
    store.setCard('nombre', 'N'.repeat(300));
    store.setMe('Persona de prueba');
    expect(store.state().card.alergias).toBe('Penicilina');
    expect(store.state().card.nombre).toHaveLength(120);
    expect(store.state().me).toBe('Persona de prueba');
  });

  it('la vivienda es un piso (con planta) o una casa', () => {
    expect(store.state()).toMatchObject({ home: 'piso', floor: 1 });
    store.setFloor(5);
    expect(store.state().floor).toBe(6);
    store.setFloor(-100);
    expect(store.state().floor).toBe(0);
    store.setFloor(100);
    expect(store.state().floor).toBe(60);
    store.setHome('casa');
    expect(store.state().home).toBe('casa');
  });

  it('migra los datos antiguos: vivienda, tarjeta y punto de encuentro', () => {
    const s = normalize({ home: 'piso4', plan: { card: 'nota antigua', meeting: 'Portal del edificio', notify: 'x', assist: 'y' } });
    expect(s).toMatchObject({ home: 'piso', floor: 4 });
    expect(s.card.notas).toBe('nota antigua');
    expect(s.points).toHaveLength(1);
    expect(s.points[0]).toMatchObject({ name: 'Punto de encuentro', notes: 'Portal del edificio' });
    expect(s.plan).toEqual({ notify: 'x', assist: 'y' });
    expect(normalize({ home: 'piso1' })).toMatchObject({ home: 'piso', floor: 1 });
    expect(normalize({ home: 'chalet' }).home).toBe('casa');
    expect(normalize({ home: 'castillo' })).toMatchObject({ home: 'piso', floor: 1 });
    // el formato nuevo no se pisa con el antiguo
    expect(normalize({ card: { notas: 'nueva' }, plan: { card: 'vieja' } }).card.notas).toBe('nueva');
  });

  it('sanea puntos, mensajes y temporizadores importados', () => {
    const s = normalize({
      points: [{ id: 'p1', name: '', notes: 'n'.repeat(900) }, 'x'],
      goingTo: 'p1',
      me: 'M'.repeat(200),
      timerDefs: [{ label: 'T', minutes: 1e9 }, { label: '', minutes: -4 }, 'x'],
    });
    expect(s.points).toHaveLength(1);
    expect(s.points[0].name).toBe('Punto de encuentro');
    expect(s.points[0].notes).toHaveLength(500);
    expect(s.goingTo).toBe('p1');
    expect(normalize({ points: [], goingTo: 'p1' }).goingTo).toBeNull();
    expect(s.me).toHaveLength(60);
    expect(s.timerDefs).toHaveLength(2);
    expect(s.timerDefs[0].minutes).toBe(60 * 24 * 14);
    expect(s.timerDefs[1]).toMatchObject({ label: 'Temporizador', minutes: 1 });
  });

  it('los datos personales no salen en «solo emergencias» pero sí en la copia completa', () => {
    store.setMe('Persona de prueba');
    store.addPoint('Portal', 'Calle ficticia 1');
    store.setCard('alergias', 'Penicilina');
    const only = store.exportJson('emergencias');
    for (const w of ['Persona de prueba', 'Calle ficticia', 'Penicilina']) expect(only, w).not.toContain(w);
    const full = store.exportJson('todo');
    for (const w of ['Persona de prueba', 'Calle ficticia', 'Penicilina']) expect(full, w).toContain(w);
    store.resetAll();
    expect(store.importJson(full, 'todo')).toBeNull();
    expect(store.state().points[0].name).toBe('Portal');
  });

  it('crea y elimina temporizadores propios', () => {
    expect(store.addTimer('  ', 30)).toBeNull();
    expect(store.addTimer('Medicación', 0)).toBeNull();
    const id = store.addTimer('Tomar la medicación', 90)!;
    expect(store.state().timerDefs[0]).toMatchObject({ label: 'Tomar la medicación', minutes: 90 });
    store.startTimer(id, 90 * 60000);
    store.deleteTimer(id);
    expect(store.state().timerDefs).toEqual([]);
    expect(store.state().timers[id]).toBeUndefined();
    expect(store.addTimer('Largo', 1e9)).toBeTruthy();
    expect(store.state().timerDefs[0].minutes).toBe(60 * 24 * 14);
  });

  it('los temporizadores predefinidos son únicos, con duración y los pedidos están', () => {
    expect(new Set(TIMERS.map((t) => t.id)).size).toBe(TIMERS.length);
    for (const t of TIMERS) { expect(t.minutes, t.id).toBeGreaterThan(0); expect(t.label.length).toBeGreaterThan(3); }
    expect(TIMERS.find((t) => t.id === 'nuclear')).toMatchObject({ minutes: 48 * 60 });
    expect(TIMERS.find((t) => t.id === 'rcp')).toMatchObject({ minutes: 2 });
    expect(TIMERS.length).toBeGreaterThanOrEqual(9);
    expect(formatDuration(240)).toBe('4 h');
    expect(formatDuration(2880)).toBe('2 d');
    expect(formatDuration(90)).toBe('1 h 30 min');
    expect(formatDuration(3)).toBe('3 min');
  });

  it('una copia antigua con contactos y grupo de Telegram se importa ignorándolos', () => {
    const s = normalize({ contacts: [{ name: 'Persona', phone: '600000001' }], telegramGroup: 'https://t.me/x', me: 'Ana' });
    expect(s.me).toBe('Ana');
    expect(JSON.stringify(s)).not.toContain('600000001');
    expect('contacts' in s).toBe(false);
    expect('telegramGroup' in s).toBe(false);
  });
});
