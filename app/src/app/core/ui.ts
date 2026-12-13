import { DestroyRef, Injectable, inject, signal } from '@angular/core';
import { Tab } from './models';
import { PrepPhaseId } from './prep';
import { Store } from './store';

const TABS: Tab[] = ['hoy', 'plan', 'guias', 'aj'];

/** Sub-pantallas de Guías. */
export type GuideView = 'menu' | 'lib' | 'tools' | 'map' | 'nature';
const GUIDES: GuideView[] = ['menu', 'lib', 'tools', 'map', 'nature'];

interface BatteryManager extends EventTarget {
  level: number;
  charging: boolean;
}

export type PersistState = 'pendiente' | 'concedido' | 'no-concedido' | 'no-disponible';

/** Pide al navegador que no purgue los datos locales; nunca lanza. */
export async function requestPersistence(
  storage: Pick<StorageManager, 'persist' | 'persisted'> | undefined,
): Promise<PersistState> {
  if (!storage?.persist) return 'no-disponible';
  try {
    return (await storage.persisted?.()) || (await storage.persist()) ? 'concedido' : 'no-concedido';
  } catch {
    return 'no-disponible';
  }
}

/** Estado de interfaz que no se persiste. */
@Injectable({ providedIn: 'root' })
export class Ui {
  private readonly store = inject(Store);

  readonly tab = signal<Tab>('hoy');
  readonly guide = signal<GuideView>('menu');
  /** Fase de Preparación que el usuario ha elegido a mano; null = la primera sin completar. */
  readonly prepPhase = signal<PrepPhaseId | null>(null);
  /** Apartado abierto dentro de una fase de Preparación (hogar, vivienda… o id de emergencia). */
  readonly section = signal<string | null>(null);
  /** Emergencia abierta en Planificar. */
  readonly planning = signal<string | null>(null);
  /** Pestaña de Planificar y kit abierto dentro de ella. */
  readonly planTab = signal<'emergencias' | 'kits' | 'avisos'>('emergencias');
  readonly planKit = signal<string | null>(null);
  /** Posición dentro de las fases de la emergencia activa. */
  readonly phaseIdx = signal(0);
  readonly modeOpen = signal(false);
  readonly editing = signal(false);
  readonly flash = signal<'off' | 'light' | 'sos'>('off');
  readonly online = signal(typeof navigator === 'undefined' ? true : navigator.onLine);
  readonly now = signal(Date.now());
  /** Nivel de batería (0-1) si el navegador lo permite. */
  readonly battery = signal<{ level: number; charging: boolean } | null>(null);

  /** Resultado de `navigator.storage.persist()` al arrancar. */
  readonly persisted = signal<PersistState>('pendiente');

  constructor() {
    if (typeof window !== 'undefined') {
      void requestPersistence(navigator.storage).then((r) => this.persisted.set(r));
      this.fromHash(window.location.hash);
      window.addEventListener('online', () => this.online.set(true));
      window.addEventListener('offline', () => this.online.set(false));
      this.initBattery();
    }
  }

  /** Enlaces directos: `/#plan`, `/#guias`, `/#guias/map`… */
  private fromHash(hash: string): void {
    const [t, g] = hash.replace(/^#\/?/, '').split('/');
    if (TABS.includes(t as Tab)) this.tab.set(t as Tab);
    if (t === 'guias' && GUIDES.includes(g as GuideView)) this.guide.set(g as GuideView);
  }

  go(tab: Tab): void {
    this.tab.set(tab);
    this.section.set(null);
    this.planning.set(null);
    this.planKit.set(null);
    if (tab === 'guias') this.guide.set('menu');
  }

  openGuide(view: GuideView): void {
    this.tab.set('guias');
    this.guide.set(view);
  }

  /** Abre una fase de Preparación (y opcionalmente un apartado) en Hoy. */
  openPrep(phase: PrepPhaseId, section: string | null = null): void {
    this.tab.set('hoy');
    this.prepPhase.set(phase);
    this.section.set(section);
  }

  /** Reloj para temporizadores: 1 s normal, 30 s en ahorro de batería. */
  startClock(destroyRef: DestroyRef): void {
    let handle: ReturnType<typeof setTimeout>;
    const loop = (): void => {
      this.now.set(Date.now());
      handle = setTimeout(loop, this.store.state().saver ? 30000 : 1000);
    };
    loop();
    destroyRef.onDestroy(() => clearTimeout(handle));
  }

  private initBattery(): void {
    const nav = navigator as Navigator & { getBattery?: () => Promise<BatteryManager> };
    nav.getBattery?.().then((b) => {
      const update = (): void => this.battery.set({ level: b.level, charging: b.charging });
      update();
      b.addEventListener('levelchange', update);
      b.addEventListener('chargingchange', update);
    }).catch(() => undefined);
  }
}
