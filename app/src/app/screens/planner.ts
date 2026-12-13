import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { Emergency, newPhase, removedEmergencies, resolveAll } from '../core/emergencies';
import { DEFAULT_NOTICES, PLACEHOLDERS, renderNotice } from '../core/notify';
import { KIT_TYPES, kitList, visibleKit } from '../core/kit';
import { BaseKit, Phase } from '../core/models';
import { Dialogs } from '../core/dialogs';
import { Store } from '../core/store';
import { Ui } from '../core/ui';
import { Ic, iconText } from '../core/ic';
import { KitsScreen } from './kits';

type Kind = 'alerta' | 'emergencia';

/** Planificar: define tus emergencias (fases, salir de casa, kit) y tus kits. Lo que se define aquí se sigue en Hoy. */
@Component({
  selector: 'app-planner',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Ic, KitsScreen],
  template: `
    @if (current(); as e) {
      <div class="crumb"><button class="btn ghost small" (click)="close()">← Atrás</button>
        <span class="muted">Planificar › {{ e.name }}</span></div>
      <h1><app-ic [name]="e.icon" /> {{ e.name }}</h1>

      <div class="card">
        <div class="grid">
          <div><label class="mini" for="e-icon">Emoji propio (opcional)</label>
            <input class="in" id="e-icon" maxlength="8" [value]="iconText(e.icon)" (change)="store.setInfo(e.id, { icon: $any($event.target).value })"></div>
          <div><label class="mini" for="e-name">Título</label>
            <input class="in" id="e-name" maxlength="60" [value]="e.name" (change)="store.setInfo(e.id, { name: $any($event.target).value })"></div>
        </div>
        <label class="mini" for="e-sum">Descripción corta</label>
        <input class="in" id="e-sum" maxlength="300" [value]="e.summary" (change)="store.setInfo(e.id, { summary: $any($event.target).value })">
      </div>

      <label class="chk">
        <input type="checkbox" [checked]="e.inPlan" (change)="store.setInPlan(e.id, $any($event.target).checked)">
        <span>Forma parte de mi plan (se revisa en la fase 3 de Preparación)</span>
      </label>

      <h2>Salir de casa</h2>
      <div class="card">
        <label class="chk">
          <input type="checkbox" [checked]="e.leaveNeeded" (change)="store.setLeave(e.id, { needed: $any($event.target).checked })">
          <span>En esta emergencia puede hacer falta salir de casa</span>
        </label>
        <label class="mini" for="e-leave">Qué hacer respecto a salir</label>
        <textarea class="in area" id="e-leave" rows="3" maxlength="1000" [value]="e.leave"
          (change)="store.setLeave(e.id, { text: $any($event.target).value })"></textarea>
        <label class="mini" for="e-kit">Kit que te llevas al salir</label>
        <select class="in" id="e-kit" (change)="store.setLeave(e.id, { kit: $any($event.target).value || null })">
          <option value="" [selected]="!e.kit">— Ninguno —</option>
          @for (k of kits(); track k.id) { <option [value]="k.id" [selected]="k.id === e.kit">{{ k.label }}</option> }
        </select>
        @if (e.leaveNeeded && !e.kit) {
          <p class="ojo">Si hay que salir de casa, la emergencia no se puede dar por completada en Preparación hasta que elijas un kit.</p>
        }
        <label class="chk">
          <input type="checkbox" [checked]="e.leaveNotify" (change)="store.setLeave(e.id, { notify: $any($event.target).checked })">
          <span>Proponer avisar a la familia al elegir el punto de encuentro</span>
        </label>
        @if (e.leaveNotify) {
          <label class="mini" for="e-lmsg">Mensaje (vacío = el predeterminado de Avisos)</label>
          <textarea class="in area" id="e-lmsg" rows="2" maxlength="400" [value]="e.leaveMessage" placeholder="Soy {nombre}, voy al punto de encuentro: {punto}."
            (change)="store.setLeave(e.id, { message: $any($event.target).value })"></textarea>
        }
      </div>

      <h2>Puntos de encuentro</h2>
      <div class="card">
        @for (p of pointsAll(); track p.id) {
          <label class="chk">
            <input type="checkbox" [checked]="e.points.includes(p.id)" (change)="togglePoint(e, p.id, $any($event.target).checked)">
            <span><b>{{ p.name }}</b>@if (p.notes) { <br><span class="mini">{{ p.notes }}</span> }</span>
          </label>
        } @empty {
          <p class="mini">Aún no has definido puntos de encuentro. Créalos en Hoy › Preparación › Fase 1.</p>
        }
        @if (pointsAll().length) { <p class="mini">Los marcados se proponen primero al decidir a dónde ir; el resto también estarán disponibles.</p> }
      </div>

      <h2>Fases</h2>
      <p class="muted">Define cuántas fases tiene, cuándo empieza cada una y qué hacer. En Hoy solo se siguen los pasos.</p>
      <div class="steps" role="tablist" aria-label="Tipo de fases">
        <button role="tab" [class.on]="kind() === 'alerta'" [attr.aria-selected]="kind() === 'alerta'" (click)="kind.set('alerta')">Fases de Alerta ({{ e.alerta.length }})</button>
        <button role="tab" [class.on]="kind() === 'emergencia'" [attr.aria-selected]="kind() === 'emergencia'" (click)="kind.set('emergencia')">Fases de Emergencia ({{ e.emergencia.length }})</button>
      </div>
      <p class="mini">{{ kind() === 'alerta' ? 'Alerta: hay un aviso o riesgo próximo y aún no ha ocurrido.' : 'Emergencia: está ocurriendo. Ordena las fases en el tiempo.' }}</p>

      @for (p of phases(); track p.id; let i = $index; let last = $last) {
        <div class="card">
          <div class="row sb">
            <b>Fase {{ i + 1 }}</b>
            <span class="row">
              <button class="btn ghost small" [disabled]="i === 0" (click)="move(i, -1)" aria-label="Subir fase">↑</button>
              <button class="btn ghost small" [disabled]="last" (click)="move(i, 1)" aria-label="Bajar fase">↓</button>
            </span>
          </div>
          <label class="mini" [for]="'n' + p.id">Nombre</label>
          <input class="in" [id]="'n' + p.id" maxlength="60" [value]="p.name" (change)="patch(i, { name: $any($event.target).value })">
          <label class="mini" [for]="'w' + p.id">Cuándo empieza</label>
          <input class="in" [id]="'w' + p.id" maxlength="300" [value]="p.when" placeholder="p. ej. Cuando se va la luz" (change)="patch(i, { when: $any($event.target).value })">
          <label class="mini" [for]="'o' + p.id">Qué tener en cuenta</label>
          <textarea class="in area" [id]="'o' + p.id" rows="2" maxlength="1000" [value]="p.notes" (change)="patch(i, { notes: $any($event.target).value })"></textarea>
          <label class="mini" [for]="'s' + p.id">Pasos (uno por línea)</label>
          <textarea class="in area" [id]="'s' + p.id" rows="5" [value]="p.steps.join('\\n')" (change)="patch(i, { steps: lines($any($event.target).value) })"></textarea>
          <label class="chk">
            <input type="checkbox" [checked]="p.notify" (change)="patch(i, { notify: $any($event.target).checked })">
            <span>Proponer avisar a la familia al llegar a esta fase</span>
          </label>
          @if (p.notify) {
            <label class="mini" [for]="'m' + p.id">Mensaje (vacío = el predeterminado de Avisos)</label>
            <textarea class="in area" [id]="'m' + p.id" rows="2" maxlength="400" [value]="p.message" placeholder="p. ej. Soy {nombre}, he activado el modo {modo} de la emergencia {emergencia}."
              (change)="patch(i, { message: $any($event.target).value })"></textarea>
          }
          <button class="btn ghost small mt danger" (click)="remove(i)">Quitar fase</button>
        </div>
      } @empty {
        <div class="card"><p class="muted">No hay fases de {{ kind() === 'alerta' ? 'alerta' : 'emergencia' }}. Añade la primera.</p></div>
      }
      <button class="btn ghost" (click)="add()">+ Añadir fase</button>

      <h2>Material específico de esta emergencia</h2>
      <div class="card">
        <label class="mini" for="e-mat">Uno por línea (lo que necesitas aparte del material común)</label>
        <textarea class="in area" id="e-mat" rows="4" [value]="e.material.join('\\n')" (change)="store.setMaterial(e.id, lines($any($event.target).value))"></textarea>
      </div>

      @if (!e.custom && e.edited) {
        <button class="btn ghost danger mt" (click)="restore(e)">Restaurar valores por defecto</button>
      }
      <button class="btn ghost danger mt" (click)="removeEmergency(e)">Eliminar esta emergencia</button>
    } @else if (ui.planKit(); as kid) {
      <div class="crumb"><button class="btn ghost small" (click)="ui.planKit.set(null)">← Atrás</button>
        <span class="muted">Planificar › Kits › {{ kitName(kid) }}</span></div>
      @if (ownKit(kid); as k) {
        <div class="card">
          <div class="grid">
            <div><label class="mini" for="k-icon">Emoji propio (opcional)</label>
              <input class="in" id="k-icon" maxlength="8" [value]="iconText(k.icon)" (change)="store.updateKit(k.id, { icon: $any($event.target).value })"></div>
            <div><label class="mini" for="k-name">Nombre</label>
              <input class="in" id="k-name" maxlength="60" [value]="k.name" (change)="store.updateKit(k.id, { name: $any($event.target).value })"></div>
          </div>
        </div>
      }
      <app-kits />
    } @else {
      <h1>Planificar</h1>
      <div class="steps" role="tablist" aria-label="Qué planificar">
        <button role="tab" [class.on]="ui.planTab() === 'emergencias'" [attr.aria-selected]="ui.planTab() === 'emergencias'" (click)="ui.planTab.set('emergencias')"><app-ic name="siren" [size]="16" /> Emergencias</button>
        <button role="tab" [class.on]="ui.planTab() === 'kits'" [attr.aria-selected]="ui.planTab() === 'kits'" (click)="ui.planTab.set('kits')"><app-ic name="briefcase" [size]="16" /> Kits</button>
        <button role="tab" [class.on]="ui.planTab() === 'avisos'" [attr.aria-selected]="ui.planTab() === 'avisos'" (click)="ui.planTab.set('avisos')"><app-ic name="message" [size]="16" /> Avisos</button>
      </div>

      @if (ui.planTab() === 'emergencias') {
        <p class="muted">Decide qué emergencias cubre tu plan y cómo es cada una. Lo que definas es lo que seguirás en Hoy.</p>

        <h2>Mi plan</h2>
        <div class="rows">
          @for (e of mine(); track e.id) {
            <div class="item">
              <button class="r go" (click)="ui.planning.set(e.id)">
                <span class="e"><app-ic [name]="e.icon" /></span>
                <span class="tx">{{ e.name }}<small>{{ e.alerta.length }} de alerta · {{ e.emergencia.length }} de emergencia</small></span>
                @if (e.custom || e.edited) { <span class="chip w">{{ e.custom ? 'Propia' : 'Personalizada' }}</span> }
              </button>
              <div class="acts">
                <button class="ib" title="Quitar del plan" (click)="store.setInPlan(e.id, false)"><app-ic name="minus" /><span class="lbl">Quitar del plan</span></button>
                <button class="ib danger" title="Eliminar" (click)="removeEmergency(e)"><app-ic name="trash" /><span class="lbl">Eliminar</span></button>
              </div>
            </div>
          } @empty {
            <p class="muted pad">Tu plan está vacío. Añade emergencias de la lista de abajo o crea una nueva.</p>
          }
        </div>

        @if (creating()) {
          <div class="card">
            <b>Nueva emergencia</b>
            <div class="grid mt">
              <div><label class="mini" for="n-icon">Icono (un emoji)</label>
                <input class="in" id="n-icon" #icon maxlength="8" placeholder="Emoji (opcional)"></div>
              <div><label class="mini" for="n-name">Título</label>
                <input class="in" id="n-name" #name maxlength="60" placeholder="p. ej. Plaga de insectos"></div>
            </div>
            <p class="mini">Tendrá una fase de alerta y una de emergencia que podrás cambiar después.</p>
            <div class="grid">
              <button class="btn ghost" (click)="creating.set(false)">Cancelar</button>
              <button class="btn" (click)="create(icon.value, name.value)">Crear</button>
            </div>
          </div>
        } @else {
          <button class="btn mt" (click)="creating.set(true)">+ Nueva emergencia</button>
        }

        @if (others().length) {
          <h2>Otras emergencias disponibles</h2>
          <div class="rows">
            @for (e of others(); track e.id) {
              <div class="item">
                <button class="r go" (click)="ui.planning.set(e.id)">
                  <span class="e"><app-ic [name]="e.icon" /></span><span class="tx">{{ e.name }}<small>{{ e.summary }}</small></span>
                  @if (e.custom || e.edited) { <span class="chip w">{{ e.custom ? 'Propia' : 'Personalizada' }}</span> }
                </button>
                <div class="acts">
                  <button class="ib" title="Añadir al plan" (click)="store.setInPlan(e.id, true)"><app-ic name="plus" /><span class="lbl">Añadir al plan</span></button>
                  <button class="ib danger" title="Eliminar" (click)="removeEmergency(e)"><app-ic name="trash" /><span class="lbl">Eliminar</span></button>
                </div>
              </div>
            }
          </div>
        }

        @if (removed().length) {
          <h2>Eliminadas</h2>
          <div class="rows">
            @for (t of removed(); track t.id) {
              <div class="r"><span class="e"><app-ic [name]="t.icon" /></span><span class="tx">{{ t.name }}</span>
                <button class="btn ghost small" (click)="store.restoreEmergency(t.id)">Restaurar</button></div>
            }
          </div>
        }
      } @else if (ui.planTab() === 'kits') {
        <p class="muted">Los kits que tengas aquí podrás elegirlos en cada emergencia como el que te llevas al salir de casa.</p>
        <div class="rows">
          @for (k of kits(); track k.id) {
            <div class="item">
              <button class="r go" (click)="openKit(k.id)">
                <span class="e"><app-ic [name]="k.icon" /></span>
                <span class="tx">{{ k.label }}<small>{{ count(k.id) }} elementos · usado en {{ usedBy(k.id) }} emergencia(s)</small></span>
                @if (k.custom) { <span class="chip w">Propio</span> }
              </button>
              @if (k.custom) {
                <div class="acts"><button class="ib danger" title="Eliminar" (click)="removeKit(k.id, k.label)"><app-ic name="trash" /><span class="lbl">Eliminar</span></button></div>
              }
            </div>
          }
        </div>

        @if (creatingKit()) {
          <div class="card">
            <b>Nuevo kit</b>
            <div class="grid mt">
              <div><label class="mini" for="nk-icon">Icono (un emoji)</label>
                <input class="in" id="nk-icon" #kicon maxlength="8" placeholder="Emoji (opcional)"></div>
              <div><label class="mini" for="nk-name">Nombre</label>
                <input class="in" id="nk-name" #kname maxlength="60" placeholder="p. ej. Kit del coche"></div>
            </div>
            <label class="mini" for="nk-base">Parte de la plantilla</label>
            <select class="in" id="nk-base" #kbase>
              @for (b of bases; track b.id) { <option [value]="b.id">{{ b.label }}</option> }
            </select>
            <p class="mini">Después puedes cambiar cantidades, ocultar y añadir elementos.</p>
            <div class="grid mt">
              <button class="btn ghost" (click)="creatingKit.set(false)">Cancelar</button>
              <button class="btn" (click)="createKit(kicon.value, kname.value, kbase.value)">Crear</button>
            </div>
          </div>
        } @else {
          <button class="btn mt" (click)="creatingKit.set(true)">+ Nuevo kit</button>
        }
      } @else {
        <p class="muted">Mensajes que se proponen para avisar a la familia. Se escriben aquí y se envían desde Hoy con el menú de compartir de tu móvil (WhatsApp, Telegram, SMS…). Tu nombre se pone en Hoy › Preparación › Fase 1.</p>
        <div class="card">
          <b>Marcadores que se rellenan solos</b>
          <p class="mini">@for (m of placeholders; track m.key) { <span class="chip">{{ m.key }}</span> {{ m.hint }}{{ $last ? '' : ' · ' }} }</p>
        </div>
        @for (n of noticeDefs; track n.key) {
          <div class="card">
            <label [for]="'nt-' + n.key"><b>{{ n.title }}</b></label>
            <p class="mini">{{ n.hint }}</p>
            <textarea class="in area" [id]="'nt-' + n.key" rows="2" maxlength="400" [value]="store.state().notices[n.key]"
              (change)="setNotice(n.key, $any($event.target).value)"></textarea>
            <p class="mini">Vista previa: «{{ preview(n.key) }}»</p>
          </div>
        }
        <button class="btn ghost" (click)="store.resetNotices()">Restaurar mensajes predeterminados</button>
        <p class="mini">Cada fase y cada emergencia puede proponer o no el aviso, y tener su propio mensaje: se configura al editarla.</p>
      }
    }
  `,
})
export class PlannerScreen {
  protected readonly store = inject(Store);
  protected readonly ui = inject(Ui);
  private readonly dialogs = inject(Dialogs);
  protected readonly kind = signal<Kind>('emergencia');
  protected readonly creating = signal(false);
  protected readonly creatingKit = signal(false);
  protected readonly bases = KIT_TYPES;
  protected readonly placeholders = PLACEHOLDERS;
  protected readonly noticeDefs: { key: 'activar' | 'fase' | 'punto'; title: string; hint: string }[] = [
    { key: 'activar', title: 'Al activar un modo', hint: 'Cuando activas Alerta o Emergencia de una emergencia (primera fase).' },
    { key: 'fase', title: 'Al llegar a una fase', hint: 'Cuando pasas a otra fase de la emergencia.' },
    { key: 'punto', title: 'Al elegir el punto de encuentro', hint: 'Cuando decides a qué punto de encuentro vas.' },
  ];

