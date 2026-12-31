import {
  ConnectionPhase,
  ConnectionProblem,
  EcgStatus,
} from '../../sensors/polar-h10/polar-h10-connection';
import { SignalQuality } from './live-signal-store';

export type MessageTone = 'info' | 'good' | 'warning';

export interface ConnectionMessage {
  readonly tone: MessageTone;
  readonly text: string;
}

export interface ConnectionSnapshot {
  readonly phase: ConnectionPhase;
  readonly quality: SignalQuality;
  readonly ecgStatus: EcgStatus;
  readonly problem: ConnectionProblem | null;
}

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
      return info('Łączenie z H10. Jeśli telefon zapyta o parowanie, zaakceptuj je.');
    case 'reconnecting':
      return warning(
        'Brak połączenia z H10. Próbuję połączyć ponownie. Sprawdź, czy inna aplikacja nie używa czujnika.',
      );
    case 'stopping':
      return info('Zatrzymywanie. Nie zdejmuj jeszcze paska.');
    case 'connected':
      return describeSignal(snapshot.quality, snapshot.ecgStatus);
  }
}

function describeIdle(problem: ConnectionProblem | null): ConnectionMessage {
  switch (problem) {
    case 'no-device-chosen':
      return info(
        'Nie wybrano czujnika. Załóż zwilżony pasek, żeby H10 się włączył, i spróbuj ponownie.',
      );
    case 'bluetooth-failed':
      return warning('Nie udało się użyć Bluetootha. Sprawdź, czy jest włączony i dozwolony.');
    case 'ecg-may-be-running':
      return warning(
        'H10 nie potwierdził wyłączenia EKG. Połącz i zatrzymaj jeszcze raz, zanim zdejmiesz pasek, bo bateria może się rozładować.',
      );
    case null:
      return info('Zwilż pasek, załóż go i połącz się z H10.');
  }
}

function describeSignal(quality: SignalQuality, ecgStatus: EcgStatus): ConnectionMessage {
  switch (quality) {
    case 'waiting':
      return info('Połączono. Czekam na tętno.');
    case 'stale':
      return warning('H10 przestał wysyłać dane.');
    case 'no-contact':
      return warning('Czujnik nie wykrywa tętna. Zwilż pasek i zapnij go ciaśniej.');
    case 'live':
      return ecgStatus === 'unavailable'
        ? warning('Tętno na żywo. Nie udało się włączyć EKG.')
        : good('Na żywo');
  }
}
