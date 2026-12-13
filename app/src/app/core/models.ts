export interface Household {
  adultos: number;
  jovenes: number;
  ninos: number;
  bebes: number;
  movred: number;
  mascotas: number;
}

export type HouseholdKey = keyof Household;
/** Tipo de vivienda: un piso (con planta) o una casa. */
export type HomeType = 'piso' | 'casa';
/** Plantillas de kit integradas. */
export type BaseKit = 'home72' | 'home14' | 'bag';
/** Identificador de un kit: una plantilla integrada o el id de un kit propio. */
export type KitType = string;

/** Kit creado por el usuario a partir de una plantilla. */
export interface CustomKit {
  id: string;
  name: string;
  icon: string;
  base: BaseKit;
}

export interface CustomItem {
  id: string;
  n: string;
  u: string;
  q: number;
}

export interface KitItem {
  id: string;
  n: string;
  u: string;
  note: string;
  q: number;
  custom: boolean;
}

export interface PlanData {
  notify: string;
  assist: string;
}

/** Tarjeta de emergencia por apartados. Solo vive en el dispositivo. */
export interface CardData {
  nombre: string;
  nacimiento: string;
  sangre: string;
  alergias: string;
  medicacion: string;
  enfermedades: string;
  ayudas: string;
  sanidad: string;
  contactos: string;
  notas: string;
}

export type CardField = keyof CardData;

export interface MeetingPoint {
  id: string;
  name: string;
  notes: string;
}

/** Temporizador creado por el usuario. */
export interface CustomTimer {
  id: string;
  label: string;
  minutes: number;
}

import { NoticeTemplates } from './notify';

export type ThemePref = 'auto' | 'light' | 'dark';
export type Mode = 'prep' | 'alerta' | 'emergencia';

/** Una fase de una emergencia (de alerta o de emergencia): cuándo empieza, qué tener en cuenta y qué hacer. */
export interface Phase {
  id: string;
  name: string;
  when: string;
  notes: string;
  steps: string[];
  /** Proponer avisar a la familia al llegar a esta fase. */
  notify: boolean;
  /** Mensaje propio; vacío = el predeterminado de Planificar › Avisos. */
  message: string;
}

/** Emergencia creada por el usuario. Las integradas viven en `threats.ts` y solo se guardan sus ediciones. */
export interface CustomEmergency {
  id: string;
  icon: string;
  name: string;
  summary: string;
  /** Qué hacer respecto a salir de casa, si hace falta salir y qué kit llevar. */
  leaveText: string;
  leaveNeeded: boolean;
  kit: string | null;
  /** Puntos de encuentro propuestos para esta emergencia. */
  points: string[];
  /** Avisar a la familia al elegir punto de encuentro y mensaje propio (vacío = predeterminado). */
  leaveNotify: boolean;
  leaveMessage: string;
  alerta: Phase[];
  emergencia: Phase[];
  material: string[];
}

/** Ediciones del usuario sobre una emergencia integrada (lo no editado sigue el valor por defecto). */
export interface EmergencyEdit {
  icon?: string;
  name?: string;
  summary?: string;
  leaveText?: string;
  leaveNeeded?: boolean;
  kit?: string | null;
  points?: string[];
  leaveNotify?: boolean;
  leaveMessage?: string;
  alerta?: Phase[];
  emergencia?: Phase[];
  material?: string[];
}

/** Avance de la Preparación: fase 1 (base del hogar), fase 2 (material común, derivado de los kits) y fase 3 (por emergencia). */
export interface PrepState {
  hogar: boolean;
  vivienda: boolean;
  contactos: boolean;
  tarjeta: boolean;
  /** Emergencias de mi plan ya revisadas (fase 3). */
  revisadas: Record<string, boolean>;
}

export interface AppState {
  /** Versión del esquema (ver core/migrations.ts). */
  v: number;
  hh: Household;
  home: HomeType;
  /** Planta (solo pisos). */
  floor: number;
  car: boolean;
  kitType: KitType;
  /** Pasos del asistente marcados: clave `amenaza:fase:índice`. */
  checks: Record<string, boolean>;
  /** Elementos del kit que ya se tienen: clave `tipoKit:idElemento`. */
  kit: Record<string, boolean>;
  custom: CustomItem[];
  hidden: Record<string, boolean>;
  /** Cantidades editadas a mano: clave `tipoKit:idElemento`. */
  qty: Record<string, number>;
  saver: boolean;
  /** Tema de la interfaz: auto = el del sistema. Ajuste del dispositivo. */
  theme: ThemePref;
  /** Ubicación de «mi casa» marcada por el usuario; solo se guarda en el dispositivo. */
  homePos: { lat: number; lon: number } | null;
  plan: PlanData;
  /** Temporizadores: instante de fin (ms epoch) o null si parado. */
  timers: Record<string, number | null>;
  /** Modo actual y emergencia activa (para abrir la app donde se dejó). */
  mode: Mode;
  active: string | null;
  prep: PrepState;
  edits: Record<string, EmergencyEdit>;
  emergencies: CustomEmergency[];
  /** Emergencias que forman parte de mi plan (integradas y propias). */
  inPlan: string[];
  /** Emergencias integradas eliminadas por el usuario (se pueden restaurar). */
  removed: string[];
  /** Kits creados por el usuario. */
  kits: CustomKit[];
  card: CardData;
  points: MeetingPoint[];
  /** Tu nombre, para los avisos a la familia. */
  me: string;
  /** Punto de encuentro elegido en la emergencia en curso. */
  goingTo: string | null;
  timerDefs: CustomTimer[];
  /** Tiempo que le quedaba (ms) a los temporizadores en pausa. */
  timerPaused: Record<string, number>;
  /** Mensajes de aviso a la familia. */
  notices: NoticeTemplates;
  /** Marca de tiempo (ms) de la última copia completa exportada; null si nunca. */
  lastExport: number | null;
}

export type Tab = 'hoy' | 'plan' | 'guias' | 'aj';
