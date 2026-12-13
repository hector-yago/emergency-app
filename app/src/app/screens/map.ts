import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { t } from '../core/i18n';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { Ic, iconPaths } from '../core/ic';
import { OSM_META, POIS } from '../data/osm-data';
import {
  CITY_CENTER, LatLon, POI_CATS, Poi, catOf, decodeWays, formatDistance, nearest, project, unproject,
} from '../core/geo';
import { Store } from '../core/store';

const W = 1000;
const H = 640;
const KIND_STYLE: Record<string, { stroke: string; width: number; dash?: string }> = {
  tren: { stroke: 'var(--road-tren)', width: 1, dash: '4 3' },
  terciaria: { stroke: 'var(--road-terciaria)', width: 0.9 },
  secundaria: { stroke: 'var(--road-secundaria)', width: 1.3 },
  primaria: { stroke: 'var(--road-primaria)', width: 1.8 },
  autovia: { stroke: 'var(--road-autovia)', width: 2.4 },
  rio: { stroke: 'var(--road-rio)', width: 2.2 },
};
const ORDER = ['tren', 'terciaria', 'secundaria', 'primaria', 'autovia', 'rio'];

interface Marker {
  key: string;
  x: number;
  y: number;
  icon: string;
  color: string;
  poi: Poi | null;
}

/** Mapa vectorial sin teselas: vías y puntos de interés de OpenStreetMap guardados en la app. */
@Component({
  selector: 'app-map',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Ic],
  template: `
    <h1>{{ t('map.titulo.mapaCercano') }}</h1>
    <p class="muted">{{ t('map.texto.serviciosYPuntosUtiles') }}</p>

    <div class="chips" [attr.aria-label]="t('map.aria.categorias')">
      @for (c of cats; track c.id) {
        <button [class.on]="selected().has(c.id)" [attr.aria-pressed]="selected().has(c.id)" (click)="toggle(c.id)">
          <app-ic [name]="c.icon" [size]="16" /> {{ c.label }} <span class="mini">({{ counts[c.id] || 0 }})</span>
        </button>
      }
    </div>

    <div class="row mt wrap">
      <button class="btn small" (click)="locate()"><app-ic name="pin" [size]="16" /> {{ t('map.boton.usarMiUbicacion') }}</button>
      <button class="btn small" [class.ghost]="!marking()" (click)="marking.set(!marking())">
        @if (marking()) { {{ t('map.boton.tocaElMapaPara') }} } @else { <app-ic name="home" [size]="16" /> {{ t('map.boton.marcarMiCasa') }} }
      </button>
      @if (store.state().homePos) { <button class="btn small ghost" (click)="clearHome()">{{ t('map.boton.quitarMiCasa') }}</button> }
      <button class="btn small ghost" (click)="recenter()">{{ t('map.boton.centrar') }}</button>
    </div>
    <p class="mini" role="status">{{ t('map.ayuda.distanciasDesde') }} <b>{{ refLabel() }}</b>. {{ msg() }}</p>

    <div class="mapbox">
      <svg [attr.viewBox]="'0 0 ' + w + ' ' + h" role="img" [attr.aria-label]="t('map.aria.mapaDeServiciosCercanos')"
        (pointerdown)="down($event)" (pointermove)="move($event)" (pointerup)="up($event)" (pointercancel)="up($event)"
        (wheel)="wheel($event)">
        <rect [attr.width]="w" [attr.height]="h" class="mapbg" />
        <g [attr.transform]="'translate(' + tx() + ' ' + ty() + ') scale(' + scale() + ')'">
          @for (k of kinds; track k.kind) {
            <path [attr.d]="k.d" fill="none" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"
              [style.stroke]="k.style.stroke" [attr.stroke-width]="k.style.width" [attr.stroke-dasharray]="k.style.dash ?? null" />
          }
        </g>
        @for (m of markers(); track m.key) {
          <g class="mk" [attr.transform]="'translate(' + m.x + ' ' + m.y + ')'" (pointerdown)="$event.stopPropagation()" (click)="pick(m)">
            <circle class="mk-dot" r="13" [style.fill]="m.color" stroke-width="1.5" />
            <svg x="-8" y="-8" width="16" height="16" class="mk-ic" viewBox="0 0 24 24" fill="none" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" [innerHTML]="glyph(m.icon)"></svg>
          </g>
        }
      </svg>
      <div class="zoom">
        <button (click)="zoomBy(1.4)" [attr.aria-label]="t('map.aria.acercar')">+</button>
        <button (click)="zoomBy(1 / 1.4)" [attr.aria-label]="t('map.aria.alejar')">−</button>
      </div>
      <div class="scalebar mini">{{ scaleLabel() }}</div>
    </div>

    @if (sel(); as s) {
      <div class="card alert info">
        <div class="row sb"><b>{{ icon(s.cat) }} {{ s.name || label(s.cat) }}</b><button class="btn small ghost" (click)="sel.set(null)">{{ t('map.boton.cerrar') }}</button></div>
        <p class="mini">{{ t('map.ayuda.aAl', { p0: label(s.cat), p1: fmt(s.dist), p2: s.dir }) }}</p>
        <a class="mini" [href]="osmLink(s)" target="_blank" rel="noopener noreferrer">{{ t('map.ayuda.abrirEnOpenstreetmapNecesita') }}</a>
      </div>
    }

    <h2>{{ t('map.subtitulo.masCercanos') }}</h2>
    <div class="card">
      @for (p of list(); track p.cat + p.name + p.lat + p.lon) {
        <button class="rowbtn" (click)="sel.set(p)">
          <span>{{ icon(p.cat) }} <b>{{ p.name || label(p.cat) }}</b></span>
          <span class="badge">{{ fmt(p.dist) }} {{ p.dir }}</span>
        </button>
      } @empty {
        <p class="muted">{{ t('map.texto.eligeAlMenosUna') }}</p>
      }
    </div>

    <p class="mini">{{ t('map.ayuda.datosColaboradoresDeOpenstreetma', { p0: meta.fecha }) }}</p>
  `,
})
export class MapScreen {
  protected readonly t = t;
  protected readonly store = inject(Store);
  protected readonly w = W;
  protected readonly h = H;
  protected readonly meta = OSM_META;
  protected readonly cats = POI_CATS;
  protected readonly counts = POIS.reduce<Record<string, number>>((a, p) => ((a[p[0]] = (a[p[0]] ?? 0) + 1), a), {});

