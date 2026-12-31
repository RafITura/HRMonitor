import { TimeoutError } from 'rxjs';

/** The sensor answered a command with an error status. */
export class CommandRefusedError extends Error {
  constructor(
    command: string,
    readonly status: number,
  ) {
    super(`The sensor refused to ${command} (status ${status})`);
  }
}

/** Why ECG or PPI could not be started. */
export interface StreamFailure {
  /** The sensor's own status code, or `null` when it did not answer with one. */
  readonly status: number | null;
  /** Technical detail to show, so that a person can report it. */
  readonly detail: string;
}

export function toStreamFailure(error: unknown): StreamFailure {
  if (error instanceof CommandRefusedError) {
    return { status: error.status, detail: `status ${error.status}` };
  }
  if (error instanceof TimeoutError) {
    return { status: null, detail: 'timeout' };
  }
  const detail = error instanceof Error ? `${error.name}: ${error.message}` : String(error);
  return { status: null, detail };
}
