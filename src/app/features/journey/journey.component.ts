import { Component, computed, inject } from '@angular/core';
import { Router } from '@angular/router';
import { TravelService } from '../../services/travel.service';
import { TranslationService } from '../../services/translation.service';
import { RevealDirective } from '../../ui/reveal/reveal.directive';
import { MagneticDirective } from '../../ui/magnetic/magnetic.directive';
import { resolveCardImage } from '../../utils/card-images';
import { transportMeta, type CardTone, type Stage } from '../../core/trip-stages';
import type { TransportMode } from '../../ui/route-map/route-map.component';

interface ToneStyle {
  node: string;
  ring: string;
  chip: string;
}

const TONE_STYLES: Record<CardTone, ToneStyle> = {
  forest: { node: 'border-emerald-500 text-emerald-700', ring: 'ring-emerald-200', chip: 'text-emerald-700' },
  clay: { node: 'border-amber-500 text-amber-700', ring: 'ring-amber-200', chip: 'text-amber-700' },
  berry: { node: 'border-rose-500 text-rose-700', ring: 'ring-rose-200', chip: 'text-rose-700' },
};

@Component({
  selector: 'app-journey',
  standalone: true,
  imports: [RevealDirective, MagneticDirective],
  templateUrl: './journey.component.html',
})
export class JourneyComponent {
  private readonly router = inject(Router);
  protected readonly travelService = inject(TravelService);
  protected readonly translationService = inject(TranslationService);

  protected readonly stages = computed(() => this.travelService.stages());
  protected readonly hero = computed(() => this.travelService.tripHero());
  protected readonly travel = computed(() => this.travelService.currentTravelLocalized());

  protected openStage(index: number): void {
    void this.router.navigate(['/stage', index]);
  }

  protected backToTrips(): void {
    void this.router.navigate(['/voyages']);
  }

  protected tone(stage: Stage): ToneStyle {
    return TONE_STYLES[stage.tone];
  }

  protected transportIcon(mode: TransportMode | null): string | null {
    return transportMeta(mode)?.icon ?? null;
  }

  protected transportLabel(mode: TransportMode | null): string {
    const meta = transportMeta(mode);
    return meta ? this.translationService.t().transportModes[meta.key] : '';
  }

  protected imageSrc(stage: Stage): string {
    return resolveCardImage(`${stage.title} ${stage.chip}`, stage.image).src;
  }

  protected imageAlt(stage: Stage): string {
    return resolveCardImage(`${stage.title} ${stage.chip}`, stage.image).alt;
  }

  protected imagePosition(stage: Stage): string {
    return stage.image?.position ?? 'center 60%';
  }

  /** Délai en cascade pour l'apparition au scroll (plafonné). */
  protected revealDelay(index: number): number {
    return Math.min(index, 4) * 60;
  }

  private readonly photoRotations = ['-3deg', '2.2deg', '-1.6deg', '3deg', '-2.4deg', '1.6deg'];

  /** Légère inclinaison "photo collée" variant selon l'étape. */
  protected photoRotation(index: number): string {
    return this.photoRotations[index % this.photoRotations.length];
  }

  protected tapeRotation(index: number): string {
    return index % 2 === 0 ? '-24deg' : '18deg';
  }
}
