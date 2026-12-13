import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { backupFileName, backupMessage, backupOverdueDays } from '../core/backup';
import { Ic } from '../core/ic';
import { ThemePref } from '../core/models';
import { Dialogs } from '../core/dialogs';
import { ImportScope, Store } from '../core/store';
import { Ui } from '../core/ui';
import { VERSION } from '../version';

/** Ajustes: ahorro de batería y copia de datos (exportar / importar con alcance elegible). */
@Component({
  selector: 'app-settings',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Ic],
  template: `
    <h1>Ajustes</h1>

    <div class="card">
      <div class="row sb">
        <div><b><app-ic name="battery" /> Ahorro de batería</b><div class="mini">Negro puro, sin animaciones y texto grande. Útil en un apagón.</div></div>
        <button class="btn small" [class.ghost]="!store.state().saver" [attr.aria-pressed]="store.state().saver"
          (click)="store.setSaver(!store.state().saver)">{{ store.state().saver ? 'Activado' : 'Desactivado' }}</button>
      </div>
    </div>

    <div class="card">
      <b><app-ic name="contrast" /> Tema</b>
      <div class="mini">Auto sigue el tema del sistema. El ahorro de batería siempre va en negro.</div>
      <div class="chips" role="group" aria-label="Tema">
        @for (t of themes; track t.id) {
          <button [class.on]="store.state().theme === t.id" [attr.aria-pressed]="store.state().theme === t.id"
            (click)="store.setTheme(t.id)">{{ t.label }}</button>
        }
      </div>
    </div>

    @if (overdue(); as d) {
      <div class="card" role="alert"><b>Haz una copia</b><p class="mini">{{ msg2(d) }} Elige «Emergencias y datos de Hoy» y pulsa «Exportar copia».</p></div>
    }

    <div class="card">
      <b><app-ic name="save" /> Copia de datos</b>
      <p class="mini">Haz una copia de vez en cuando: algunos móviles eliminan los datos de las apps que no se usan en semanas. La copia completa contiene datos personales: guárdala en un lugar seguro.</p>
      <fieldset class="opts">
        <legend class="mini">¿Qué quieres exportar o importar?</legend>
        <label class="chk"><input type="radio" name="scope" [checked]="scope() === 'emergencias'" (change)="scope.set('emergencias')">
          <span><b>Solo emergencias</b><br><span class="mini">Las fases definidas: emergencias editadas, las que has creado y tu plan. Sin datos personales.</span></span></label>
        <label class="chk"><input type="radio" name="scope" [checked]="scope() === 'todo'" (change)="scope.set('todo')">
          <span><b>Emergencias y datos de Hoy</b><br><span class="mini">Además: hogar, vivienda, puntos de encuentro, tarjeta, avance de la preparación y kits.</span></span></label>
      </fieldset>
      <div class="grid">
        <button class="btn ghost" (click)="exportData()">Exportar copia</button>
        <button class="btn ghost" (click)="file.click()">Importar copia</button>
      </div>
      <input #file type="file" accept="application/json,.json" hidden (change)="importData($event)">
    </div>

    <div class="card">
      <b><app-ic name="lock" /> Privacidad</b>
      <p class="mini">Tu nombre, los puntos de encuentro, la tarjeta de emergencia y los datos del hogar se guardan solo en este dispositivo, para preparar tu plan y firmar los avisos. No se envían a ningún servidor ni a terceros. Se conservan hasta que los elimines.</p>
    </div>

    <div class="card">
      <b><app-ic name="drive" /> Almacenamiento</b>
      <p class="mini" role="status">{{ persistText() }}</p>
    </div>

    <div class="card">
      <b><app-ic name="info" /> Versión</b>
      <p class="mini">Versión {{ version }}</p>
    </div>

    <div class="card">
      <b><app-ic name="trash" /> Eliminar mis datos</b>
      <p class="mini">Elimina todo lo guardado en este dispositivo. No se puede deshacer.</p>
      <button class="btn ghost danger" (click)="reset()">Eliminar todos mis datos</button>
    </div>
  `,
})
export class SettingsScreen {
  protected readonly store = inject(Store);
  protected readonly version = VERSION;
  protected readonly themes: { id: ThemePref; label: string }[] = [
    { id: 'auto', label: 'Auto' },
    { id: 'light', label: 'Claro' },
    { id: 'dark', label: 'Oscuro' },
  ];
  private readonly ui = inject(Ui);
  private readonly dialogs = inject(Dialogs);
  protected readonly persistText = computed(() => {
    switch (this.ui.persisted()) {
      case 'concedido': return 'Datos protegidos: el navegador no los eliminará por falta de espacio.';
      case 'no-concedido': return 'Datos no protegidos: el navegador podría eliminarlos si falta espacio. Instala la app en la pantalla de inicio y haz copias.';
      case 'no-disponible': return 'Este navegador no permite proteger los datos. Haz copias con frecuencia.';
      default: return 'Comprobando…';
    }
  });
  protected readonly scope = signal<ImportScope>('emergencias');
  protected readonly overdue = computed(() => backupOverdueDays(this.store.state()));
  protected readonly msg2 = backupMessage;

  protected exportData(): void {
    const blob = new Blob([this.store.exportJson(this.scope())], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = backupFileName(this.scope());
    a.click();
    URL.revokeObjectURL(url);
    if (this.scope() === 'todo') this.store.markExported();
    this.dialogs.toast(this.scope() === 'todo' ? 'Copia completa exportada. Contiene datos personales.' : 'Emergencias exportadas.');
  }

  protected async importData(ev: Event): Promise<void> {
    const input = ev.target as HTMLInputElement;
    const f = input.files?.[0];
    if (!f) return;
    const err = f.size < 1_000_000 ? this.store.importJson(await f.text(), this.scope()) : 'El archivo es demasiado grande.';
    if (err) this.dialogs.toast(err, 'error');
    else this.dialogs.toast(this.scope() === 'todo' ? 'Copia importada: emergencias y datos de Hoy.' : 'Emergencias importadas. Tus datos de Hoy no se han tocado.');
    input.value = '';
  }

  protected async reset(): Promise<void> {
    if (await this.dialogs.confirm('Eliminar datos', 'Se eliminarán todos los datos guardados en este dispositivo. No se puede deshacer.', 'Eliminar todos mis datos')) {
      this.store.resetAll();
      this.dialogs.toast('Datos eliminados.');
    }
  }
}
