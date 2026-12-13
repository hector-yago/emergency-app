import { POIS, WAYS } from '../data/osm-data';
import {
  CITY_CENTER, POI_CATS, bearing, compass, decodeWays, distance, formatDistance, nearest, project, unproject,
} from './geo';
import { LIBRARY } from './library';
import { PLANTS } from './plants';
import { SOURCES, weakestLevel, sourcesOf, LEVEL_LABEL } from './sources';
import { THREATS } from './threats';

describe('geo', () => {
  it('calcula distancias y rumbos', () => {
    const a = CITY_CENTER, b = { lat: a.lat + 0.01, lon: a.lon };
    expect(Math.round(distance(a, b))).toBeGreaterThan(1100);
    expect(Math.round(distance(a, b))).toBeLessThan(1120);
    expect(distance(a, a)).toBe(0);
    expect(Math.round(bearing(a, b))).toBe(0);
    expect(Math.round(bearing(a, { lat: a.lat, lon: a.lon + 0.01 }))).toBe(90);
    expect(compass(0)).toBe('N');
    expect(compass(92)).toBe('E');
    expect(compass(359)).toBe('N');
  });

  it('formatea distancias', () => {
    expect(formatDistance(42)).toBe('40 m');
    expect(formatDistance(1500)).toBe('1,5 km');
  });

  it('proyecta y deshace la proyección', () => {
    const p = { lat: 40.65, lon: -3.14 };
    const xy = project(p, CITY_CENTER);
    const back = unproject(xy.x, xy.y, CITY_CENTER);
    expect(back.lat).toBeCloseTo(p.lat, 5);
    expect(back.lon).toBeCloseTo(p.lon, 5);
  });

  it('encuentra los puntos más cercanos y ordenados', () => {
    const r = nearest(CITY_CENTER, new Set(['hospital', 'farmacia']), 5);
    expect(r).toHaveLength(5);
    for (let i = 1; i < r.length; i++) expect(r[i].dist).toBeGreaterThanOrEqual(r[i - 1].dist);
    expect(nearest(CITY_CENTER, new Set(), 5)).toHaveLength(0);
  });

  it('los datos de OpenStreetMap son coherentes', () => {
    const ids = new Set(POI_CATS.map((c) => c.id));
    expect(POIS.length).toBeGreaterThan(100);
    for (const p of POIS) {
      expect(ids.has(p[0])).toBe(true);
      expect(p[2]).toBeGreaterThan(40.5);
      expect(p[2]).toBeLessThan(40.8);
      expect(p[3]).toBeGreaterThan(-3.4);
      expect(p[3]).toBeLessThan(-3.0);
    }
    expect(POIS.some((p) => p[0] === 'hospital')).toBe(true);
    const ways = decodeWays();
    expect(ways).toHaveLength(WAYS.length);
    // Las vías largas pueden salir de la zona descargada; basta con que estén en la región.
    expect(ways.every((w) => w.pts.length >= 2 && w.pts[0][0] > 39.5 && w.pts[0][0] < 41.8 && w.pts[0][1] > -4.5 && w.pts[0][1] < -2)).toBe(true);
  });
});

describe('fuentes', () => {
  it('todas las fuentes tienen enlace https, fecha y nivel', () => {
    for (const [id, s] of Object.entries(SOURCES)) {
      expect(s.url.startsWith('https://'), id).toBe(true);
      expect(s.consulted).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(Object.keys(LEVEL_LABEL)).toContain(s.level);
    }
  });

  it('las referencias de amenazas, guías y plantas existen', () => {
    const all = [...THREATS.map((t) => t.refs), ...LIBRARY.map((l) => l.refs), ...PLANTS.map((p) => p.refs)];
    for (const refs of all) for (const r of refs ?? []) expect(Object.keys(SOURCES)).toContain(r);
  });

  it('calcula el nivel de verificación más débil', () => {
    expect(weakestLevel(undefined)).toBe('general');
    expect(weakestLevel([])).toBe('general');
    expect(weakestLevel(['pcAuto'])).toBe('leida');
    expect(weakestLevel(['pcAuto', 'pcConfinamiento'])).toBe('resumen');
    expect(sourcesOf(['pcAuto'])[0].org).toContain('Protección Civil');
  });

  it('las amenazas con fuentes oficiales declaran referencias', () => {
    const con = THREATS.filter((t) => t.refs?.length).map((t) => t.id);
    for (const id of ['apagon', 'inundacion', 'calor', 'incendio_forestal', 'terremoto', 'incendio_vivienda', 'quimico', 'nuclear', 'co',
      'frio', 'tormenta', 'gas', 'agua', 'ciberataque', 'pandemia', 'atentado', 'evacuacion'])
      expect(con, id).toContain(id);
  });

  it('toda amenaza con fuentes explica qué pasos no tienen respaldo oficial, salvo si todo es oficial', () => {
    for (const t of THREATS.filter((x) => x.refs?.length)) {
      expect(t.unsourced, t.id).toBeTruthy();
    }
  });

  it('las amenazas sin fuente son pocas y están identificadas', () => {
    const sin = THREATS.filter((t) => !t.refs?.length).map((t) => t.id).sort();
    expect(sin).toEqual(['conflicto', 'desabastecimiento', 'disturbios']);
  });

  it('las fuentes releídas se marcan como leídas y las bloqueadas, en resumen', () => {
    for (const id of ['cruzRojaAtragantamiento', 'esAlert', 'pricam', 'pcInundaciones', 'planFrio', 'miteco', 'opsAgua', 'incibe017', 'incibeGuia', 'pcPlanFamiliar'] as const)
      expect(SOURCES[id].level, id).toBe('leida');
    for (const id of ['interiorAntiterrorista', 'aesanApagon'] as const) expect(SOURCES[id].level, id).toBe('resumen');
  });
});

describe('plantas y setas', () => {
  it('tiene identificadores únicos, campos completos y mayoría de peligrosas', () => {
    expect(new Set(PLANTS.map((p) => p.id)).size).toBe(PLANTS.length);
    expect(PLANTS.length).toBeGreaterThanOrEqual(30);
    for (const p of PLANTS) {
      for (const f of [p.name, p.sci, p.where, p.recognize, p.effects, p.lookalikes, p.action]) expect(f.length, p.id).toBeGreaterThan(3);
    }
    const peligrosas = PLANTS.filter((p) => p.risk !== 'comestible').length;
    expect(peligrosas).toBeGreaterThan(PLANTS.length / 2);
  });

  it('no incluye setas comestibles', () => {
    expect(PLANTS.filter((p) => p.kind === 'seta' && p.risk === 'comestible')).toHaveLength(0);
  });

  it('las setas con fuente declaran el Instituto Nacional de Toxicología', () => {
    expect(PLANTS.find((p) => p.id === 'a-phalloides')?.refs).toContain('intcfSetas');
  });
});
