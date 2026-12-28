import { Component, computed, input } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { cva } from 'class-variance-authority';

const navLinkStyles = cva(
  'text-[color:var(--tb-muted)] transition-colors duration-200 hover:text-[color:var(--tb-ink)] data-[active=true]:text-[color:var(--tb-accent-strong)] data-[active=true]:bg-[color:var(--tb-accent-soft)]',
  {
    variants: {
      variant: {
        /** Lien de la capsule du haut (bureau). */
        pill: 'inline-block rounded-full px-4 py-2 text-[0.88rem] font-medium hover:bg-black/[0.04] data-[active=true]:font-semibold',
        /** Onglet de la barre du bas (mobile) : icône au-dessus du libellé. */
        tab: 'flex flex-col items-center justify-center gap-1 rounded-[1.2rem] px-2 py-2 text-[0.68rem] font-semibold tracking-wide'
      }
    },
    defaultVariants: {
      variant: 'pill'
    }
  }
);

@Component({
  selector: 'app-nav-link',
  standalone: true,
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './nav-link.component.html'
})
export class NavLinkComponent {
  to = input.required<string>();
  exact = input<boolean>(true);
  variant = input<'pill' | 'tab'>('pill');
  /** Force l'état actif (ex. page d'étape rattachée à l'itinéraire). */
  active = input<boolean>(false);
  className = input<string>('');

  readonly classes = computed(() => {
    const base = navLinkStyles({ variant: this.variant() });
    const extra = this.className().trim();
    return extra ? `${base} ${extra}` : base;
  });
}
