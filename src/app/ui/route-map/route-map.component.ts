import {
  Component,
  Input,
  ViewChild,
  ElementRef,
  AfterViewInit,
  OnChanges,
  SimpleChanges,
  OnDestroy,
  inject,
  effect,
  NgZone,
  signal,
  computed,
} from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import * as L from 'leaflet';
import { TranslationService } from '../../services/translation.service';

export interface RouteWaypoint {
  name: string;
  lat: number;
  lng: number;
  isStop?: boolean;
}

export type TransportMode = 'driving' | 'ferry' | 'flight' | 'train';

interface LegInfo {
  from: string;
  to: string;
  durationMin: number;
  overThreshold: boolean;
}

interface OsrmResponse {
  routes: Array<{
    legs: Array<{ duration: number; distance: number }>;
    geometry: { type: string; coordinates: [number, number][] };
  }>;
}

@Component({
  selector: 'app-route-map',
  standalone: true,
  templateUrl: './route-map.component.html',
})
export class RouteMapComponent implements AfterViewInit, OnChanges, OnDestroy {
  @Input() waypoints: RouteWaypoint[] = [];
  @Input() mode: TransportMode = 'driving';

  @ViewChild('mapEl') mapElRef!: ElementRef<HTMLDivElement>;

  private http = inject(HttpClient);
  private zone = inject(NgZone);

  protected readonly loading = signal(true);
  protected readonly legs = signal<LegInfo[]>([]);
  protected readonly hasLongLeg = computed(() => this.legs().some(l => l.overThreshold));
  protected readonly routeError = signal(false);

  private readonly translation = inject(TranslationService);
  protected readonly t = this.translation.t;

  constructor() {
    // Les bulles des marqueurs sont du HTML figé : on les redessine au changement de langue.
    let first = true;
    effect(() => {
      this.translation.locale();
      if (first) {
        first = false;
        return;
      }
      if (this.mapReady && this.map) void this.resetAndDraw();
    });
  }

  private map: L.Map | null = null;
  private routeLayer: L.LayerGroup | null = null;
  private mapReady = false;

