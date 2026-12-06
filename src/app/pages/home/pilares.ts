import { ChangeDetectionStrategy, Component } from '@angular/core';
import { PILARES } from '../../core/data/profile';
import { Icon } from '../../shared/icon/icon';
import { Reveal, Spotlight } from '../../shared/motion/directives';

/** Cómo justifico un sistema: negocio, TIC, datos y análisis, al nivel crítico (marco del máster). */
@Component({
  selector: 'app-pilares',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Icon, Reveal, Spotlight],
  template: `
    <section class="section" id="pilares" aria-labelledby="pilares-title">
      <div class="container">
        <header class="section-head" appReveal>
          <h2 class="section-title" id="pilares-title">Cuatro pilares</h2>
          <p class="section-lead">{{ pilares.lead }}</p>
        </header>
        <div class="pilares">
          @for (p of pilares.items; track p.title; let i = $index) {
            <article class="domain spot" appSpotlight appReveal [revealIndex]="i">
              <div class="domain-icon"><app-icon [name]="p.icon" /></div>
              <h3>{{ p.title }}</h3>
              <p>{{ p.text }}</p>
            </article>
          }
        </div>
      </div>
    </section>
  `,
})
export class Pilares {
  protected readonly pilares = PILARES;
}
