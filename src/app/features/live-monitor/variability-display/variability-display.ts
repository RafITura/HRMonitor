import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { BeatVariability } from '../beat-variability';

@Component({
  selector: 'app-variability-display',
  template: `
    <h2>Zmienność rytmu, ostatnia minuta</h2>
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
      <p>Za mało danych. Wynik pojawi się po około 30 uderzeniach.</p>
    }
    <p>
      RMSSD pokazuje, jak bardzo różnią się kolejne odstępy, a SDNN, jak bardzo są rozrzucone. Ruch
      i nierówne uderzenia zawyżają wynik.
    </p>
  `,
  styleUrl: './variability-display.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class VariabilityDisplay {
  readonly variability = input.required<BeatVariability | null>();

  protected readonly rounded = computed(() => {
    const value = this.variability();
    return value && { rmssdMs: Math.round(value.rmssdMs), sdnnMs: Math.round(value.sdnnMs) };
  });
}
