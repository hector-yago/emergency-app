import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { PHONES } from '../core/content';
import { Ic, IconName } from '../core/ic';
import { GuideView, Ui } from '../core/ui';
import { LibraryScreen } from './library';
import { MapScreen } from './map';
import { NatureScreen } from './nature';
import { ToolsScreen } from './tools';

/** Guías: biblioteca, plantas y setas, mapa cercano y herramientas. Funciona sin conexión. */
@Component({
  selector: 'app-guides',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Ic, LibraryScreen, MapScreen, NatureScreen, ToolsScreen],
  template: `
    @if (ui.guide() === 'menu') {
      <h1>Guías</h1>
      <p class="muted">Consulta sin conexión. Cada guía indica su fuente y si está leída o es un resumen.</p>
      <div class="rows">
        @for (g of items; track g.id) {
          <button class="r go" (click)="ui.guide.set(g.id)">
            <span class="e"><app-ic [name]="g.icon" /></span><span class="tx">{{ g.title }}<small>{{ g.hint }}</small></span>
            @if (g.pending) { <span class="chip w">Pendiente de revisar</span> }
          </button>
        }
      </div>
      <h2>Teléfonos útiles</h2>
      <div class="card">
        @for (p of phones; track p.label) {
          <div class="phone-row"><span class="pl">{{ p.label }}</span><b class="pn">{{ p.number }}</b></div>
        }
      </div>
    } @else {
      <div class="crumb"><button class="btn ghost small" (click)="ui.guide.set('menu')">← Atrás</button>
        <span class="muted">Guías › {{ title() }}</span></div>
      @switch (ui.guide()) {
        @case ('lib') { <app-library /> }
        @case ('tools') { <app-tools /> }
        @case ('map') { @defer (on immediate) { <app-map /> } @placeholder { <p class="muted">Cargando mapa…</p> } }
        @case ('nature') { @defer (on immediate) { <app-nature /> } @placeholder { <p class="muted">Cargando…</p> } }
      }
    }
  `,
})
export class GuidesScreen {
  protected readonly ui = inject(Ui);
  protected readonly phones = PHONES;
  protected readonly items: { id: GuideView; icon: IconName; title: string; hint: string; pending?: boolean }[] = [
    { id: 'lib', icon: 'book', title: 'Guías prácticas', hint: 'Primeros auxilios, agua y comida, casa y energía…', pending: true },
    { id: 'map', icon: 'map', title: 'Mapa cercano', hint: 'Hospitales, farmacias y más puntos, sin conexión', pending: true },
    { id: 'nature', icon: 'leaf', title: 'Plantas y setas', hint: 'Primero las peligrosas', pending: true },
    { id: 'tools', icon: 'wrench', title: 'Herramientas', hint: 'Linterna, SOS, temporizadores, autonomía' },
  ];
  protected title(): string {
    return this.items.find((i) => i.id === this.ui.guide())?.title ?? '';
  }
}
