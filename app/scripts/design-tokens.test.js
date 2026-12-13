'use strict';
// Plantilla: copiar a `test/design-tokens.test.js`. Sin dependencias; se ejecuta con `node --test`.
// Comprueba los contrastes de standards/ux/accesibilidad.md sobre design-tokens.json (tema claro y oscuro).
// Ruta de los tokens: variable DESIGN_TOKENS, o `design-tokens.json` en la raíz del proyecto o junto a este test.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const candidatos = [
  process.env.DESIGN_TOKENS,
  path.join(__dirname, '..', 'design-tokens.json'),
  path.join(__dirname, 'design-tokens.json'),
].filter(Boolean);
const ruta = candidatos.find((p) => fs.existsSync(p));
assert.ok(ruta, `No se encuentra design-tokens.json (probado: ${candidatos.join(', ')})`);
const tokens = JSON.parse(fs.readFileSync(ruta, 'utf8'));

function luminancia(hex) {
  const canal = (i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * canal(1) + 0.7152 * canal(3) + 0.0722 * canal(5);
}
function contraste(a, b) {
  const x = luminancia(a);
  const y = luminancia(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

// [texto o componente, fondo, mínimo, qué es]
const PARES = [
  ['fg', 'bg', 4.5, 'texto sobre fondo'],
  ['fg', 'surface', 4.5, 'texto sobre superficie'],
  ['muted', 'bg', 4.5, 'texto secundario sobre fondo'],
  ['muted', 'surface', 4.5, 'texto secundario sobre superficie'],
  ['accent', 'surface', 4.5, 'enlace o acento como texto'],
  ['accent-fg', 'accent', 4.5, 'texto sobre botón de acento'],
  ['danger', 'surface', 4.5, 'error como texto'],
  ['ok', 'surface', 4.5, 'éxito como texto'],
  ['warn', 'warn-bg', 4.5, 'aviso sobre su fondo'],
  ['accent', 'bg', 3, 'anillo de foco sobre fondo'],
  ['accent', 'surface', 3, 'anillo de foco sobre superficie'],
];

for (const tema of ['claro', 'oscuro']) {
  const c = tokens.color?.[tema];
  test(`tema ${tema}: define todos los tokens necesarios`, () => {
    assert.ok(c, `falta color.${tema}`);
    for (const nombre of new Set(PARES.flatMap((p) => [p[0], p[1]]))) {
      assert.match(c[nombre] ?? '', /^#[0-9a-f]{6}$/i, `${tema}: token «${nombre}» ausente o no es #rrggbb`);
    }
  });
  for (const [fg, bg, min, que] of PARES) {
    test(`tema ${tema}: ${fg} sobre ${bg} ≥ ${min}:1 (${que})`, () => {
      const valor = contraste(c[fg], c[bg]);
      assert.ok(valor >= min, `${fg} ${c[fg]} sobre ${bg} ${c[bg]}: ${valor.toFixed(2)}:1 (mínimo ${min}:1)`);
    });
  }
}

// Propio de emergency-app: el modo ahorro de batería es negro puro y tokens.css está al día.
test('ahorro de batería: fondo negro puro y texto legible', () => {
  const a = tokens.color.ahorro;
  assert.equal(a.bg.toLowerCase(), '#000000');
  assert.equal(a.surface.toLowerCase(), '#000000');
  for (const [fg, min] of [['fg', 7], ['muted', 7], ['accent', 7], ['danger', 7], ['ok', 7]]) {
    assert.ok(contraste(a[fg], a.bg) >= min, `ahorro: ${fg} sobre bg ${contraste(a[fg], a.bg).toFixed(2)}:1`);
  }
});

test('src/tokens.css coincide con design-tokens.json (ejecuta npm run tokens)', async () => {
  const { buildCss } = await import('./gen-tokens.mjs');
  const css = fs.readFileSync(path.join(__dirname, '..', 'src', 'tokens.css'), 'utf8');
  assert.equal(css.replace(/\r\n/g, '\n'), buildCss(tokens));
});
