import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { t } from '../core/i18n';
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
      <div class="crumb"><button class="btn ghost small" (click)="ui.section.set(null)">{{ t('prep.boton.atras') }}</button>
        <span class="muted">{{ t('prep.texto.hoyPreparacionFase', { p0: phase() }) }}</span></div>

      @switch (sec) {
        @case ('hogar') {
          <h1><app-ic name="users" /> {{ t('prep.titulo.miHogar') }}</h1>
          <p class="muted">{{ t('prep.texto.deAquiSalenLas') }}</p>
          <div class="card">
            @for (f of fields; track f.key) {
              <div class="row sb pad">
                <span><app-ic [name]="f.icon" [size]="16" /> {{ f.label }}</span>
                <span class="stepper">
                  <button (click)="store.changeHousehold(f.key, -1)" [attr.aria-label]="t('prep.aria.menos', { p0: f.label })">−</button>
                  <b>{{ store.state().hh[f.key] }}</b>
                  <button (click)="store.changeHousehold(f.key, 1)" [attr.aria-label]="t('prep.aria.mas', { p0: f.label })">+</button>
                </span>
              </div>
            }
          </div>
        }
        @case ('vivienda') {
          <h1><app-ic name="building" /> {{ t('prep.titulo.vivienda') }}</h1>
          <p class="muted">{{ t('prep.texto.seUsaParaAdaptar') }}</p>
          <div class="card">
            <div class="steps" [attr.aria-label]="t('prep.aria.tipoDeVivienda')">
              @for (h of homes; track h.id) {
                <button [class.on]="store.state().home === h.id" (click)="store.setHome(h.id)">{{ h.label }}</button>
              }
            </div>
            @if (store.state().home === 'piso') {
              <div class="row sb pad">
                <span>{{ t('prep.texto.planta') }}</span>
                <span class="stepper">
                  <button (click)="store.setFloor(-1)" [attr.aria-label]="t('prep.aria.unaPlantaMenos')">−</button>
                  <b>{{ store.state().floor }}</b>
                  <button (click)="store.setFloor(1)" [attr.aria-label]="t('prep.aria.unaPlantaMas')">+</button>
                </span>
              </div>
            }
            <label class="chk">
              <input type="checkbox" [checked]="store.state().car" (change)="store.setCar($any($event.target).checked)">
              <span><app-ic name="car" [size]="16" /> {{ t('prep.texto.tengoCoche') }}</span>
            </label>
          </div>
          @if (tips().length) {
            <h2>{{ t('prep.subtitulo.tenEnCuenta') }}</h2>
            <div class="card">@for (tip of tips(); track tip) { <p class="mini">• {{ tip }}</p> }</div>
          }
        }
        @case ('contactos') {
          <h1><app-ic name="pin" /> {{ t('prep.titulo.puntosDeEncuentro') }}</h1>
          <div class="card">
            <label for="p-me"><b>{{ t('prep.etiqueta.tuNombre') }}</b></label>
            <input class="in" id="p-me" maxlength="60" [placeholder]="t('prep.campo.comoTeLlamaTu')" [value]="store.state().me"
              (change)="store.setMe($any($event.target).value)">
            <p class="mini">{{ t('prep.ayuda.firmaLosAvisosA') }}</p>
          </div>

          <h2>{{ t('prep.titulo.puntosDeEncuentro') }}</h2>
          <div class="card">
            @for (p of store.state().points; track p.id) {
              <div class="rowin">
                <input class="in" [value]="p.name" [attr.aria-label]="t('prep.aria.nombreDelPunto')" maxlength="60" (change)="store.updatePoint(p.id, { name: $any($event.target).value })">
                <input class="in" [value]="p.notes" [attr.aria-label]="t('prep.aria.direccionOIndicaciones')" [placeholder]="t('prep.aria.direccionOIndicaciones')" maxlength="500" (change)="store.updatePoint(p.id, { notes: $any($event.target).value })">
                <button class="btn ghost small danger" (click)="store.deletePoint(p.id)" [attr.aria-label]="t('prep.aria.quitar', { p0: p.name })">✕</button>
              </div>
            } @empty {
              <p class="mini">{{ t('prep.ayuda.anadeAlMenosUn') }}</p>
            }
            <div class="rowin mt">
              <input class="in" #pn maxlength="60" [placeholder]="t('prep.campo.nombrePEjCasa')" [attr.aria-label]="t('prep.aria.nombreNuevoPunto')">
              <input class="in" #pt maxlength="500" [placeholder]="t('prep.aria.direccionOIndicaciones')" [attr.aria-label]="t('prep.aria.indicacionesNuevoPunto')">
              <button class="btn small" (click)="addPoint(pn, pt)">{{ t('prep.boton.anadir') }}</button>
            </div>
            <p class="mini">{{ t('prep.ayuda.enPlanificarEligesQue') }}</p>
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
          <h1><app-ic name="idcard" /> {{ t('prep.titulo.tarjetaDeEmergencia') }}</h1>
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
          <button class="btn ghost mt" (click)="print()">{{ t('prep.boton.imprimirTarjeta') }}</button>
        }
        @default {
          @if (emergency(); as e) {
            <h1><app-ic [name]="e.icon" /> {{ e.name }}</h1>
            <p class="muted">{{ e.summary }}</p>
            <div class="card">
              <b>{{ t('prep.etiqueta.fases') }}</b>
              @for (p of e.alerta; track p.id) { <p class="mini"><app-ic name="alert" [size]="16" /> {{ t('prep.ayuda.alerta', { p0: p.name, p1: p.when ? ': ' + p.when : '' }) }}</p> }
              @for (p of e.emergencia; track p.id) { <p class="mini"><app-ic name="siren" [size]="16" /> {{ t('prep.ayuda.emergencia', { p0: p.name, p1: p.when ? ': ' + p.when : '' }) }}</p> }
              @if (!e.alerta.length && !e.emergencia.length) { <p class="mini">{{ t('prep.ayuda.sinFasesDefinidas') }}</p> }
              <button class="btn ghost mt" (click)="edit(e.id)">{{ t('prep.boton.verYCambiarLas') }}</button>
            </div>
            <div class="card">
              <b>{{ t('prep.etiqueta.salirDeCasa') }}</b>
              <p class="mini">{{ e.leave }}</p>
              @if (!e.leaveNeeded) {
                <p class="mini">{{ t('prep.ayuda.enEstaEmergenciaNo') }}</p>
              } @else if (kitOf(e); as k) {
                <p><b>{{ t('prep.etiqueta.kitParaLlevar') }} <app-ic [name]="k.icon" [size]="16" /> {{ k.label }}</b></p>
              } @else {
                <p class="ojo">{{ t('prep.texto.hayQueSalirDe') }}</p>
              }
              <button class="btn ghost mt" (click)="edit(e.id)">{{ e.leaveNeeded && !e.kit ? t('prep.texto.elegirKitEnPlanificar') : t('prep.texto.cambiarEnPlanificar') }}</button>
            </div>
            <div class="card">
              <b>{{ t('prep.etiqueta.materialEspecifico') }}</b>
              @if (e.material.length) {
                @for (m of e.material; track $index) {
                  <label class="chk" [class.done]="store.state().checks[mkey(e.id, $index)]">
                    <input type="checkbox" [checked]="store.state().checks[mkey(e.id, $index)]"
                      (change)="store.toggleCheck(mkey(e.id, $index), $any($event.target).checked)">
                    <span>{{ m }}</span>
                  </label>
                }
              } @else {
                <p class="mini">{{ t('prep.ayuda.noHasAnadidoMaterial') }}</p>
              }
            </div>
          }
        }
      }

      <button class="btn mt" [class.ghost]="done(sec)" [disabled]="blocked()" (click)="toggleDone(sec)">
        @if (done(sec)) { <app-ic name="check" [size]="16" /> }
        {{ done(sec) ? t('prep.texto.completadoPulsaParaDeshacer') : blocked() ? t('prep.texto.eligeUnKitPara') : t('prep.texto.marcarComoCompletado') }}
      </button>
    } @else {
      @if (overdue(); as d) {
        <div class="card"><span class="mini">{{ t('prep.ayuda.ajustesCopiaDeDatos', { p0: msg(d) }) }}</span></div>
      }
      <div class="status">
        <div class="k">{{ t('prep.texto.preparacion') }}</div>
        <h1>{{ t('prep.titulo.tuHogarEstaAl', { p0: overall().pct }) }}</h1>
        <div>{{ hhText() }}</div>
        <div class="bar"><i [style.width.%]="overall().pct"></i></div>
      </div>

      @if (overall().complete) {
        <div class="card ok"><b>{{ t('prep.etiqueta.todaLaInformacionEsta') }}</b>
          <p class="mini">{{ t('prep.ayuda.revisaTuPlanDe') }}</p></div>
      } @else if (next(); as n) {
        <button class="card next linkcard" (click)="n.go()">
          <span class="mini">{{ t('prep.ayuda.siguientePaso') }}</span><br><b>{{ n.text }}</b>
        </button>
      }

      <div class="phases" role="tablist" [attr.aria-label]="t('prep.aria.fasesDePreparacion')">
        @for (p of phases(); track p.id) {
          <button role="tab" [attr.aria-selected]="p.id === phase()" [class.on]="p.id === phase()" (click)="ui.prepPhase.set(p.id)">
            <b>{{ t('prep.etiqueta.fase', { p0: p.id }) }}</b><span>{{ p.title }}</span>
            <small>@if (p.complete) { <app-ic name="check" [size]="16" /> {{ t('prep.ayuda.completa') }} } @else { {{ p.done }} / {{ p.total }} }</small>
          </button>
        }
      </div>

      @switch (phase()) {
        @case (1) {
          <p class="muted">{{ t('prep.texto.cuentanosComoSoisMarca') }}</p>
          <div class="rows">
            @for (b of base; track b.key) {
              <button class="r go" (click)="ui.section.set(b.key)">
                <span class="e"><app-ic [name]="b.icon" /></span><span class="tx">{{ b.title }}<small>{{ b.hint }}</small></span>
                <span class="chip" [class.ok]="store.state().prep[b.key]">{{ store.state().prep[b.key] ? t('prep.texto.completo') : t('prep.texto.pendiente') }}</span>
              </button>
            }
          </div>
        }
        @case (2) {
          <p class="muted">{{ t('prep.texto.materialQueSirveEn') }}</p>
          <app-kits />
        }
        @case (3) {
          <p class="muted">{{ t('prep.texto.revisaCadaEmergenciaDe') }}</p>
          <div class="rows">
            @for (e of mine(); track e.id) {
              <button class="r go" (click)="ui.section.set(e.id)">
                <span class="e"><app-ic [name]="e.icon" /></span><span class="tx">{{ e.name }}<small>{{ t('prep.ayuda.deAlertaDeEmergencia', { p0: e.alerta.length, p1: e.emergencia.length }) }}</small></span>
                <span class="chip" [class.ok]="isDone(e)" [class.w]="needsKit(e)">{{ status(e) }}</span>
              </button>
            }
          </div>
          @if (!mine().length) { <p class="muted">{{ t('prep.texto.noHayEmergenciasEn') }}</p> }
        }
      }

      <div class="row sb mt">
        <button class="btn ghost small" [disabled]="phase() === 1" (click)="ui.prepPhase.set(prev())">{{ t('prep.boton.faseAnterior') }}</button>
        <button class="btn ghost small" [disabled]="phase() === 3" (click)="ui.prepPhase.set(nextPhase())">{{ t('prep.boton.faseSiguiente') }}</button>
      </div>

      <h2>{{ t('prep.subtitulo.hasOidoAlgo') }}</h2>
      <button class="big amb" (click)="store.setMode('alerta')">{{ t('prep.boton.activarAlerta') }}<small>{{ t('prep.ayuda.tePreguntareQueOcurre') }}</small></button>
    }
  `,
})
export class PrepScreen {
  protected readonly t = t;
  protected readonly store = inject(Store);
  protected readonly ui = inject(Ui);
  protected readonly fields = HH_FIELDS;
  protected readonly overdue = computed(() => backupOverdueDays(this.store.state()));
  protected readonly msg = backupMessage;
  protected readonly homes = HOMES;
  protected readonly base = BASE_SECTIONS;
  protected readonly contactFields: { field: keyof PlanData; icon: IconName; title: string; hint: string }[] = [
    { field: 'notify', icon: 'phone', title: t('prep.titulo.quienAvisaAQuien'),
      hint: t('prep.ayuda.ordenDeAvisosY') },
    { field: 'assist', icon: 'accessibility', title: t('prep.titulo.salidaAsistida'),
      hint: t('prep.ayuda.quienAyudaAQuien') },
  ];
  protected readonly cardGroups: { title: string; fields: { key: CardField; label: string; hint: string; long?: boolean }[] }[] = [
    { title: t('prep.titulo.datosPersonales'), fields: [
      { key: 'nombre', label: t('prep.etiqueta.nombreYApellidos'), hint: '' },
      { key: 'nacimiento', label: t('prep.etiqueta.fechaDeNacimiento'), hint: 'dd/mm/aaaa' },
    ] },
    { title: t('prep.titulo.salud'), fields: [
      { key: 'sangre', label: t('prep.etiqueta.grupoSanguineo'), hint: t('prep.ayuda.pEjA') },
      { key: 'alergias', label: t('prep.etiqueta.alergias'), hint: t('prep.ayuda.medicamentosAlimentosLatex'), long: true },
      { key: 'medicacion', label: t('prep.etiqueta.medicacionHabitualYDosis'), hint: '', long: true },
      { key: 'enfermedades', label: t('prep.etiqueta.enfermedadesOCondiciones'), hint: t('prep.ayuda.diabetesEpilepsiaMarcapasos'), long: true },
      { key: 'ayudas', label: t('prep.etiqueta.productosDeApoyo'), hint: t('prep.ayuda.bastonAudifonoOxigenoGafas'), long: true },
    ] },
    { title: t('prep.titulo.sanidadYSeguro'), fields: [
      { key: 'sanidad', label: t('prep.etiqueta.tarjetaSanitariaSeguroY'), hint: '', long: true },
    ] },
    { title: t('prep.titulo.contactosDeEmergencia'), fields: [
      { key: 'contactos', label: t('prep.etiqueta.aQuienAvisarNombre'), hint: '', long: true },
    ] },
    { title: t('prep.titulo.otros'), fields: [
      { key: 'notas', label: t('prep.etiqueta.otrasNotasUtiles'), hint: t('prep.ayuda.mascotasLlavesIndicacionesPara'), long: true },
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
      return { text: t('prep.mensaje.fase1Completa', { p0: b.title }), go: () => this.ui.openPrep(1, b.key) };
    }
    if (cur === 2) {
      const p = prepPhases(s)[1];
      return { text: t('prep.mensaje.fase2Faltan', { p0: p.total - p.done }), go: () => this.ui.openPrep(2) };
    }
    if (cur === 3) {
      const e = planEmergencies(s).find((x) => !emergencyDone(s, x))!;
      return { text: needsKit(e) ? t('prep.mensaje.fase3EligeKit', { p0: e.name }) : t('prep.mensaje.fase3Revisa', { p0: e.name }), go: () => this.ui.openPrep(3, e.id) };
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
    return needsKit(e) ? t('prep.texto.faltaKit') : this.isDone(e) ? t('prep.texto.revisada') : t('prep.texto.pendiente');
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
