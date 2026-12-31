import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { LanguageService } from '../../i18n/language-service';
import { PolarConnection } from '../../sensors/polar/polar-connection';
import { LanguageSwitch } from '../../i18n/language-switch/language-switch';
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
    LanguageSwitch,
    RecordingPanel,
    VariabilityDisplay,
  ],
  providers: [LiveSignalStore],
  templateUrl: './live-monitor-page.html',
  styleUrl: './live-monitor-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LiveMonitorPage {
  protected readonly texts = inject(LanguageService).texts;
  protected readonly connection = inject(PolarConnection);
  protected readonly signals = inject(LiveSignalStore);

  protected readonly showsEcg = computed(() => this.connection.model()?.stream !== 'ppi');

  protected readonly message = computed(() =>
    describeConnection(
      {
        phase: this.connection.phase(),
        quality: this.signals.quality(),
        modelId: this.connection.model()?.id ?? null,
        streamStatus: this.connection.streamStatus(),
        streamFailure: this.connection.streamFailure(),
        hasRecentBeats: this.signals.hasRecentBeats(),
        problem: this.connection.problem(),
      },
      this.texts().connection,
    ),
  );
}
