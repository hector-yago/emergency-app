import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { t } from '../core/i18n';
import { Ic } from '../core/ic';
import { Flashlight, cardinal } from '../core/flashlight';
import { autonomia, people } from '../core/kit';
import { Store } from '../core/store';
import { Ui } from '../core/ui';

export interface TimerDef {
  id: string;
  label: string;
  minutes: number;
  note?: string;
  custom?: boolean;
}

/** Temporizadores predefinidos. Los tiempos salen del contenido de la app; en el de confinamiento nuclear no hay cifra oficial para la población. */
export const TIMERS: TimerDef[] = [
  { id: 'nevera', label: 'Nevera cerrada', minutes: 4 * 60, note: 'Conserva el frío unas 4 horas. Pasado el tiempo, desconfía de los perecederos.' },
  { id: 'congelador', label: 'Congelador cerrado', minutes: 48 * 60, note: 'Entre 24 y 48 horas, según esté de lleno.' },
  { id: 'hervir', label: 'Hervir el agua', minutes: 3, note: 'Un minuto de ebullición; ante la duda, tres.' },
  { id: 'rcp', label: 'RCP y desfibrilador (DEA): ciclo', minutes: 2,
    note: 'Cada 2 minutos el DEA vuelve a analizar el ritmo y conviene relevar a quien comprime (100-120 compresiones por minuto, 30 compresiones y 2 ventilaciones).' },
  { id: 'sangrado', label: 'Presionar una herida que sangra', minutes: 10, note: 'Presión firme y continua unos 10 minutos.' },
  { id: 'quemadura', label: 'Enfriar una quemadura', minutes: 15, note: 'Agua fría de 10 a 15 minutos.' },
  { id: 'calor', label: 'Síntomas de calor: volver a valorar', minutes: 60, note: 'Si duran más de una hora, consulta a un profesional sanitario.' },
  { id: 'ventilar', label: 'Ventilar si usas estufa o brasero', minutes: 15, note: 'Al menos dos veces al día, 15 minutos cada vez.' },
  { id: 'nuclear', label: 'Confinamiento por emergencia nuclear o radiológica', minutes: 48 * 60,
    note: 'Sin cifra oficial para la población: la guía de EE. UU. (CDC) recomienda al menos 24 horas y el Plan Básico de Emergencia Nuclear contempla confinamientos de hasta 2 días. Quédate hasta que Protección Civil indique otra cosa.' },
];

/** Duración legible: «4 h», «2 d», «1 h 30 min». */
export function formatDuration(minutes: number): string {
  const d = Math.floor(minutes / 1440);
  const h = Math.floor((minutes % 1440) / 60);
  const m = minutes % 60;
  if (d && !h && !m) return `${d} d`;
  return [d ? `${d} d` : '', h ? `${h} h` : '', m ? `${m} min` : ''].filter(Boolean).join(' ');
}

