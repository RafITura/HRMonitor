import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { LanguageService } from '../../../i18n/language-service';
import { BeatVariability } from '../beat-variability';

@Component({
  selector: 'app-variability-display',
  template: `
    <h2>{{ texts().variability.heading }}</h2>
    @if (rounded(); as value) {
      <dl>
        <div>
          <dt>RMSSD</dt>
          <dd>{{ value.rmssdMs }} ms</dd>
        </div>
        <div>
          <dt>SDNN</dt>
          <dd>{{ value.sdnnMs }} ms</dd>
        </div>
      </dl>
    } @else {
      <p>{{ texts().variability.tooFewBeats }}</p>
    }
    <p>{{ texts().variability.explanation }}</p>
  `,
  styleUrl: './variability-display.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class VariabilityDisplay {
  protected readonly texts = inject(LanguageService).texts;
  readonly variability = input.required<BeatVariability | null>();

  protected readonly rounded = computed(() => {
    const value = this.variability();
    return value && { rmssdMs: Math.round(value.rmssdMs), sdnnMs: Math.round(value.sdnnMs) };
  });
}