  protected setNotice(key: 'activar' | 'fase' | 'punto', value: string): void {
    this.store.setNotices({ [key]: value });
  }

  protected preview(key: 'activar' | 'fase' | 'punto'): string {
    return renderNotice(this.store.state().notices[key] || DEFAULT_NOTICES[key], {
      nombre: this.store.state().me.trim() || 'Ana', modo: 'Emergencia', emergencia: 'Apagón', fase: 'Primeras horas', punto: 'Portal (Calle ficticia 1)',
    });
  }

  private readonly all = computed(() => resolveAll(this.store.state()));
  protected readonly mine = computed(() => this.all().filter((e) => e.inPlan));
  protected readonly others = computed(() => this.all().filter((e) => !e.inPlan));
  protected readonly removed = computed(() => removedEmergencies(this.store.state()));
  protected readonly current = computed(() => this.all().find((e) => e.id === this.ui.planning()));
  protected readonly phases = computed<Phase[]>(() => this.current()?.[this.kind()] ?? []);
  protected readonly kits = computed(() => kitList(this.store.state()));
  protected readonly pointsAll = computed(() => this.store.state().points);

  protected togglePoint(e: Emergency, pointId: string, on: boolean): void {
    this.store.setEmergencyPoints(e.id, on ? [...e.points.filter((x) => x !== pointId), pointId] : e.points.filter((x) => x !== pointId));
  }

