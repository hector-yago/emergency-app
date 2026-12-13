import { TestBed } from '@angular/core/testing';
import { Ic, isIcon } from './ic';
import { ICONS } from './icons';

describe('catálogo de iconos', () => {
  const entries: [string, string][] = Object.entries(ICONS);

  it('no está vacío', () => expect(entries.length).toBeGreaterThan(0));

  it.each(entries)('%s solo contiene elementos de trazo, sin scripts, eventos ni enlaces', (_n, svg) => {
    expect(svg).not.toMatch(/<\s*script/i);
    expect(svg).not.toMatch(/\son[a-z]+\s*=/i);
    expect(svg).not.toMatch(/href\s*=/i);
    expect(svg).not.toMatch(/javascript:/i);
    const allowed = new Set(['path', 'circle', 'rect', 'line', 'polyline', 'polygon', 'ellipse']);
    for (const m of svg.matchAll(/<\s*([a-z0-9]+)/gi)) expect(allowed.has(m[1].toLowerCase())).toBe(true);
  });

  it('isIcon distingue claves del catálogo de texto libre', () => {
    expect(isIcon('check')).toBe(true);
    expect(isIcon('🔥')).toBe(false);
    expect(isIcon('toString')).toBe(false);
  });
});

describe('app-ic', () => {
  it('decorativo por defecto y con nombre accesible si lleva label', () => {
    const f = TestBed.createComponent(Ic);
    f.componentRef.setInput('name', 'check');
    f.detectChanges();
    const svg = f.nativeElement.querySelector('svg') as SVGElement;
    expect(svg.getAttribute('aria-hidden')).toBe('true');
    expect(svg.getAttribute('width')).toBe('20');
    f.componentRef.setInput('label', 'Hecho');
    f.componentRef.setInput('size', 16);
    f.detectChanges();
    expect(svg.getAttribute('aria-label')).toBe('Hecho');
    expect(svg.getAttribute('aria-hidden')).toBeNull();
    expect(svg.getAttribute('width')).toBe('16');
    expect(svg.querySelector('path')).not.toBeNull();
  });
});

describe('app-ic con texto del usuario', () => {
  it('una clave ajena al catálogo se muestra como texto', () => {
    const f = TestBed.createComponent(Ic);
    f.componentRef.setInput('name', '🪲');
    f.detectChanges();
    expect(f.nativeElement.querySelector('svg')).toBeNull();
    expect(f.nativeElement.textContent).toContain('🪲');
  });
});
