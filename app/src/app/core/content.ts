import { AppState, HomeType, HouseholdKey } from './models';
import { Threat, phaseNames, threatById } from './threats';

/** Aviso que acompaña a todo el contenido de seguridad hasta su validación. */
export const CONTENT_NOTICE =
  'Contenido orientativo, reescrito a partir de fuentes oficiales; cada ficha indica su nivel de verificación. No sustituye las indicaciones del 112, Protección Civil o ES-Alert.';

export const HH_FIELDS: { key: HouseholdKey; label: string; icon: string }[] = [
  { key: 'adultos', label: 'Adultos', icon: 'user' },
  { key: 'jovenes', label: 'Jóvenes (12-17)', icon: 'user' },
  { key: 'ninos', label: 'Niños (3-11)', icon: 'user' },
  { key: 'bebes', label: 'Bebés (0-2)', icon: 'baby' },
  { key: 'movred', label: 'Movilidad reducida', icon: 'accessibility' },
  { key: 'mascotas', label: 'Mascotas', icon: 'paw' },
];

export const HOMES: { id: HomeType; label: string }[] = [
  { id: 'piso', label: 'Piso' },
  { id: 'casa', label: 'Casa o chalet' },
];

/** Teléfonos útiles en España. Verifica que siguen vigentes. */
export const PHONES: { number: string; label: string }[] = [
  { number: '112', label: 'Emergencias (único europeo)' },
  { number: '900 122 112', label: 'Protección Ciudadana de Castilla-La Mancha: solo información, no urgencias' },
  { number: '091', label: 'Policía Nacional' },
  { number: '062', label: 'Guardia Civil' },
  { number: '092', label: 'Policía Local (según municipio)' },
  { number: '017', label: 'INCIBE: ayuda en ciberseguridad (8:00-23:00, gratuito y confidencial)' },
  { number: '915620420', label: 'Instituto Nacional de Toxicología (intoxicaciones)' },
];

export function hhSummary(s: AppState): string {
  const names: Record<HouseholdKey, [string, string]> = {
    adultos: ['adulto', 'adultos'],
    jovenes: ['joven', 'jóvenes'],
    ninos: ['niño', 'niños'],
    bebes: ['bebé', 'bebés'],
    movred: ['persona con movilidad reducida', 'personas con movilidad reducida'],
    mascotas: ['mascota', 'mascotas'],
  };
  const parts = HH_FIELDS.filter((f) => s.hh[f.key] > 0).map((f) => `${s.hh[f.key]} ${names[f.key][s.hh[f.key] === 1 ? 0 : 1]}`);
  const home = s.home === 'piso' ? `Piso, planta ${s.floor}` : 'Casa o chalet';
  return `${parts.join(', ') || 'sin personas'} · ${home}${s.car ? ' · coche' : ''}`;
}

/** Piso alto: en un apagón no hay ascensor y bajar a pie cuesta (sobre todo con movilidad reducida). */
export const highFloor = (s: Pick<AppState, 'home' | 'floor'>): boolean => s.home === 'piso' && s.floor >= 3;

export function hogarTips(s: AppState): string[] {
  const t: string[] = [];
  if (highFloor(s)) t.push(`Planta ${s.floor}: en un apagón no hay ascensor. Acordad con un vecino la ayuda para bajar y dejad la mochila junto a la puerta.`);
  if (s.home === 'piso' && s.floor <= 1) t.push('Planta baja o primera: salida fácil. Evita sótanos y garajes si hay aviso de inundación.');
  if (s.home === 'casa') t.push('Casa: más espacio para reservas. Revisa el gas o depósito y el extintor. Nunca uses generador o brasas dentro de casa.');
  if (s.hh.movred > 0) t.push('Movilidad reducida: comprueba la autonomía de pilas y baterías de los productos de apoyo y define la salida asistida.');
  if (s.hh.bebes > 0) t.push('Bebés: agua embotellada para biberones y reserva de leche y pañales.');
  if (s.hh.mascotas > 0) t.push('Mascotas: pienso, agua y transportín listos; no todos los refugios las admiten.');
  if (s.car) t.push('Coche: mantén al menos medio depósito ante avisos. Úsalo solo con ruta indicada: semáforos apagados y carreteras saturadas.');
  return t;
}

/** Pasos de una fase, con las adaptaciones al hogar del usuario añadidas al final. */
export function phaseItems(threat: Threat, phase: string, s: AppState): string[] {
  const base = threat.phases[phase] ?? [];
  const extra: string[] = [];
  const first = phase === phaseNames(threat)[0];
  const during = phase === 'Durante' || (threat.id === 'apagon' && phase === 'Ahora');

  if (threat.stairs && highFloor(s) && during)
    extra.push('Vives en un piso alto: no uses el ascensor; si debes bajar, hazlo por las escaleras y con ayuda si alguien la necesita.');
  if (threat.id === 'apagon') {
    if (phase === 'Ahora' && s.home === 'casa') extra.push('Si hueles a gas: no enciendas nada, ventila, cierra la llave y llama al 112.');
    if (phase === 'Primeras 4 h' && s.hh.movred > 0) extra.push('Comprueba la autonomía de pilas, oxígeno o baterías de los productos de apoyo.');
    if (phase === 'Primeras 4 h' && s.hh.bebes > 0) extra.push('Prepara biberones y deja agua embotellada a mano.');
    if (phase === 'Primeras 4 h' && s.hh.mascotas > 0) extra.push('Agua y pienso a mano; correa y transportín preparados.');
    if (phase === 'Día 3 o más' && s.car) extra.push('Coche con al menos medio depósito. Úsalo solo si hay una ruta oficial indicada.');
  } else if (during) {
    if (s.hh.movred > 0) extra.push('Con movilidad reducida: avisa a la persona que te ayuda; no te muevas solo si no es imprescindible.');
    if (s.hh.bebes > 0) extra.push('Con bebés: una persona se encarga solo de ellos; coge pañales y leche si hay que salir.');
    if (s.hh.mascotas > 0) extra.push('Con mascotas: ten correa o transportín a mano; no las dejes atrás si puedes evitarlo.');
  }
  if (first && !(threat.id === 'apagon') && s.home === 'casa' && threat.id === 'incendio_forestal')
    extra.push('En una casa: limpia la vegetación seca alrededor y revisa el depósito de gas.');
  return base.concat(extra);
}

export function exitAdvice(threat: Threat, s: AppState): string {
  let t = threat.leave;
  if (highFloor(s) && s.hh.movred > 0)
    t += ' Con movilidad reducida en un piso alto, acuerda con antelación quién ayuda a bajar.';
  return t;
}

export { threatById };
