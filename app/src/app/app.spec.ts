import { TestBed } from '@angular/core/testing';
import { App } from './app';
import { Dialogs } from './core/dialogs';
import { kitItems, kitKey } from './core/kit';
import { BASE_SECTIONS, planEmergencies } from './core/prep';
import { Store } from './core/store';
import { THREATS } from './core/threats';
import { Ui } from './core/ui';
import { formatRemaining, recharges } from './screens/tools';

describe('App', () => {
  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({ imports: [App] }).compileComponents();
  });

  const el = async () => {
    const f = TestBed.createComponent(App);
    await f.whenStable();
    return { f, root: f.nativeElement as HTMLElement };
  };

  const settle = async (f: { whenStable(): Promise<unknown> }) => {
    await f.whenStable();
    TestBed.tick();
    await f.whenStable();
  };

  const h1 = (root: HTMLElement) => root.querySelector('.content h1')?.textContent ?? '';
  const text = (root: HTMLElement) => (root.textContent ?? '').replace(/\s+/g, ' ');
  const click = (root: HTMLElement, sel: string, contains = ''): void => {
    const b = [...root.querySelectorAll<HTMLElement>(sel)].find((x) => (x.textContent ?? '').includes(contains));
    if (!b) throw new Error(`no hay ${sel} con «${contains}»`);
    b.click();
  };

  it('abre en Preparación con tres secciones y sin botón de llamada', async () => {
    const { root } = await el();
    expect(root.querySelector('.topbar b')?.textContent).toContain('Preparación');
    expect(h1(root)).toContain('Tu hogar está al');
    expect(root.querySelectorAll('nav button')).toHaveLength(3);
    expect([...root.querySelectorAll('nav button')].map((b) => b.textContent?.trim())).toEqual(['Hoy', 'Planificar', 'Guías']);
    expect(root.querySelector('a[href^="tel:"]')).toBeNull();
  });

  it('navega entre Hoy, Planificar, Guías y Ajustes', async () => {
    const { f, root } = await el();
    const ui = TestBed.inject(Ui);
    for (const [tab, title] of [['plan', 'Planificar'], ['guias', 'Guías'], ['aj', 'Ajustes'], ['hoy', 'Tu hogar está al']] as const) {
      ui.go(tab);
      await settle(f);
      expect(h1(root), tab).toContain(title);
    }
  });

  it('Guías abre biblioteca, herramientas, mapa y plantas y vuelve atrás', async () => {
    const { f, root } = await el();
    const ui = TestBed.inject(Ui);
    ui.go('guias');
    await settle(f);
    expect(root.querySelectorAll('.rows .r').length).toBe(4);
    for (const [view, title] of [['lib', 'Guías offline'], ['tools', 'Útiles'], ['map', 'Mapa cercano'], ['nature', 'Plantas y setas']] as const) {
      ui.openGuide(view);
      // Mapa y plantas se cargan bajo demanda (@defer): se espera a que aparezcan.
      const head = () => h1(root) || root.querySelector('app-kits h2')?.textContent || '';
      for (let i = 0; i < 40 && !head().includes(title); i++) {
        await f.whenStable();
        await new Promise((r) => setTimeout(r, 25));
      }
      expect(head(), view).toContain(title);
    }
    click(root, '.crumb button', 'Atrás');
    await settle(f);
    expect(ui.guide()).toBe('menu');
  });

  it('el ahorro de batería está en Ajustes y marca el body', async () => {
    const { f, root } = await el();
    expect(root.querySelector('.topbar')?.textContent).not.toContain('Ahorro');
    TestBed.inject(Ui).go('aj');
    await settle(f);
    click(root, 'app-settings button', 'Desactivado');
    await settle(f);
    expect(TestBed.inject(Store).state().saver).toBe(true);
    expect(document.body.classList.contains('saver')).toBe(true);
    click(root, 'app-settings button', 'Activado');
    await settle(f);
    expect(document.body.classList.contains('saver')).toBe(false);
  });

  it('Ajustes ofrece exportar e importar solo emergencias o también los datos de Hoy', async () => {
    const { f, root } = await el();
    TestBed.inject(Ui).go('aj');
    await settle(f);
    const radios = root.querySelectorAll<HTMLInputElement>('input[type=radio]');
    expect(radios).toHaveLength(2);
    expect(radios[0].checked).toBe(true);
    expect(text(root)).toContain('Solo emergencias');
    expect(text(root)).toContain('Emergencias y datos de Hoy');
    radios[1].click();
    await settle(f);
    expect(root.querySelectorAll<HTMLInputElement>('input[type=radio]')[1].checked).toBe(true);
  });

  it('el selector de modo tiene los tres modos y no tiene «Cancelar»', async () => {
    const { f, root } = await el();
    click(root, '.topbar button', 'Modo');
    await settle(f);
    const labels = [...root.querySelectorAll('.sheet .big')].map((b) => b.textContent?.replace(/\s+/g, ' ').trim());
    expect(labels).toHaveLength(3);
    expect(labels[0]).toContain('Preparación');
    expect(labels[1]).toContain('Alerta');
    expect(labels[2]).toContain('Emergencia');
    expect(root.querySelector('.sheet')?.textContent).not.toContain('Cancelar');
    click(root, '.sheet .big', 'Alerta');
    await settle(f);
    expect(root.querySelector('.sheet')).toBeNull();
    expect(root.querySelector('.topbar b')?.textContent).toContain('Alerta');
    expect(document.body.classList.contains('m-alerta')).toBe(true);
  });

  it('Alerta pregunta primero qué tipo de alerta es y Alerta y Emergencia ofrecen las mismas emergencias', async () => {
    const { f, root } = await el();
    const store = TestBed.inject(Store);
    const names = () => [...root.querySelectorAll('app-flow .rows .r')].map((b) => b.querySelector('.tx')?.childNodes[0]?.textContent?.trim());
    store.setMode('alerta');
    await settle(f);
    expect(h1(root)).toContain('¿Qué está pasando?');
    const alert = names();
    store.setMode('emergencia');
    await settle(f);
    expect(h1(root)).toContain('¿Qué ha pasado?');
    expect(names()).toEqual(alert);
    expect(alert).toHaveLength(THREATS.length);
    for (const t of THREATS) expect(alert, t.name).toContain(t.name);
  });

  it('en Alerta se siguen las fases de la emergencia elegida y se puede pasar a Emergencia', async () => {
    const { f, root } = await el();
    const store = TestBed.inject(Store);
    store.setMode('alerta');
    await settle(f);
    click(root, 'app-flow .rows .r', 'Inundación');
    await settle(f);
    expect(store.state().active).toBe('inundacion');
    expect(h1(root)).toContain('Inundación');
    expect(root.querySelector('app-flow .steps button.on')?.textContent).toContain('Antes');
    expect(text(root)).toContain('Cuándo empieza');
    const box = root.querySelector<HTMLInputElement>('app-flow .card input[type=checkbox]')!;
    box.click();
    await settle(f);
    expect(store.state().checks['inundacion:alerta:antes:0']).toBe(true);
    click(root, 'app-flow button', 'Ya ha ocurrido');
    await settle(f);
    expect(store.state()).toMatchObject({ mode: 'emergencia', active: 'inundacion' });
    expect([...root.querySelectorAll('app-flow .steps button')].map((b) => b.textContent?.trim())).toEqual(['Durante', 'Después']);
    expect(text(root)).toContain('¿Hay que salir?');
    click(root, 'app-flow button', 'Ha terminado');
    await settle(f);
    expect(store.state()).toMatchObject({ mode: 'prep', active: null });
  });

  it('una emergencia sin fases de alerta lo indica y permite pasar a Emergencia', async () => {
    const { f, root } = await el();
    const store = TestBed.inject(Store);
    store.setMode('alerta', 'apagon');
    await settle(f);
    expect(text(root)).toContain('no tiene fases de alerta definidas');
    click(root, 'app-flow button', 'Ya ha ocurrido');
    await settle(f);
    expect(root.querySelector('app-flow .steps button.on')?.textContent).toContain('Ahora');
  });

  it('Hoy no permite editar fases: solo seguir los pasos', async () => {
    const { f, root } = await el();
    TestBed.inject(Store).setMode('emergencia', 'apagon');
    await settle(f);
    expect(root.querySelectorAll('app-flow textarea, app-flow input[type=text]')).toHaveLength(0);
  });

  it('Preparación guía por fases: primero la base del hogar', async () => {
    const { f, root } = await el();
    const store = TestBed.inject(Store);
    expect(text(root)).toContain('Siguiente paso');
    expect(text(root)).toContain('Fase 1: completa «Mi hogar»');
    expect(root.querySelector('.phases button.on')?.textContent).toContain('Fase 1');
    click(root, 'app-prep .rows .r', 'Mi hogar');
    await settle(f);
    expect(h1(root)).toContain('Mi hogar');
    click(root, 'app-prep button', 'Marcar como completado');
    await settle(f);
    expect(store.state().prep.hogar).toBe(true);
    expect(h1(root)).toContain('Tu hogar está al');
    expect(text(root)).toContain('Fase 1: completa «Vivienda»');
  });

  it('se puede cambiar de fase a mano con atrás y adelante', async () => {
    const { f, root } = await el();
    const ui = TestBed.inject(Ui);
    click(root, 'app-prep button', 'Fase siguiente');
    await settle(f);
    expect(ui.prepPhase()).toBe(2);
    expect(root.querySelector('app-kits')).not.toBeNull();
    click(root, 'app-prep button', 'Fase siguiente');
    await settle(f);
    expect(ui.prepPhase()).toBe(3);
    expect((root.querySelector('button:disabled') as HTMLElement | null)?.textContent).toContain('Fase siguiente');
    click(root, 'app-prep button', 'Fase anterior');
    await settle(f);
    expect(ui.prepPhase()).toBe(2);
  });

  it('la fase 3 se revisa por emergencia y al completarlo todo sale «Toda la información está completada»', async () => {
    const { f, root } = await el();
    const store = TestBed.inject(Store);
    for (const b of BASE_SECTIONS) store.setPrepFlag(b.key, true);
    for (const i of kitItems(store.state(), 'home72')) store.toggleKit(kitKey('home72', i.id), true);
    await settle(f);
    expect(text(root)).toContain('Fase 3: revisa');
    expect(text(root)).not.toContain('Toda la información está completada');
    for (const e of planEmergencies(store.state())) store.setReviewed(e.id, true);
    await settle(f);
    // el incendio en casa exige salir de casa: sin kit no se completa
    expect(text(root)).not.toContain('Toda la información está completada');
    expect(text(root)).toContain('Fase 3: elige un kit para «Incendio en casa o edificio»');
    store.setLeave('incendio_vivienda', { kit: 'bag' });
    await settle(f);
    expect(text(root)).toContain('Toda la información está completada');
    expect(text(root)).not.toContain('Siguiente paso');
    store.setPrepFlag('hogar', false);
    await settle(f);
    expect(text(root)).not.toContain('Toda la información está completada');
    expect(text(root)).toContain('Fase 1: completa «Mi hogar»');
  });

  it('Planificar lista las emergencias del plan y permite crear una nueva con icono y título', async () => {
    const { f, root } = await el();
    const store = TestBed.inject(Store);
    TestBed.inject(Ui).go('plan');
    await settle(f);
    expect(h1(root)).toContain('Planificar');
    expect(root.querySelectorAll('app-planner .rows')[0].querySelectorAll('.r')).toHaveLength(8);
    click(root, 'app-planner button', 'Nueva emergencia');
    await settle(f);
    root.querySelector<HTMLInputElement>('#n-icon')!.value = '🪲';
    root.querySelector<HTMLInputElement>('#n-name')!.value = 'Plaga de insectos';
    click(root, 'app-planner button', 'Crear');
    await settle(f);
    expect(store.state().emergencies[0]).toMatchObject({ icon: '🪲', name: 'Plaga de insectos' });
    expect(h1(root)).toContain('Plaga de insectos');
    expect(text(root)).toContain('Fases de Alerta (1)');
    expect(text(root)).toContain('Fases de Emergencia (1)');
  });

  it('el editor de fases cambia datos, añade, ordena y quita fases', async () => {
    const { f, root } = await el();
    const store = TestBed.inject(Store);
    const ui = TestBed.inject(Ui);
    ui.go('plan');
    ui.planning.set('apagon');
    await settle(f);
    const before = store.state().edits['apagon'];
    expect(before).toBeUndefined();
    const name = root.querySelector<HTMLInputElement>('app-planner input[id^="n"]')!;
    name.value = 'Primer momento';
    name.dispatchEvent(new Event('change'));
    await settle(f);
    const edited = store.state().edits['apagon'].emergencia!;
    expect(edited[0].name).toBe('Primer momento');
    const n = edited.length;
    click(root, 'app-planner button', 'Añadir fase');
    await settle(f);
    expect(store.state().edits['apagon'].emergencia).toHaveLength(n + 1);
    click(root, 'app-planner button[aria-label="Subir fase"]:not(:disabled)');
    await settle(f);
    expect(store.state().edits['apagon'].emergencia![0].name).not.toBe('Primer momento');
    click(root, 'app-planner button', 'Quitar fase');
    await settle(f);
    expect(store.state().edits['apagon'].emergencia).toHaveLength(n);
    expect(text(root)).toContain('Restaurar valores por defecto');
  });

  it('las emergencias que no están en el plan se pueden añadir', async () => {
    const { f, root } = await el();
    const store = TestBed.inject(Store);
    TestBed.inject(Ui).go('plan');
    await settle(f);
    click(root, 'app-planner .acts button', 'Añadir al plan');
    await settle(f);
    expect(store.state().inPlan.length).toBe(9);
  });
});

