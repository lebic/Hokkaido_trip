import {
  Component,
  ElementRef,
  NgZone,
  OnDestroy,
  effect,
  inject,
  input,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import * as L from 'leaflet';
import type { Stage } from '../../core/trip-stages';

/** Point d'arrêt affiché sur la carte : une ville, et les étapes qui s'y terminent. */
interface MapStop {
  lat: number;
  lng: number;
  name: string;
  /** Numéros d'étape (1-based) rattachés à ce point. Vide = simple point de départ. */
  stages: number[];
  /** Index du point dans le tracé : le repère apparaît quand la ligne l'atteint. */
  pointIndex: number;
  marker?: L.Marker;
}

/** Jaune de la signalétique d'aéroport (même valeur que `--tb-sign`). */
const ROUTE_COLOR = '#ffcf33';

/**
 * Carte du voyage façon écran de suivi de vol : fond sombre, et le trajet complet
 * qui se trace en jaune d'étape en étape, un avion en tête. Les longs sauts (vols)
 * sont dessinés en arc. Les repères numérotés ouvrent l'étape.
 *
 * Le tracé est dérivé des `routeWaypoints` des étapes : aucune donnée en plus.
 */
@Component({
  selector: 'app-expedition-map',
  standalone: true,
  template: `
    <div class="tb-radar relative isolate overflow-hidden rounded-3xl border-[1.5px] border-[color:var(--tb-ink)] shadow-[var(--tb-shadow)]">
      <div #mapEl class="h-[21rem] w-full sm:h-[26rem]"></div>
      <div class="tb-radar-overlay" aria-hidden="true"></div>

      <!-- Bandeau d'écran : dernière étape atteinte par le tracé -->
      <p class="tb-radar-hud tb-mono absolute bottom-3 left-3 z-[460] flex max-w-[70%] items-center gap-2 rounded-md px-2.5 py-1.5 text-[0.66rem] font-semibold" aria-live="off">
        <span class="tb-radar-dot" aria-hidden="true"></span>
        <span class="truncate">{{ reached() }}</span>
      </p>

      <button
        type="button"
        (click)="replay()"
        class="tb-radar-replay tb-mono absolute right-3 top-3 z-[460] inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-[0.66rem] font-semibold"
      >
        <svg class="h-3 w-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M3 12a9 9 0 1 0 3-6.7" /><path d="M3 4v5h5" />
        </svg>
        {{ replayLabel() }}
      </button>
    </div>
  `,
})
export class ExpeditionMapComponent implements OnDestroy {
  readonly stages = input.required<Stage[]>();
  readonly replayLabel = input('Rejouer');
  /** Index (0-based) de l'étape dont on a touché le repère. */
  readonly stageSelected = output<number>();

  /** Dernier point atteint par le tracé, affiché dans le bandeau de l'écran. */
  protected readonly reached = signal('');

  private readonly mapEl = viewChild.required<ElementRef<HTMLDivElement>>('mapEl');
  private readonly host = inject(ElementRef<HTMLElement>).nativeElement as HTMLElement;
  private readonly zone = inject(NgZone);

  private map: L.Map | null = null;
  private layer: L.LayerGroup | null = null;
  private line: L.Polyline | null = null;
  private plane: L.Marker | null = null;
  private points: L.LatLng[] = [];
  private stops: MapStop[] = [];
  private frame = 0;
  private observer?: IntersectionObserver;
  private played = false;
  private animating = false;
  /** Zoom déclenché par l'animation elle-même (et non par l'utilisateur). */
  private flying = false;
  /** Jeton d'exécution : invalide une animation en cours quand on en relance une. */
  private run = 0;
  /** Cadre de la destination (les villes d'étape, hors point de départ). */
  private region: L.LatLngBounds | null = null;

  private readonly reducedMotion =
    typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

  constructor() {
    effect(() => {
      const stages = this.stages();
      const el = this.mapEl().nativeElement;
      untracked(() => this.zone.runOutsideAngular(() => this.render(el, stages)));
    });
  }

  ngOnDestroy(): void {
    cancelAnimationFrame(this.frame);
    this.observer?.disconnect();
    this.map?.remove();
    this.map = null;
  }

  /** Rejoue le tracé depuis le départ. */
  replay(): void {
    this.zone.runOutsideAngular(() => void this.play());
  }

  // ---------------------------------------------------------------- rendu

  private render(el: HTMLElement, stages: Stage[]): void {
    if (!this.map) {
      this.map = L.map(el, {
        zoomControl: false,
        attributionControl: true,
        scrollWheelZoom: false,
        zoomSnap: 0.25,
      });
      L.control.zoom({ position: 'bottomright' }).addTo(this.map);
      // Fond sombre façon écran de contrôle.
      const esri = 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas';
      L.tileLayer(`${esri}/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}`, {
        attribution: 'Tiles © Esri — Esri, HERE, Garmin, © OpenStreetMap contributors',
        maxZoom: 12,
      }).addTo(this.map);
      this.layer = L.layerGroup().addTo(this.map);
      // Un zoom en cours d'animation fausserait les distances : on termine le tracé.
      this.map.on('zoomstart', () => {
        if (this.animating && !this.flying) this.finish(true);
      });
    }

    this.run++;
    cancelAnimationFrame(this.frame);
    this.animating = false;
    this.flying = false;
    this.layer!.clearLayers();
    this.buildRoute(stages);
    if (this.points.length < 2) return;

    this.line = L.polyline(this.points, {
      color: ROUTE_COLOR,
      weight: 3,
      opacity: 1,
      lineCap: 'round',
      lineJoin: 'round',
      noClip: true,
      smoothFactor: 0,
      interactive: false,
    }).addTo(this.layer!);

    for (const stop of this.stops) {
      stop.marker = L.marker([stop.lat, stop.lng], {
        icon: this.stopIcon(stop),
        keyboard: stop.stages.length > 0,
        title: stop.name,
      }).addTo(this.layer!);
      if (stop.stages.length > 0) {
        stop.marker.on('click', () => this.zone.run(() => this.stageSelected.emit(stop.stages[0] - 1)));
      }
    }

    this.plane = L.marker(this.points[0], {
      icon: L.divIcon({
        className: '',
        iconSize: [0, 0],
        html:
          '<div class="tb-map-plane"><svg viewBox="0 0 24 24" width="26" height="26"><path d="M21.5 12c0-.8-.7-1.5-1.5-1.5h-5.2L9.5 3h-2l2.6 7.5H5.6L4 8.5H2.5l1 3.5-1 3.5H4l1.6-2h4.5L7.5 21h2l5.3-7.5H20c.8 0 1.5-.7 1.5-1.5z"/></svg></div>',
      }),
      interactive: false,
      keyboard: false,
      zIndexOffset: 1000,
    }).addTo(this.layer!);

    // Premier affichage : on attend que la carte soit visible pour lancer le tracé.
    if (this.played || this.reducedMotion || typeof IntersectionObserver === 'undefined') {
      this.reducedMotion ? this.finish() : void this.play();
      return;
    }
    this.showWholeRoute();
    this.draw(0);
    this.observer?.disconnect();
    this.observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          this.observer?.disconnect();
          void this.play();
        }
      },
      { threshold: 0.4 },
    );
    this.observer.observe(this.host);
  }

  /** Concatène les trajets des étapes en un seul tracé, et repère les villes d'étape. */
  private buildRoute(stages: Stage[]): void {
    const points: L.LatLng[] = [];
    const stops = new Map<string, MapStop>();
    const key = (lat: number, lng: number) => `${lat.toFixed(2)},${lng.toFixed(2)}`;

    for (const stage of stages) {
      const wps = stage.routeWaypoints;
      if (wps.length === 0) continue;

      for (const wp of wps) {
        const next = L.latLng(wp.lat, wp.lng);
        const prev = points[points.length - 1];
        if (!prev) {
          points.push(next);
          stops.set(key(wp.lat, wp.lng), { lat: wp.lat, lng: wp.lng, name: cleanName(wp.name), stages: [], pointIndex: 0 });
        } else if (!prev.equals(next, 1e-4)) {
          points.push(...arc(prev, next));
        }
      }

      const end = wps[wps.length - 1];
      const k = key(end.lat, end.lng);
      const stop = stops.get(k);
      if (stop) {
        stop.stages.push(stage.index + 1);
      } else {
        stops.set(k, {
          lat: end.lat,
          lng: end.lng,
          name: cleanName(end.name),
          stages: [stage.index + 1],
          pointIndex: points.length - 1,
        });
      }
    }

    this.points = points;
    this.stops = [...stops.values()];

    // La destination = les villes d'étape, sans le point de départ (souvent très loin).
    const away = this.stops.filter((stop) => stop.pointIndex > 0);
    this.region = away.length > 0 ? L.latLngBounds(away.map((stop) => [stop.lat, stop.lng])) : null;
  }

  private stopIcon(stop: MapStop): L.DivIcon {
    const label = stop.stages.length > 0 ? stop.stages.map(pad).join('·') : '';
    const pin = label
      ? `<span class="tb-map-pin">${label}</span>`
      : '<span class="tb-map-pin tb-map-pin-start"></span>';
    return L.divIcon({
      className: '',
      iconSize: [0, 0],
      html: `<div class="tb-map-stop${label ? ' is-stage' : ''}">${pin}<span class="tb-map-name">${escapeHtml(stop.name)}</span></div>`,
    });
  }

  // ------------------------------------------------------------ animation

  private showWholeRoute(): void {
    this.map!.fitBounds(L.latLngBounds(this.points), { padding: [44, 44], animate: false });
  }

  private regionView(): { center: L.LatLng; zoom: number } | null {
    if (!this.region) return null;
    const zoom = Math.min(this.map!.getBoundsZoom(this.region.pad(0.35)), 11);
    return { center: this.region.getCenter(), zoom };
  }

  /**
   * Joue le trajet en trois temps : le grand saut jusqu'à la destination (vue d'ensemble),
   * un zoom sur la région, puis les étapes une à une ; le retour se trace d'un trait.
   */
  private async play(): Promise<void> {
    if (!this.map || !this.line || this.points.length < 2) return;
    if (this.reducedMotion) {
      this.finish();
      return;
    }
    const run = ++this.run;
    cancelAnimationFrame(this.frame);
    this.played = true;
    this.animating = false;
    this.map.stop();
    this.showWholeRoute();
    this.draw(0);
    this.animating = true;

    const last = this.points.length - 1;
    const view = this.regionView();
    const zoomIn = !!view && view.zoom - this.map.getZoom() >= 1.25;
    // Premier et dernier point du tracé situés dans la région de destination.
    const inside = (p: L.LatLng) => !!this.region && this.region.pad(0.2).contains(p);
    let arrive = zoomIn ? this.points.findIndex(inside) : last;
    if (arrive < 0) arrive = last;
    let leave = last;
    while (zoomIn && leave > arrive && !inside(this.points[leave])) leave--;

    let lengths = this.cumulativeLengths();
    await this.animate(run, lengths, 0, lengths[arrive], clamp(lengths[arrive] * 6, 1800, 4200));
    if (run !== this.run || arrive === last) return this.end(run);

    this.flying = true;
    await new Promise<void>((resolve) => {
      this.map!.once('moveend', () => resolve());
      this.map!.flyTo(view!.center, view!.zoom, { duration: 1.6 });
    });
    this.flying = false;
    if (run !== this.run) return;

    lengths = this.cumulativeLengths();
    const local = lengths[leave] - lengths[arrive];
    await this.animate(run, lengths, lengths[arrive], lengths[leave], clamp(local * 5, 2600, 6500));
    if (run !== this.run) return;
    if (leave < last) await this.animate(run, lengths, lengths[leave], lengths[last], 900);
    this.end(run);
  }

  private end(run: number): void {
    if (run !== this.run) return;
    this.animating = false;
    this.draw(1);
  }

  /** Fait avancer le trait de `from` à `to` (en pixels le long du tracé) en `duration` ms. */
  private animate(run: number, lengths: number[], from: number, to: number, duration: number): Promise<void> {
    return new Promise((resolve) => {
      const total = lengths[lengths.length - 1] || 1;
      const start = performance.now();
      const tick = (now: number) => {
        if (run !== this.run) return resolve();
        const t = Math.min(1, (now - start) / duration);
        this.draw((from + (to - from) * t) / total, lengths);
        if (t < 1) this.frame = requestAnimationFrame(tick);
        else resolve();
      };
      this.frame = requestAnimationFrame(tick);
    });
  }

  /** Affiche le tracé complet, cadré sur la destination, sans animation. */
  private finish(keepView = false): void {
    this.run++;
    cancelAnimationFrame(this.frame);
    this.animating = false;
    this.played = true;
    if (!this.map || this.points.length < 2) return;
    if (!this.flying && !keepView) {
      const view = this.regionView();
      if (view) this.map.setView(view.center, view.zoom, { animate: false });
      else this.showWholeRoute();
    }
    this.flying = false;
    this.draw(1);
  }

  /** Longueur cumulée du tracé, en pixels, au zoom courant. */
  private cumulativeLengths(): number[] {
    const px = this.points.map((p) => this.map!.latLngToLayerPoint(p));
    const out = [0];
    for (let i = 1; i < px.length; i++) out.push(out[i - 1] + px[i].distanceTo(px[i - 1]));
    return out;
  }

  /** Positionne le trait, l'avion et les repères pour une progression t ∈ [0, 1] du tracé. */
  private draw(t: number, lengths = this.cumulativeLengths()): void {
    const path = this.line?.getElement() as SVGPathElement | undefined;
    if (path) {
      path.setAttribute('pathLength', '1');
      path.style.strokeDasharray = '1';
      path.style.strokeDashoffset = String(1 - t);
    }

    const total = lengths[lengths.length - 1];
    const reached = t * total;

    let latest: MapStop | null = null;
    for (const stop of this.stops) {
      const on = lengths[stop.pointIndex] <= reached + 0.5;
      stop.marker?.getElement()?.firstElementChild?.classList.toggle('is-on', on);
      if (on && (!latest || stop.pointIndex > latest.pointIndex)) latest = stop;
    }
    const label = latest ? (latest.stages.length > 0 ? `${pad(latest.stages[0])} · ` : '') + latest.name : '';
    if (label !== this.reached()) this.reached.set(label);

    const planeEl = this.plane?.getElement()?.firstElementChild as HTMLElement | null | undefined;
    if (!this.plane || !planeEl) return;
    if (t <= 0 || t >= 1) {
      planeEl.style.opacity = '0';
      return;
    }
    let i = 1;
    while (i < lengths.length - 1 && lengths[i] < reached) i++;
    const a = this.map!.latLngToLayerPoint(this.points[i - 1]);
    const b = this.map!.latLngToLayerPoint(this.points[i]);
    const span = lengths[i] - lengths[i - 1] || 1;
    const f = (reached - lengths[i - 1]) / span;
    const pos = L.point(a.x + (b.x - a.x) * f, a.y + (b.y - a.y) * f);
    this.plane.setLatLng(this.map!.layerPointToLatLng(pos));
    planeEl.style.opacity = '1';
    planeEl.style.setProperty('--heading', `${(Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI}deg`);
  }
}

