import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { ICONS } from './icons';

export type IconName = keyof typeof ICONS;

/** ¿Es una clave del catálogo? (los modelos guardan la clave; lo demás es texto del usuario). */
export const isIcon = (k: unknown): k is IconName => typeof k === 'string' && Object.prototype.hasOwnProperty.call(ICONS, k);

/** Texto editable de un icono: vacío si es una clave del catálogo (solo se muestra lo que escribió el usuario). */
export const iconText = (k: string): string => (isIcon(k) ? '' : k);

/** Contenido SVG de una clave del catálogo (constante propia; nunca entrada externa). */
export const iconPaths = (k: string): string => (isIcon(k) ? ICONS[k] : '');

/**
 * Icono del catálogo (`icons.json`). Solo 16 px (botones, tablas) o 20 px (títulos, menú); hereda el color del texto.
 * `name` es una clave del catálogo; si es otra cosa (emoji que escribió el usuario en su propio contenido) se muestra como texto.
 * Sin `label` es decorativo (aria-hidden); un icono solo debe llevar siempre `label` (nombre accesible) y texto de ayuda.
 */
@Component({
  selector: 'app-ic',
  template: `@if (known()) {
      <svg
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
      ></svg>
    } @else {
      <span class="ic-t" [style.font-size.px]="size()" [attr.aria-hidden]="label() ? null : 'true'" [attr.role]="label() ? 'img' : null" [attr.aria-label]="label() || null">{{ name() }}</span>
    }`,
  styles: ':host { display: inline-flex; flex: none; line-height: 0; vertical-align: -0.2em; } .ic-t { line-height: 1; }',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Ic {
  private readonly sanitizer = inject(DomSanitizer);

  readonly name = input.required<string>();
  readonly size = input<16 | 20>(20);
  readonly label = input('');

  protected readonly known = computed(() => isIcon(this.name()));
  // Seguro: solo se inyecta ICONS[clave] (constante generada del catálogo propio; ic.spec.ts comprueba su contenido).
  protected readonly html = computed<SafeHtml>(() => this.sanitizer.bypassSecurityTrustHtml(iconPaths(this.name())));
}
