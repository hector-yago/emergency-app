import { TestBed } from '@angular/core/testing';
import { App } from './app';
import { Store } from './core/store';
import { Ui } from './core/ui';

describe('familia, puntos de encuentro y temporizadores (pantallas)', () => {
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
    const type = (sel: string, value: string, ev = 'change'): void => {
      const i = root.querySelector<HTMLInputElement | HTMLTextAreaElement>(sel);
      if (!i) throw new Error(`no hay ${sel}`);
      i.value = value;
      i.dispatchEvent(new Event(ev));
    };
    return { f, root, settle, click, text, type, store: TestBed.inject(Store), ui: TestBed.inject(Ui) };
  };

  it('Puntos de encuentro: tu nombre y tus puntos, sin contactos ni grupos', async () => {
    const { root, settle, click, type, store, ui } = await setup();
    ui.openPrep(1, 'contactos');
    await settle();
    expect(root.querySelector('.content h1')?.textContent).toContain('Puntos de encuentro');
    for (const w of ['Familia a la que avisar', 'Grupo de Telegram', 'Avisar por', 'Teléfono']) expect(root.textContent, w).not.toContain(w);
    expect(root.querySelector('app-prep .chans')).toBeNull();
    type('#p-me', 'Persona de prueba');
    expect(store.state().me).toBe('Persona de prueba');
    type('input[aria-label="Nombre nuevo punto"]', 'Portal', 'input');
    type('input[aria-label="Indicaciones nuevo punto"]', 'Calle ficticia 1', 'input');
    click('app-prep button', 'Añadir');
    await settle();
    expect(store.state().points[0]).toMatchObject({ name: 'Portal', notes: 'Calle ficticia 1' });
    type('input[aria-label="Nombre del punto"]', 'Portal norte');
    type('input[aria-label="Dirección o indicaciones"]', 'Otra calle');
    expect(store.state().points[0]).toMatchObject({ name: 'Portal norte', notes: 'Otra calle' });
    await settle();
    click('app-prep button[aria-label="Quitar Portal norte"]');
    await settle();
    expect(store.state().points).toEqual([]);
  });

  it('cada emergencia propone sus puntos de encuentro en Planificar', async () => {
    const { root, settle, store, ui } = await setup();
    const a = store.addPoint('Portal', 'Delante del edificio')!;
    store.addPoint('Plaza', '');
    ui.go('plan');
    ui.planning.set('incendio_vivienda');
    await settle();
    expect(root.textContent).toContain('Puntos de encuentro');
    const boxes = [...root.querySelectorAll<HTMLInputElement>('app-planner input[type=checkbox]')].filter((b) => (b.closest('label')?.textContent ?? '').includes('Portal') || (b.closest('label')?.textContent ?? '').includes('Plaza'));
    expect(boxes).toHaveLength(2);
    boxes[0].click();
    await settle();
    expect(store.state().edits['incendio_vivienda'].points).toEqual([a]);
    boxes[0].click();
    await settle();
    expect(store.state().edits['incendio_vivienda'].points).toEqual([]);
  });

  it('Planificar es compacto: sin etiqueta «Por defecto» ni «Integrado» y con acciones a la derecha', async () => {
    const { root, settle, store, ui } = await setup();
    ui.go('plan');
    await settle();
    expect(root.textContent).not.toContain('Por defecto');
    const first = root.querySelector('app-planner .item')!;
    expect(first.children[0].classList.contains('r')).toBe(true);
    expect(first.children[1].classList.contains('acts')).toBe(true);
    expect(first.querySelectorAll('.acts .ib')).toHaveLength(2);
    store.setInfo('apagon', { name: 'Corte de luz' });
    await settle();
    expect(root.querySelector('app-planner .item .chip')?.textContent).toContain('Personalizada');
    ui.planTab.set('kits');
    await settle();
    expect(root.textContent).not.toContain('Integrado');
    expect(root.textContent).not.toContain('Por defecto');
  });

  it('al decidir si salir se elige el punto de encuentro y se propone avisar de ello', async () => {
    const { root, settle, text, store } = await setup();
    store.setMe('Persona de prueba');
    const a = store.addPoint('Portal', 'Delante del edificio')!;
    const b = store.addPoint('Casa familiar', 'Calle ficticia 2')!;
    store.setEmergencyPoints('incendio_vivienda', [b]);
    store.setMode('emergencia', 'incendio_vivienda');
    await settle();
    const labels = [...root.querySelectorAll('app-flow input[type=radio]')].map((r) => r.closest('label')?.textContent?.replace(/\s+/g, ' ').trim() ?? '');
    expect(labels).toHaveLength(2);
    expect(labels[0]).toContain('Casa familiar');
    expect(labels[0]).toContain('Recomendado');
    expect(labels[1]).toContain('Portal');
    expect(labels[1]).not.toContain('Recomendado');
    // al activar el modo: el mensaje configurable del usuario
    expect(text()).toContain('Avisar de que has activado el modo Emergencia');
    expect(text()).toContain('Soy Persona de prueba, he activado el modo Emergencia de la emergencia Incendio en casa o edificio.');
    expect(text()).not.toContain('Avisar del punto de encuentro');
    // elegir un punto añade el aviso del punto de encuentro
    root.querySelectorAll<HTMLInputElement>('app-flow input[type=radio]')[1].click();
    await settle();
    expect(store.state().goingTo).toBe(a);
    expect(text()).toContain('Avisar del punto de encuentro');
    expect(text()).toContain('Soy Persona de prueba. Por la emergencia Incendio en casa o edificio voy al punto de encuentro: Portal (Delante del edificio).');
    // se puede desactivar ese aviso en la emergencia
    store.setLeave('incendio_vivienda', { notify: false });
    await settle();
    expect(text()).not.toContain('Avisar del punto de encuentro');
  });

  it('el aviso se comparte con el menú de compartir del móvil (WhatsApp, Telegram…)', async () => {
    const { root, settle, click, text, store } = await setup();
    store.setMe('Persona de prueba');
    const share = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'share', { value: share, configurable: true });
    store.setMode('alerta', 'inundacion');
    await settle();
    const msg = 'Soy Persona de prueba, he activado el modo Alerta de la emergencia Inundación o DANA.';
    expect(text()).toContain('Avisar de que has activado el modo Alerta');
    expect(text()).toContain(msg);
    expect(text()).not.toContain('SMS a todos');
    expect(root.querySelector('app-flow .nrow')).toBeNull();
    expect(root.querySelector('app-flow a[href^="https://wa.me"]')).toBeNull();
    click('app-flow button', 'Compartir');
    await settle();
    expect(share).toHaveBeenCalledWith({ text: msg });
    // cancelar el menú de compartir no rompe nada
    share.mockRejectedValueOnce(new DOMException('cancelado', 'AbortError'));
    click('app-flow button', 'Compartir');
    await new Promise((r) => setTimeout(r, 10));
    await settle();
    expect(text()).toContain(msg);
    // copiar
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    click('app-flow button', 'Copiar mensaje');
    await new Promise((r) => setTimeout(r, 10));
    await settle();
    expect(writeText).toHaveBeenCalledWith(msg);
    expect(text()).toContain('Mensaje copiado');
    delete (navigator as unknown as Record<string, unknown>)['share'];
    delete (navigator as unknown as Record<string, unknown>)['clipboard'];
  });

  it('sin menú de compartir (p. ej. en el PC) se ofrecen WhatsApp, Telegram y SMS con el mensaje ya escrito', async () => {
    const { root, settle, text, store } = await setup();
    store.setMe('Persona de prueba');
    store.setMode('emergencia', 'apagon');
    await settle();
    const msg = 'Soy Persona de prueba, he activado el modo Emergencia de la emergencia Apagón.';
    expect(text()).toContain('no tiene menú de compartir');
    expect([...root.querySelectorAll('app-flow a')].map((a) => a.textContent?.trim())).toEqual(['WhatsApp', 'Telegram', 'SMS']);
    expect(root.querySelector('app-flow a[href^="https://wa.me/?text="]')?.getAttribute('href')).toBe('https://wa.me/?text=' + encodeURIComponent(msg));
    expect(root.querySelector('app-flow a[href^="https://t.me/share/url?url="]')?.getAttribute('href')).toBe('https://t.me/share/url?url=' + encodeURIComponent(msg));
    expect(decodeURIComponent(root.querySelector('app-flow a[href^="sms:"]')!.getAttribute('href')!)).toContain(msg);
    expect(root.querySelector('app-flow a[target=_blank]')?.getAttribute('rel')).toContain('noopener');
  });

  it('sin nombre el aviso sigue funcionando y recuerda dónde ponerlo', async () => {
    const { settle, text, store } = await setup();
    store.setMode('alerta', 'inundacion');
    await settle();
    expect(text()).toContain('Soy un familiar, he activado el modo Alerta de la emergencia Inundación o DANA.');
    expect(text()).toContain('Escribe tu nombre');
    store.setMode('emergencia', 'inundacion');
    await settle();
    expect(text()).toContain('No has definido puntos de encuentro');
  });

  it('el momento y el mensaje de cada aviso se configuran por fase y por mensaje general', async () => {
    const { root, settle, click, text, store, ui } = await setup();
    store.setMe('Ana');
    // la 2.ª fase no propone aviso por defecto
    store.setMode('emergencia', 'inundacion');
    await settle();
    expect(text()).toContain('Avisar de que has activado');
    click('app-flow .steps button', 'Después');
    await settle();
    expect(text()).not.toContain('📨');
    // se configura que la fase 2 avise con un mensaje propio
    ui.go('plan');
    ui.planning.set('inundacion');
    await settle();
    const boxes = [...root.querySelectorAll<HTMLInputElement>('app-planner input[type=checkbox]')].filter((b) => b.closest('label')?.textContent?.includes('al llegar a esta fase'));
    expect(boxes.length).toBeGreaterThanOrEqual(2);
    expect(boxes[0].checked).toBe(true);
    expect(boxes[1].checked).toBe(false);
    boxes[1].click();
    await settle();
    const msgs = [...root.querySelectorAll<HTMLTextAreaElement>('app-planner textarea')].filter((x) => x.id.startsWith('m'));
    expect(msgs).toHaveLength(2);
    msgs[1].value = 'Soy {nombre}: ya pasó lo peor de la emergencia {emergencia} ({fase}, modo {modo}).';
    msgs[1].dispatchEvent(new Event('change'));
    await settle();
    expect(store.state().edits['inundacion'].emergencia![1]).toMatchObject({ notify: true, message: expect.stringContaining('ya pasó lo peor') });
    ui.go('hoy');
    await settle();
    expect(text()).toContain('Avisar de la fase «Después»');
    expect(text()).toContain('Soy Ana: ya pasó lo peor de la emergencia Inundación o DANA (Después, modo Emergencia).');
    // y se puede quitar el aviso de la primera fase
    store.setPhases('inundacion', 'emergencia', store.state().edits['inundacion'].emergencia!.map((p, i) => (i === 0 ? { ...p, notify: false } : p)));
    click('app-flow .steps button', 'Durante');
    await settle();
    expect(text()).not.toContain('Avisar de que has activado');
  });

  it('Planificar › Avisos: mensajes generales con vista previa y marcadores', async () => {
    const { root, settle, click, text, store, ui } = await setup();
    ui.go('plan');
    await settle();
    click('app-planner [role=tab]', 'Avisos');
    await settle();
    expect(text()).toContain('Marcadores que se rellenan solos');
    expect(text()).toContain('menú de compartir');
    for (const m of ['{nombre}', '{modo}', '{emergencia}', '{fase}', '{punto}']) expect(text(), m).toContain(m);
    expect(text()).toContain('Vista previa: «Soy Ana, he activado el modo Emergencia de la emergencia Apagón.»');
    const t = root.querySelector<HTMLTextAreaElement>('#nt-activar')!;
    t.value = 'Aviso de {nombre}: modo {modo} en {emergencia}';
    t.dispatchEvent(new Event('change'));
    await settle();
    expect(store.state().notices.activar).toBe('Aviso de {nombre}: modo {modo} en {emergencia}');
    expect(text()).toContain('Vista previa: «Aviso de Ana: modo Emergencia en Apagón»');
    click('app-planner button', 'Restaurar mensajes');
    await settle();
    expect(store.state().notices.activar).toContain('he activado el modo {modo}');
  });

  it('Herramientas: tabla de temporizadores con iniciar, pausar y reiniciar', async () => {
    const { root, settle, click, text, type, store, ui } = await setup();
    ui.openGuide('tools');
    await settle();
    expect([...root.querySelectorAll('app-tools .tbl thead th')].map((h) => h.textContent?.trim())).toEqual(['Nombre', 'Tiempo restante', 'Controles']);
    const row = (name: string) => [...root.querySelectorAll('app-tools .tbl tbody tr')].find((r) => r.querySelector('th')?.textContent?.includes(name))!;
    expect(root.querySelectorAll('app-tools .tbl tbody tr').length).toBeGreaterThanOrEqual(9);
    expect(root.querySelector('app-tools h3')).toBeNull();
    expect(row('Confinamiento por emergencia nuclear o radiológica').textContent).toContain('2 d');
    expect(row('Confinamiento por emergencia nuclear o radiológica').querySelector('.tt')?.textContent).toBe('48:00:00');
    expect(row('RCP y desfibrilador (DEA)').querySelector('.tt')?.textContent).toBe('0:02:00');
    expect(row('Hervir el agua').querySelector('.tt')?.textContent).toBe('0:03:00');
    // botones: solo «Iniciar» activo al principio
    const btns = (r: Element) => [...r.querySelectorAll<HTMLButtonElement>('button')].map((b) => ({ label: b.getAttribute('aria-label'), off: b.disabled }));
    expect(btns(row('Hervir el agua'))).toEqual([
      { label: 'Iniciar Hervir el agua', off: false }, { label: 'Pausar Hervir el agua', off: true }, { label: 'Reiniciar Hervir el agua', off: true },
    ]);
    // iniciar -> en marcha
    (row('Hervir el agua').querySelectorAll('button')[0] as HTMLButtonElement).click();
    await settle();
    expect(store.state().timers['hervir']).toBeGreaterThan(Date.now());
    expect(btns(row('Hervir el agua')).map((b) => b.off)).toEqual([true, false, false]);
    // pausar -> guarda lo que queda
    (row('Hervir el agua').querySelectorAll('button')[1] as HTMLButtonElement).click();
    await settle();
    expect(store.state().timers['hervir']).toBeNull();
    expect(store.state().timerPaused['hervir']).toBeGreaterThan(0);
    expect(store.state().timerPaused['hervir']).toBeLessThanOrEqual(180000);
    expect(btns(row('Hervir el agua')).map((b) => b.off)).toEqual([false, true, false]);
    expect(row('Hervir el agua').querySelector('button')?.textContent).toContain('Reanudar');
    // reanudar
    (row('Hervir el agua').querySelectorAll('button')[0] as HTMLButtonElement).click();
    await settle();
    expect(store.state().timerPaused['hervir']).toBeUndefined();
    expect(store.state().timers['hervir']).toBeGreaterThan(Date.now());
    // reiniciar -> vuelve a la duración completa
    (row('Hervir el agua').querySelectorAll('button')[2] as HTMLButtonElement).click();
    await settle();
    expect(store.state().timers['hervir']).toBeNull();
    expect(row('Hervir el agua').querySelector('.tt')?.textContent).toBe('0:03:00');
    // terminado
    store.state.update((s) => ({ ...s, timers: { ...s.timers, hervir: Date.now() - 1000 } }));
    await settle();
    expect(row('Hervir el agua').querySelector('.tt')?.textContent).toBe('0:00:00');
    expect(btns(row('Hervir el agua')).map((b) => b.off)).toEqual([false, true, false]);
    // temporizador propio en la misma tabla
    type('input[aria-label="Nombre del temporizador"]', 'Tomar la medicación', 'input');
    type('input[aria-label="Horas"]', '1', 'input');
    type('input[aria-label="Minutos"]', '30', 'input');
    click('app-tools button', 'Añadir');
    await settle();
    expect(store.state().timerDefs[0]).toMatchObject({ label: 'Tomar la medicación', minutes: 90 });
    expect(row('Tomar la medicación').querySelector('.tt')?.textContent).toBe('1:30:00');
    expect(text()).toContain('Tomar la medicación (1 h 30 min)');
    expect(row('Tomar la medicación').querySelector('button[aria-label^="Eliminar"]')).not.toBeNull();
    expect(row('Hervir el agua').querySelector('button[aria-label^="Eliminar"]')).toBeNull();
    (row('Tomar la medicación').querySelector('button[aria-label^="Eliminar"]') as HTMLButtonElement).click();
    await settle();
    expect(store.state().timerDefs).toEqual([]);
    // datos no válidos no crean nada
    click('app-tools button', 'Añadir');
    await settle();
    expect(store.state().timerDefs).toEqual([]);
  });

  it('en Guías y Herramientas no hay teléfonos de más ni mensajes sobrantes', async () => {
    const { settle, text, ui } = await setup();
    ui.go('guias');
    await settle();
    expect(text()).not.toContain('Aviso: consulta siempre');
    ui.openGuide('kits' as never);
    ui.guide.set('menu');
    ui.openPrep(2);
    await settle();
    expect(text()).not.toContain('Orientativo: ajusta las cantidades');
  });
});