describe('apartados de Preparación y copias', () => {
  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({ imports: [App] }).compileComponents();
  });

  const setup = async () => {
    const f = TestBed.createComponent(App);
    await f.whenStable();
    const root = f.nativeElement as HTMLElement;
    const settle = async () => { await f.whenStable(); TestBed.tick(); await f.whenStable(); };
    const click = (sel: string, contains = ''): void => {
      const b = [...root.querySelectorAll<HTMLElement>(sel)].find((x) => (x.textContent ?? '').includes(contains));
      if (!b) throw new Error(`no hay ${sel} con «${contains}»`);
      b.click();
    };
    return { f, root, settle, click, store: TestBed.inject(Store), ui: TestBed.inject(Ui) };
  };

  it('Mi hogar y Vivienda recalculan los datos y Contactos y Tarjeta guardan texto', async () => {
    const { root, settle, click, store, ui } = await setup();
    ui.openPrep(1, 'hogar');
    await settle();
    click('app-prep .stepper button[aria-label="Más Niños (3-11)"]');
    await settle();
    expect(store.state().hh.ninos).toBe(1);
    ui.openPrep(1, 'vivienda');
    await settle();
    expect(root.textContent).not.toMatch(/Piso 1º|Piso 4º|Chalet/);
    expect([...root.querySelectorAll('app-prep .steps button')].map((b) => b.textContent?.trim())).toEqual(['Piso', 'Casa o chalet']);
    click('app-prep button[aria-label="Una planta más"]');
    click('app-prep button[aria-label="Una planta más"]');
    click('app-prep button[aria-label="Una planta más"]');
    await settle();
    expect(store.state()).toMatchObject({ home: 'piso', floor: 4 });
    expect(root.textContent).toContain('Planta 4');
    root.querySelector<HTMLInputElement>('app-prep input[type=checkbox]')!.click();
    await settle();
    expect(store.state().car).toBe(false);
    click('app-prep .steps button', 'Casa o chalet');
    await settle();
    expect(store.state().home).toBe('casa');
    expect(root.textContent).not.toContain('Una planta más');
    ui.openPrep(1, 'tarjeta');
    await settle();
    // tarjeta por apartados
    const heads = [...root.querySelectorAll('app-prep h2')].map((h) => h.textContent?.trim());
    expect(heads).toEqual(['Datos personales', 'Salud', 'Sanidad y seguro', 'Contactos de emergencia', 'Otros']);
    const alergias = root.querySelector<HTMLTextAreaElement>('#c-alergias')!;
    alergias.value = 'Penicilina';
    alergias.dispatchEvent(new Event('input'));
    expect(store.state().card.alergias).toBe('Penicilina');
    const nombre = root.querySelector<HTMLInputElement>('#c-nombre')!;
    nombre.value = 'Persona de prueba';
    nombre.dispatchEvent(new Event('input'));
    expect(store.state().card.nombre).toBe('Persona de prueba');
    const print = vi.spyOn(window, 'print').mockImplementation(() => undefined);
    click('app-prep button', 'Imprimir');
    expect(print).toHaveBeenCalled();
  });

  it('el detalle de una emergencia en la fase 3 enseña fases y material y enlaza con Planificar', async () => {
    const { root, settle, click, store, ui } = await setup();
    store.setMaterial('apagon', ['Radio de pilas']);
    ui.openPrep(3, 'apagon');
    await settle();
    expect(root.querySelector('.content h1')?.textContent).toContain('Apagón');
    expect(root.textContent).toContain('Emergencia · Ahora');
    root.querySelector<HTMLInputElement>('app-prep .card input[type=checkbox]')!.click();
    await settle();
    expect(store.state().checks['apagon:material:0']).toBe(true);
    click('app-prep button', 'Marcar como completado');
    await settle();
    expect(store.state().prep.revisadas['apagon']).toBe(true);
    ui.openPrep(3, 'apagon');
    await settle();
    click('app-prep button', 'Planificar');
    await settle();
    expect(ui.tab()).toBe('plan');
    expect(ui.planning()).toBe('apagon');
  });

  it('exporta, importa (con el alcance elegido) y elimina datos desde Ajustes', async () => {
    const { f, root, settle, click, store, ui } = await setup();
    store.setHome('casa');
    store.addEmergency('🪲', 'Plaga');
    ui.go('aj');
    await settle();
    const urls: Blob[] = [];
    vi.stubGlobal('URL', Object.assign(URL, { createObjectURL: (b: Blob) => (urls.push(b), 'blob:x'), revokeObjectURL: () => undefined }));
    const anchor = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);
    click('app-settings button', 'Exportar copia');
    await settle();
    expect(anchor).toHaveBeenCalled();
    expect(JSON.parse(await urls[0].text()).kind).toBe('emergencies');
    expect(root.textContent).toContain('Emergencias exportadas');

    const importFile = async (json: string): Promise<void> => {
      const input = root.querySelector<HTMLInputElement>('app-settings input[type=file]')!;
      Object.defineProperty(input, 'files', { value: [new File([json], 'c.json')], configurable: true });
      input.dispatchEvent(new Event('change'));
      for (let i = 0; i < 20; i++) { await new Promise((r) => setTimeout(r, 10)); await settle(); }
    };
    const only = store.exportJson('emergencias');
    store.resetAll();
    store.setHome('casa');
    await importFile(only);
    expect(store.state().emergencies).toHaveLength(1);
    expect(store.state().home).toBe('casa');
    expect(root.textContent).toContain('Tus datos de Hoy no se han tocado');

    root.querySelectorAll<HTMLInputElement>('input[type=radio]')[1].click();
    await settle();
    await importFile(only);
    expect(root.textContent).toContain('solo contiene emergencias');
    const full = store.exportJson('todo');
    store.resetAll();
    await importFile(full);
    expect(store.state().home).toBe('casa');
    expect(root.textContent).toContain('Copia importada');
    await importFile('no es json');
    expect(root.textContent).toContain('no es una copia válida');

    click('app-settings button', 'Eliminar todos');
    await settle();
    TestBed.inject(Dialogs).answer(true);
    await settle();
    expect(store.state().home).toBe('piso');
    expect(f.nativeElement.textContent).toContain('Datos eliminados');
  });
});

