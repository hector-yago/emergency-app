import { ChangeDetectionStrategy, Component, computed, effect, inject } from '@angular/core';
import tokens from '../../design-tokens.json';
import { Flashlight } from './core/flashlight';
import { Ic, IconName } from './core/ic';
import { t } from './core/i18n';
import { Mode, Tab } from './core/models';
import { Store } from './core/store';
import { Ui } from './core/ui';
import { FlowScreen } from './screens/flow';
import { GuidesScreen } from './screens/guides';
import { Overlays } from './screens/overlays';
import { PlannerScreen } from './screens/planner';
import { PrepScreen } from './screens/prep';
import { SettingsScreen } from './screens/settings';

export const MODES: { id: Mode; label: string; hint: string; cls: string }[] = [
  { id: 'prep', label: t('app.modo.prep.nombre'), hint: t('app.modo.prep.pista'), cls: 'grn' },
  { id: 'alerta', label: t('app.modo.alerta.nombre'), hint: t('app.modo.alerta.pista'), cls: 'amb' },
  { id: 'emergencia', label: t('app.modo.emergencia.nombre'), hint: t('app.modo.emergencia.pista'), cls: 'red' },
];

@Component({
  selector: 'app-root',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Ic, Overlays, PrepScreen, FlowScreen, PlannerScreen, GuidesScreen, SettingsScreen],
  templateUrl: './app.html',
})
export class App {
  protected readonly store = inject(Store);
  protected readonly ui = inject(Ui);
  protected readonly flashlight = inject(Flashlight);
  protected readonly modes = MODES;
  protected readonly t = t;

  protected readonly tabs: { id: Tab; icon: IconName; label: string }[] = [
    { id: 'hoy', icon: 'home', label: t('app.nav.hoy') },
    { id: 'plan', icon: 'wrench', label: t('app.nav.plan') },
    { id: 'guias', icon: 'book', label: t('app.nav.guias') },
  ];

  protected readonly mode = computed(() => MODES.find((m) => m.id === this.store.state().mode)!);

  /** Sugerencia de ahorro cuando la batería baja del 20 % sin cargar. */
  protected readonly suggestSaver = computed(() => {
    const b = this.ui.battery();
    return !!b && !b.charging && b.level <= 0.2 && !this.store.state().saver;
  });

  protected readonly status = computed(() => {
    const b = this.ui.battery();
    const bat = b ? t('app.estado.bateria', { pct: Math.round(b.level * 100) }) + (b.charging ? t('app.estado.cargando') : '') : '';
    return [this.mode().hint, bat, this.ui.online() ? '' : t('app.estado.sinConexion')].filter(Boolean).join(' · ');
  });

  constructor() {
    effect(() => {
      const s = this.store.state();
      const root = document.documentElement;
      if (s.theme === 'auto') root.removeAttribute('data-theme');
      else root.setAttribute('data-theme', s.theme);
      // theme-color: con tema forzado, las dos metas toman el color del tema elegido; en Auto manda `media`.
      const colors = { light: tokens.color.claro.sig, dark: tokens.color.oscuro.sig };
      document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]').forEach((m) => {
        const media = m.getAttribute('media') ?? '';
        const own = media.includes('dark') ? colors.dark : colors.light;
        m.content = s.theme === 'auto' ? own : colors[s.theme];
      });
      document.body.classList.toggle('saver', s.saver);
      document.body.classList.toggle('m-alerta', s.mode === 'alerta');
      document.body.classList.toggle('m-emergencia', s.mode === 'emergencia');
    });
  }

  protected closeFlash(): void {
    this.ui.flash.set('off');
    void this.flashlight.stop();
  }

  protected chooseMode(m: Mode): void {
    this.ui.phaseIdx.set(0);
    this.ui.section.set(null);
    this.ui.tab.set('hoy');
    this.store.setMode(m);
    this.ui.modeOpen.set(false);
  }
}
