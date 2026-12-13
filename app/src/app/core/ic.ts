import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { ICONS } from './icons';

export type IconName = keyof typeof ICONS;

/** ¿Es una clave del catálogo? (los modelos guardan la clave; lo demás es texto del usuario). */
export const isIcon = (k: unknown): k is IconName => typeof k === 'string' && Object.prototype.hasOwnProperty.call(ICONS, k);

/**
 * Icono del catálogo (`icons.json`). Solo 16 px (botones, tablas) o 20 px (títulos, menú); hereda el color del texto.
 * Sin `label` es decorativo (aria-hidden); un icono solo debe llevar siempre `label` (nombre accesible) y texto de ayuda.
 */
@Component({
  selector: 'app-ic',
  template: `<svg
    class="ic"
    [attr.width]="size()"
    [attr.height]="size()"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="2"
    stroke-linecap="round"
    stroke-linejoin="round"
    [attr.aria-hidden]="label() ? null : 'true'"
    [attr.role]="label() ? 'img' : null"
    [attr.aria-label]="label() || null"
    focusable="false"
    [innerHTML]="html()"
  ></svg>`,
  styles: ':host { display: inline-flex; flex: none; line-height: 0; vertical-align: -0.2em; }',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Ic {
  private readonly sanitizer = inject(DomSanitizer);

  readonly name = input.required<IconName>();
  readonly size = input<16 | 20>(20);
  readonly label = input('');

  // Seguro: `name` es un tipo cerrado y ICONS es una constante generada del catálogo propio (ic.spec.ts comprueba su contenido).
  protected readonly html = computed<SafeHtml>(() => this.sanitizer.bypassSecurityTrustHtml(ICONS[this.name()]));
}
