import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { Ic } from '../core/ic';
import { CONTENT_NOTICE } from '../core/content';
import { LIBRARY, LIB_CATS, LibCat } from '../core/library';
import { SourceList } from './source-list';

@Component({
  selector: 'app-library',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Ic, SourceList],
  template: `
    <h1>Guías offline</h1>
    <p class="muted">{{ filtered().length }} de {{ total }} guías. Cada ficha indica su fuente y si está leída o es un resumen.</p>
    <input class="in" type="search" placeholder="Buscar (p. ej. agua, calor, gas, RCP)" aria-label="Buscar guías"
      [value]="q()" (input)="q.set($any($event.target).value)">
    <div class="chips" aria-label="Categorías">
      <button [class.on]="!cat()" (click)="cat.set(null)">Todas</button>
      @for (c of cats; track c) {
        <button [class.on]="cat() === c" (click)="cat.set(c)">{{ c }}</button>
      }
    </div>
    @for (e of filtered(); track e.title) {
      <div class="card">
        <div class="row"><span class="ico big-ico"><app-ic [name]="e.icon" /></span><b>{{ e.title }}</b></div>
        <p>{{ e.body }}</p>
        <span class="badge">{{ e.cat }}</span>
        <app-sources [ids]="e.refs" [fallback]="e.source" [note]="e.unsourced" />
      </div>
    } @empty {
      <p class="muted">No hay guías que coincidan.</p>
    }
    <p class="mini">{{ notice }}</p>
  `,
})
export class LibraryScreen {
  protected readonly q = signal('');
  protected readonly cat = signal<LibCat | null>(null);
  protected readonly cats = LIB_CATS;
  protected readonly total = LIBRARY.length;
  protected readonly notice = CONTENT_NOTICE;
  protected readonly filtered = computed(() => {
    const t = this.q().trim().toLowerCase();
    const c = this.cat();
    return LIBRARY.filter((e) => (!c || e.cat === c) && (!t || (e.title + ' ' + e.body).toLowerCase().includes(t)));
  });
}
