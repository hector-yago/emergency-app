import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { t } from '../core/i18n';
import { Ic } from '../core/ic';
import { hhSummary } from '../core/content';
import { kitBase, kitDays, kitItems, kitKey, kitList, kitProgress, qstep, visibleKit } from '../core/kit';
import { Store } from '../core/store';
import { Ui } from '../core/ui';

@Component({
  selector: 'app-kits',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Ic],
  template: `
    <h2>{{ t('planner.boton.kits') }}</h2>
    <div class="steps" [attr.aria-label]="t('kits.aria.tipoDeKit')">
      @for (k of types(); track k.id) {
        <button [class.on]="k.id === type()" (click)="store.setKitType(k.id)"><app-ic [name]="k.icon" [size]="16" /> {{ k.label }}</button>
      }
    </div>

    <div class="card">
      <div class="row sb">
        <div><b>{{ t('kits.etiqueta.hogar') }}</b><div class="mini">{{ summary() }}</div></div>
        <button class="btn small ghost" (click)="ui.openPrep(1, 'hogar')">{{ t('comun.acciones.editar') }}</button>
      </div>
      <p class="mini">
        @if (base() === 'bag') { {{ t('kits.ayuda.mochilaLigeraSoloLo') }} }
        @else { {{ t('kits.ayuda.autonomiaDeDiasCalculada', { p0: days() }) }} }
      </p>
    </div>

    <div class="row sb"><b>{{ t('kits.etiqueta.tengoDe', { p0: progress().got, p1: progress().total }) }}</b><span class="mini">{{ progress().pct }} %</span></div>
    <div class="bar"><i [style.width.%]="progress().pct"></i></div>

    <div class="row sb mt">
      <b>{{ t('kits.etiqueta.lista') }}</b>
      <button class="btn small" [class.ghost]="!ui.editing()" (click)="ui.editing.set(!ui.editing())">
        @if (ui.editing()) { <app-ic name="check" [size]="16" /> {{ t('kits.boton.terminar') }} } @else { <app-ic name="edit" [size]="16" /> {{ t('kits.boton.personalizar') }} }
      </button>
    </div>

    <div class="card">
      @for (i of items(); track i.id) {
        <div class="chk center" [class.done]="have(i.id)">
          @if (!ui.editing()) {
            <input type="checkbox" [checked]="have(i.id)" [attr.aria-label]="i.n" (change)="store.toggleKit(key(i.id), $any($event.target).checked)">
          }
          <span class="grow"><b>{{ i.n }}</b><br><span class="mini">{{ i.note }}</span></span>
          @if (ui.editing()) {
            <span class="stepper">
              <button (click)="store.adjustQty(i.id, -step(i.u))" [attr.aria-label]="t('kits.aria.menos', { p0: i.n })">−</button>
              <b class="qty">{{ i.q }}</b>
              <button (click)="store.adjustQty(i.id, step(i.u))" [attr.aria-label]="t('kits.aria.mas', { p0: i.n })">+</button>
            </span>
            <button class="btn small ghost" [attr.aria-label]="i.custom ? t('kits.aria.eliminar', { p0: i.n }) : t('kits.aria.noNecesito', { p0: i.n })"
              (click)="i.custom ? store.deleteCustom(i.id) : store.hideItem(i.id)"><app-ic name="trash" [size]="16" /></button>
          } @else {
            <span class="badge">{{ i.q }} {{ i.u }}</span>
          }
        </div>
      }
    </div>

    @if (ui.editing()) {
      <div class="card">
        <b><app-ic name="plus" [size]="16" /> {{ t('kits.etiqueta.anadirElementoPropio') }}</b>
        <div class="grid mt">
          <input class="in" #n [placeholder]="t('kits.campo.nombrePEjGafas')" maxlength="60" [attr.aria-label]="t('planner.ayuda.nombre')">
          <input class="in" #q type="number" min="1" value="1" [attr.aria-label]="t('kits.aria.cantidad')">
        </div>
        <div class="grid mt">
          <input class="in" #u value="uds" maxlength="10" [attr.aria-label]="t('kits.aria.unidad')">
          <button class="btn" (click)="add(n, q, u)">{{ t('prep.boton.anadir') }}</button>
        </div>
        @if (hiddenCount() > 0) {
          <button class="btn ghost mt" (click)="store.restoreHidden()">{{ t('kits.boton.restaurarOculto', { p0: hiddenCount(), p1: hiddenCount() > 1 ? 's' : '' }) }}</button>
        }
        <p class="mini">{{ t('kits.ayuda.losCambiosSeGuardan') }}</p>
      </div>
    }
  `,
})
export class KitsScreen {
  protected readonly t = t;
  protected readonly store = inject(Store);
  protected readonly ui = inject(Ui);
  protected readonly types = computed(() => kitList(this.store.state()));
  protected readonly base = computed(() => kitBase(this.store.state(), this.store.state().kitType));
  protected readonly type = computed(() => this.store.state().kitType);
  protected readonly days = computed(() => kitDays(this.base()));
  protected readonly summary = computed(() => hhSummary(this.store.state()));
  protected readonly items = computed(() => visibleKit(this.store.state()));
  protected readonly progress = computed(() => kitProgress(this.store.state()));
  protected readonly hiddenCount = computed(() => {
    const s = this.store.state();
    return kitItems(s).length - visibleKit(s).length;
  });

  protected key(id: string): string {
    return kitKey(this.type(), id);
  }

  protected have(id: string): boolean {
    return !!this.store.state().kit[this.key(id)];
  }

  protected step(unit: string): number {
    return qstep(unit);
  }

  protected add(n: HTMLInputElement, q: HTMLInputElement, u: HTMLInputElement): void {
    if (this.store.addCustom(n.value, u.value, Number(q.value))) {
      n.value = '';
      q.value = '1';
    }
  }
}
