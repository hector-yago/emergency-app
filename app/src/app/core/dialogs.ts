import { Injectable, signal } from '@angular/core';

export interface ConfirmRequest {
  title: string;
  text: string;
  /** Verbo concreto del botón destructivo («Eliminar todos mis datos»). */
  action: string;
  resolve: (ok: boolean) => void;
}

export interface Toast {
  id: number;
  kind: 'ok' | 'error';
  text: string;
}

export const MAX_TOASTS = 3;
export const TOAST_OK_MS = 4000;

/** Confirmaciones modales y avisos (toasts) propios, sin `confirm()` nativo. */
@Injectable({ providedIn: 'root' })
export class Dialogs {
  readonly pending = signal<ConfirmRequest | null>(null);
  readonly toasts = signal<Toast[]>([]);
  private seq = 0;

  /** Pide confirmación; resuelve `true` solo si se pulsa el botón destructivo. */
  confirm(title: string, text: string, action: string): Promise<boolean> {
    this.pending()?.resolve(false);
    return new Promise<boolean>((resolve) => this.pending.set({ title, text, action, resolve }));
  }

  answer(ok: boolean): void {
    const p = this.pending();
    this.pending.set(null);
    p?.resolve(ok);
  }

  /** Éxito: se cierra a los 4 s. Error: se queda hasta cerrarlo. Máximo 3. */
  toast(text: string, kind: Toast['kind'] = 'ok'): void {
    const t: Toast = { id: ++this.seq, kind, text };
    this.toasts.update((l) => [...l, t].slice(-MAX_TOASTS));
    if (kind === 'ok') setTimeout(() => this.dismiss(t.id), TOAST_OK_MS);
  }

  dismiss(id: number): void {
    this.toasts.update((l) => l.filter((t) => t.id !== id));
  }
}
