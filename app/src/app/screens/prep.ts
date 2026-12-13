import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { backupMessage, backupOverdueDays } from '../core/backup';
import { HH_FIELDS, HOMES, hhSummary, hogarTips } from '../core/content';
import { Emergency, emergencyById, materialKey, needsKit } from '../core/emergencies';
import { kitList } from '../core/kit';
import { CardField, PlanData } from '../core/models';
import { BASE_SECTIONS, PrepPhaseId, currentPrepPhase, emergencyDone, planEmergencies, prepOverall, prepPhases } from '../core/prep';
import { Store } from '../core/store';
import { Ui } from '../core/ui';
import { Ic, IconName } from '../core/ic';
import { KitsScreen } from './kits';

/** Hoy en modo Preparación: tres fases (base del hogar → material común → por emergencia). */
@Component({
  selector: 'app-prep',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Ic, KitsScreen],
  template: `
    @if (ui.section(); as sec) {
      <div class="crumb"><button class="btn ghost small" (click)="ui.section.set(null)">← Atrás</button>
        <span class="muted">Hoy › Preparación › Fase {{ phase() }}</span></div>

      @switch (sec) {
        @case ('hogar') {
          <h1><app-ic name="users" /> Mi hogar</h1>
          <p class="muted">De aquí salen las cantidades de los kits y los consejos.</p>
          <div class="card">
            @for (f of fields; track f.key) {
              <div class="row sb pad">
                <span><app-ic [name]="f.icon" [size]="16" /> {{ f.label }}</span>
                <span class="stepper">
                  <button (click)="store.changeHousehold(f.key, -1)" [attr.aria-label]="'Menos ' + f.label">−</button>
                  <b>{{ store.state().hh[f.key] }}</b>
                  <button (click)="store.changeHousehold(f.key, 1)" [attr.aria-label]="'Más ' + f.label">+</button>
                </span>
              </div>
            }
          </div>
        }
        @case ('vivienda') {
          <h1><app-ic name="building" /> Vivienda</h1>
          <p class="muted">Se usa para adaptar los consejos y los kits (escaleras sin ascensor, gas…).</p>
          <div class="card">
            <div class="steps" aria-label="Tipo de vivienda">
              @for (h of homes; track h.id) {
                <button [class.on]="store.state().home === h.id" (click)="store.setHome(h.id)">{{ h.label }}</button>
              }
            </div>
            @if (store.state().home === 'piso') {
              <div class="row sb pad">
                <span>Planta</span>
                <span class="stepper">
                  <button (click)="store.setFloor(-1)" aria-label="Una planta menos">−</button>
                  <b>{{ store.state().floor }}</b>
                  <button (click)="store.setFloor(1)" aria-label="Una planta más">+</button>
                </span>
              </div>
            }
            <label class="chk">
              <input type="checkbox" [checked]="store.state().car" (change)="store.setCar($any($event.target).checked)">
              <span><app-ic name="car" [size]="16" /> Tengo coche</span>
            </label>
          </div>
          @if (tips().length) {
            <h2>Ten en cuenta</h2>
            <div class="card">@for (t of tips(); track t) { <p class="mini">• {{ t }}</p> }</div>
          }
        }
        @case ('contactos') {
          <h1><app-ic name="pin" /> Puntos de encuentro</h1>
          <div class="card">
            <label for="p-me"><b>Tu nombre</b></label>
            <input class="in" id="p-me" maxlength="60" placeholder="Cómo te llama tu familia" [value]="store.state().me"
              (change)="store.setMe($any($event.target).value)">
            <p class="mini">Firma los avisos a la familia («Soy …»), que se envían con el menú de compartir de tu móvil.</p>
          </div>

          <h2>Puntos de encuentro</h2>
          <div class="card">
            @for (p of store.state().points; track p.id) {
              <div class="rowin">
                <input class="in" [value]="p.name" aria-label="Nombre del punto" maxlength="60" (change)="store.updatePoint(p.id, { name: $any($event.target).value })">
                <input class="in" [value]="p.notes" aria-label="Dirección o indicaciones" placeholder="Dirección o indicaciones" maxlength="500" (change)="store.updatePoint(p.id, { notes: $any($event.target).value })">
                <button class="btn ghost small danger" (click)="store.deletePoint(p.id)" [attr.aria-label]="'Quitar ' + p.name">✕</button>
              </div>
            } @empty {
              <p class="mini">Añade al menos un punto (portal, casa de un familiar, plaza…).</p>
            }
            <div class="rowin mt">
              <input class="in" #pn maxlength="60" placeholder="Nombre (p. ej. Casa de la abuela)" aria-label="Nombre nuevo punto">
              <input class="in" #pt maxlength="500" placeholder="Dirección o indicaciones" aria-label="Indicaciones nuevo punto">
              <button class="btn small" (click)="addPoint(pn, pt)">Añadir</button>
            </div>
            <p class="mini">En Planificar eliges qué puntos propone cada emergencia.</p>
          </div>

          @for (p of contactFields; track p.field) {
            <div class="card">
              <label [for]="'p-' + p.field"><b><app-ic [name]="p.icon" /> {{ p.title }}</b></label>
              <textarea class="in area" [id]="'p-' + p.field" rows="3" maxlength="2000" [placeholder]="p.hint"
                [value]="store.state().plan[p.field]" (input)="store.setPlan(p.field, $any($event.target).value)"></textarea>
            </div>
          }
        }
        @case ('tarjeta') {
          <h1><app-ic name="idcard" /> Tarjeta de emergencia</h1>
          @for (g of cardGroups; track g.title) {
            <h2>{{ g.title }}</h2>
            <div class="card">
              @for (f of g.fields; track f.key) {
                <label class="mini" [for]="'c-' + f.key">{{ f.label }}</label>
                @if (f.long) {
                  <textarea class="in area" [id]="'c-' + f.key" rows="2" maxlength="1000" [placeholder]="f.hint"
                    [value]="store.state().card[f.key]" (input)="store.setCard(f.key, $any($event.target).value)"></textarea>
                } @else {
                  <input class="in" [id]="'c-' + f.key" maxlength="120" [placeholder]="f.hint"
                    [value]="store.state().card[f.key]" (input)="store.setCard(f.key, $any($event.target).value)">
                }
              }
            </div>
          }
          <button class="btn ghost mt" (click)="print()">Imprimir tarjeta</button>
        }
        @default {
          @if (emergency(); as e) {
            <h1><app-ic [name]="e.icon" /> {{ e.name }}</h1>
            <p class="muted">{{ e.summary }}</p>
            <div class="card">
              <b>Fases</b>
              @for (p of e.alerta; track p.id) { <p class="mini"><app-ic name="alert" [size]="16" /> Alerta · {{ p.name }}{{ p.when ? ': ' + p.when : '' }}</p> }
              @for (p of e.emergencia; track p.id) { <p class="mini"><app-ic name="siren" [size]="16" /> Emergencia · {{ p.name }}{{ p.when ? ': ' + p.when : '' }}</p> }
              @if (!e.alerta.length && !e.emergencia.length) { <p class="mini">Sin fases definidas.</p> }
              <button class="btn ghost mt" (click)="edit(e.id)">Ver y cambiar las fases en Planificar</button>
            </div>
            <div class="card">
              <b>Salir de casa</b>
              <p class="mini">{{ e.leave }}</p>
              @if (!e.leaveNeeded) {
                <p class="mini">En esta emergencia no está previsto salir de casa.</p>
              } @else if (kitOf(e); as k) {
                <p><b>Kit para llevar: <app-ic [name]="k.icon" [size]="16" /> {{ k.label }}</b></p>
              } @else {
                <p class="ojo">Hay que salir de casa y no has elegido ningún kit. No se puede completar hasta que lo elijas.</p>
              }
              <button class="btn ghost mt" (click)="edit(e.id)">{{ e.leaveNeeded && !e.kit ? 'Elegir kit en Planificar' : 'Cambiar en Planificar' }}</button>
            </div>
            <div class="card">
              <b>Material específico</b>
              @if (e.material.length) {
                @for (m of e.material; track $index) {
                  <label class="chk" [class.done]="store.state().checks[mkey(e.id, $index)]">
                    <input type="checkbox" [checked]="store.state().checks[mkey(e.id, $index)]"
                      (change)="store.toggleCheck(mkey(e.id, $index), $any($event.target).checked)">
                    <span>{{ m }}</span>
                  </label>
                }
              } @else {
                <p class="mini">No has añadido material específico. Puedes hacerlo en Planificar.</p>
              }
            </div>
          }
        }
      }

      <button class="btn mt" [class.ghost]="done(sec)" [disabled]="blocked()" (click)="toggleDone(sec)">
        @if (done(sec)) { <app-ic name="check" [size]="16" /> }
        {{ done(sec) ? 'Completado (pulsa para deshacer)' : blocked() ? 'Elige un kit para poder completarla' : 'Marcar como completado' }}
      </button>
    } @else {
      @if (overdue(); as d) {
        <div class="card"><span class="mini">{{ msg(d) }} Ajustes › Copia de datos.</span></div>
      }
      <div class="status">
        <div class="k">PREPARACIÓN</div>
        <h1>Tu hogar está al {{ overall().pct }} %</h1>
        <div>{{ hhText() }}</div>
        <div class="bar"><i [style.width.%]="overall().pct"></i></div>
      </div>

      @if (overall().complete) {
        <div class="card ok"><b>Toda la información está completada</b>
          <p class="mini">Revisa tu plan de vez en cuando: si cambia tu hogar, vuelve a la fase que corresponda.</p></div>
      } @else if (next(); as n) {
        <button class="card next linkcard" (click)="n.go()">
          <span class="mini">Siguiente paso</span><br><b>{{ n.text }}</b>
        </button>
      }

      <div class="phases" role="tablist" aria-label="Fases de preparación">
        @for (p of phases(); track p.id) {
          <button role="tab" [attr.aria-selected]="p.id === phase()" [class.on]="p.id === phase()" (click)="ui.prepPhase.set(p.id)">
            <b>Fase {{ p.id }}</b><span>{{ p.title }}</span>
            <small>@if (p.complete) { <app-ic name="check" [size]="16" /> Completa } @else { {{ p.done }} / {{ p.total }} }</small>
          </button>
        }
      </div>

      @switch (phase()) {
        @case (1) {
          <p class="muted">Cuéntanos cómo sois. Marca cada apartado como completado cuando lo tengas.</p>
          <div class="rows">
            @for (b of base; track b.key) {
              <button class="r go" (click)="ui.section.set(b.key)">
                <span class="e"><app-ic [name]="b.icon" /></span><span class="tx">{{ b.title }}<small>{{ b.hint }}</small></span>
                <span class="chip" [class.ok]="store.state().prep[b.key]">{{ store.state().prep[b.key] ? 'Completo' : 'Pendiente' }}</span>
              </button>
            }
          </div>
        }
        @case (2) {
          <p class="muted">Material que sirve en cualquier emergencia. Esta fase se completa al tener todo el kit de 72 h; los demás kits son opcionales.</p>
          <app-kits />
        }
        @case (3) {
          <p class="muted">Revisa cada emergencia de tu plan y márcala como revisada. Las fases se definen en Planificar.</p>
          <div class="rows">
            @for (e of mine(); track e.id) {
              <button class="r go" (click)="ui.section.set(e.id)">
                <span class="e"><app-ic [name]="e.icon" /></span><span class="tx">{{ e.name }}<small>{{ e.alerta.length }} de alerta · {{ e.emergencia.length }} de emergencia</small></span>
                <span class="chip" [class.ok]="isDone(e)" [class.w]="needsKit(e)">{{ status(e) }}</span>
              </button>
            }
          </div>
          @if (!mine().length) { <p class="muted">No hay emergencias en tu plan. Añádelas en Planificar.</p> }
        }
      }

      <div class="row sb mt">
        <button class="btn ghost small" [disabled]="phase() === 1" (click)="ui.prepPhase.set(prev())">← Fase anterior</button>
        <button class="btn ghost small" [disabled]="phase() === 3" (click)="ui.prepPhase.set(nextPhase())">Fase siguiente →</button>
      </div>

      <h2>¿Has oído algo?</h2>
      <button class="big amb" (click)="store.setMode('alerta')">Activar Alerta<small>Te preguntaré qué ocurre</small></button>
    }
  `,
})
export class PrepScreen {
  protected readonly store = inject(Store);
  protected readonly ui = inject(Ui);
  protected readonly fields = HH_FIELDS;
  protected readonly overdue = computed(() => backupOverdueDays(this.store.state()));
  protected readonly msg = backupMessage;
  protected readonly homes = HOMES;
  protected readonly base = BASE_SECTIONS;
  protected readonly contactFields: { field: keyof PlanData; icon: IconName; title: string; hint: string }[] = [
    { field: 'notify', icon: 'phone', title: '¿Quién avisa a quién?',
      hint: 'Orden de avisos y qué hacer sin cobertura (p. ej. mensaje «estamos bien» y acudir al punto 2 a las 18:00).' },
    { field: 'assist', icon: 'accessibility', title: 'Salida asistida',
      hint: 'Quién ayuda a quién, trayecto corto, ayudas de apoyo, vecino de confianza…' },
  ];
  protected readonly cardGroups: { title: string; fields: { key: CardField; label: string; hint: string; long?: boolean }[] }[] = [
    { title: 'Datos personales', fields: [
      { key: 'nombre', label: 'Nombre y apellidos', hint: '' },
      { key: 'nacimiento', label: 'Fecha de nacimiento', hint: 'dd/mm/aaaa' },
    ] },
    { title: 'Salud', fields: [
      { key: 'sangre', label: 'Grupo sanguíneo', hint: 'p. ej. A+' },
      { key: 'alergias', label: 'Alergias', hint: 'Medicamentos, alimentos, látex…', long: true },
      { key: 'medicacion', label: 'Medicación habitual (y dosis)', hint: '', long: true },
      { key: 'enfermedades', label: 'Enfermedades o condiciones', hint: 'Diabetes, epilepsia, marcapasos…', long: true },
      { key: 'ayudas', label: 'Productos de apoyo', hint: 'Bastón, audífono, oxígeno, gafas…', long: true },
    ] },
    { title: 'Sanidad y seguro', fields: [
      { key: 'sanidad', label: 'Tarjeta sanitaria, seguro y médico de cabecera', hint: '', long: true },
    ] },
    { title: 'Contactos de emergencia', fields: [
      { key: 'contactos', label: 'A quién avisar (nombre y teléfono)', hint: '', long: true },
    ] },
    { title: 'Otros', fields: [
      { key: 'notas', label: 'Otras notas útiles', hint: 'Mascotas, llaves, indicaciones para los equipos de rescate…', long: true },
    ] },
  ];