  protected lines(v: string): string[] {
    return v.split('\n').map((l) => l.trim()).filter(Boolean);
  }

  private save(list: Phase[]): void {
    const id = this.ui.planning();
    if (id) this.store.setPhases(id, this.kind(), list);
  }

  protected patch(i: number, p: Partial<Phase>): void {
    this.save(this.phases().map((x, j) => (j === i ? { ...x, ...p } : x)));
  }

  protected add(): void {
    this.save([...this.phases(), newPhase()]);
  }

  protected remove(i: number): void {
    this.save(this.phases().filter((_, j) => j !== i));
  }

  protected move(i: number, d: -1 | 1): void {
    const list = [...this.phases()];
    const j = i + d;
    if (j < 0 || j >= list.length) return;
    [list[i], list[j]] = [list[j], list[i]];
    this.save(list);
  }

  protected readonly iconText = iconText;

  protected create(icon: string, name: string): void {
    const id = this.store.addEmergency(icon, name);
    if (!id) return;
    this.creating.set(false);
    this.kind.set('emergencia');
    this.ui.planning.set(id);
  }

  protected async restore(e: Emergency): Promise<void> {
    if (await this.dialogs.confirm('Restaurar emergencia', `Se perderán tus cambios en «${e.name}».`, 'Restaurar valores')) {
      this.store.resetEmergency(e.id);
      this.dialogs.toast(`«${e.name}» restaurada.`);
    }
  }

