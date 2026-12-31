import { Texts } from '../../i18n/polish-texts';
import {
  ConnectionPhase,
  ConnectionProblem,
  StreamStatus,
} from '../../sensors/polar/polar-connection';
import {
  PMD_STATUS_INVALID_MEASUREMENT,
  PMD_STATUS_INVALID_STATE,
  PMD_STATUS_IN_CHARGER,
  PMD_STATUS_NOT_SUPPORTED,
} from '../../sensors/polar/polar-measurement-data';
import { PolarModelId } from '../../sensors/polar/polar-model';
import { StreamFailure } from '../../sensors/polar/stream-failure';
import { SignalQuality } from './live-signal-store';

export type MessageTone = 'info' | 'good' | 'warning';

export interface ConnectionMessage {
  readonly tone: MessageTone;
  readonly text: string;
}

export interface ConnectionSnapshot {
  readonly phase: ConnectionPhase;
  readonly quality: SignalQuality;
  /** `null` until a sensor is chosen. */
  readonly modelId: PolarModelId | null;
  readonly streamStatus: StreamStatus;
  readonly streamFailure: StreamFailure | null;
  /** Whether usable beat intervals have arrived lately. */
  readonly hasRecentBeats: boolean;
  readonly problem: ConnectionProblem | null;
}

type ConnectionTexts = Texts['connection'];

const info = (text: string): ConnectionMessage => ({ tone: 'info', text });
const good = (text: string): ConnectionMessage => ({ tone: 'good', text });
const warning = (text: string): ConnectionMessage => ({ tone: 'warning', text });

export function describeConnection(
  snapshot: ConnectionSnapshot,
  texts: ConnectionTexts,
): ConnectionMessage {
  switch (snapshot.phase) {
    case 'unsupported':
      return warning(texts.unsupported);
    case 'idle':
      return describeIdle(snapshot.problem, texts);
    case 'connecting':
      return info(texts.connecting);
    case 'reconnecting':
      return warning(
        snapshot.problem === 'pairing-needed'
          ? texts.hangsUp(pairingAdvice(snapshot, texts))
          : texts.reconnecting,
      );
    case 'stopping':
      return info(texts.stopping);
    case 'connected':
      return describeSignal(snapshot, texts);
  }
}

function describeIdle(
  problem: ConnectionProblem | null,
  texts: ConnectionTexts,
): ConnectionMessage {
  switch (problem) {
    case 'no-device-chosen':
      return info(texts.noDeviceChosen);
    case 'bluetooth-failed':
      return warning(texts.bluetoothFailed);
    case 'stream-may-be-running':
      return warning(texts.streamMayBeRunning);
    case 'pairing-needed':
    case null:
      return info(texts.idle);
  }
}

function describeSignal(snapshot: ConnectionSnapshot, texts: ConnectionTexts): ConnectionMessage {
  switch (snapshot.quality) {
    case 'waiting':
      return info(texts.waiting);
    case 'stale':
      return warning(texts.stale);
    case 'no-contact':
      return warning(isOptical(snapshot) ? texts.noContactArm : texts.noContactStrap);
    case 'live':
      if (isOptical(snapshot)) {
        return describePulseIntervals(snapshot, texts);
      }
      return snapshot.streamStatus === 'unavailable'
        ? warning(texts.withoutEcg(pairingAdvice(snapshot, texts)))
        : good(texts.live);
  }
}

function describePulseIntervals(
  snapshot: ConnectionSnapshot,
  texts: ConnectionTexts,
): ConnectionMessage {
  if (snapshot.streamStatus === 'unavailable') {
    if (snapshot.problem === 'pairing-needed') {
      return warning(texts.intervalsRefused(pairingAdvice(snapshot, texts)));
    }
    const { streamFailure } = snapshot;
    const detail = streamFailure ? ` (${streamFailure.detail})` : '';
    return warning(texts.withoutIntervals(pulseIntervalAdvice(streamFailure, texts)) + detail);
  }
  return snapshot.hasRecentBeats ? good(texts.live) : info(texts.intervalsSoon);
}

function pulseIntervalAdvice(failure: StreamFailure | null, { advice }: ConnectionTexts): string {
  switch (failure?.status) {
    case PMD_STATUS_IN_CHARGER:
      return advice.inCharger;
    case PMD_STATUS_INVALID_STATE:
      return advice.wrongMode;
    case PMD_STATUS_INVALID_MEASUREMENT:
    case PMD_STATUS_NOT_SUPPORTED:
      return advice.notSupported;
    default:
      return advice.acceptPairing;
  }
}

function pairingAdvice(snapshot: ConnectionSnapshot, { advice }: ConnectionTexts): string {
  return isOptical(snapshot) ? advice.pairOptical : advice.pairStrap;
}

function isOptical({ modelId }: ConnectionSnapshot): boolean {
  return modelId === 'verity-sense';
}