export function formatRemaining(ms: number): string {
  const s = Math.max(0, Math.ceil(ms / 1000));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  return `${h}:${String(m).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

/** Recargas aproximadas de móvil con una batería externa (rendimiento real ≈ 70 %). */
export function recharges(powerBankMah: number, phoneMah: number): number {
  if (!(powerBankMah > 0) || !(phoneMah > 0)) return 0;
  return Math.round(((powerBankMah * 0.7) / phoneMah) * 10) / 10;
}

@Component({
  selector: 'app-tools',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Ic],
  template: `
    <h1>{{ t('tools.titulo.utiles') }}</h1>
    <div class="grid g3">
      <button class="tile" (click)="light()"><span class="ico"><app-ic name="flashlight" /></span>{{ t('app.linterna.titulo') }}</button>
      <button class="tile" [disabled]="store.state().saver" (click)="ui.flash.set('sos')">
        <span class="ico"><app-ic name="lifebuoy" /></span>{{ t('tools.boton.sosVisual') }}
        @if (store.state().saver) { <span class="mini">{{ t('tools.ayuda.noDisponibleEnAhorro') }}</span> }
      </button>
      <button class="tile" [attr.aria-pressed]="compass() !== 'off'" (click)="toggleCompass()"><span class="ico"><app-ic name="compass" /></span>{{ t('tools.boton.brujula') }}</button>
    </div>

    @if (compass() !== 'off') {
      <div class="card compass">
        @switch (compass()) {
          @case ('asking') { <p>{{ t('tools.texto.esperandoDatosDelSensor') }}</p> }
          @case ('denied') {
            <p class="ojo">{{ t('tools.texto.noHayPermisoPara') }}</p>
          }
          @case ('unavailable') { <p class="ojo">{{ t('tools.texto.esteDispositivoNoTiene') }}</p> }
          @case ('on') {
            <svg viewBox="-120 -120 240 240" role="img" [attr.aria-label]="t('tools.aria.brujula', { p0: heading(), p1: dir() })">
              <g [attr.transform]="'rotate(' + (-heading()) + ')'">
                <circle r="100" fill="none" stroke="currentColor" stroke-width="3" />
                @for (tick of ticks; track tick) {
                  <line x1="0" y1="-100" x2="0" [attr.y2]="tick % 90 === 0 ? -80 : -90" stroke="currentColor" stroke-width="2" [attr.transform]="'rotate(' + tick + ')'" />
                }
                <text x="0" y="-60" text-anchor="middle" font-size="26" font-weight="800" class="north">{{ t('tools.texto.n') }}</text>
                <text x="62" y="9" text-anchor="middle" font-size="22" fill="currentColor">{{ t('tools.texto.e') }}</text>
                <text x="0" y="78" text-anchor="middle" font-size="22" fill="currentColor">{{ t('tools.texto.s') }}</text>
                <text x="-62" y="9" text-anchor="middle" font-size="22" fill="currentColor">{{ t('tools.texto.o') }}</text>
              </g>
              <polygon class="north" points="0,-118 9,-102 -9,-102" />
            </svg>
            <div class="bigtxt">{{ heading() }}° {{ dir() }}</div>
            <p class="mini">{{ t('tools.ayuda.norteMagneticoMantenEl') }}</p>
          }
        }
        <button class="btn ghost" (click)="stopCompass()">{{ t('tools.boton.cerrarBrujula') }}</button>
      </div>
    }

    <h2>{{ t('tools.subtitulo.temporizadores') }}</h2>
    <div class="tscroll">
      <table class="tbl">
        <thead><tr><th scope="col">{{ t('planner.ayuda.nombre') }}</th><th scope="col">{{ t('tools.cabecera.tiempoRestante') }}</th><th scope="col">{{ t('tools.cabecera.controles') }}</th></tr></thead>
        <tbody>
          @for (d of all(); track d.id) {
            <tr [class.run]="stateOf(d) === 'running'" [class.done]="stateOf(d) === 'done'">
              <th scope="row">
                {{ d.label }} <span class="mini">({{ duration(d) }})</span>
                @if (d.note) { <div class="mini note">{{ d.note }}</div> }
              </th>
              <td class="tt" aria-live="off">{{ remaining(d) }}</td>
              <td class="tc">
                <button class="ib" [disabled]="stateOf(d) === 'running'" (click)="start(d)" [attr.aria-label]="t('tools.aria.iniciar', { p0: d.label })"><app-ic name="play" /><span class="lbl">{{ stateOf(d) === 'paused' ? t('tools.texto.reanudar') : t('tools.texto.iniciar') }}</span></button>
                <button class="ib" [disabled]="stateOf(d) !== 'running'" (click)="store.pauseTimer(d.id)" [attr.aria-label]="t('tools.aria.pausar', { p0: d.label })"><app-ic name="pause" /><span class="lbl">{{ t('tools.texto.pausar') }}</span></button>
                <button class="ib" [disabled]="stateOf(d) === 'idle'" (click)="store.stopTimer(d.id)" [attr.aria-label]="t('tools.aria.reiniciar', { p0: d.label })"><app-ic name="undo" /><span class="lbl">{{ t('tools.texto.reiniciar') }}</span></button>
                @if (d.custom) {
                  <button class="ib danger" (click)="store.deleteTimer(d.id)" [attr.aria-label]="t('tools.aria.eliminar', { p0: d.label })"><app-ic name="trash" /><span class="lbl">{{ t('comun.acciones.eliminar') }}</span></button>
                }
              </td>
            </tr>
          }
        </tbody>
      </table>
    </div>
    <div class="card">
      <b><app-ic name="plus" [size]="16" /> {{ t('tools.etiqueta.temporizadorPropio') }}</b>
      <div class="rowin mt">
        <input class="in" #tn maxlength="60" [placeholder]="t('tools.campo.nombrePEjTomar')" [attr.aria-label]="t('tools.aria.nombreDelTemporizador')">
        <input class="in short" #th type="number" min="0" max="336" value="0" [attr.aria-label]="t('tools.aria.horas')">
        <span class="mini">{{ t('tools.ayuda.h') }}</span>
        <input class="in short" #tm type="number" min="0" max="59" value="30" [attr.aria-label]="t('tools.aria.minutos')">
        <span class="mini">{{ t('tools.ayuda.min') }}</span>
        <button class="btn small" (click)="add(tn, th, tm)">{{ t('prep.boton.anadir') }}</button>
      </div>
    </div>

    <h2>{{ t('tools.subtitulo.paraCuantosDiasTengo') }}</h2>
    <div class="card">
      <p class="mini">{{ t('tools.ayuda.segunTuHogarPersonas', { p0: personas() }) }}</p>
      <div class="grid">
        <label class="mini">{{ t('tools.ayuda.aguaQueTengoLitros') }}
          <input class="in" type="number" min="0" [value]="waterL()" (input)="waterL.set(+$any($event.target).value)"></label>
        <label class="mini">{{ t('tools.ayuda.comidaQueTengoKcal') }}
          <input class="in" type="number" min="0" step="500" [value]="foodKcal()" (input)="foodKcal.set(+$any($event.target).value)"></label>
      </div>
      <p class="mt"><b>{{ t('tools.etiqueta.aguaDiasComidaDias', { p0: auto().agua, p1: auto().comida }) }}</b></p>
      <p class="mini">{{ t('tools.ayuda.referenciaLaEtiquetaDe') }}</p>
    </div>


    <h2>{{ t('tools.subtitulo.autonomiaDeBateria') }}</h2>
    <div class="card">
      <div class="grid">
        <label class="mini">{{ t('tools.ayuda.bateriaExternaMah') }}
          <input class="in" type="number" min="0" [value]="bank()" (input)="bank.set(+$any($event.target).value)"></label>
        <label class="mini">{{ t('tools.ayuda.bateriaDelMovilMah') }}
          <input class="in" type="number" min="0" [value]="phone()" (input)="phone.set(+$any($event.target).value)"></label>
      </div>
      <p class="mt"><b>{{ t('tools.etiqueta.recargasCompletas', { p0: rech() }) }}</b></p>
      <p class="mini">{{ t('tools.ayuda.estimacionConUnRendimiento') }}</p>
    </div>
  `,
})
export class ToolsScreen {
  protected readonly t = t;
  protected readonly store = inject(Store);
  protected readonly ui = inject(Ui);
  private readonly flashlight = inject(Flashlight);
  protected readonly compass = signal<'off' | 'asking' | 'on' | 'denied' | 'unavailable'>('off');
  protected readonly heading = signal(0);
  protected readonly dir = computed(() => cardinal(this.heading()));
  protected readonly ticks = Array.from({ length: 24 }, (_, i) => i * 15);
  private listener: ((e: Event) => void) | null = null;
  private timer: ReturnType<typeof setTimeout> | null = null;
  protected readonly presets = TIMERS;
  protected readonly all = computed<TimerDef[]>(() => [
    ...this.presets,
    ...this.store.state().timerDefs.map((d): TimerDef => ({ id: d.id, label: d.label, minutes: d.minutes, custom: true })),
  ]);
  protected readonly bank = signal(10000);
  protected readonly phone = signal(4000);
  protected readonly rech = computed(() => recharges(this.bank(), this.phone()));
  protected readonly waterL = signal(20);
  protected readonly foodKcal = signal(20000);
  protected readonly personas = computed(() => people(this.store.state().hh));
  protected readonly auto = computed(() => autonomia(this.store.state().hh, this.waterL(), this.foodKcal()));

  constructor() {
    const destroy = inject(DestroyRef);
    this.ui.startClock(destroy);
    destroy.onDestroy(() => this.stopCompass());
  }

  /** Luz de pantalla (y flash LED si el dispositivo lo permite). */
  protected light(): void {
    this.ui.flash.set('light');
    void this.flashlight.start();
  }

  protected async toggleCompass(): Promise<void> {
    if (this.compass() !== 'off') this.stopCompass();
    else await this.startCompass();
  }

  /** iPhone exige permiso expreso (requestPermission) y da el rumbo en webkitCompassHeading; Android da alpha absoluto. */
  protected async startCompass(): Promise<void> {
    const DOE = (window as unknown as { DeviceOrientationEvent?: { requestPermission?: () => Promise<string> } }).DeviceOrientationEvent;
    if (!DOE) { this.compass.set('unavailable'); return; }
    this.compass.set('asking');
    if (typeof DOE.requestPermission === 'function') {
      try {
        if ((await DOE.requestPermission()) !== 'granted') { this.compass.set('denied'); return; }
      } catch {
        this.compass.set('denied');
        return;
      }
    }
    let got = false;
    this.listener = (ev: Event): void => {
      const e = ev as DeviceOrientationEvent & { webkitCompassHeading?: number };
      let h: number | null = null;
      if (typeof e.webkitCompassHeading === 'number') h = e.webkitCompassHeading;
      else if (e.absolute && typeof e.alpha === 'number') h = (360 - e.alpha) % 360;
      if (h === null || !isFinite(h)) return;
      got = true;
      this.heading.set(Math.round(h) % 360);
      if (this.compass() !== 'on') this.compass.set('on');
    };
    window.addEventListener('deviceorientationabsolute', this.listener, true);
    window.addEventListener('deviceorientation', this.listener, true);
    this.timer = setTimeout(() => {
      if (!got) { this.removeListeners(); this.compass.set('unavailable'); }
    }, 3000);
  }

  protected stopCompass(): void {
    this.removeListeners();
    this.compass.set('off');
  }

  private removeListeners(): void {
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
    if (this.listener) {
      window.removeEventListener('deviceorientationabsolute', this.listener, true);
      window.removeEventListener('deviceorientation', this.listener, true);
    }
    this.listener = null;
  }

  /** Parado (con su duración completa), en marcha, en pausa o terminado. */
  protected stateOf(t: TimerDef): 'idle' | 'running' | 'paused' | 'done' {
    const st = this.store.state();
    const end = st.timers[t.id];
    if (typeof end === 'number') return end > this.ui.now() ? 'running' : 'done';
    return st.timerPaused[t.id] !== undefined ? 'paused' : 'idle';
  }

  protected remaining(t: TimerDef): string {
    const st = this.store.state();
    switch (this.stateOf(t)) {
      case 'running': return formatRemaining((st.timers[t.id] as number) - this.ui.now());
      case 'paused': return formatRemaining(st.timerPaused[t.id]);
      case 'done': return formatRemaining(0);
      default: return formatRemaining(t.minutes * 60000);
    }
  }

  protected duration(t: TimerDef): string {
    return formatDuration(t.minutes);
  }

  protected start(t: TimerDef): void {
    this.store.startTimer(t.id, t.minutes * 60000);
  }

  protected add(n: HTMLInputElement, h: HTMLInputElement, m: HTMLInputElement): void {
    if (this.store.addTimer(n.value, (Number(h.value) || 0) * 60 + (Number(m.value) || 0))) {
      n.value = '';
      h.value = '0';
      m.value = '30';
    }
  }
}
