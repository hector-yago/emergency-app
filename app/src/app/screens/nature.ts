import { Ic } from '../core/ic';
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
    <h1>Plantas y setas</h1>
    <div class="card alert">
      <b><app-ic name="alert" [size]="16" /> Lee esto primero</b>
      <p>{{ warning }}</p>
      <p>{{ emergency }}</p>
    </div>

    <details class="card">
      <summary><b>Reglas de seguridad</b></summary>
      @for (r of rules; track r) { <p class="mini">• {{ r }}</p> }
    </details>

    <input class="in" type="search" placeholder="Buscar (p. ej. adelfa, amanita, mora)" aria-label="Buscar plantas y setas"
      [value]="q()" (input)="q.set($any($event.target).value)">
    <div class="chips" aria-label="Filtros">
      <button [class.on]="!risk() && !kind()" (click)="reset()">Todas ({{ total }})</button>
      <button [class.on]="risk() === 'mortal'" (click)="setRisk('mortal')"><app-ic name="skull" [size]="16" /> Graves o mortales</button>
      <button [class.on]="risk() === 'toxica'" (click)="setRisk('toxica')"><app-ic name="alert" [size]="16" /> Tóxicas</button>
      <button [class.on]="risk() === 'comestible'" (click)="setRisk('comestible')"><app-ic name="utensils" [size]="16" /> Comestibles</button>
      <button [class.on]="kind() === 'seta'" (click)="setKind('seta')"><app-ic name="mushroom" [size]="16" /> Setas</button>
      <button [class.on]="kind() === 'planta'" (click)="setKind('planta')"><app-ic name="leaf" [size]="16" /> Plantas</button>
    </div>

    @for (p of filtered(); track p.id) {
      <article class="card" [class.alert]="p.risk !== 'comestible'" [class.ok]="p.risk === 'comestible'">
        <div class="row sb">
          <b>{{ p.name }}</b>
          <span class="badge">{{ riskLabel[p.risk] }}</span>
        </div>
        <div class="mini"><i>{{ p.sci }}</i> · {{ kindLabel[p.kind] }}</div>
        <p><b>Dónde:</b> {{ p.where }}</p>
        <p><b>Cómo reconocerla:</b> {{ p.recognize }}</p>
        <p><b>{{ p.risk === 'comestible' ? 'Uso y precauciones' : 'Efectos' }}:</b> {{ p.effects }}</p>
        <p><b>Parecidos peligrosos:</b> {{ p.lookalikes }}</p>
        <p><b>Qué hacer:</b> {{ p.action }}</p>
        <app-sources [ids]="p.refs" fallback="Real Jardín Botánico (Anthos)" />
        <p class="mini">La fuente respalda, como mucho, la toxicidad y qué hacer. Los rasgos para reconocerla son conocimiento botánico general, sin fuente oficial localizada: no los uses para identificarla.</p>
      </article>
    } @empty {
      <p class="muted">No hay resultados.</p>
    }
    <p class="mini">Ficha orientativa de {{ total }} especies de Guadalajara y su entorno. No incluye fotos: no uses este catálogo para identificar una especie.</p>
  `,
})
export class NatureScreen {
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
    const t = this.q().trim().toLowerCase();
    const r = this.risk(), k = this.kind();
    return PLANTS.filter((p) =>
      (!r || p.risk === r) &&
      (!k || p.kind === k) &&
      (!t || `${p.name} ${p.sci} ${p.where} ${p.recognize}`.toLowerCase().includes(t)));
  });

  protected reset(): void { this.risk.set(null); this.kind.set(null); }
  protected setRisk(r: PlantRisk): void { this.risk.set(this.risk() === r ? null : r); }
  protected setKind(k: PlantKind): void { this.kind.set(this.kind() === k ? null : k); }
}
