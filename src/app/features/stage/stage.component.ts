import { Component, computed, effect, ElementRef, inject, input, signal, viewChild } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { TravelService } from '../../services/travel.service';
import { TranslationService } from '../../services/translation.service';
import { RouteMapComponent } from '../../ui/route-map/route-map.component';
import { resolveCardImage } from '../../utils/card-images';
import { transportMeta, type Stage, type StageItem } from '../../core/trip-stages';
import type { TransportMode } from '../../ui/route-map/route-map.component';
import { PreparatifsService } from '../../core/preparatifs.service';
import type { PrepItem } from '../../core/preparatifs';

type TabKey = 'programme' | 'transport' | 'stay' | 'book';

interface StageTab {
  key: TabKey;
  label: string;
  /** Nombre d'éléments restant à traiter (onglet « À réserver »). */
  badge: number;
}

/** Glissement horizontal minimal (px) pour changer d'étape. */
const SWIPE_MIN = 70;

@Component({
  selector: 'app-stage',
  standalone: true,
  imports: [RouteMapComponent, RouterLink],
  templateUrl: './stage.component.html',
})
export class StageComponent {
  private readonly router = inject(Router);
  protected readonly travelService = inject(TravelService);
  protected readonly translationService = inject(TranslationService);
  protected readonly prep = inject(PreparatifsService);

  /** Index de l'étape, lié au paramètre de route `:index`. */
  readonly index = input<string>('0');

  private readonly idx = computed(() => {
    const n = Number.parseInt(this.index(), 10);
    return Number.isFinite(n) ? n : 0;
  });

  protected readonly stages = computed(() => this.travelService.stages());
  protected readonly stage = computed(() => this.travelService.stageAt(this.idx()));

  /** Ce qu'il reste à réserver pour cette étape (synchronisé avec Préparatifs). */
  protected readonly bookings = computed<PrepItem[]>(() => this.prep.itemsForStage(this.idx()));
  /** Infos décisionnelles du séjour de cette étape (budget, options, priorité). */
  protected readonly stayInfo = computed<PrepItem | null>(
    () => this.bookings().find((b) => b.group === 'stay') ?? null,
  );

  // ---- Onglets : seules les sections qui existent pour l'étape sont proposées ----
  protected readonly tabs = computed<StageTab[]>(() => {
    const s = this.stage();
    if (!s) return [];
    const t = this.translationService.t().stage;
    const list: StageTab[] = [];
    if (s.programmeSections.length > 0) list.push({ key: 'programme', label: t.programme, badge: 0 });
    if (s.transportSections.length > 0 || s.hasRoute) list.push({ key: 'transport', label: t.transport, badge: 0 });
    if (s.location || s.accommodation) list.push({ key: 'stay', label: t.accommodation, badge: 0 });
    if (this.bookings().length > 0) {
      const left = this.bookings().filter((b) => !this.prep.isChecked(b.id)).length;
      list.push({ key: 'book', label: t.tabBook, badge: left });
    }
    return list;
  });

  private readonly pickedTab = signal<TabKey | null>(null);

  /** Onglet affiché : celui choisi s'il existe pour cette étape, sinon le premier. */
  protected readonly tab = computed<TabKey | null>(() => {
    const keys = this.tabs().map((t) => t.key);
    const picked = this.pickedTab();
    return picked && keys.includes(picked) ? picked : (keys[0] ?? null);
  });

  protected selectTab(key: TabKey): void {
    this.pickedTab.set(key);
  }

  /** Flèches gauche / droite dans la barre d'onglets. */
  protected onTabKey(event: KeyboardEvent): void {
    if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
    const keys = this.tabs().map((t) => t.key);
    const current = keys.indexOf(this.tab() as TabKey);
    const next = (current + (event.key === 'ArrowRight' ? 1 : -1) + keys.length) % keys.length;
    this.pickedTab.set(keys[next]);
    event.preventDefault();
    const list = event.currentTarget as HTMLElement;
    queueMicrotask(() => list.querySelector<HTMLElement>('[aria-selected="true"]')?.focus());
  }

