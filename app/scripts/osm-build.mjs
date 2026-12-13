// Convierte el JSON bruto de Overpass en un módulo TypeScript compacto para la app.
// Uso: node osm-build.mjs <osm-raw.json> <salida.ts>
import { readFileSync, writeFileSync } from 'node:fs';

const [, , inp, out] = process.argv;
const { pois, roads } = JSON.parse(readFileSync(inp, 'utf8'));

// ---- Puntos de interés ----
function category(t) {
  if (t.amenity === 'hospital' || t.healthcare === 'hospital') return 'hospital';
  if (t.amenity === 'fire_station') return 'bomberos';
  if (t.amenity === 'police') return 'policia';
  if (t.amenity === 'pharmacy' || t.healthcare === 'pharmacy') return 'farmacia';
  if (t.emergency === 'defibrillator') return 'dea';
  if (t.amenity === 'drinking_water' || t.natural === 'spring' || t.man_made === 'water_well' || t.emergency === 'water_tank') return 'agua';
  if (t.shop === 'supermarket' || t.shop === 'convenience') return 'comercio';
  if (t.amenity === 'fuel') return 'gasolinera';
  if (t.amenity === 'clinic' || t.amenity === 'doctors' || t.healthcare === 'centre') return 'salud';
  if (t.emergency === 'assembly_point' || t.amenity === 'shelter' || t.amenity === 'community_centre' || t.amenity === 'townhall' || t.amenity === 'social_facility') return 'refugio';
  return null;
}
const seen = new Set();
const P = [];
for (const e of pois.elements) {
  const t = e.tags ?? {};
  const cat = category(t);
  const lat = e.lat ?? e.center?.lat, lon = e.lon ?? e.center?.lon;
  if (!cat || lat == null || lon == null) continue;
  // Los comercios pequeños sin nombre no aportan; las fuentes y desfibriladores se mantienen sin nombre.
  const name = (t.name ?? t['name:es'] ?? t.operator ?? t.brand ?? '').trim().slice(0, 50);
  if (!name && !['agua', 'dea'].includes(cat)) continue;
  const key = `${cat}|${name}|${lat.toFixed(4)}|${lon.toFixed(4)}`;
  if (seen.has(key)) continue;
  seen.add(key);
  P.push([cat, name, +lat.toFixed(5), +lon.toFixed(5)]);
}
const counts = {};
for (const p of P) counts[p[0]] = (counts[p[0]] ?? 0) + 1;
console.log('POIs:', P.length, counts);

// ---- Vías (Douglas-Peucker) ----
const TOL = 0.00007; // ≈ 8 m
function dp(pts, tol) {
  if (pts.length < 3) return pts;
  const keep = new Uint8Array(pts.length); keep[0] = keep[pts.length - 1] = 1;
  const st = [[0, pts.length - 1]];
  while (st.length) {
    const [a, b] = st.pop();
    let dmax = 0, idx = -1;
    const [ax, ay] = pts[a], [bx, by] = pts[b];
    const dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy;
    for (let i = a + 1; i < b; i++) {
      const [px, py] = pts[i];
      let d;
      if (L === 0) d = Math.hypot(px - ax, py - ay);
      else {
        const u = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / L));
        d = Math.hypot(px - (ax + u * dx), py - (ay + u * dy));
      }
      if (d > dmax) { dmax = d; idx = i; }
    }
    if (dmax > tol && idx > 0) { keep[idx] = 1; st.push([a, idx], [idx, b]); }
  }
  return pts.filter((_, i) => keep[i]);
}
const kindOf = (t) =>
  t.waterway ? 'rio' : t.railway ? 'tren'
    : ['motorway', 'trunk'].includes(t.highway) ? 'autovia'
    : t.highway === 'primary' ? 'primaria'
    : t.highway === 'secondary' ? 'secundaria' : 'terciaria';
const W = [];
for (const w of roads.elements) {
  if (!w.geometry) continue;
  const pts = dp(w.geometry.map((g) => [g.lat, g.lon]), TOL);
  if (pts.length < 2) continue;
  // delta-codificación en unidades de 1e-5 grados
  const flat = [];
  let pl = 0, pn = 0;
  pts.forEach(([la, lo], i) => {
    const a = Math.round(la * 1e5), b = Math.round(lo * 1e5);
    flat.push(i === 0 ? a : a - pl, i === 0 ? b : b - pn);
    pl = a; pn = b;
  });
  W.push([kindOf(w.tags ?? {}), flat]);
}
console.log('Vías:', W.length);

const meta = { fecha: new Date().toISOString().slice(0, 10), bbox: [40.55, -3.35, 40.72, -3.05] };
const ts = `// Archivo generado desde OpenStreetMap (Overpass). © colaboradores de OpenStreetMap, licencia ODbL.
// https://www.openstreetmap.org/copyright — No editar a mano: regenerar con las herramientas del proyecto.
export const OSM_META = ${JSON.stringify(meta)} as const;

/** [categoría, nombre, latitud, longitud] */
export const POIS: [string, string, number, number][] = ${JSON.stringify(P)};

/** [tipo, coordenadas delta-codificadas (×1e-5 °): lat0, lon0, dlat, dlon, …] */
export const WAYS: [string, number[]][] = ${JSON.stringify(W)};
`;
writeFileSync(out, ts, 'utf8');
console.log('Tamaño salida:', (ts.length / 1024).toFixed(0), 'KB');
