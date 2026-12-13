// Descarga puntos de interés y callejero principal de OpenStreetMap (Overpass) para Guadalajara y su entorno.
// Datos © colaboradores de OpenStreetMap, licencia ODbL. Uso: node osm-fetch.mjs <salida.json>
import { writeFileSync } from 'node:fs';

const BBOX = '40.55,-3.35,40.72,-3.05'; // sur, oeste, norte, este
const ENDPOINTS = ['https://overpass-api.de/api/interpreter', 'https://overpass.kumi.systems/api/interpreter'];
const HEAD = {
  'Content-Type': 'application/x-www-form-urlencoded',
  Accept: 'application/json',
  'User-Agent': 'emergency-app-personal/0.1 (uso personal sin ánimo de lucro)',
};

async function overpass(query) {
  const errs = [];
  for (let attempt = 1; attempt <= 3; attempt++) {
    for (const url of ENDPOINTS) {
      try {
        const r = await fetch(url, {
          method: 'POST', headers: HEAD, body: 'data=' + encodeURIComponent(query), signal: AbortSignal.timeout(110000),
        });
        if (r.ok) return await r.json();
        errs.push(`${url}: HTTP ${r.status}`);
      } catch (e) {
        errs.push(`${url}: ${e.cause?.code ?? e.message}`);
      }
    }
    await new Promise((res) => setTimeout(res, 8000 * attempt));
  }
  throw new Error(errs.join(' | '));
}

const poiQ = `[out:json][timeout:90];(
  nwr["amenity"~"^(hospital|clinic|doctors|pharmacy|fire_station|police|drinking_water|fuel|shelter|townhall|social_facility|community_centre)$"](${BBOX});
  nwr["emergency"~"^(defibrillator|assembly_point|water_tank|siren)$"](${BBOX});
  nwr["shop"~"^(supermarket|convenience)$"](${BBOX});
  nwr["healthcare"~"^(hospital|centre|pharmacy)$"](${BBOX});
  nwr["man_made"="water_well"](${BBOX});
  nwr["natural"="spring"](${BBOX});
);out center tags;`;

const roadQ = `[out:json][timeout:90];(
  way["highway"~"^(motorway|trunk|primary|secondary|tertiary)$"](${BBOX});
  way["waterway"="river"](${BBOX});
  way["railway"="rail"](${BBOX});
);out geom tags;`;

const pois = await overpass(poiQ);
console.log('POIs elementos:', pois.elements.length);
const roads = await overpass(roadQ);
console.log('Vías elementos:', roads.elements.length);
writeFileSync(process.argv[2], JSON.stringify({ pois, roads }), 'utf8');
