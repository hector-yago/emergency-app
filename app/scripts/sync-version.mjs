// Copia la versión de package.json (fuente única) a src/app/version.ts y a appData de ngsw-config.json
// (cada versión nueva = nueva versión del service worker de Angular). Ejecutar con: npm run version:sync
import { readFileSync, writeFileSync } from 'node:fs';
const root = new URL('../', import.meta.url);
const { version } = JSON.parse(readFileSync(new URL('package.json', root), 'utf8'));
writeFileSync(
  new URL('src/app/version.ts', root),
  `// Generado por scripts/sync-version.mjs a partir de package.json. No editar a mano.\nexport const VERSION = '${version}';\n`,
);
const ngswUrl = new URL('ngsw-config.json', root);
const ngsw = JSON.parse(readFileSync(ngswUrl, 'utf8'));
ngsw.appData = { version };
writeFileSync(ngswUrl, JSON.stringify(ngsw, null, 2) + '\n');
console.log('Versión sincronizada:', version);