  protected readonly phases = computed(() => prepPhases(this.store.state()));
  protected readonly overall = computed(() => prepOverall(this.store.state()));
  protected readonly mine = computed(() => planEmergencies(this.store.state()));
  protected readonly hhText = computed(() => hhSummary(this.store.state()));
  protected readonly tips = computed(() => hogarTips(this.store.state()));
  /** Fase mostrada: la elegida a mano o la primera sin completar (la 3 si todo está completo). */
  protected readonly phase = computed<PrepPhaseId>(() => this.ui.prepPhase() ?? currentPrepPhase(this.store.state()) ?? 3);
  protected readonly emergency = computed(() => emergencyById(this.store.state(), this.ui.section()));

  protected readonly next = computed(() => {
    const s = this.store.state();
    const cur = currentPrepPhase(s);
    if (cur === 1) {
      const b = BASE_SECTIONS.find((x) => !s.prep[x.key])!;
      return { text: `Fase 1: completa «${b.title}»`, go: () => this.ui.openPrep(1, b.key) };
    }
    if (cur === 2) {
      const p = prepPhases(s)[1];
      return { text: `Fase 2: te faltan ${p.total - p.done} elementos del kit`, go: () => this.ui.openPrep(2) };
    }
    if (cur === 3) {
      const e = planEmergencies(s).find((x) => !emergencyDone(s, x))!;
      return { text: needsKit(e) ? `Fase 3: elige un kit para «${e.name}»` : `Fase 3: revisa «${e.name}»`, go: () => this.ui.openPrep(3, e.id) };
    }
    return null;
  });

