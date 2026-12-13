import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { t } from '../core/i18n';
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
    <h1>{{ t('app.cabecera.ajustes') }}</h1>

    <div class="card">
      <div class="row sb">
        <div><b><app-ic name="battery" /> {{ t('settings.etiqueta.ahorroDeBateria') }}</b><div class="mini">{{ t('settings.ayuda.negroPuroSinAnimaciones') }}</div></div>
        <button class="btn small" [class.ghost]="!store.state().saver" [attr.aria-pressed]="store.state().saver"
          (click)="store.setSaver(!store.state().saver)">{{ store.state().saver ? t('settings.texto.activado') : t('settings.texto.desactivado') }}</button>
      </div>
    </div>

    <div class="card">
      <b><app-ic name="contrast" /> {{ t('settings.etiqueta.tema') }}</b>
      <div class="mini">{{ t('settings.ayuda.autoSigueElTema') }}</div>
      <div class="chips" role="group" [attr.aria-label]="t('settings.etiqueta.tema')">
        @for (th of themes; track th.id) {
          <button [class.on]="store.state().theme === th.id" [attr.aria-pressed]="store.state().theme === th.id"
            (click)="store.setTheme(th.id)">{{ th.label }}</button>
        }
      </div>
    </div>

    @if (overdue(); as d) {
      <div class="card" role="alert"><b>{{ t('settings.etiqueta.hazUnaCopia') }}</b><p class="mini">{{ t('settings.ayuda.eligeEmergenciasYDatos', { p0: msg2(d) }) }}</p></div>
    }

    <div class="card">
      <b><app-ic name="save" /> {{ t('settings.etiqueta.copiaDeDatos') }}</b>
      <p class="mini">{{ t('settings.ayuda.hazUnaCopiaDe') }}</p>
      <fieldset class="opts">
        <legend class="mini">{{ t('settings.ayuda.queQuieresExportarO') }}</legend>
        <label class="chk"><input type="radio" name="scope" [checked]="scope() === 'emergencias'" (change)="scope.set('emergencias')">
          <span><b>{{ t('settings.etiqueta.soloEmergencias') }}</b><br><span class="mini">{{ t('settings.ayuda.lasFasesDefinidasEmergencias') }}</span></span></label>
        <label class="chk"><input type="radio" name="scope" [checked]="scope() === 'todo'" (change)="scope.set('todo')">
          <span><b>{{ t('settings.etiqueta.emergenciasYDatosDe') }}</b><br><span class="mini">{{ t('settings.ayuda.ademasHogarViviendaPuntos') }}</span></span></label>
      </fieldset>
      <div class="grid">
        <button class="btn ghost" (click)="exportData()">{{ t('settings.boton.exportarCopia') }}</button>
        <button class="btn ghost" (click)="file.click()">{{ t('settings.boton.importarCopia') }}</button>
      </div>
      <input #file type="file" accept="application/json,.json" hidden (change)="importData($event)">
    </div>

    <div class="card">
      <b><app-ic name="lock" /> {{ t('settings.etiqueta.privacidad') }}</b>
      <p class="mini">{{ t('settings.ayuda.tuNombreLosPuntos') }}</p>
    </div>

    <div class="card">
      <b><app-ic name="drive" /> {{ t('settings.etiqueta.almacenamiento') }}</b>
      <p class="mini" role="status">{{ persistText() }}</p>
    </div>

    <div class="card">
      <b><app-ic name="info" /> {{ t('settings.etiqueta.version') }}</b>
      <p class="mini">{{ t('settings.ayuda.version', { p0: version }) }}</p>
    </div>

    <div class="card">
      <b><app-ic name="trash" /> {{ t('settings.etiqueta.eliminarMisDatos') }}</b>
      <p class="mini">{{ t('settings.ayuda.eliminaTodoLoGuardado') }}</p>
      <button class="btn ghost danger" (click)="reset()">{{ t('settings.boton.eliminarTodosMisDatos') }}</button>
    </div>
  `,
})
export class SettingsScreen {
  protected readonly t = t;
  protected readonly store = inject(Store);
  protected readonly version = VERSION;
  protected readonly themes: { id: ThemePref; label: string }[] = [
    { id: 'auto', label: t('settings.etiqueta.auto') },
    { id: 'light', label: t('settings.etiqueta.claro') },
    { id: 'dark', label: t('settings.etiqueta.oscuro') },
  ];
  private readonly ui = inject(Ui);
  private readonly dialogs = inject(Dialogs);
  protected readonly persistText = computed(() => {
    switch (this.ui.persisted()) {
      case 'concedido': return t('settings.texto.datosProtegidosElNavegador');
      case 'no-concedido': return t('settings.texto.datosNoProtegidosEl');
      case 'no-disponible': return t('settings.texto.esteNavegadorNoPermite');
      default: return t('settings.texto.comprobando');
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
    this.dialogs.toast(this.scope() === 'todo' ? t('settings.texto.copiaCompletaExportadaContiene') : t('settings.texto.emergenciasExportadas'));
  }

  protected async importData(ev: Event): Promise<void> {
    const input = ev.target as HTMLInputElement;
    const f = input.files?.[0];
    if (!f) return;
    const err = f.size < 1_000_000 ? this.store.importJson(await f.text(), this.scope()) : t('settings.texto.elArchivoEsDemasiado');
    if (err) this.dialogs.toast(err, 'error');
    else this.dialogs.toast(this.scope() === 'todo' ? t('settings.texto.copiaImportadaEmergenciasY') : t('settings.texto.emergenciasImportadasTusDatos'));
    input.value = '';
  }

  protected async reset(): Promise<void> {
    if (await this.dialogs.confirm(t('settings.texto.eliminarDatos'), t('settings.texto.seEliminaranTodosLos'), t('settings.boton.eliminarTodosMisDatos'))) {
      this.store.resetAll();
      this.dialogs.toast(t('settings.texto.datosEliminados'));
    }
  }
}