describe('cambios de uso: emergencia, planificar, kits y guías', () => {
  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({ imports: [App] }).compileComponents();
  });

  const setup = async () => {
    const f = TestBed.createComponent(App);
    await f.whenStable();
    const root = f.nativeElement as HTMLElement;
    const settle = async () => { await f.whenStable(); TestBed.tick(); await f.whenStable(); };
    const click = (sel: string, contains = ''): void => {
      const b = [...root.querySelectorAll<HTMLElement>(sel)].find((x) => (x.textContent ?? '').includes(contains));
      if (!b) throw new Error(`no hay ${sel} con «${contains}»`);
      b.click();
    };
    const text = () => (root.textContent ?? '').replace(/\s+/g, ' ');
    return { f, root, settle, click, text, store: TestBed.inject(Store), ui: TestBed.inject(Ui) };
  };

  it('en una emergencia no hay fuentes, avisos de contenido ni referencias', async () => {
    const { root, settle, store, text } = await setup();
    store.setMode('emergencia', 'incendio_vivienda');
    await settle();
    expect(root.querySelector('app-sources')).toBeNull();
    expect(root.querySelector('a[href^="http"]:not([href*="wa.me"]):not([href*="t.me"])')).toBeNull();
    for (const w of ['Contenido orientativo', 'Consultada', 'Sin respaldo oficial', 'Sin fuente oficial', 'releer', 'resumen']) {
      expect(text(), w).not.toContain(w);
    }
  });

  it('el botón de terminar es grande y destacado en Alerta y en Emergencia', async () => {
    const { root, settle, store, click } = await setup();
    for (const [mode, id, label] of [['alerta', null, 'Falsa alarma'], ['alerta', 'inundacion', 'Falsa alarma'], ['emergencia', 'apagon', 'Ha terminado'], ['emergencia', null, 'Ha terminado']] as const) {
      store.setMode(mode, id);
      await settle();
      const b = [...root.querySelectorAll<HTMLElement>('app-flow button.big.grn')].find((x) => x.textContent?.includes(label));
      expect(b, `${mode} ${id}`).toBeTruthy();
    }
    click('app-flow button.big.grn', 'Ha terminado');
    await settle();
    expect(store.state().mode).toBe('prep');
  });

  it('salir de casa muestra el kit elegido y lo que lleva, o avisa si falta', async () => {
    const { root, settle, store, text } = await setup();
    store.setMode('emergencia', 'incendio_vivienda');
    await settle();
    expect(text()).toContain('No has elegido un kit para esta emergencia');
    store.setLeave('incendio_vivienda', { kit: 'bag' });
    await settle();
    expect(text()).toContain('Kit para llevar: 🎒 Mochila ligera');
    expect(root.querySelector('app-flow details')?.textContent).toContain('Agua');
    store.setMode('emergencia', 'apagon');
    await settle();
    expect(text()).not.toContain('Kit para llevar');
  });

  it('el detalle de Preparación bloquea completar una emergencia que exige salir sin kit', async () => {
    const { root, settle, ui, store, click } = await setup();
    ui.openPrep(3, 'incendio_vivienda');
    await settle();
    const btn = () => [...root.querySelectorAll<HTMLButtonElement>('app-prep button.btn')].find((b) => /completado|completarla/.test(b.textContent ?? ''))!;
    expect(btn().disabled).toBe(true);
    expect(btn().textContent).toContain('Elige un kit');
    click('app-prep button', 'Elegir kit en Planificar');
    await settle();
    expect(ui.tab()).toBe('plan');
    expect(ui.planning()).toBe('incendio_vivienda');
    store.setLeave('incendio_vivienda', { kit: 'home72' });
    ui.openPrep(3, 'incendio_vivienda');
    await settle();
    expect(btn().disabled).toBe(false);
    btn().click();
    await settle();
    expect(store.state().prep.revisadas['incendio_vivienda']).toBe(true);
  });

  it('en Planificar se elige si hay que salir y el kit a llevar', async () => {
    const { root, settle, ui, store, text } = await setup();
    ui.go('plan');
    ui.planning.set('apagon');
    await settle();
    expect(text()).toContain('Salir de casa');
    const check = root.querySelector<HTMLInputElement>('app-planner .card input[type=checkbox]')!;
    check.click();
    await settle();
    expect(store.state().edits['apagon'].leaveNeeded).toBe(true);
    expect(text()).toContain('no se puede dar por completada');
    const sel = root.querySelector<HTMLSelectElement>('#e-kit')!;
    expect(sel.options.length).toBe(4);
    sel.value = 'bag';
    sel.dispatchEvent(new Event('change'));
    await settle();
    expect(store.state().edits['apagon'].kit).toBe('bag');
    expect(text()).not.toContain('no se puede dar por completada');
    const ta = root.querySelector<HTMLTextAreaElement>('#e-leave')!;
    ta.value = 'Ve a casa de un familiar';
    ta.dispatchEvent(new Event('change'));
    await settle();
    expect(store.state().edits['apagon'].leaveText).toBe('Ve a casa de un familiar');
  });

  it('Planificar permite editar el título, quitar del plan, eliminar y restaurar cualquier emergencia', async () => {
    const { root, settle, ui, store, click, text } = await setup();
    ui.go('plan');
    await settle();
    // quitar del plan y volver a añadir
    click('app-planner .item .acts button', 'Quitar del plan');
    await settle();
    expect(store.state().inPlan).toHaveLength(7);
    click('app-planner .item .acts button', 'Añadir al plan');
    await settle();
    expect(store.state().inPlan).toHaveLength(8);
    // eliminar una integrada de «Mi plan» y una de «Otras»
    click('app-planner .item .acts button', 'Eliminar');
    await settle();
    TestBed.inject(Dialogs).answer(true);
    await settle();
    expect(store.state().removed).toHaveLength(1);
    const others = root.querySelectorAll('app-planner .rows')[1];
    others.querySelector<HTMLElement>('.acts .danger')!.click();
    await settle();
    TestBed.inject(Dialogs).answer(true);
    await settle();
    expect(store.state().removed).toHaveLength(2);
    expect(text()).toContain('Eliminadas');
    click('app-planner button', 'Restaurar');
    await settle();
    expect(store.state().removed).toHaveLength(1);
    // editar el título de una integrada
    ui.planning.set('agua');
    await settle();
    const name = root.querySelector<HTMLInputElement>('#e-name')!;
    name.value = 'Sin agua en casa';
    name.dispatchEvent(new Event('change'));
    await settle();
    expect(store.state().edits['agua'].name).toBe('Sin agua en casa');
    expect(root.querySelector('.content h1')?.textContent).toContain('Sin agua en casa');
    click('app-planner button', 'Eliminar esta emergencia');
    await settle();
    TestBed.inject(Dialogs).answer(true);
    await settle();
    expect(store.state().removed).toContain('agua');
    expect(ui.planning()).toBeNull();
  });

  it('Planificar tiene dos pestañas y en Kits se crean, abren y eliminan kits', async () => {
    const { root, settle, ui, store, click, text } = await setup();
    ui.go('plan');
    await settle();
    expect([...root.querySelectorAll('app-planner [role=tab]')].map((b) => b.textContent?.trim())).toEqual(['🚨 Emergencias', '🎒 Kits', '📨 Avisos']);
    click('app-planner [role=tab]', 'Kits');
    await settle();
    expect(root.querySelectorAll('app-planner .rows .item')).toHaveLength(3);
    click('app-planner button', 'Nuevo kit');
    await settle();
    root.querySelector<HTMLInputElement>('#nk-icon')!.value = '🧰';
    root.querySelector<HTMLInputElement>('#nk-name')!.value = 'Kit del coche';
    root.querySelector<HTMLSelectElement>('#nk-base')!.value = 'bag';
    click('app-planner button', 'Crear');
    await settle();
    expect(store.state().kits[0]).toMatchObject({ name: 'Kit del coche', icon: '🧰', base: 'bag' });
    expect(ui.planKit()).toBe(store.state().kits[0].id);
    expect(root.querySelector('app-kits')).not.toBeNull();
    const kn = root.querySelector<HTMLInputElement>('#k-name')!;
    kn.value = 'Kit coche';
    kn.dispatchEvent(new Event('change'));
    await settle();
    expect(store.state().kits[0].name).toBe('Kit coche');
    click('app-planner button', 'Atrás');
    await settle();
    expect(root.querySelectorAll('app-planner .rows .item')).toHaveLength(4);
    store.setLeave('apagon', { kit: store.state().kits[0].id });
    await settle();
    expect(text()).toContain('usado en 1 emergencia');
    click('app-planner .acts button', 'Eliminar');
    await settle();
    TestBed.inject(Dialogs).answer(true);
    await settle();
    expect(store.state().kits).toHaveLength(0);
    expect(root.querySelectorAll('app-planner .rows .item')).toHaveLength(3);
  });

  it('Guías: teléfonos con bomberos y ambulancias, pendientes de revisar y kits; Herramientas sin teléfonos', async () => {
    const { root, settle, ui, text } = await setup();
    ui.go('guias');
    await settle();
    const rows = [...root.querySelectorAll('app-guides .rows .r')].map((r) => (r.textContent ?? '').replace(/\s+/g, ' '));
    for (const t of ['Guías prácticas', 'Mapa cercano', 'Plantas y setas']) expect(rows.find((r) => r.includes(t)), t).toContain('Pendiente de revisar');
    expect(rows.find((r) => r.includes('Herramientas'))).not.toContain('Pendiente');
    expect(rows.some((r) => r.includes('Kits de emergencia'))).toBe(false);
    expect(text()).not.toContain('Bomberos');
    expect(text()).not.toContain('Ambulancias');
    expect(text()).toContain('Protección Ciudadana');
    expect(root.querySelector('a[href^="tel:"]')).toBeNull();
    ui.openGuide('tools');
    await settle();
    expect(text()).not.toContain('Teléfonos útiles');
    expect(text()).not.toContain('Policía Nacional');
  });
});

describe('herramientas', () => {
  it('formatea el tiempo restante', () => {
    expect(formatRemaining(4 * 3600000)).toBe('4:00:00');
    expect(formatRemaining(61000)).toBe('0:01:01');
    expect(formatRemaining(-5)).toBe('0:00:00');
  });

  it('estima recargas de móvil', () => {
    expect(recharges(10000, 4000)).toBe(1.8);
    expect(recharges(0, 4000)).toBe(0);
    expect(recharges(10000, 0)).toBe(0);
  });
});
