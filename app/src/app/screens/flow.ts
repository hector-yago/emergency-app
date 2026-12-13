import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { t } from '../core/i18n';
import { Ic } from '../core/ic';
import { highFloor } from '../core/content';
import { checkKey, emergencyById, materialKey, resolveAll } from '../core/emergencies';
import { kitList, visibleKit } from '../core/kit';
import { renderNotice } from '../core/notify';
import { Store } from '../core/store';
import { Ui } from '../core/ui';
import { NotifySend } from './notify-send';

/** Hoy en modo Alerta o Emergencia: elegir qué ocurre y seguir las fases definidas en Planificar (solo lectura). */
@Component({
  selector: 'app-flow',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Ic, NotifySend],
  template: `
    @if (e(); as none) {
      <div class="crumb"><button class="btn ghost small" (click)="store.setActive(null)">{{ t('flow.boton.cambiar') }}</button>
        <span class="muted">{{ modeName() }} › {{ none.name }}</span></div>
      <div class="status">
        <div class="k">{{ t('flow.texto.paso2De2', { p0: label() }) }}</div>
        <h1><app-ic [name]="none.icon" /> {{ none.name }}</h1>
      </div>

      @if (phases().length) {
        <div class="steps" [attr.aria-label]="t('prep.etiqueta.fases')">
          @for (p of phases(); track p.id; let i = $index) {
            <button [class.on]="i === idx()" [attr.aria-pressed]="i === idx()" (click)="ui.phaseIdx.set(i)">{{ p.name }}</button>
          }
        </div>
        @if (phase(); as p) {
          @if (p.when) { <div class="when"><b>{{ t('flow.etiqueta.cuandoEmpieza') }}</b> {{ p.when }}</div> }
          @if (p.notes) { <div class="ojo"><b>{{ t('flow.etiqueta.tenEnCuenta') }}</b> {{ p.notes }}</div> }
          <div class="card">
            @for (step of p.steps; track $index) {
              <label class="chk" [class.done]="checked(p.id, $index)">
                <input type="checkbox" [checked]="checked(p.id, $index)" (change)="toggle(p.id, $index, $any($event.target).checked)">
                <span>{{ step }}</span>
              </label>
            } @empty {
              <p class="muted">{{ t('flow.texto.estaFaseNoTiene') }}</p>
            }
          </div>
        }
      } @else {
        <div class="card"><p class="muted">
          {{ t('flow.texto.puedesAnadirlasEnPlanificar', { p0: isAlert() ? 'Esta emergencia no tiene fases de alerta definidas.' : 'Esta emergencia no tiene fases definidas.' }) }}</p></div>
      }

      @if (none.material.length) {
        <h2>{{ t('flow.subtitulo.materialDeEstaEmergencia') }}</h2>
        <div class="card">
          @for (m of none.material; track $index) {
            <label class="chk" [class.done]="store.state().checks[mkey(none.id, $index)]">
              <input type="checkbox" [checked]="store.state().checks[mkey(none.id, $index)]"
                (change)="store.toggleCheck(mkey(none.id, $index), $any($event.target).checked)">
              <span>{{ m }}</span>
            </label>
          }
        </div>
      }

      @if (!isAlert()) {
        <div class="card alert info">
          <b>{{ t('flow.etiqueta.hayQueSalir') }}</b>
          <p>{{ leave() }}</p>
          @if (none.leaveNeeded) {
            @if (kit(); as k) {
              <p><b>{{ t('prep.etiqueta.kitParaLlevar') }} <app-ic [name]="k.icon" [size]="16" /> {{ k.label }}</b></p>
              <details>
                <summary>{{ t('flow.resumen.verQueLleva', { p0: kitItems().length }) }}</summary>
                @for (i of kitItems(); track i.id) { <p class="mini">• {{ i.n }}: {{ i.q }} {{ i.u }}</p> }
              </details>
            } @else {
              <p class="mini">{{ t('flow.ayuda.noHasElegidoUn') }}</p>
            }
          }
          @if (orderedPoints().length) {
            <p><b>{{ t('flow.etiqueta.puntoDeEncuentro') }}</b></p>
            @for (p of orderedPoints(); track p.id) {
              <label class="chk">
                <input type="radio" name="punto" [checked]="store.state().goingTo === p.id" (change)="store.setGoingTo(p.id)">
                <span><b>{{ p.name }}</b>
                  @if (none.points.includes(p.id)) { <span class="chip ok">{{ t('flow.texto.recomendado') }}</span> }
                  @if (p.notes) { <br><span class="mini">{{ p.notes }}</span> }
                </span>
              </label>
            }
          } @else {
            <p class="mini">{{ t('flow.ayuda.noHasDefinidoPuntos') }}</p>
          }
        </div>
      }

      @for (n of notices(); track n.title) {
        <div class="card">
          <b><app-ic name="message" /> {{ n.title }}</b>
          <app-notify-send [text]="n.text" />
        </div>
      }
      @if (notices().length && !store.state().me.trim()) {
        <p class="mini">{{ t('flow.ayuda.escribeTuNombreEn') }}</p>
      }

      @if (isAlert()) {
        <button class="big red" (click)="escalate(none.id)">{{ t('flow.boton.yaHaOcurrido') }}<small>{{ t('flow.ayuda.pasarAEmergencia') }}</small></button>
      }
      <button class="big grn" (click)="finish()">{{ isAlert() ? t('flow.texto.falsaAlarma') : t('flow.texto.haTerminado') }}<small>{{ t('flow.ayuda.volverANormalidad') }}</small></button>
    } @else {
      <div class="status">
        <div class="k">{{ t('flow.texto.paso1De2', { p0: label() }) }}</div>
        <h1>{{ isAlert() ? t('flow.texto.queEstaPasando') : t('flow.texto.queHaPasado') }}</h1>
        <div>{{ t('flow.texto.eligeLoMasParecido') }}</div>
      </div>
      <div class="rows">
        @for (x of mine(); track x.id) {
          <button class="r go" (click)="pick(x.id)"><span class="e"><app-ic [name]="x.icon" /></span><span class="tx">{{ x.name }}<small>{{ x.summary }}</small></span></button>
        }
      </div>
      @if (others().length) {
        <h2>{{ t('flow.subtitulo.otrasEmergencias') }}</h2>
        <div class="rows">
          @for (x of others(); track x.id) {
            <button class="r go" (click)="pick(x.id)"><span class="e"><app-ic [name]="x.icon" /></span><span class="tx">{{ x.name }}<small>{{ x.summary }}</small></span></button>
          }
        </div>
      }
      <button class="big grn" (click)="finish()">{{ isAlert() ? t('flow.texto.falsaAlarma') : t('flow.texto.haTerminado') }}<small>{{ t('flow.ayuda.volverANormalidad') }}</small></button>
    }
  `,
})
export class FlowScreen {
  protected readonly t = t;
  protected readonly store = inject(Store);
  protected readonly ui = inject(Ui);
  protected readonly mkey = materialKey;

