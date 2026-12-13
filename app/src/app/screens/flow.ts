import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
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
      <div class="crumb"><button class="btn ghost small" (click)="store.setActive(null)">← Cambiar</button>
        <span class="muted">{{ modeName() }} › {{ none.name }}</span></div>
      <div class="status">
        <div class="k">{{ label() }} · PASO 2 DE 2</div>
        <h1><app-ic [name]="none.icon" /> {{ none.name }}</h1>
      </div>

      @if (phases().length) {
        <div class="steps" aria-label="Fases">
          @for (p of phases(); track p.id; let i = $index) {
            <button [class.on]="i === idx()" [attr.aria-pressed]="i === idx()" (click)="ui.phaseIdx.set(i)">{{ p.name }}</button>
          }
        </div>
        @if (phase(); as p) {
          @if (p.when) { <div class="when"><b>Cuándo empieza:</b> {{ p.when }}</div> }
          @if (p.notes) { <div class="ojo"><b>Ten en cuenta:</b> {{ p.notes }}</div> }
          <div class="card">
            @for (t of p.steps; track $index) {
              <label class="chk" [class.done]="checked(p.id, $index)">
                <input type="checkbox" [checked]="checked(p.id, $index)" (change)="toggle(p.id, $index, $any($event.target).checked)">
                <span>{{ t }}</span>
              </label>
            } @empty {
              <p class="muted">Esta fase no tiene pasos todavía. Defínelos en Planificar.</p>
            }
          </div>
        }
      } @else {
        <div class="card"><p class="muted">
          {{ isAlert() ? 'Esta emergencia no tiene fases de alerta definidas.' : 'Esta emergencia no tiene fases definidas.' }}
          Puedes añadirlas en Planificar.</p></div>
      }

      @if (none.material.length) {
        <h2>Material de esta emergencia</h2>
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
          <b>¿Hay que salir?</b>
          <p>{{ leave() }}</p>
          @if (none.leaveNeeded) {
            @if (kit(); as k) {
              <p><b>Kit para llevar: <app-ic [name]="k.icon" [size]="16" /> {{ k.label }}</b></p>
              <details>
                <summary>Ver qué lleva ({{ kitItems().length }})</summary>
                @for (i of kitItems(); track i.id) { <p class="mini">• {{ i.n }}: {{ i.q }} {{ i.u }}</p> }
              </details>
            } @else {
              <p class="mini">No has elegido un kit para esta emergencia. Elígelo en Planificar.</p>
            }
          }
          @if (orderedPoints().length) {
            <p><b>Punto de encuentro</b></p>
            @for (p of orderedPoints(); track p.id) {
              <label class="chk">
                <input type="radio" name="punto" [checked]="store.state().goingTo === p.id" (change)="store.setGoingTo(p.id)">
                <span><b>{{ p.name }}</b>
                  @if (none.points.includes(p.id)) { <span class="chip ok">Recomendado</span> }
                  @if (p.notes) { <br><span class="mini">{{ p.notes }}</span> }
                </span>
              </label>
            }
          } @else {
            <p class="mini">No has definido puntos de encuentro. Puedes hacerlo en Hoy › Preparación › Fase 1.</p>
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
        <p class="mini">Escribe tu nombre en Hoy › Preparación › Fase 1 para firmar los avisos.</p>
      }

      @if (isAlert()) {
        <button class="big red" (click)="escalate(none.id)">Ya ha ocurrido<small>Pasar a Emergencia</small></button>
      }
      <button class="big grn" (click)="finish()">{{ isAlert() ? 'Falsa alarma' : 'Ha terminado' }}<small>Volver a normalidad</small></button>
    } @else {
      <div class="status">
        <div class="k">{{ label() }} · PASO 1 DE 2</div>
        <h1>{{ isAlert() ? '¿Qué está pasando?' : '¿Qué ha pasado?' }}</h1>
        <div>Elige lo más parecido. Los pasos dependen de la emergencia.</div>
      </div>
      <div class="rows">
        @for (x of mine(); track x.id) {
          <button class="r go" (click)="pick(x.id)"><span class="e"><app-ic [name]="x.icon" /></span><span class="tx">{{ x.name }}<small>{{ x.summary }}</small></span></button>
        }
      </div>
      @if (others().length) {
        <h2>Otras emergencias</h2>
        <div class="rows">
          @for (x of others(); track x.id) {
            <button class="r go" (click)="pick(x.id)"><span class="e"><app-ic [name]="x.icon" /></span><span class="tx">{{ x.name }}<small>{{ x.summary }}</small></span></button>
          }
        </div>
      }
      <button class="big grn" (click)="finish()">{{ isAlert() ? 'Falsa alarma' : 'Ha terminado' }}<small>Volver a normalidad</small></button>
    }
  `,
})
export class FlowScreen {
  protected readonly store = inject(Store);
  protected readonly ui = inject(Ui);
  protected readonly mkey = materialKey;

  protected readonly isAlert = computed(() => this.store.state().mode === 'alerta');
  protected readonly label = computed(() => (this.isAlert() ? 'ALERTA' : 'EMERGENCIA'));
  protected readonly modeName = computed(() => (this.isAlert() ? 'Alerta' : 'Emergencia'));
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
    const modo = this.isAlert() ? 'Alerta' : 'Emergencia';
    const ctx = (fase: string) => ({
      nombre: s.me.trim() || 'un familiar', modo, emergencia: e.name, fase,
      punto: g ? (g.notes ? `${g.name} (${g.notes})` : g.name) : '',
    });
    const out: { title: string; text: string }[] = [];
    const p = this.phase();
    if (p?.notify) {
      const first = this.idx() === 0;
      out.push({
        title: first ? `Avisar de que has activado el modo ${modo}` : `Avisar de la fase «${p.name}»`,
        text: renderNotice(p.message || (first ? s.notices.activar : s.notices.fase), ctx(p.name)),
      });
    }
    if (!this.isAlert() && g && e.leaveNotify) {
      out.push({ title: 'Avisar del punto de encuentro', text: renderNotice(e.leaveMessage || s.notices.punto, ctx(p?.name ?? '')) });
    }
    return out;
  });

  protected readonly leave = computed(() => {
    const s = this.store.state();
    let t = this.e()?.leave ?? '';
    if (highFloor(s) && s.hh.movred > 0)
      t += ' Con movilidad reducida en un piso alto, acuerda con antelación quién ayuda a bajar.';
    return t;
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