  protected readonly selected = signal<ReadonlySet<string>>(new Set(['hospital', 'salud', 'farmacia', 'bomberos', 'policia', 'dea']));
  protected readonly marking = signal(false);
  protected readonly msg = signal('');
  protected readonly sel = signal<Poi | null>(null);
  private readonly userPos = signal<LatLon | null>(null);

  protected readonly scale = signal(0.22); // píxeles de la vista por metro
  protected readonly tx = signal(0);
  protected readonly ty = signal(0);

  /** Vías proyectadas en metros respecto al centro de Guadalajara, un único trazado por tipo. */
  protected readonly kinds = (() => {
    const byKind = new Map<string, string>();
    for (const { kind, pts } of decodeWays()) {
      let d = '';
      pts.forEach(([la, lo], i) => {
        const p = project({ lat: la, lon: lo }, CITY_CENTER);
        d += `${i ? 'L' : 'M'}${p.x.toFixed(0)} ${p.y.toFixed(0)}`;
      });
      byKind.set(kind, (byKind.get(kind) ?? '') + d);
    }
    return ORDER.filter((k) => byKind.has(k)).map((kind) => ({ kind, d: byKind.get(kind)!, style: KIND_STYLE[kind] }));
  })();

  /** Origen de las distancias: ubicación actual, si no, «mi casa», si no, el centro. */
  protected readonly origin = computed<LatLon>(() => this.userPos() ?? this.store.state().homePos ?? CITY_CENTER);
  protected readonly refLabel = computed(() =>
    this.userPos() ? t('map.texto.miUbicacion') : this.store.state().homePos ? t('map.texto.miCasa') : t('map.texto.elCentroDeGuadalajara'));

  protected readonly list = computed(() => nearest(this.origin(), this.selected(), 12));

  protected readonly markers = computed<Marker[]>(() => {
    const s = this.scale(), tx = this.tx(), ty = this.ty(), sel = this.selected();
    const out: Marker[] = [];
    for (const [cat, name, lat, lon] of POIS) {
      if (!sel.has(cat)) continue;
      const p = project({ lat, lon }, CITY_CENTER);
      const x = p.x * s + tx, y = p.y * s + ty;
      if (x < -20 || x > W + 20 || y < -20 || y > H + 20) continue;
      const c = catOf(cat);
      out.push({ key: `${cat}|${name}|${lat}|${lon}`, x, y, icon: c.icon, color: c.color,
        poi: { cat, name, lat, lon, dist: 0, dir: '' } });
      if (out.length >= 600) break;
    }
    const o = project(this.origin(), CITY_CENTER);
    out.push({ key: 'origen', x: o.x * s + tx, y: o.y * s + ty, icon: 'star', color: 'var(--poi-origen)', poi: null });
    return out;
  });

  protected readonly scaleLabel = computed(() => {
    const m = 100 / this.scale() * 1; // metros que caben en 100 unidades de vista
    const nice = m >= 1000 ? `${(Math.round(m / 100) / 10).toString().replace('.', ',')} km` : `${Math.round(m / 50) * 50 || 50} m`;
    return `── ${nice}`;
  });

