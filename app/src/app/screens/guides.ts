import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { t } from '../core/i18n';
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
      <h1>{{ t('app.nav.guias') }}</h1>
      <p class="muted">{{ t('guides.texto.consultaSinConexionCada') }}</p>
      <div class="rows">
        @for (g of items; track g.id) {
          <button class="r go" (click)="ui.guide.set(g.id)">
            <span class="e"><app-ic [name]="g.icon" /></span><span class="tx">{{ g.title }}<small>{{ g.hint }}</small></span>
            @if (g.pending) { <span class="chip w">{{ t('guides.texto.pendienteDeRevisar') }}</span> }
          </button>
        }
      </div>
      <h2>{{ t('guides.subtitulo.telefonosUtiles') }}</h2>
      <div class="card">
        @for (p of phones; track p.label) {
          <div class="phone-row"><span class="pl">{{ p.label }}</span><b class="pn">{{ p.number }}</b></div>
        }
      </div>
    } @else {
      <div class="crumb"><button class="btn ghost small" (click)="ui.guide.set('menu')">{{ t('prep.boton.atras') }}</button>
        <span class="muted">{{ t('guides.texto.guias', { p0: title() }) }}</span></div>
      @switch (ui.guide()) {
        @case ('lib') { <app-library /> }
        @case ('tools') { <app-tools /> }
        @case ('map') { @defer (on immediate) { <app-map /> } @placeholder { <p class="muted">{{ t('guides.texto.cargandoMapa') }}</p> } }
        @case ('nature') { @defer (on immediate) { <app-nature /> } @placeholder { <p class="muted">{{ t('comun.estados.cargando') }}</p> } }
      }
    }
  `,
})
export class GuidesScreen {
  protected readonly t = t;
  protected readonly ui = inject(Ui);
  protected readonly phones = PHONES;
  protected readonly items: { id: GuideView; icon: IconName; title: string; hint: string; pending?: boolean }[] = [
    { id: 'lib', icon: 'book', title: t('guides.titulo.guiasPracticas'), hint: t('guides.ayuda.primerosAuxiliosAguaY'), pending: true },
    { id: 'map', icon: 'map', title: t('map.titulo.mapaCercano'), hint: t('guides.ayuda.hospitalesFarmaciasYMas'), pending: true },
    { id: 'nature', icon: 'leaf', title: t('nature.titulo.plantasYSetas'), hint: t('guides.ayuda.primeroLasPeligrosas'), pending: true },
    { id: 'tools', icon: 'wrench', title: t('guides.titulo.herramientas'), hint: t('guides.ayuda.linternaSosTemporizadoresAutonom') },
  ];
  protected title(): string {
    return this.items.find((i) => i.id === this.ui.guide())?.title ?? '';
  }
}
