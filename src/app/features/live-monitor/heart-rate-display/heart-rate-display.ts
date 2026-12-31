import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { LanguageService } from '../../../i18n/language-service';

@Component({
  selector: 'app-heart-rate-display',
  template: `
    <h2>{{ texts().live.heartRate }}</h2>
    <p>
      @if (beatsPerMinute(); as value) {
        <strong>{{ value }}</strong>
      } @else {
        <strong
          ><span aria-hidden="true">–</span
          ><span class="visually-hidden">{{ texts().live.noData }}</span></strong
        >
      }
      <abbr [title]="texts().live.beatsPerMinute">bpm</abbr>
    </p>
  `,
  styleUrl: './heart-rate-display.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HeartRateDisplay {
  protected readonly texts = inject(LanguageService).texts;
  readonly beatsPerMinute = input.required<number | null>();
}
