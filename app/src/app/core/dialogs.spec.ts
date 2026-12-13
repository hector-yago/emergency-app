import { TestBed } from '@angular/core/testing';
import { Dialogs, MAX_TOASTS, TOAST_OK_MS } from './dialogs';

describe('Dialogs', () => {
  let d: Dialogs;
  beforeEach(() => {
    vi.useFakeTimers();
    d = TestBed.inject(Dialogs);
  });
  afterEach(() => vi.useRealTimers());

  it('confirm resuelve true solo con la acción destructiva', async () => {
    const p = d.confirm('T', 'x', 'Borrar');
    expect(d.pending()?.action).toBe('Borrar');
    d.answer(true);
    expect(await p).toBe(true);
    const q = d.confirm('T', 'x', 'Borrar');
    d.answer(false);
    expect(await q).toBe(false);
    expect(d.pending()).toBeNull();
  });

  it('un aviso de éxito se cierra a los 4 s y un error no', () => {
    d.toast('ok');
    d.toast('mal', 'error');
    vi.advanceTimersByTime(TOAST_OK_MS);
    expect(d.toasts().map((t) => t.text)).toEqual(['mal']);
  });

  it('máximo 3 avisos: el más antiguo cede su sitio', () => {
    for (let i = 0; i < 5; i++) d.toast('a' + i, 'error');
    expect(d.toasts().length).toBe(MAX_TOASTS);
    expect(d.toasts()[0].text).toBe('a2');
  });
});
