import { Injectable, signal } from '@angular/core';

/** Cardinal de 8 vientos para un rumbo en grados (0 = norte). */
export function cardinal(heading: number): string {
  const names = ['N', 'NE', 'E', 'SE', 'S', 'SO', 'O', 'NO'];
  return names[Math.round((((heading % 360) + 360) % 360) / 45) % 8];
}

interface WakeLockSentinelLike { release(): Promise<void> }

/**
 * Linterna de una app web. Siempre ilumina con la pantalla (y la mantiene encendida); si el dispositivo lo permite
 * (Android con Chrome) enciende además el flash LED de la cámara. En iPhone una web instalada no puede usar el LED.
 */
@Injectable({ providedIn: 'root' })
export class Flashlight {
  /** El flash LED está encendido. */
  readonly led = signal(false);
  private stream: MediaStream | null = null;
  private lock: WakeLockSentinelLike | null = null;

  async start(): Promise<void> {
    try {
      const wl = (navigator as unknown as { wakeLock?: { request(t: 'screen'): Promise<WakeLockSentinelLike> } }).wakeLock;
      this.lock = (await wl?.request('screen')) ?? null;
    } catch {
      /* sin «pantalla siempre encendida»: la luz funciona igual */
    }
    try {
      const md = navigator.mediaDevices;
      const supported = md?.getSupportedConstraints?.() as Record<string, boolean> | undefined;
      if (!supported?.['torch']) return; // sin flash disponible: evita pedir permiso de cámara para nada
      const stream = await md.getUserMedia({ video: { facingMode: 'environment' } });
      const track = stream.getVideoTracks()[0];
      const caps = track?.getCapabilities?.() as Record<string, unknown> | undefined;
      if (!caps || !('torch' in caps)) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      await track.applyConstraints({ advanced: [{ torch: true } as MediaTrackConstraintSet] });
      this.stream = stream;
      this.led.set(true);
    } catch {
      /* sin permiso de cámara o sin flash: queda la luz de pantalla */
    }
  }

  async stop(): Promise<void> {
    this.led.set(false);
    this.stream?.getTracks().forEach((t) => t.stop());
    this.stream = null;
    try { await this.lock?.release(); } catch { /* ya liberado */ }
    this.lock = null;
  }
}