  ngAfterViewInit(): void {
    this.mapReady = true;
    if (this.waypoints.length >= 2) {
      void this.initMap();
    }
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['waypoints'] && !changes['waypoints'].firstChange && this.mapReady) {
      void this.resetAndDraw();
    }
  }

  ngOnDestroy(): void {
    if (this.map) {
      this.map.remove();
      this.map = null;
    }
  }

  protected formatDuration(minutes: number): string {
    if (minutes < 0) return '—';
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    if (h === 0) return m + ' min';
    if (m === 0) return h + 'h';
    return h + 'h ' + m + 'min';
  }

  private async initMap(): Promise<void> {
    this.zone.runOutsideAngular(() => {
      this.map = L.map(this.mapElRef.nativeElement, {
        zoomControl: true,
        attributionControl: true,
        scrollWheelZoom: true,
      });
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
        maxZoom: 18,
      }).addTo(this.map);
      this.routeLayer = L.layerGroup().addTo(this.map);
    });
    await this.drawRoute();
  }

  private async resetAndDraw(): Promise<void> {
    this.zone.run(() => {
      this.loading.set(true);
      this.legs.set([]);
      this.routeError.set(false);
    });
    if (this.routeLayer) {
      this.routeLayer.clearLayers();
    }
    if (this.waypoints.length >= 2) {
      await this.drawRoute();
    } else {
      this.zone.run(() => this.loading.set(false));
    }
  }

  private async drawRoute(): Promise<void> {
    if (!this.map || !this.routeLayer || this.waypoints.length < 2) return;

    this.zone.runOutsideAngular(() => {
      this.addMarkers();
    });

    if (this.mode === 'ferry' || this.mode === 'flight') {
      this.zone.runOutsideAngular(() => {
        const latlngs = this.waypoints.map(wp => [wp.lat, wp.lng] as [number, number]);
        L.polyline(latlngs, {
          color: this.themeColor('--tb-accent'),
          weight: 3,
          dashArray: '10 8',
          opacity: 0.8,
        }).addTo(this.routeLayer!);
        this.fitBounds();
      });
      this.zone.run(() => {
        this.legs.set([{
          from: this.waypoints[0].name,
          to: this.waypoints[this.waypoints.length - 1].name,
          durationMin: -1,
          overThreshold: false,
        }]);
        this.loading.set(false);
      });
      return;
    }

    if (this.mode === 'train') {
      this.zone.runOutsideAngular(() => {
        const latlngs = this.waypoints.map(wp => [wp.lat, wp.lng] as [number, number]);
        L.polyline(latlngs, {
          color: this.themeColor('--tb-accent'),
          weight: 3,
          dashArray: '4 6',
          opacity: 0.9,
        }).addTo(this.routeLayer!);
        this.fitBounds();
      });
      this.zone.run(() => {
        this.legs.set([{
          from: this.waypoints[0].name,
          to: this.waypoints[this.waypoints.length - 1].name,
          durationMin: -1,
          overThreshold: false,
        }]);
        this.loading.set(false);
      });
      return;
    }

    // Driving: fetch OSRM route
    try {
      const coordStr = this.waypoints.map(wp => wp.lng + ',' + wp.lat).join(';');
      const url = 'https://router.project-osrm.org/route/v1/driving/' + coordStr + '?overview=full&geometries=geojson';
      const result = await firstValueFrom(this.http.get<OsrmResponse>(url));
      if (!result?.routes?.length) throw new Error('No route');
      const route = result.routes[0];
      this.zone.runOutsideAngular(() => {
        const latlngs = route.geometry.coordinates.map(
          ([lng, lat]) => [lat, lng] as [number, number],
        );
        L.polyline(latlngs, { color: this.themeColor('--tb-accent'), weight: 4.5, opacity: 0.9, lineCap: 'round', lineJoin: 'round' }).addTo(this.routeLayer!);
        this.fitBounds();
      });
      const legInfos: LegInfo[] = route.legs.map((leg, i) => ({
        from: this.waypoints[i].name,
        to: this.waypoints[i + 1].name,
        durationMin: Math.round(leg.duration / 60),
        overThreshold: leg.duration > 3 * 3600,
      }));
      this.zone.run(() => {
        this.legs.set(legInfos);
        this.loading.set(false);
      });
    } catch {
      this.zone.runOutsideAngular(() => {
        const latlngs = this.waypoints.map(wp => [wp.lat, wp.lng] as [number, number]);
        L.polyline(latlngs, { color: this.themeColor('--tb-accent'), weight: 3, dashArray: '6 6' }).addTo(this.routeLayer!);
        this.fitBounds();
      });
      this.zone.run(() => {
        this.routeError.set(true);
        this.loading.set(false);
      });
    }
  }

  private addMarkers(): void {
    const total = this.waypoints.length;
    this.waypoints.forEach((wp, i) => {
      const isFirst = i === 0;
      const isLast = i === total - 1;
      const isStop = wp.isStop;
      const ink = this.themeColor('--tb-ink');
      const bg = isFirst ? ink : isLast ? this.themeColor('--tb-accent') : isStop ? '#f59e0b' : ink;
      const label = isFirst ? 'D' : isLast ? 'A' : isStop ? '⏸' : '●';
      const stopBadge = isStop
        ? '<br><span style="font-size:11px;color:#92400e">' + this.t().map.suggestedStop + '</span>'
        : '';
      const icon = L.divIcon({
        className: '',
        html:
          '<div style="width:28px;height:28px;background:' + bg +
          ';border:3px solid white;border-radius:50%;display:flex;align-items:center;' +
          'justify-content:center;font-size:10px;font-weight:700;color:white;' +
          'box-shadow:0 3px 10px rgba(20,14,10,0.35);cursor:default;">' + label + '</div>',
        iconSize: [28, 28],
        iconAnchor: [14, 14],
        popupAnchor: [0, -16],
      });
      L.marker([wp.lat, wp.lng], { icon })
        .bindPopup('<strong style="font-size:13px">' + wp.name + '</strong>' + stopBadge)
        .addTo(this.routeLayer!);
    });
  }

  /** Couleur du thème du voyage courant (variables --tb-* posées sur :root). */
  private themeColor(name: string): string {
    const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
    return value || '#d2402a';
  }

  private fitBounds(): void {
    if (!this.map || !this.routeLayer) return;
    try {
      const layers = this.routeLayer.getLayers();
      if (layers.length) {
        const group = L.featureGroup(layers);
        this.map.fitBounds(group.getBounds().pad(0.25));
      }
    } catch { /* ignore */ }
  }
}
