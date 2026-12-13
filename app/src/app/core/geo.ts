import { POIS, WAYS } from '../data/osm-data';

export interface LatLon {
  lat: number;
  lon: number;
}

/** Plaza Mayor de Guadalajara: referencia cuando no hay ubicación. */
export const CITY_CENTER: LatLon = { lat: 40.6329, lon: -3.1668 };

export const POI_CATS: { id: string; label: string; icon: string; color: string }[] = [
  { id: 'hospital', label: 'Hospitales', icon: 'cross', color: 'var(--poi-hospital)' },
  { id: 'salud', label: 'Centros de salud', icon: 'stethoscope', color: 'var(--poi-salud)' },
  { id: 'farmacia', label: 'Farmacias', icon: 'pill', color: 'var(--poi-farmacia)' },
  { id: 'bomberos', label: 'Bomberos', icon: 'flame', color: 'var(--poi-bomberos)' },
  { id: 'policia', label: 'Policía', icon: 'shield', color: 'var(--poi-policia)' },
  { id: 'dea', label: 'Desfibriladores', icon: 'heart', color: 'var(--poi-dea)' },
  { id: 'agua', label: 'Agua (fuentes)', icon: 'droplet', color: 'var(--poi-agua)' },
  { id: 'comercio', label: 'Supermercados', icon: 'cart', color: 'var(--poi-comercio)' },
  { id: 'gasolinera', label: 'Gasolineras', icon: 'fuel', color: 'var(--poi-gasolinera)' },
  { id: 'refugio', label: 'Refugios y centros', icon: 'landmark', color: 'var(--poi-refugio)' },
];

export const catOf = (id: string) => POI_CATS.find((c) => c.id === id)!;

const R = 6371000;
const rad = (d: number): number => (d * Math.PI) / 180;

/** Distancia en metros entre dos puntos (fórmula de haversine). */
export function distance(a: LatLon, b: LatLon): number {
  const dLat = rad(b.lat - a.lat), dLon = rad(b.lon - a.lon);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Rumbo inicial en grados (0 = norte). */
export function bearing(a: LatLon, b: LatLon): number {
  const y = Math.sin(rad(b.lon - a.lon)) * Math.cos(rad(b.lat));
  const x = Math.cos(rad(a.lat)) * Math.sin(rad(b.lat)) - Math.sin(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.cos(rad(b.lon - a.lon));
  return (Math.atan2(y, x) * 180 / Math.PI + 360) % 360;
}

const DIRS = ['N', 'NE', 'E', 'SE', 'S', 'SO', 'O', 'NO'];
export const compass = (deg: number): string => DIRS[Math.round(deg / 45) % 8];

export function formatDistance(m: number): string {
  return m < 1000 ? `${Math.round(m / 10) * 10} m` : `${(m / 1000).toFixed(1).replace('.', ',')} km`;
}

export interface Poi extends LatLon {
  cat: string;
  name: string;
  dist: number;
  dir: string;
}

/** Puntos de interés más cercanos al origen, para las categorías indicadas. */
export function nearest(origin: LatLon, cats: ReadonlySet<string>, limit = 10): Poi[] {
  return POIS.filter((p) => cats.has(p[0]))
    .map(([cat, name, lat, lon]): Poi => ({
      cat, name, lat, lon,
      dist: distance(origin, { lat, lon }),
      dir: compass(bearing(origin, { lat, lon })),
    }))
    .sort((a, b) => a.dist - b.dist)
    .slice(0, limit);
}

/** Decodifica las vías (delta ×1e-5 °) a pares [lat, lon]. */
export function decodeWays(): { kind: string; pts: [number, number][] }[] {
  return WAYS.map(([kind, flat]) => {
    const pts: [number, number][] = [];
    let la = 0, lo = 0;
    for (let i = 0; i < flat.length; i += 2) {
      la += flat[i]; lo += flat[i + 1];
      pts.push([la / 1e5, lo / 1e5]);
    }
    return { kind, pts };
  });
}

/** Proyección plana en metros respecto a un origen (válida para áreas pequeñas). */
export function project(p: LatLon, origin: LatLon): { x: number; y: number } {
  return {
    x: (p.lon - origin.lon) * Math.cos(rad(origin.lat)) * 111320,
    y: (origin.lat - p.lat) * 110574,
  };
}

export function unproject(x: number, y: number, origin: LatLon): LatLon {
  return {
    lat: origin.lat - y / 110574,
    lon: origin.lon + x / (Math.cos(rad(origin.lat)) * 111320),
  };
}
