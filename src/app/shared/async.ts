import { firstValueFrom, from, timeout } from 'rxjs';

/** Rejects with a TimeoutError when the promise does not settle in time. */
export function withTimeout<T>(promise: Promise<T>, milliseconds: number): Promise<T> {
  return firstValueFrom(from(promise).pipe(timeout(milliseconds)));
}

/** Waits for the given time, or returns early when the signal is aborted. */
export function delay(milliseconds: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve) => {
    if (signal.aborted) {
      resolve();
      return;
    }
    const finish = (): void => {
      clearTimeout(timer);
      signal.removeEventListener('abort', finish);
      resolve();
    };
    const timer = setTimeout(finish, milliseconds);
    signal.addEventListener('abort', finish);
  });
}
