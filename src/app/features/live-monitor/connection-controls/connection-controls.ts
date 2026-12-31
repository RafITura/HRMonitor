import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { ConnectionPhase } from '../../../sensors/polar-h10/polar-h10-connection';

@Component({
  selector: 'app-connection-controls',
  template: `
    @if (canStop()) {
      <button
        type="button"
        class="secondary"
        [disabled]="phase() === 'stopping'"
        (click)="stopRequested.emit()"
      >
        Zatrzymaj
      </button>
    } @else {
      <button
        type="button"
        [disabled]="phase() === 'unsupported'"
        (click)="connectRequested.emit()"
      >
        Połącz z H10
      </button>
    }
  `,
  styleUrl: './connection-controls.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConnectionControls {
  readonly phase = input.required<ConnectionPhase>();
  readonly connectRequested = output();
  readonly stopRequested = output();

  protected readonly canStop = computed(
    () => this.phase() !== 'idle' && this.phase() !== 'unsupported',
  );
}