  protected async removeEmergency(e: Emergency): Promise<void> {
    const msg = e.custom ? 'No se puede deshacer.' : 'Podrás restaurarla desde «Eliminadas».';
    if (await this.dialogs.confirm('Eliminar emergencia', `«${e.name}». ${msg}`, 'Eliminar emergencia')) {
      this.store.deleteEmergency(e.id);
      this.dialogs.toast(`«${e.name}» eliminada.`);
      if (this.ui.planning() === e.id) this.close();
    }
  }

  protected close(): void {
    this.ui.planning.set(null);
  }

  // ---- kits ----
  protected kitName(id: string): string {
    return this.kits().find((k) => k.id === id)?.label ?? '';
  }

  protected ownKit(id: string) {
    return this.store.state().kits.find((k) => k.id === id);
  }

  protected count(id: string): number {
    return visibleKit(this.store.state(), id).length;
  }

  protected usedBy(id: string): number {
    return this.all().filter((e) => e.kit === id).length;
  }

  protected openKit(id: string): void {
    this.store.setKitType(id);
    this.ui.planKit.set(id);
  }

  protected createKit(icon: string, name: string, base: string): void {
    const id = this.store.addKit(icon, name, base as BaseKit);
    if (!id) return;
    this.creatingKit.set(false);
    this.openKit(id);
  }

  protected async removeKit(id: string, label: string): Promise<void> {
    if (await this.dialogs.confirm('Eliminar kit', `«${label}» se quitará de las emergencias que lo usan.`, 'Eliminar kit')) {
      this.store.deleteKit(id);
      this.dialogs.toast(`Kit «${label}» eliminado.`);
    }
  }
}
