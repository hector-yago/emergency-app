import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { Ic } from '../core/ic';
import { LEVEL_LABEL, SourceId, SourceLevel, sourcesOf, weakestLevel } from '../core/sources';

/** Lista de fuentes con enlace y nivel de verificación. Si no hay fuentes, lo indica. */
@Component({
  selector: 'app-sources',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Ic],
  template: `
    <div class="src">
      <span class="badge" [class.lv-leida]="level() === 'leida'" [class.lv-general]="level() === 'general'">{{ label() }}</span>
      @for (s of list(); track s.url) {
        <div class="mini"><a [href]="s.url" target="_blank" rel="noopener noreferrer">{{ s.org }}: {{ s.title }}</a> (consultada {{ s.consulted }}, {{ levelLabel(s.level) }})</div>
      } @empty {
        <div class="mini">Sin fuente oficial localizada{{ fallback() ? ' (referencia general: ' + fallback() + ')' : '' }}. Contrástalo antes de fiarte.</div>
      }
      @if (note()) { <div class="mini unsrc"><app-ic name="alert" [size]="16" /> Sin respaldo oficial leído: {{ note() }}</div> }
    </div>
  `,
})
export class SourceList {
  readonly ids = input<readonly SourceId[] | undefined>(undefined);
  readonly fallback = input<string>('');
  /** Qué partes no tienen respaldo oficial leído. */
  readonly note = input<string | undefined>(undefined);
  protected readonly list = computed(() => sourcesOf(this.ids() ?? []));
  protected readonly level = computed<SourceLevel>(() => weakestLevel(this.ids()));
  protected readonly label = computed(() => LEVEL_LABEL[this.level()]);
  protected levelLabel(l: SourceLevel): string {
    return LEVEL_LABEL[l];
  }
}
