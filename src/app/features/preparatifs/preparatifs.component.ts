import { Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { TranslationService } from '../../services/translation.service';
import { PreparatifsService } from '../../core/preparatifs.service';
import { RevealDirective } from '../../ui/reveal/reveal.directive';
import type { PrepGroup, PrepGroupKey, PrepItem } from '../../core/preparatifs';

const GROUP_ICON: Record<PrepGroupKey, string> = {
  transport: '🚆',
  stay: '🏨',
  activity: '🎌',
  document: '📄',
};

@Component({
  selector: 'app-preparatifs',
  standalone: true,
  imports: [RevealDirective],
  templateUrl: './preparatifs.component.html',
})
export class PreparatifsComponent {
  private readonly router = inject(Router);
  protected readonly translationService = inject(TranslationService);
  protected readonly prep = inject(PreparatifsService);

  // Délégations directes au service partagé (mêmes signaux).
  /** Filtre d'affichage : tout, ou seulement ce qu'il reste à faire. */
  protected readonly filter = signal<'all' | 'todo'>('all');
  protected readonly filters = ['all', 'todo'] as const;
  protected readonly todoCount = computed(() => this.prep.totalCount() - this.prep.doneCount());

  /** Groupes complets (compteurs) + items visibles selon le filtre. */
  protected readonly groups = computed(() =>
    this.prep.groups().map((group) => ({
      group,
      items: this.filter() === 'todo' ? group.items.filter((i) => !this.prep.isChecked(i.id)) : group.items,
    })),
  );
  protected readonly totalCount = this.prep.totalCount;
  protected readonly doneCount = this.prep.doneCount;
  protected readonly budgetTotal = this.prep.budgetTotal;
  protected readonly progressPercent = this.prep.progressPercent;

  /** Pourcentage affiché au centre de l'anneau d'avancement. */
  protected ringLabel(): string {
    return `${Math.round(this.progressPercent())}%`;
  }

  /** Chiffres du compteur à volets, sur deux positions minimum. */
  protected digits(value: number): string[] {
    return String(value).padStart(2, '0').split('');
  }

  protected groupIcon(key: PrepGroupKey): string {
    return GROUP_ICON[key];
  }

  protected groupLabel(key: PrepGroupKey): string {
    return this.translationService.t().preparatifs.groups[key];
  }

  protected groupDone(group: PrepGroup): number {
    return group.items.filter((i) => this.prep.isChecked(i.id)).length;
  }

  protected isChecked(id: string): boolean {
    return this.prep.isChecked(id);
  }

  protected toggle(id: string): void {
    this.prep.toggle(id);
  }

  protected goToStage(item: PrepItem): void {
    if (item.stageIndex !== null) {
      void this.router.navigate(['/stage', item.stageIndex]);
    }
  }

  protected revealDelay(index: number): number {
    return Math.min(index, 5) * 50;
  }
}
