import { Ic } from '../core/ic';
import { t } from '../core/i18n';
import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import {
  FORAGING_RULES, PLANTS, PLANT_EMERGENCY, PLANT_KIND_LABEL, PLANT_RISK_LABEL, PLANT_WARNING, PlantKind, PlantRisk,
} from '../core/plants';
import { SourceList } from './source-list';

@Component({
  selector: 'app-nature',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Ic, SourceList],
  template: `
    <h1>{{ t('nature.titulo.plantasYSetas') }}</h1>
    <div class="card alert">
      <b><app-ic name="alert" [size]="16" /> {{ t('nature.etiqueta.leeEstoPrimero') }}</b>
      <p>{{ warning }}</p>
      <p>{{ emergency }}</p>
    </div>

    <details class="card">
      <summary><b>{{ t('nature.etiqueta.reglasDeSeguridad') }}</b></summary>
      @for (r of rules; track r) { <p class="mini">• {{ r }}</p> }
    </details>

    <input class="in" type="search" [placeholder]="t('nature.campo.buscarPEjAdelfa')" [attr.aria-label]="t('nature.aria.buscarPlantasYSetas')"
      [value]="q()" (input)="q.set($any($event.target).value)">
    <div class="chips" [attr.aria-label]="t('nature.aria.filtros')">
      <button [class.on]="!risk() && !kind()" (click)="reset()">{{ t('nature.boton.todas', { p0: total }) }}</button>
      <button [class.on]="risk() === 'mortal'" (click)="setRisk('mortal')"><app-ic name="skull" [size]="16" /> {{ t('nature.boton.gravesOMortales') }}</button>
      <button [class.on]="risk() === 'toxica'" (click)="setRisk('toxica')"><app-ic name="alert" [size]="16" /> {{ t('nature.boton.toxicas') }}</button>
      <button [class.on]="risk() === 'comestible'" (click)="setRisk('comestible')"><app-ic name="utensils" [size]="16" /> {{ t('nature.boton.comestibles') }}</button>
      <button [class.on]="kind() === 'seta'" (click)="setKind('seta')"><app-ic name="mushroom" [size]="16" /> {{ t('nature.boton.setas') }}</button>
      <button [class.on]="kind() === 'planta'" (click)="setKind('planta')"><app-ic name="leaf" [size]="16" /> {{ t('nature.boton.plantas') }}</button>
    </div>

    @for (p of filtered(); track p.id) {
      <article class="card" [class.alert]="p.risk !== 'comestible'" [class.ok]="p.risk === 'comestible'">
        <div class="row sb">
          <b>{{ p.name }}</b>
          <span class="badge">{{ riskLabel[p.risk] }}</span>
        </div>
        <div class="mini"><i>{{ p.sci }}</i> · {{ kindLabel[p.kind] }}</div>
        <p><b>{{ t('nature.etiqueta.donde') }}</b> {{ p.where }}</p>
        <p><b>{{ t('nature.etiqueta.comoReconocerla') }}</b> {{ p.recognize }}</p>
        <p><b>{{ p.risk === 'comestible' ? t('nature.texto.usoYPrecauciones') : t('nature.texto.efectos') }}:</b> {{ p.effects }}</p>
        <p><b>{{ t('nature.etiqueta.parecidosPeligrosos') }}</b> {{ p.lookalikes }}</p>
        <p><b>{{ t('nature.etiqueta.queHacer') }}</b> {{ p.action }}</p>
        <app-sources [ids]="p.refs" fallback="Real Jardín Botánico (Anthos)" />
        <p class="mini">{{ t('nature.ayuda.laFuenteRespaldaComo') }}</p>
      </article>
    } @empty {
      <p class="muted">{{ t('nature.texto.noHayResultados') }}</p>
    }
    <p class="mini">{{ t('nature.ayuda.fichaOrientativaDeEspecies', { p0: total }) }}</p>
  `,
})
export class NatureScreen {
  protected readonly t = t;
  protected readonly warning = PLANT_WARNING;
  protected readonly emergency = PLANT_EMERGENCY;
  protected readonly rules = FORAGING_RULES;
  protected readonly total = PLANTS.length;
  protected readonly riskLabel = PLANT_RISK_LABEL;
  protected readonly kindLabel = PLANT_KIND_LABEL;
  protected readonly q = signal('');
  protected readonly risk = signal<PlantRisk | null>(null);
  protected readonly kind = signal<PlantKind | null>(null);

  protected readonly filtered = computed(() => {
    const needle = this.q().trim().toLowerCase();
    const r = this.risk(), k = this.kind();
    return PLANTS.filter((p) =>
      (!r || p.risk === r) &&
      (!k || p.kind === k) &&
      (!needle || `${p.name} ${p.sci} ${p.where} ${p.recognize}`.toLowerCase().includes(needle)));
  });

  protected reset(): void { this.risk.set(null); this.kind.set(null); }
  protected setRisk(r: PlantRisk): void { this.risk.set(this.risk() === r ? null : r); }
  protected setKind(k: PlantKind): void { this.kind.set(this.kind() === k ? null : k); }
}
