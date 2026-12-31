import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { PolarH10Connection } from '../../sensors/polar-h10/polar-h10-connection';
import { RecordingPanel } from '../session-recording/recording-panel/recording-panel';
import { BeatIntervalChart } from './beat-interval-chart/beat-interval-chart';
import { ConnectionBanner } from './connection-banner/connection-banner';
import { ConnectionControls } from './connection-controls/connection-controls';
import { describeConnection } from './connection-message';
import { EcgChart } from './ecg-chart/ecg-chart';
import { HeartRateDisplay } from './heart-rate-display/heart-rate-display';
import { LiveSignalStore } from './live-signal-store';
import { VariabilityDisplay } from './variability-display/variability-display';

@Component({
  selector: 'app-live-monitor-page',
  imports: [
    BeatIntervalChart,
    ConnectionBanner,
    ConnectionControls,
    EcgChart,
    HeartRateDisplay,
    RecordingPanel,
    VariabilityDisplay,
  ],
  providers: [LiveSignalStore],
  templateUrl: './live-monitor-page.html',
  styleUrl: './live-monitor-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LiveMonitorPage {
  protected readonly connection = inject(PolarH10Connection);
  protected readonly signals = inject(LiveSignalStore);

  protected readonly message = computed(() =>
    describeConnection({
      phase: this.connection.phase(),
      quality: this.signals.quality(),
      ecgStatus: this.connection.ecgStatus(),
      problem: this.connection.problem(),
    }),
  );
}
