// Revisa que todo t('clave') del código exista en src/i18n/es.json y que no haya textos vacíos.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const root = new URL('../src/', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
const es = JSON.parse(fs.readFileSync(path.join(root, 'i18n', 'es.json'), 'utf8'));

const hojas = (o, pre = '') => Object.entries(o).flatMap(([k, v]) => (typeof v === 'string' ? [[pre + k, v]] : hojas(v, pre + k + '.')));
const claves = new Map(hojas(es));

function ficheros(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    return e.isDirectory() ? ficheros(p) : /\.(ts|html)$/.test(e.name) && !/\.spec\.ts$/.test(e.name) ? [p] : [];
  });
}

test('es.json: ningún texto vacío y claves en formato área.pantalla.elemento', () => {
  for (const [k, v] of claves) {
    assert.ok(v.trim() !== '', `texto vacío en ${k}`);
    assert.match(k, /^[a-zA-Z][a-zA-Z0-9]*(\.[a-zA-Z][a-zA-Z0-9]*)+$/, `clave mal formada: ${k}`);
  }
});

test("todo t('clave') del código existe en es.json", () => {
  const usadas = [];
  for (const f of ficheros(root)) {
    const src = fs.readFileSync(f, 'utf8');
    for (const m of src.matchAll(/\bt\(\s*'([a-zA-Z0-9.]+)'/g)) usadas.push([m[1], path.relative(root, f)]);
  }
  assert.ok(usadas.length > 0, 'no se encontró ningún t(…)');
  for (const [k, f] of usadas) assert.ok(claves.has(k), `falta la clave «${k}» (usada en ${f})`);
});

test('toda clave de es.json (salvo comun) se usa en el código', () => {
  const todo = ficheros(root).map((f) => fs.readFileSync(f, 'utf8')).join('\n');
  const sinUso = [...claves.keys()].filter((k) => !k.startsWith('comun.') && !todo.includes(`'${k}'`));
  assert.deepEqual(sinUso, [], `claves sin uso: ${sinUso.join(', ')}`);
});
