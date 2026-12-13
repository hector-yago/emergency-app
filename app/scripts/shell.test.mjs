import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const root = process.cwd();
const config = JSON.parse(readFileSync(join(root, 'ngsw-config.json'), 'utf8'));

function walk(dir) {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}

/** Convierte el glob simplificado de ngsw (`*`, `**`, `(a|b)`) en expresión regular. */
function globToRegExp(glob) {
  const src = glob
    .replace(/[.+^${}[\]\\]/g, '\\$&')
    .replace(/\*\*/g, '\u0000')
    .replace(/\*/g, '[^/]*')
    .replace(/\u0000/g, '.*');
  return new RegExp('^' + src + '$');
}

describe('shell del service worker', () => {
  const patterns = config.assetGroups.flatMap((g) =>
    g.resources.files.map(globToRegExp),
  );

  it('cubre todos los ficheros de public/ (nada publicado queda fuera de la caché)', () => {
    const pub = join(root, 'public');
    const missing = walk(pub)
      .map((f) => '/' + relative(pub, f).replaceAll('\\', '/'))
      .filter((f) => !patterns.some((re) => re.test(f)));
    assert.deepEqual(missing, []);
  });

  it('las navegaciones piden primero a la red', () => {
    assert.equal(config.navigationRequestStrategy, 'freshness');
  });

  it('el manifest lleva id, icono SVG y los PNG 192/512 any y maskable', () => {
    const m = JSON.parse(readFileSync(join(root, 'public/manifest.webmanifest'), 'utf8'));
    assert.ok(m.id);
    assert.equal(m.icons.some((i) => i.type === 'image/svg+xml'), true);
    for (const size of ['192x192', '512x512']) {
      for (const purpose of ['any', 'maskable']) {
        assert.equal(m.icons.some((i) => i.sizes === size && i.purpose === purpose), true);
      }
    }
    for (const i of m.icons) assert.equal(existsSync(join(root, 'public', i.src)), true);
  });
});

