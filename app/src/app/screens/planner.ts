import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { t } from '../core/i18n';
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
      <div class="crumb"><button class="btn ghost small" (click)="close()">{{ t('prep.boton.atras') }}</button>
        <span class="muted">{{ t('planner.texto.planificar', { p0: e.name }) }}</span></div>
      <h1><app-ic [name]="e.icon" /> {{ e.name }}</h1>

      <div class="card">
        <div class="grid">
          <div><label class="mini" for="e-icon">{{ t('planner.ayuda.emojiPropioOpcional') }}</label>
            <input class="in" id="e-icon" maxlength="8" [value]="iconText(e.icon)" (change)="store.setInfo(e.id, { icon: $any($event.target).value })"></div>
          <div><label class="mini" for="e-name">{{ t('planner.ayuda.titulo') }}</label>
            <input class="in" id="e-name" maxlength="60" [value]="e.name" (change)="store.setInfo(e.id, { name: $any($event.target).value })"></div>
        </div>
        <label class="mini" for="e-sum">{{ t('planner.ayuda.descripcionCorta') }}</label>
        <input class="in" id="e-sum" maxlength="300" [value]="e.summary" (change)="store.setInfo(e.id, { summary: $any($event.target).value })">
      </div>

      <label class="chk">
        <input type="checkbox" [checked]="e.inPlan" (change)="store.setInPlan(e.id, $any($event.target).checked)">
        <span>{{ t('planner.texto.formaParteDeMi') }}</span>
      </label>

      <h2>{{ t('prep.etiqueta.salirDeCasa') }}</h2>
      <div class="card">
        <label class="chk">
          <input type="checkbox" [checked]="e.leaveNeeded" (change)="store.setLeave(e.id, { needed: $any($event.target).checked })">
          <span>{{ t('planner.texto.enEstaEmergenciaPuede') }}</span>
        </label>
        <label class="mini" for="e-leave">{{ t('planner.ayuda.queHacerRespectoA') }}</label>
        <textarea class="in area" id="e-leave" rows="3" maxlength="1000" [value]="e.leave"
          (change)="store.setLeave(e.id, { text: $any($event.target).value })"></textarea>
        <label class="mini" for="e-kit">{{ t('planner.ayuda.kitQueTeLlevas') }}</label>
        <select class="in" id="e-kit" (change)="store.setLeave(e.id, { kit: $any($event.target).value || null })">
          <option value="" [selected]="!e.kit">{{ t('planner.opcion.ninguno') }}</option>
          @for (k of kits(); track k.id) { <option [value]="k.id" [selected]="k.id === e.kit">{{ k.label }}</option> }
        </select>
        @if (e.leaveNeeded && !e.kit) {
          <p class="ojo">{{ t('planner.texto.siHayQueSalir') }}</p>
        }
        <label class="chk">
          <input type="checkbox" [checked]="e.leaveNotify" (change)="store.setLeave(e.id, { notify: $any($event.target).checked })">
          <span>{{ t('planner.texto.proponerAvisarALa') }}</span>
        </label>
        @if (e.leaveNotify) {
          <label class="mini" for="e-lmsg">{{ t('planner.ayuda.mensajeVacioElPredeterminado') }}</label>
          <textarea class="in area" id="e-lmsg" rows="2" maxlength="400" [value]="e.leaveMessage" placeholder="Soy {nombre}, voy al punto de encuentro: {punto}."
            (change)="store.setLeave(e.id, { message: $any($event.target).value })"></textarea>
        }
      </div>

      <h2>{{ t('prep.titulo.puntosDeEncuentro') }}</h2>
      <div class="card">
        @for (p of pointsAll(); track p.id) {
          <label class="chk">
            <input type="checkbox" [checked]="e.points.includes(p.id)" (change)="togglePoint(e, p.id, $any($event.target).checked)">
            <span><b>{{ p.name }}</b>@if (p.notes) { <br><span class="mini">{{ p.notes }}</span> }</span>
          </label>
        } @empty {
          <p class="mini">{{ t('planner.ayuda.aunNoHasDefinido') }}</p>
        }
        @if (pointsAll().length) { <p class="mini">{{ t('planner.ayuda.losMarcadosSeProponen') }}</p> }
      </div>

      <h2>{{ t('prep.etiqueta.fases') }}</h2>
      <p class="muted">{{ t('planner.texto.defineCuantasFasesTiene') }}</p>
      <div class="steps" role="tablist" [attr.aria-label]="t('planner.aria.tipoDeFases')">
        <button role="tab" [class.on]="kind() === 'alerta'" [attr.aria-selected]="kind() === 'alerta'" (click)="kind.set('alerta')">{{ t('planner.boton.fasesDeAlerta', { p0: e.alerta.length }) }}</button>
        <button role="tab" [class.on]="kind() === 'emergencia'" [attr.aria-selected]="kind() === 'emergencia'" (click)="kind.set('emergencia')">{{ t('planner.boton.fasesDeEmergencia', { p0: e.emergencia.length }) }}</button>
      </div>
      <p class="mini">{{ kind() === 'alerta' ? t('planner.texto.alertaHayUnAviso') : t('planner.texto.emergenciaEstaOcurriendoOrdena') }}</p>

      @for (p of phases(); track p.id; let i = $index; let last = $last) {
        <div class="card">
          <div class="row sb">
            <b>{{ t('prep.etiqueta.fase', { p0: i + 1 }) }}</b>
            <span class="row">
              <button class="btn ghost small" [disabled]="i === 0" (click)="move(i, -1)" [attr.aria-label]="t('planner.aria.subirFase')">↑</button>
              <button class="btn ghost small" [disabled]="last" (click)="move(i, 1)" [attr.aria-label]="t('planner.aria.bajarFase')">↓</button>
            </span>
          </div>
          <label class="mini" [for]="'n' + p.id">{{ t('planner.ayuda.nombre') }}</label>
          <input class="in" [id]="'n' + p.id" maxlength="60" [value]="p.name" (change)="patch(i, { name: $any($event.target).value })">
          <label class="mini" [for]="'w' + p.id">{{ t('planner.ayuda.cuandoEmpieza') }}</label>
          <input class="in" [id]="'w' + p.id" maxlength="300" [value]="p.when" [placeholder]="t('planner.campo.pEjCuandoSe')" (change)="patch(i, { when: $any($event.target).value })">
          <label class="mini" [for]="'o' + p.id">{{ t('planner.ayuda.queTenerEnCuenta') }}</label>
          <textarea class="in area" [id]="'o' + p.id" rows="2" maxlength="1000" [value]="p.notes" (change)="patch(i, { notes: $any($event.target).value })"></textarea>
          <label class="mini" [for]="'s' + p.id">{{ t('planner.ayuda.pasosUnoPorLinea') }}</label>
          <textarea class="in area" [id]="'s' + p.id" rows="5" [value]="p.steps.join('\\n')" (change)="patch(i, { steps: lines($any($event.target).value) })"></textarea>
          <label class="chk">
            <input type="checkbox" [checked]="p.notify" (change)="patch(i, { notify: $any($event.target).checked })">
            <span>{{ t('planner.texto.proponerAvisarALa2') }}</span>
          </label>
          @if (p.notify) {
            <label class="mini" [for]="'m' + p.id">{{ t('planner.ayuda.mensajeVacioElPredeterminado') }}</label>
            <textarea class="in area" [id]="'m' + p.id" rows="2" maxlength="400" [value]="p.message" placeholder="p. ej. Soy {nombre}, he activado el modo {modo} de la emergencia {emergencia}."
              (change)="patch(i, { message: $any($event.target).value })"></textarea>
          }
          <button class="btn ghost small mt danger" (click)="remove(i)">{{ t('planner.boton.quitarFase') }}</button>
        </div>
      } @empty {
        <div class="card"><p class="muted">{{ t('planner.texto.noHayFasesDe', { p0: kind() === 'alerta' ? 'alerta' : 'emergencia' }) }}</p></div>
      }
      <button class="btn ghost" (click)="add()">{{ t('planner.boton.anadirFase') }}</button>

      <h2>{{ t('planner.subtitulo.materialEspecificoDeEsta') }}</h2>
      <div class="card">
        <label class="mini" for="e-mat">{{ t('planner.ayuda.unoPorLineaLo') }}</label>
        <textarea class="in area" id="e-mat" rows="4" [value]="e.material.join('\\n')" (change)="store.setMaterial(e.id, lines($any($event.target).value))"></textarea>
      </div>

      @if (!e.custom && e.edited) {
        <button class="btn ghost danger mt" (click)="restore(e)">{{ t('planner.boton.restaurarValoresPorDefecto') }}</button>
      }
      <button class="btn ghost danger mt" (click)="removeEmergency(e)">{{ t('planner.boton.eliminarEstaEmergencia') }}</button>
    } @else if (ui.planKit(); as kid) {
      <div class="crumb"><button class="btn ghost small" (click)="ui.planKit.set(null)">{{ t('prep.boton.atras') }}</button>
        <span class="muted">{{ t('planner.texto.planificarKits', { p0: kitName(kid) }) }}</span></div>
      @if (ownKit(kid); as k) {
        <div class="card">
          <div class="grid">
            <div><label class="mini" for="k-icon">{{ t('planner.ayuda.emojiPropioOpcional') }}</label>
              <input class="in" id="k-icon" maxlength="8" [value]="iconText(k.icon)" (change)="store.updateKit(k.id, { icon: $any($event.target).value })"></div>
            <div><label class="mini" for="k-name">{{ t('planner.ayuda.nombre') }}</label>
              <input class="in" id="k-name" maxlength="60" [value]="k.name" (change)="store.updateKit(k.id, { name: $any($event.target).value })"></div>
          </div>
        </div>
      }
      <app-kits />
    } @else {
      <h1>{{ t('app.nav.plan') }}</h1>
      <div class="steps" role="tablist" [attr.aria-label]="t('planner.aria.quePlanificar')">
        <button role="tab" [class.on]="ui.planTab() === 'emergencias'" [attr.aria-selected]="ui.planTab() === 'emergencias'" (click)="ui.planTab.set('emergencias')"><app-ic name="siren" [size]="16" /> {{ t('planner.boton.emergencias') }}</button>
        <button role="tab" [class.on]="ui.planTab() === 'kits'" [attr.aria-selected]="ui.planTab() === 'kits'" (click)="ui.planTab.set('kits')"><app-ic name="briefcase" [size]="16" /> {{ t('planner.boton.kits') }}</button>
        <button role="tab" [class.on]="ui.planTab() === 'avisos'" [attr.aria-selected]="ui.planTab() === 'avisos'" (click)="ui.planTab.set('avisos')"><app-ic name="message" [size]="16" /> {{ t('planner.boton.avisos') }}</button>
      </div>

      @if (ui.planTab() === 'emergencias') {
        <p class="muted">{{ t('planner.texto.decideQueEmergenciasCubre') }}</p>

        <h2>{{ t('planner.subtitulo.miPlan') }}</h2>
        <div class="rows">
          @for (e of mine(); track e.id) {
            <div class="item">
              <button class="r go" (click)="ui.planning.set(e.id)">
                <span class="e"><app-ic [name]="e.icon" /></span>
                <span class="tx">{{ e.name }}<small>{{ t('prep.ayuda.deAlertaDeEmergencia', { p0: e.alerta.length, p1: e.emergencia.length }) }}</small></span>
                @if (e.custom || e.edited) { <span class="chip w">{{ e.custom ? t('planner.texto.propia') : t('planner.texto.personalizada') }}</span> }
              </button>
              <div class="acts">
                <button class="ib" [attr.title]="t('planner.pista.quitarDelPlan')" (click)="store.setInPlan(e.id, false)"><app-ic name="minus" /><span class="lbl">{{ t('planner.pista.quitarDelPlan') }}</span></button>
                <button class="ib danger" [attr.title]="t('comun.acciones.eliminar')" (click)="removeEmergency(e)"><app-ic name="trash" /><span class="lbl">{{ t('comun.acciones.eliminar') }}</span></button>
              </div>
            </div>
          } @empty {
            <p class="muted pad">{{ t('planner.texto.tuPlanEstaVacio') }}</p>
          }
        </div>

        @if (creating()) {
          <div class="card">
            <b>{{ t('planner.etiqueta.nuevaEmergencia') }}</b>
            <div class="grid mt">
              <div><label class="mini" for="n-icon">{{ t('planner.ayuda.iconoUnEmoji') }}</label>
                <input class="in" id="n-icon" #icon maxlength="8" [placeholder]="t('planner.campo.emojiOpcional')"></div>
              <div><label class="mini" for="n-name">{{ t('planner.ayuda.titulo') }}</label>
                <input class="in" id="n-name" #name maxlength="60" [placeholder]="t('planner.campo.pEjPlagaDe')"></div>
            </div>
            <p class="mini">{{ t('planner.ayuda.tendraUnaFaseDe') }}</p>
            <div class="grid">
              <button class="btn ghost" (click)="creating.set(false)">{{ t('comun.acciones.cancelar') }}</button>
              <button class="btn" (click)="create(icon.value, name.value)">{{ t('comun.acciones.crear') }}</button>
            </div>
          </div>
        } @else {
          <button class="btn mt" (click)="creating.set(true)">{{ t('planner.boton.nuevaEmergencia') }}</button>
        }

        @if (others().length) {
          <h2>{{ t('planner.subtitulo.otrasEmergenciasDisponibles') }}</h2>
          <div class="rows">
            @for (e of others(); track e.id) {
              <div class="item">
                <button class="r go" (click)="ui.planning.set(e.id)">
                  <span class="e"><app-ic [name]="e.icon" /></span><span class="tx">{{ e.name }}<small>{{ e.summary }}</small></span>
                  @if (e.custom || e.edited) { <span class="chip w">{{ e.custom ? t('planner.texto.propia') : t('planner.texto.personalizada') }}</span> }
                </button>
                <div class="acts">
                  <button class="ib" [attr.title]="t('planner.pista.anadirAlPlan')" (click)="store.setInPlan(e.id, true)"><app-ic name="plus" /><span class="lbl">{{ t('planner.pista.anadirAlPlan') }}</span></button>
                  <button class="ib danger" [attr.title]="t('comun.acciones.eliminar')" (click)="removeEmergency(e)"><app-ic name="trash" /><span class="lbl">{{ t('comun.acciones.eliminar') }}</span></button>
                </div>
              </div>
            }
          </div>
        }

        @if (removed().length) {
          <h2>{{ t('planner.subtitulo.eliminadas') }}</h2>
          <div class="rows">
            @for (rem of removed(); track rem.id) {
              <div class="r"><span class="e"><app-ic [name]="rem.icon" /></span><span class="tx">{{ rem.name }}</span>
                <button class="btn ghost small" (click)="store.restoreEmergency(rem.id)">{{ t('planner.boton.restaurar') }}</button></div>
            }
          </div>
        }
      } @else if (ui.planTab() === 'kits') {
        <p class="muted">{{ t('planner.texto.losKitsQueTengas') }}</p>
        <div class="rows">
          @for (k of kits(); track k.id) {
            <div class="item">
              <button class="r go" (click)="openKit(k.id)">
                <span class="e"><app-ic [name]="k.icon" /></span>
                <span class="tx">{{ k.label }}<small>{{ t('planner.ayuda.elementosUsadoEnEmergencia', { p0: count(k.id), p1: usedBy(k.id) }) }}</small></span>
                @if (k.custom) { <span class="chip w">{{ t('planner.texto.propio') }}</span> }
              </button>
              @if (k.custom) {
                <div class="acts"><button class="ib danger" [attr.title]="t('comun.acciones.eliminar')" (click)="removeKit(k.id, k.label)"><app-ic name="trash" /><span class="lbl">{{ t('comun.acciones.eliminar') }}</span></button></div>
              }
            </div>
          }
        </div>

        @if (creatingKit()) {
          <div class="card">
            <b>{{ t('planner.etiqueta.nuevoKit') }}</b>
            <div class="grid mt">
              <div><label class="mini" for="nk-icon">{{ t('planner.ayuda.iconoUnEmoji') }}</label>
                <input class="in" id="nk-icon" #kicon maxlength="8" [placeholder]="t('planner.campo.emojiOpcional')"></div>
              <div><label class="mini" for="nk-name">{{ t('planner.ayuda.nombre') }}</label>
                <input class="in" id="nk-name" #kname maxlength="60" [placeholder]="t('planner.campo.pEjKitDel')"></div>
            </div>
            <label class="mini" for="nk-base">{{ t('planner.ayuda.parteDeLaPlantilla') }}</label>
            <select class="in" id="nk-base" #kbase>
              @for (b of bases; track b.id) { <option [value]="b.id">{{ b.label }}</option> }
            </select>
            <p class="mini">{{ t('planner.ayuda.despuesPuedesCambiarCantidades') }}</p>
            <div class="grid mt">
              <button class="btn ghost" (click)="creatingKit.set(false)">{{ t('comun.acciones.cancelar') }}</button>
              <button class="btn" (click)="createKit(kicon.value, kname.value, kbase.value)">{{ t('comun.acciones.crear') }}</button>
            </div>
          </div>
        } @else {
          <button class="btn mt" (click)="creatingKit.set(true)">{{ t('planner.boton.nuevoKit') }}</button>
        }
      } @else {
        <p class="muted">{{ t('planner.texto.mensajesQueSeProponen') }}</p>
        <div class="card">
          <b>{{ t('planner.etiqueta.marcadoresQueSeRellenan') }}</b>
          <p class="mini">@for (m of placeholders; track m.key) { <span class="chip">{{ m.key }}</span> {{ m.hint }}{{ $last ? '' : ' · ' }} }</p>
        </div>
        @for (n of noticeDefs; track n.key) {
          <div class="card">
            <label [for]="'nt-' + n.key"><b>{{ n.title }}</b></label>
            <p class="mini">{{ n.hint }}</p>
            <textarea class="in area" [id]="'nt-' + n.key" rows="2" maxlength="400" [value]="store.state().notices[n.key]"
              (change)="setNotice(n.key, $any($event.target).value)"></textarea>
            <p class="mini">{{ t('planner.ayuda.vistaPrevia', { p0: preview(n.key) }) }}</p>
          </div>
        }
        <button class="btn ghost" (click)="store.resetNotices()">{{ t('planner.boton.restaurarMensajesPredeterminados') }}</button>
        <p class="mini">{{ t('planner.ayuda.cadaFaseYCada') }}</p>
      }
    }
  `,
})
export class PlannerScreen {
  protected readonly t = t;
  protected readonly store = inject(Store);
  protected readonly ui = inject(Ui);
  private readonly dialogs = inject(Dialogs);
  protected readonly kind = signal<Kind>('emergencia');
  protected readonly creating = signal(false);
  protected readonly creatingKit = signal(false);
  protected readonly bases = KIT_TYPES;
  protected readonly placeholders = PLACEHOLDERS;
  protected readonly noticeDefs: { key: 'activar' | 'fase' | 'punto'; title: string; hint: string }[] = [
    { key: 'activar', title: t('planner.titulo.alActivarUnModo'), hint: t('planner.ayuda.cuandoActivasAlertaO') },
    { key: 'fase', title: t('planner.titulo.alLlegarAUna'), hint: t('planner.ayuda.cuandoPasasAOtra') },
    { key: 'punto', title: t('planner.titulo.alElegirElPunto'), hint: t('planner.ayuda.cuandoDecidesAQue') },
  ];

  protected setNotice(key: 'activar' | 'fase' | 'punto', value: string): void {
    this.store.setNotices({ [key]: value });
  }

  protected preview(key: 'activar' | 'fase' | 'punto'): string {
    return renderNotice(this.store.state().notices[key] || DEFAULT_NOTICES[key], {
      nombre: this.store.state().me.trim() || t('planner.texto.ana'), modo: t('app.modo.emergencia.nombre'), emergencia: t('planner.texto.apagon'), fase: t('planner.texto.primerasHoras'), punto: t('planner.texto.portalCalleFicticia1'),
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
    if (await this.dialogs.confirm(t('planner.texto.restaurarEmergencia'), t('planner.mensaje.perderCambios', { p0: e.name }), t('planner.texto.restaurarValores'))) {
      this.store.resetEmergency(e.id);
      this.dialogs.toast(t('planner.mensaje.restaurada', { p0: e.name }));
    }
  }

  protected async removeEmergency(e: Emergency): Promise<void> {
    const msg = e.custom ? t('planner.texto.noSePuedeDeshacer') : t('planner.texto.podrasRestaurarlaDesdeEliminadas');
    if (await this.dialogs.confirm(t('planner.texto.eliminarEmergencia'), t('planner.mensaje.eliminarEmergencia', { p0: e.name, p1: msg }), t('planner.texto.eliminarEmergencia'))) {
      this.store.deleteEmergency(e.id);
      this.dialogs.toast(t('planner.mensaje.eliminada', { p0: e.name }));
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
    if (await this.dialogs.confirm(t('planner.texto.eliminarKit'), t('planner.mensaje.eliminarKit', { p0: label }), t('planner.texto.eliminarKit'))) {
      this.store.deleteKit(id);
      this.dialogs.toast(t('planner.mensaje.kitEliminado', { p0: label }));
    }
  }
}
