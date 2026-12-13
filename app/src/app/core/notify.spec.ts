import { DEFAULT_NOTICES, renderNotice, smsLink, telegramShareLink, whatsappLink } from './notify';

const ctx = { nombre: 'Ana', modo: 'Alerta', emergencia: 'Apagón', fase: 'Antes', punto: 'Portal (Calle ficticia 1)' };

describe('avisos a la familia', () => {
  it('rellena los marcadores del mensaje (el del ejemplo del usuario)', () => {
    expect(renderNotice('Soy {nombre}, he activado el modo {modo} de la emergencia {emergencia}.', ctx))
      .toBe('Soy Ana, he activado el modo Alerta de la emergencia Apagón.');
    expect(renderNotice(DEFAULT_NOTICES.fase, ctx)).toBe('Soy Ana: en la emergencia Apagón estoy en la fase «Antes».');
    expect(renderNotice(DEFAULT_NOTICES.punto, ctx)).toBe('Soy Ana. Por la emergencia Apagón voy al punto de encuentro: Portal (Calle ficticia 1).');
  });

  it('repite marcadores, deja los desconocidos y ordena los espacios', () => {
    expect(renderNotice('{nombre} {nombre}  {otro} {punto} .', { ...ctx, punto: '' })).toBe('Ana Ana {otro}.');
    expect(renderNotice('', ctx)).toBe('');
  });

  it('construye los enlaces de respaldo con el texto codificado y sin destinatario', () => {
    const t = 'Hola & adiós: ¿bien?';
    expect(whatsappLink(t)).toBe(`https://wa.me/?text=${encodeURIComponent(t)}`);
    expect(telegramShareLink(t)).toBe(`https://t.me/share/url?url=${encodeURIComponent(t)}`);
    expect(smsLink(t)).toMatch(/^sms:[?&]body=/);
    expect(decodeURIComponent(smsLink(t).split('body=')[1])).toBe(t);
  });

  it('en iPhone el SMS usa & para el cuerpo', () => {
    Object.defineProperty(navigator, 'userAgent', { value: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)', configurable: true });
    expect(smsLink('x')).toBe('sms:&body=x');
    delete (navigator as unknown as Record<string, unknown>)['userAgent'];
    expect(smsLink('x')).toBe('sms:?body=x');
  });
});
