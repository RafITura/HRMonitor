import { ECG_SAMPLE_RATE_HZ, EcgFrame } from './polar-measurement-data';

const NOMINAL_STEP_MS = 1000 / ECG_SAMPLE_RATE_HZ;
/** The sensor clock may differ from nominal by a few percent; more than this is lost data. */
const MAX_EXTRA_SAMPLES = 10;

/** The time between samples of a frame, given the sensor time at which the previous one ended. */
export function ecgSampleStepMs(
  frame: Pick<EcgFrame, 'lastSampleTimeMs'> & { readonly microvolts: ArrayLike<number> },
  previousFrameTimeMs: number | null,
): number {
  if (previousFrameTimeMs === null) {
    return NOMINAL_STEP_MS;
  }
  const elapsedMs = frame.lastSampleTimeMs - previousFrameTimeMs;
  const extraSamples = elapsedMs / NOMINAL_STEP_MS - frame.microvolts.length;
  return extraSamples > MAX_EXTRA_SAMPLES ? NOMINAL_STEP_MS : elapsedMs / frame.microvolts.length;
}
