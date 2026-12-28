import { Directive, ElementRef, HostListener, inject, input } from '@angular/core';

/**
 * Incline légèrement une carte en 3D vers le pointeur, avec un reflet qui suit
 * la souris (voir `.tb-tilt` / `.tb-tilt-glare` dans styles.scss).
 * Inactive au tactile et quand l'utilisateur préfère réduire les animations.
 *
 * Usage : `<div appTilt>` ou `<div [appTilt]="8">` (amplitude en degrés).
 */
@Directive({
  selector: '[appTilt]',
  standalone: true,
  host: { class: 'tb-tilt' },
})
export class TiltDirective {
  private readonly el = inject(ElementRef<HTMLElement>).nativeElement as HTMLElement;

  /** Amplitude maximale de l'inclinaison, en degrés. */
  readonly appTilt = input<number | ''>(6);

  private readonly enabled =
    typeof matchMedia !== 'undefined' &&
    matchMedia('(hover: hover) and (pointer: fine)').matches &&
    !matchMedia('(prefers-reduced-motion: reduce)').matches;

  @HostListener('pointermove', ['$event'])
  protected onMove(event: PointerEvent): void {
    if (!this.enabled) return;
    const rect = this.el.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width;
    const y = (event.clientY - rect.top) / rect.height;
    const max = Number(this.appTilt()) || 6;
    const style = this.el.style;
    style.setProperty('--tilt-x', `${((0.5 - y) * max).toFixed(2)}deg`);
    style.setProperty('--tilt-y', `${((x - 0.5) * max).toFixed(2)}deg`);
    style.setProperty('--glare-x', `${(x * 100).toFixed(1)}%`);
    style.setProperty('--glare-y', `${(y * 100).toFixed(1)}%`);
    this.el.dataset['tilting'] = 'true';
  }

  @HostListener('pointerleave')
  protected onLeave(): void {
    const style = this.el.style;
    style.setProperty('--tilt-x', '0deg');
    style.setProperty('--tilt-y', '0deg');
    delete this.el.dataset['tilting'];
  }
}
