// Genera src/app/core/icons.ts a partir del catálogo del proyecto (icons.json, copia de templates/icons.json + los iconos propios).
// Uso: node scripts/gen-icons.mjs   (o npm run icons)
import { readFileSync, writeFileSync } from 'node:fs';

const { iconos } = JSON.parse(readFileSync(new URL('../icons.json', import.meta.url), 'utf8'));
const body = Object.entries(iconos).map(([k, v]) => `  ${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(',\n');
writeFileSync(
  new URL('../src/app/core/icons.ts', import.meta.url),
  `// GENERADO por scripts/gen-icons.mjs desde icons.json. No editar a mano.\nexport const ICONS = {\n${body},\n} as const;\n`,
);
console.log(`${Object.keys(iconos).length} iconos`);
