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

const PAIRING_ADVICE =
  'Dodaj H10 w ustawieniach Bluetooth systemu i zaakceptuj parowanie albo wyłącz tryb bezpieczny H10 w aplikacji Polar Flow.';

const OPTICAL_PAIRING_ADVICE =
  'Sparuj go w ustawieniach Bluetooth systemu. Jeśli już tam jest, usuń go i dodaj ponownie.';

const info = (text: string): ConnectionMessage => ({ tone: 'info', text });
const good = (text: string): ConnectionMessage => ({ tone: 'good', text });
const warning = (text: string): ConnectionMessage => ({ tone: 'warning', text });

export function describeConnection(snapshot: ConnectionSnapshot): ConnectionMessage {
  switch (snapshot.phase) {
    case 'unsupported':
      return warning(
        'Ta przeglądarka nie obsługuje czujników Bluetooth. Otwórz aplikację przez https w Chrome na Androidzie lub Windowsie.',
      );
    case 'idle':
      return describeIdle(snapshot.problem);
    case 'connecting':
      return info('Łączenie z czujnikiem. Jeśli telefon zapyta o parowanie, zaakceptuj je.');
    case 'reconnecting':
      return warning(
        snapshot.problem === 'pairing-needed'
          ? `Czujnik od razu się rozłącza. ${snapshot.modelId === 'verity-sense' ? OPTICAL_PAIRING_ADVICE : PAIRING_ADVICE} Próbuję ponownie.`
          : 'Brak połączenia z czujnikiem. Próbuję połączyć ponownie. Sprawdź, czy nie używa go inna aplikacja.',
      );
    case 'stopping':
      return info('Zatrzymywanie. Nie zdejmuj jeszcze czujnika.');
    case 'connected':
      return describeSignal(snapshot);
  }
}

function describeIdle(problem: ConnectionProblem | null): ConnectionMessage {
  switch (problem) {
    case 'no-device-chosen':
      return info(
        'Nie wybrano czujnika. Załóż zwilżony pasek H10 albo włącz Verity Sense i spróbuj ponownie.',
      );
    case 'bluetooth-failed':
      return warning('Nie udało się użyć Bluetootha. Sprawdź, czy jest włączony i dozwolony.');
    case 'stream-may-be-running':
      return warning(
        'Czujnik nie potwierdził zakończenia pomiaru. Połącz i zatrzymaj jeszcze raz, zanim go zdejmiesz, bo bateria może się rozładować.',
      );
    case 'pairing-needed':
    case null:
      return info('Załóż zwilżony pasek H10 albo Verity Sense i połącz czujnik.');
  }
}

function describeSignal(snapshot: ConnectionSnapshot): ConnectionMessage {
  const isOptical = snapshot.modelId === 'verity-sense';
  switch (snapshot.quality) {
    case 'waiting':
      return info('Połączono. Czekam na tętno.');
    case 'stale':
      return warning('Czujnik przestał wysyłać dane.');
    case 'no-contact':
      return warning(
        isOptical
          ? 'Czujnik nie wykrywa tętna. Popraw jego położenie na ramieniu i zapnij go ciaśniej.'
          : 'Czujnik nie wykrywa tętna. Zwilż pasek i zapnij go ciaśniej.',
      );
    case 'live':
      if (isOptical) {
        return describePulseIntervals(snapshot);
      }
      return snapshot.streamStatus === 'unavailable'
        ? warning(
            `Tętno na żywo, ale bez EKG. ${PAIRING_ADVICE} Potem zatrzymaj i połącz ponownie.`,
          )
        : good('Na żywo');
  }
}

function describePulseIntervals(snapshot: ConnectionSnapshot): ConnectionMessage {
  if (snapshot.streamStatus === 'unavailable') {
    const { streamFailure } = snapshot;
    if (snapshot.problem === 'pairing-needed') {
      return warning(
        `Tętno na żywo, ale czujnik odmawia odstępów między uderzeniami. ${OPTICAL_PAIRING_ADVICE} Potem zatrzymaj i połącz ponownie.`,
      );
    }
    const detail = streamFailure ? ` (${streamFailure.detail})` : '';
    return warning(
      `Tętno na żywo, ale bez odstępów między uderzeniami. ${pulseIntervalAdvice(streamFailure)}${detail}`,
    );
  }
  return snapshot.hasRecentBeats
    ? good('Na żywo')
    : info(
        'Tętno na żywo. Odstępy między uderzeniami pojawią się po około 25 sekundach bez ruchu.',
      );
}

function pulseIntervalAdvice(failure: StreamFailure | null): string {
  switch (failure?.status) {
    case PMD_STATUS_IN_CHARGER:
      return 'Zdejmij czujnik z ładowarki, potem zatrzymaj i połącz ponownie.';
    case PMD_STATUS_INVALID_STATE:
      return 'Czujnik jest w innym trybie. Włącz tryb z diodą przy symbolu serca, potem zatrzymaj i połącz ponownie.';
    case PMD_STATUS_INVALID_MEASUREMENT:
    case PMD_STATUS_NOT_SUPPORTED:
      return 'Czujnik ich teraz nie udostępnia. Wyłącz go i włącz ponownie, a jeśli to nie pomoże, zaktualizuj go w aplikacji Polar Flow.';
    default:
      return 'Jeśli system prosi o dodanie czujnika, kliknij powiadomienie i zaakceptuj parowanie. Przez minutę próbuję ponownie. Jeśli to nie pomoże, zamknij Polar Flow, wyłącz i włącz czujnik, a potem połącz się jeszcze raz.';
  }
}
