import { DOCUMENT, DestroyRef, Injectable, computed, inject, signal } from '@angular/core';
import { toObservable } from '@angular/core/rxjs-interop';
import { Subscription, filter, fromEvent, interval, merge } from 'rxjs';
import { ConnectionPhase, PolarConnection } from '../../sensors/polar/polar-connection';
import { SessionDatabase } from './session-database';
import { SessionDraft } from './session-draft';

export type RecorderState = 'idle' | 'starting' | 'recording' | 'saving';

export type RecordingProblem = 'storage-full' | 'storage-failed';

/** At most this much is lost when the page is closed or crashes. */
export const SAVE_INTERVAL_MS = 10_000;

/** Records the sensor data to this device. It keeps recording when the screen changes. */
@Injectable({ providedIn: 'root' })
export class SessionRecorder {
  private readonly connection = inject(PolarConnection);
  private readonly database = inject(SessionDatabase);
  private readonly document = inject(DOCUMENT);

  private readonly recorderState = signal<RecorderState>('idle');
  private readonly problemState = signal<RecordingProblem | null>(null);
  private readonly draft = signal<SessionDraft | null>(null);
  private subscriptions = new Subscription();

  readonly state = this.recorderState.asReadonly();
  readonly problem = this.problemState.asReadonly();
  readonly activeSessionId = computed(() => this.draft()?.id ?? null);
  readonly startedAtMs = computed(() => this.draft()?.startedAtMs ?? null);
  readonly canStart = computed(
    () => this.state() === 'idle' && this.connection.phase() === 'connected',
  );

  constructor() {
    const phases = toObservable(this.connection.phase).subscribe((phase) => this.follow(phase));
    inject(DestroyRef).onDestroy(() => {
      phases.unsubscribe();
      this.subscriptions.unsubscribe();
    });
  }

  async start(): Promise<void> {
    const model = this.connection.model();
    if (!model || !this.canStart()) {
      return;
    }
    const draft = new SessionDraft(crypto.randomUUID(), Date.now(), model.id);
    this.problemState.set(null);
    this.recorderState.set('starting');
    this.draft.set(draft);
    this.collect(draft);
    void this.database.requestPersistence();
    await this.save(draft);
    if (this.draft() !== draft) {
      return; // Saving failed.
    }
    this.recorderState.set('recording');
    if (this.connection.phase() === 'idle') {
      await this.finish();
    }
  }

  async finish(): Promise<void> {
    const draft = this.draft();
    if (!draft || this.state() !== 'recording') {
      return;
    }
    this.recorderState.set('saving');
    this.subscriptions.unsubscribe();
    try {
      await this.database.save(draft.finish(Date.now()));
      this.reset();
    } catch (error) {
      this.fail(error);
    }
  }

  private collect(draft: SessionDraft): void {
    const pageHidden$ = fromEvent(this.document, 'visibilitychange').pipe(
      filter(() => this.document.visibilityState === 'hidden'),
    );
    this.subscriptions = new Subscription();
    this.subscriptions.add(
      this.connection.heartRate$.subscribe((reading) => draft.addHeartRate(reading, Date.now())),
    );
    this.subscriptions.add(
      this.connection.ecg$.subscribe((frame) => draft.addEcg(frame, Date.now())),
    );
    this.subscriptions.add(
      this.connection.pulseIntervals$.subscribe((intervals) =>
        draft.addPulseIntervals(intervals, Date.now()),
      ),
    );
    // A hidden page may be closed by the system without any further notice.
    this.subscriptions.add(
      merge(interval(SAVE_INTERVAL_MS), pageHidden$).subscribe(() => void this.save(draft)),
    );
  }

  private follow(phase: ConnectionPhase): void {
    if (phase === 'idle') {
      void this.finish();
    } else if (phase === 'connected' || phase === 'reconnecting') {
      this.draft()?.setConnected(phase === 'connected', Date.now());
    }
  }

  private async save(draft: SessionDraft): Promise<void> {
    try {
      await this.database.save(draft.takeUpdate(Date.now()));
    } catch (error) {
      if (this.draft() === draft) {
        this.fail(error);
      }
    }
  }

  /** Data saved earlier stays available as an interrupted session. */
  private fail(error: unknown): void {
    console.error('The session could not be saved', error);
    const isFull = error instanceof DOMException && error.name === 'QuotaExceededError';
    this.problemState.set(isFull ? 'storage-full' : 'storage-failed');
    this.reset();
  }

  private reset(): void {
    this.subscriptions.unsubscribe();
    this.draft.set(null);
    this.recorderState.set('idle');
  }
}