  protected readonly isAlert = computed(() => this.store.state().mode === 'alerta');
  protected readonly label = computed(() => (this.isAlert() ? 'ALERTA' : 'EMERGENCIA'));
  protected readonly modeName = computed(() => (this.isAlert() ? t('app.modo.alerta.nombre') : t('app.modo.emergencia.nombre')));
  protected readonly all = computed(() => resolveAll(this.store.state()));
  protected readonly mine = computed(() => this.all().filter((x) => x.inPlan));
  protected readonly others = computed(() => this.all().filter((x) => !x.inPlan));
  protected readonly e = computed(() => emergencyById(this.store.state(), this.store.state().active));
  protected readonly phases = computed(() => {
    const e = this.e();
    return e ? (this.isAlert() ? e.alerta : e.emergencia) : [];
  });
  protected readonly idx = computed(() => Math.min(this.ui.phaseIdx(), Math.max(0, this.phases().length - 1)));
  protected readonly phase = computed(() => this.phases()[this.idx()]);
  protected readonly kit = computed(() => {
    const k = this.e()?.kit;
    return k ? kitList(this.store.state()).find((x) => x.id === k) : undefined;
  });
  protected readonly kitItems = computed(() => {
    const k = this.kit();
    return k ? visibleKit(this.store.state(), k.id) : [];
  });
  protected readonly orderedPoints = computed(() => {
    const e = this.e();
    const all = this.store.state().points;
    const rec = new Set(e?.points ?? []);
    return [...all.filter((p) => rec.has(p.id)), ...all.filter((p) => !rec.has(p.id))];
  });
  protected readonly goingTo = computed(() => {
    const id = this.store.state().goingTo;
    return id ? this.store.state().points.find((p) => p.id === id) : undefined;
  });

  /** Avisos propuestos ahora, según lo configurado en Planificar: al llegar a la fase y al elegir punto de encuentro. */
  protected readonly notices = computed(() => {
    const s = this.store.state();
    const e = this.e();
    if (!e) return [];
    const g = this.goingTo();
    const modo = this.isAlert() ? t('app.modo.alerta.nombre') : t('app.modo.emergencia.nombre');
    const ctx = (fase: string) => ({
      nombre: s.me.trim() || t('flow.texto.unFamiliar'), modo, emergencia: e.name, fase,
      punto: g ? (g.notes ? `${g.name} (${g.notes})` : g.name) : '',
    });
    const out: { title: string; text: string }[] = [];
    const p = this.phase();
    if (p?.notify) {
      const first = this.idx() === 0;
      out.push({
        title: first ? t('flow.mensaje.avisarModo', { p0: modo }) : t('flow.mensaje.avisarFase', { p0: p.name }),
        text: renderNotice(p.message || (first ? s.notices.activar : s.notices.fase), ctx(p.name)),
      });
    }
    if (!this.isAlert() && g && e.leaveNotify) {
      out.push({ title: t('flow.titulo.avisarDelPuntoDe'), text: renderNotice(e.leaveMessage || s.notices.punto, ctx(p?.name ?? '')) });
    }
    return out;
  });

  protected readonly leave = computed(() => {
    const s = this.store.state();
    let txt = this.e()?.leave ?? '';
    if (highFloor(s) && s.hh.movred > 0)
      txt += ' ' + t('flow.texto.conMovilidadReducidaEn');
    return txt;
  });

  protected pick(id: string): void {
    this.ui.phaseIdx.set(0);
    this.store.setActive(id);
  }

  protected escalate(id: string): void {
    this.ui.phaseIdx.set(0);
    this.store.setMode('emergencia', id);
  }

  protected finish(): void {
    this.ui.phaseIdx.set(0);
    this.store.setMode('prep');
  }

  private key(phaseId: string, i: number): string {
    return checkKey(this.store.state().active ?? '', this.isAlert() ? 'alerta' : 'emergencia', phaseId, i);
  }

  protected checked(phaseId: string, i: number): boolean {
    return !!this.store.state().checks[this.key(phaseId, i)];
  }

  protected toggle(phaseId: string, i: number, v: boolean): void {
    this.store.toggleCheck(this.key(phaseId, i), v);
  }
}
