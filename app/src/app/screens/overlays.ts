import { ChangeDetectionStrategy, Component, ElementRef, effect, inject, viewChild } from '@angular/core';
import { Dialogs } from '../core/dialogs';

/** Diálogo de confirmación (hoja inferior en móvil) y avisos flotantes. */
@Component({
  selector: 'app-overlays',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <dialog #dlg class="dlg" aria-labelledby="dlg-t" aria-describedby="dlg-d" (cancel)="$event.preventDefault(); answer(false)" (mousedown)="onBackdrop($event)">
      @if (d.pending(); as p) {
        <h2 id="dlg-t">{{ p.title }}</h2>
        <p id="dlg-d">{{ p.text }}</p>
        <div class="dlg-b">
          <button type="button" class="btn" #safe (click)="answer(false)">Cancelar</button>
          <button type="button" class="btn danger" (click)="answer(true)">{{ p.action }}</button>
        </div>
      }
    </dialog>
    <div class="toasts" aria-live="polite">
      @for (t of d.toasts(); track t.id) {
        <div class="toast" [class.err]="t.kind === 'error'" [attr.role]="t.kind === 'error' ? 'alert' : 'status'">
          <span>{{ t.text }}</span>
          @if (t.kind === 'error') { <button type="button" (click)="d.dismiss(t.id)" aria-label="Cerrar aviso">Cerrar</button> }
        </div>
      }
    </div>
  `,
})
export class Overlays {
  protected readonly d = inject(Dialogs);
  private readonly dlg = viewChild.required<ElementRef<HTMLDialogElement>>('dlg');
  private readonly safe = viewChild<ElementRef<HTMLButtonElement>>('safe');

  constructor() {
    effect(() => {
      const el = this.dlg().nativeElement;
      const open = !!this.d.pending();
      if (open && !el.open) {
        if (typeof el.showModal === 'function') el.showModal();
        else el.setAttribute('open', '');
        queueMicrotask(() => this.safe()?.nativeElement.focus());
      } else if (!open && el.open) {
        if (typeof el.close === 'function') el.close();
        else el.removeAttribute('open');
      }
    });
  }

  protected answer(ok: boolean): void {
    this.d.answer(ok);
  }

  /** Clic fuera: cierra la confirmación sin ejecutar. */
  protected onBackdrop(ev: MouseEvent): void {
    if (ev.target === this.dlg().nativeElement) this.d.answer(false);
  }
}
