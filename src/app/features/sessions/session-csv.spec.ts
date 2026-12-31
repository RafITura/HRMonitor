import { RecordedEcgFrame, SessionChunk } from '../session-recording/recorded-session';
import { ecgCsv, heartRateCsv } from './session-csv';

const START_MS = Date.UTC(2027, 0, 1, 12);

function chunk(content: Partial<SessionChunk>): SessionChunk {
  return { sessionId: 'a', index: 0, heartRate: [], ecg: [], events: [], ...content };
}

function frame(elapsedMs: number, lastSampleTimeMs: number, samples: number[]): RecordedEcgFrame {
  return {
    receivedAtMs: START_MS + elapsedMs,
    lastSampleTimeMs,
    microvolts: Int32Array.from(samples),
  };
}

const ecgLines = (...ecg: RecordedEcgFrame[]): string[] =>
  ecgCsv([chunk({ ecg })], START_MS)
    .join('')
    .trim()
    .split('\n');

describe('heartRateCsv', () => {
  it('writes events, intervals and readings without intervals in order of time', () => {
    const reading = { hasSkinContact: null, beatIntervalsMs: [] };
    const csv = heartRateCsv(
      [
        chunk({
          events: [
            { atMs: START_MS, type: 'started' },
            { atMs: START_MS + 3_000, type: 'finished' },
          ],
          heartRate: [
            {
              receivedAtMs: START_MS + 1_000,
              beatsPerMinute: 72,
              hasSkinContact: true,
              beatIntervalsMs: [800, 812.5],
            },
            { ...reading, receivedAtMs: START_MS + 2_000, beatsPerMinute: 73 },
          ],
        }),
      ],
      START_MS,
    ).join('');
    expect(csv).toBe(
      [
        'time,elapsed_ms,event,beats_per_minute,skin_contact,beat_interval_ms,interval_error_ms,movement',
        '2027-01-01T12:00:00.000Z,0,started,,,,,',
        '2027-01-01T12:00:01.000Z,1000,,72,true,800.0,,',
        '2027-01-01T12:00:01.000Z,1000,,72,true,812.5,,',
        '2027-01-01T12:00:02.000Z,2000,,73,,,,',
        '2027-01-01T12:00:03.000Z,3000,finished,,,,,',
        '',
      ].join('\n'),
    );
  });
});

describe('heartRateCsv for an optical sensor', () => {
  it('writes pulse intervals with their error and movement', () => {
    const intervals = [
      { intervalMs: 810, errorEstimateMs: 12, hasMovement: false },
      { intervalMs: 650, errorEstimateMs: 300, hasMovement: true },
    ];
    const pulseIntervals = [{ receivedAtMs: START_MS + 500, intervals }];
    expect(heartRateCsv([chunk({ pulseIntervals })], START_MS).slice(1)).toEqual([
      '2027-01-01T12:00:00.500Z,500,,,,810,12,false\n',
      '2027-01-01T12:00:00.500Z,500,,,,650,300,true\n',
    ]);
  });
});

describe('ecgCsv', () => {
  it('spaces samples by the sensor clock, not by when they arrived', () => {
    const lines = ecgLines(frame(1_000, 50_000, [1, 2]), frame(1_400, 50_016, [3, -4]));
    expect(lines).toEqual([
      'elapsed_ms,microvolts',
      '992.3,1',
      '1000.0,2',
      '1008.0,3',
      '1016.0,-4',
    ]);
  });

  it('keeps a gap in the data as a gap in time', () => {
    const lines = ecgLines(frame(1_000, 50_000, [1]), frame(6_000, 55_000, [2, 3]));
    expect(lines.slice(1)).toEqual(['1000.0,1', '5992.3,2', '6000.0,3']);
  });

  it('follows the time of arrival when the sensor restarts its clock', () => {
    const lines = ecgLines(frame(1_000, 50_000, [1]), frame(9_000, 10, [2]));
    expect(lines.slice(1)).toEqual(['1000.0,1', '9000.0,2']);
  });
});
