// Genera src/tokens.css desde design-tokens.json (única fuente de colores y tamaños base).
// Uso: node scripts/gen-tokens.mjs   (o npm run tokens)
import { readFileSync, writeFileSync } from 'node:fs';

/** Devuelve el CSS de los tokens a partir del objeto de design-tokens.json. */
export function buildCss(t) {
  const vars = (o, ind = '  ') => Object.entries(o).map(([k, v]) => `${ind}--${k}: ${v};`).join('\n');
  const dark = vars(t.color.oscuro, '    ');
  return `/* GENERADO por scripts/gen-tokens.mjs desde design-tokens.json. No editar a mano. */
:root {
${vars(t.color.claro)}
${vars(t.fijo)}
${vars(t.tamano.base)}
  color-scheme: light;
}
/* tema oscuro: Auto sigue al sistema; data-theme="dark"/"light" lo fuerzan (ux/tema-claro-oscuro/web.md) */
@media (prefers-color-scheme: dark) {
  :root:not([data-theme="light"]) {
${dark}
    color-scheme: dark;
  }
}
:root[data-theme="dark"] {
${vars(t.color.oscuro)}
  color-scheme: dark;
}
/* color de señal por modo; el ahorro de batería va después y manda */
body.m-alerta { --sig: var(--sig-alerta); }
body.m-emergencia { --sig: var(--sig-emergencia); }
body.saver {
${vars(t.color.ahorro)}
${vars(t.tamano.ahorro)}
  color-scheme: dark;
}
`;
}

if (process.argv[1]?.endsWith('gen-tokens.mjs')) {
  const t = JSON.parse(readFileSync(new URL('../design-tokens.json', import.meta.url), 'utf8'));
  writeFileSync(new URL('../src/tokens.css', import.meta.url), buildCss(t));
  // theme-color (index.html, doble con media) y colores del manifiesto: salen de los mismos tokens
  const syncFile = (url, fn) => {
    const f = new URL(url, import.meta.url);
    const before = readFileSync(f, 'utf8');
    const after = fn(before);
    if (after !== before) writeFileSync(f, after);
  };
  syncFile('../src/index.html', (s) =>
    s
      .replace(/(media="\(prefers-color-scheme: light\)" content=")#[0-9a-fA-F]{6}/, `$1${t.color.claro.sig}`)
      .replace(/(media="\(prefers-color-scheme: dark\)" content=")#[0-9a-fA-F]{6}/, `$1${t.color.oscuro.sig}`));
  syncFile('../public/manifest.webmanifest', (s) =>
    s.replace(/("background_color": ")#[0-9a-fA-F]{6}/, `$1${t.color.claro.bg}`).replace(/("theme_color": ")#[0-9a-fA-F]{6}/, `$1${t.color.claro.sig}`));
  console.log('src/tokens.css generado');
}