  protected prev = (): PrepPhaseId => (Math.max(1, this.phase() - 1) as PrepPhaseId);
  protected nextPhase = (): PrepPhaseId => (Math.min(3, this.phase() + 1) as PrepPhaseId);
  protected mkey = materialKey;
  protected readonly needsKit = needsKit;

  protected kitOf(e: Emergency) {
    return e.kit ? kitList(this.store.state()).find((k) => k.id === e.kit) : undefined;
  }

  protected isDone(e: Emergency): boolean {
    return emergencyDone(this.store.state(), e);
  }

  protected status(e: Emergency): string {
    return needsKit(e) ? 'Falta kit' : this.isDone(e) ? 'Revisada' : 'Pendiente';
  }

  /** Una emergencia que exige salir de casa no se completa sin kit. */
  protected blocked(): boolean {
    const e = this.emergency();
    return !!e && needsKit(e) && !this.done(e.id);
  }

  private isBase(sec: string): sec is (typeof BASE_SECTIONS)[number]['key'] {
    return BASE_SECTIONS.some((b) => b.key === sec);
  }

  protected done(sec: string): boolean {
    const p = this.store.state().prep;
    return this.isBase(sec) ? p[sec] : !!p.revisadas[sec];
  }

  protected toggleDone(sec: string): void {
    if (this.blocked()) return;
    const v = !this.done(sec);
    if (this.isBase(sec)) this.store.setPrepFlag(sec, v);
    else this.store.setReviewed(sec, v);
    if (v) this.ui.section.set(null);
  }

  protected edit(id: string): void {
    this.ui.go('plan');
    this.ui.planning.set(id);
  }

  protected addPoint(n: HTMLInputElement, t: HTMLInputElement): void {
    if (this.store.addPoint(n.value, t.value)) { n.value = ''; t.value = ''; }
  }

  protected print(): void {
    window.print();
  }
}