  private drag: { x: number; y: number; moved: boolean; id: number } | null = null;

  constructor() {
    this.recenter();
  }

  private readonly sanitizer = inject(DomSanitizer);
  /** Dibujo SVG de un icono del catálogo para los marcadores (constante propia, no entrada externa). */
  protected glyph = (k: string): SafeHtml => this.sanitizer.bypassSecurityTrustHtml(iconPaths(k));
  protected icon = (c: string): string => catOf(c).icon;
  protected label = (c: string): string => catOf(c).label;
  protected fmt = formatDistance;

  protected toggle(id: string): void {
    const n = new Set(this.selected());
    if (n.has(id)) n.delete(id); else n.add(id);
    this.selected.set(n);
  }

  protected recenter(): void {
    const o = project(this.origin(), CITY_CENTER);
    this.tx.set(W / 2 - o.x * this.scale());
    this.ty.set(H / 2 - o.y * this.scale());
  }

  protected zoomBy(f: number, cx = W / 2, cy = H / 2): void {
    const s = this.scale(), ns = Math.min(3, Math.max(0.03, s * f));
    const k = ns / s;
    this.tx.set(cx - (cx - this.tx()) * k);
    this.ty.set(cy - (cy - this.ty()) * k);
    this.scale.set(ns);
  }

  protected wheel(ev: WheelEvent): void {
    ev.preventDefault();
    const r = (ev.currentTarget as SVGSVGElement).getBoundingClientRect();
    this.zoomBy(ev.deltaY < 0 ? 1.2 : 1 / 1.2, ((ev.clientX - r.left) / r.width) * W, ((ev.clientY - r.top) / r.height) * H);
  }

  protected down(ev: PointerEvent): void {
    this.drag = { x: ev.clientX, y: ev.clientY, moved: false, id: ev.pointerId };
  }

  protected move(ev: PointerEvent): void {
    const d = this.drag;
    if (!d || d.id !== ev.pointerId) return;
    const svg = ev.currentTarget as SVGSVGElement;
    const dx = ev.clientX - d.x, dy = ev.clientY - d.y;
    if (!d.moved && Math.hypot(dx, dy) < 4) return;
    if (!d.moved) svg.setPointerCapture(ev.pointerId);
    d.moved = true;
    const k = W / svg.getBoundingClientRect().width;
    this.tx.update((v) => v + dx * k);
    this.ty.update((v) => v + dy * k);
    d.x = ev.clientX; d.y = ev.clientY;
  }

  protected up(ev: PointerEvent): void {
    const d = this.drag;
    this.drag = null;
    if (!d || d.moved || !this.marking()) return;
    const svg = ev.currentTarget as SVGSVGElement;
    const r = svg.getBoundingClientRect();
    const vx = ((ev.clientX - r.left) / r.width) * W, vy = ((ev.clientY - r.top) / r.height) * H;
    const pos = unproject((vx - this.tx()) / this.scale(), (vy - this.ty()) / this.scale(), CITY_CENTER);
    this.store.setHomePos({ lat: +pos.lat.toFixed(5), lon: +pos.lon.toFixed(5) });
    this.userPos.set(null);
    this.marking.set(false);
    this.msg.set(t('map.texto.casaGuardadaSoloEn'));
  }

  protected clearHome(): void {
    this.store.setHomePos(null);
    this.msg.set('');
  }

  protected locate(): void {
    if (!('geolocation' in navigator)) { this.msg.set(t('map.texto.esteDispositivoNoOfrece')); return; }
    this.msg.set(t('map.texto.buscandoTuUbicacion'));
    navigator.geolocation.getCurrentPosition(
      (p) => {
        this.userPos.set({ lat: p.coords.latitude, lon: p.coords.longitude });
        this.msg.set(t('map.mensaje.precision', { p0: Math.round(p.coords.accuracy) }));
        this.recenter();
      },
      () => this.msg.set(t('map.texto.noSePudoObtener')),
      { enableHighAccuracy: false, timeout: 15000, maximumAge: 300000 },
    );
  }

  protected pick(m: Marker): void {
    if (!m.poi) return;
    const o = this.origin();
    const p = nearest(o, new Set([m.poi.cat]), 100000).find((x) => x.lat === m.poi!.lat && x.lon === m.poi!.lon && x.name === m.poi!.name);
    this.sel.set(p ?? m.poi);
  }

  protected osmLink(p: Poi): string {
    return `https://www.openstreetmap.org/?mlat=${p.lat}&mlon=${p.lon}#map=18/${p.lat}/${p.lon}`;
  }
}