function pad(value: number): string {
  return String(value).padStart(2, '0');
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** Les longs sauts (vols) sont tracés en arc ; les courts trajets restent droits. */
function arc(from: L.LatLng, to: L.LatLng): L.LatLng[] {
  const dLat = to.lat - from.lat;
  const dLng = to.lng - from.lng;
  const dist = Math.hypot(dLat, dLng);
  if (dist < 4) return [to];

  // Point de contrôle décalé perpendiculairement, toujours vers le nord.
  let nLat = -dLng;
  let nLng = dLat;
  if (nLat < 0) {
    nLat = -nLat;
    nLng = -nLng;
  }
  const bulge = 0.16;
  const cLat = (from.lat + to.lat) / 2 + nLat * bulge;
  const cLng = (from.lng + to.lng) / 2 + nLng * bulge;

  const steps = 28;
  const out: L.LatLng[] = [];
  for (let s = 1; s <= steps; s++) {
    const t = s / steps;
    const u = 1 - t;
    out.push(
      L.latLng(
        u * u * from.lat + 2 * u * t * cLat + t * t * to.lat,
        u * u * from.lng + 2 * u * t * cLng + t * t * to.lng,
      ),
    );
  }
  return out;
}

/** « Luxembourg (LUX) » → « Luxembourg » : le nom court suffit sur la carte. */
function cleanName(name: string): string {
  return name.replace(/\s*\(.*?\)\s*/g, ' ').trim();
}

function escapeHtml(text: string): string {
  return text.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}
