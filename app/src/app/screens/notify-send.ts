import { ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core';
import { t } from '../core/i18n';
import { smsLink, telegramShareLink, whatsappLink } from '../core/notify';

/** Envío de un aviso a la familia con el menú de compartir del móvil (WhatsApp, Telegram, SMS…). */
@Component({
  selector: 'app-notify-send',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <p class="msg">{{ text() }}</p>
    @if (canShare()) {
      <button class="btn" (click)="share()">{{ t('notifySend.boton.compartir') }}</button>
    } @else {
      <p class="mini">{{ t('notifySend.ayuda.esteDispositivoNoTiene') }}</p>
      <div class="grid">
        <a class="btn ghost" [href]="wa()" target="_blank" rel="noopener noreferrer">{{ t('notifySend.enlace.whatsapp') }}</a>
        <a class="btn ghost" [href]="tg()" target="_blank" rel="noopener noreferrer">{{ t('notifySend.enlace.telegram') }}</a>
        <a class="btn ghost" [href]="sms()">{{ t('notifySend.enlace.sms') }}</a>
      </div>
    }
    <button class="btn ghost mt" (click)="copy()">{{ copied() ? t('notifySend.texto.mensajeCopiado') : t('notifySend.texto.copiarMensaje') }}</button>
  `,
})
export class NotifySend {
  protected readonly t = t;
  readonly text = input.required<string>();
  protected readonly copied = signal(false);

  protected readonly canShare = computed(() => typeof navigator !== 'undefined' && typeof navigator.share === 'function');
  protected readonly wa = computed(() => whatsappLink(this.text()));
  protected readonly tg = computed(() => telegramShareLink(this.text()));
  protected readonly sms = computed(() => smsLink(this.text()));

  /** Abre el menú de compartir del sistema; si se cancela no pasa nada. */
  protected async share(): Promise<void> {
    try {
      await navigator.share({ text: this.text() });
    } catch {
      /* cancelado por el usuario o no permitido: puede copiar el mensaje */
    }
  }

  protected async copy(): Promise<void> {
    try {
      await navigator.clipboard.writeText(this.text());
      this.copied.set(true);
      setTimeout(() => this.copied.set(false), 2500);
    } catch {
      /* sin permiso de portapapeles: el texto está visible para copiarlo a mano */
    }
  }
}