  // ---- Navigation entre étapes ----
  /** Sens du dernier changement d'étape (1 = suivante, -1 = précédente) : oriente l'animation. */
  protected readonly dir = signal<1 | -1>(1);
  private readonly strip = viewChild<ElementRef<HTMLElement>>('strip');

  constructor() {
    effect(() => {
      const s = this.stage();
      if (!s) return;
      this.travelService.rememberStage(s.index);
      // Garde la pastille de l'étape courante visible dans la bande défilante.
      const strip = this.strip()?.nativeElement;
      if (!strip) return;
      queueMicrotask(() => {
        const current = strip.querySelector<HTMLElement>('[aria-current="true"]');
        if (!current || strip.scrollWidth <= strip.clientWidth) return;
        strip.scrollTo({
          left: current.offsetLeft - (strip.clientWidth - current.clientWidth) / 2,
          behavior: 'smooth',
        });
      });
    });
  }

  protected readonly prev = computed<Stage | null>(() => {
    const i = this.idx();
    return i > 0 ? this.travelService.stageAt(i - 1) : null;
  });

  protected readonly next = computed<Stage | null>(() => {
    const i = this.idx();
    return i < this.stages().length - 1 ? this.travelService.stageAt(i + 1) : null;
  });

  protected goHome(): void {
    void this.router.navigate(['/accueil']);
  }

  protected goToPreparatifs(): void {
    void this.router.navigate(['/preparatifs']);
  }

  protected goToStage(index: number, scrollTop = true): void {
    if (index === this.idx()) return;
    this.dir.set(index > this.idx() ? 1 : -1);
    void this.router.navigate(['/stage', index]);
    if (scrollTop) window.scrollTo({ top: 0 });
  }

  // ---- Glisser pour changer d'étape (tactile) ----
  private touchStart: { x: number; y: number } | null = null;

  protected onTouchStart(event: TouchEvent): void {
    const target = event.target as HTMLElement;
    // La carte et les zones défilantes gardent leurs propres gestes.
    if (event.touches.length !== 1 || target.closest('.leaflet-container, [data-no-swipe]')) {
      this.touchStart = null;
      return;
    }
    this.touchStart = { x: event.touches[0].clientX, y: event.touches[0].clientY };
  }

  protected onTouchEnd(event: TouchEvent): void {
    const start = this.touchStart;
    this.touchStart = null;
    if (!start) return;
    const dx = event.changedTouches[0].clientX - start.x;
    const dy = event.changedTouches[0].clientY - start.y;
    if (Math.abs(dx) < SWIPE_MIN || Math.abs(dx) < Math.abs(dy) * 2) return;
    const target = dx < 0 ? this.next() : this.prev();
    if (target) this.goToStage(target.index, false);
  }

  // ---- Présentation ----
  protected transportLabel(mode: TransportMode | null): string {
    const meta = transportMeta(mode);
    return meta ? this.translationService.t().transportModes[meta.key] : '';
  }

  protected transportIcon(mode: TransportMode | null): string | null {
    return transportMeta(mode)?.icon ?? null;
  }

  /** Mots du titre, animés un à un sur la bannière. */
  protected words(text: string): string[] {
    return text.split(/\s+/);
  }

  protected pad(value: number): string {
    return String(value).padStart(2, '0');
  }

  protected imageSrc(stage: Stage): string {
    return resolveCardImage(`${stage.title} ${stage.chip}`, stage.image).src;
  }

  protected imageAlt(stage: Stage): string {
    return resolveCardImage(`${stage.title} ${stage.chip}`, stage.image).alt;
  }

  protected imagePosition(stage: Stage): string {
    return stage.image?.position ?? 'center 55%';
  }

  protected itemText(item: string | StageItem): string {
    return typeof item === 'string' ? item : item.text;
  }

  protected itemUrl(item: string | StageItem): string | null {
    return typeof item === 'string' ? null : (item.url ?? null);
  }
}
