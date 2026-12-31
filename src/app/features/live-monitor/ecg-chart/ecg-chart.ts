import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  computed,
  inject,
  input,
  viewChild,
} from '@angular/core';
import { StreamStatus } from '../../../sensors/polar/polar-connection';
import { EcgTimeline } from '../ecg-timeline';
import { EcgChartColors, INITIAL_VOLTAGE_RANGE, drawEcg, followVoltage } from './ecg-renderer';

const VISIBLE_MS = 5_000;

const STATUS_TEXT: Readonly<Record<StreamStatus, string>> = {
  off: 'EKG wyłączone',
  starting: 'Włączanie EKG',
  streaming: 'Siatka: 0,2 s w poziomie, 0,5 mV w pionie',
  unavailable: 'EKG niedostępne',
};

@Component({
  selector: 'app-ecg-chart',
  template: `
    <h2 id="ecg-heading">EKG, ostatnie 5 sekund</h2>
    <canvas #canvas role="img" aria-labelledby="ecg-heading" aria-describedby="ecg-status"></canvas>
    <p id="ecg-status">{{ statusText() }}</p>
  `,
  styleUrl: './ecg-chart.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EcgChart {
  readonly timeline = input.required<EcgTimeline>();
  readonly status = input.required<StreamStatus>();

  protected readonly statusText = computed(() => STATUS_TEXT[this.status()]);
  private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');
  private range = INITIAL_VOLTAGE_RANGE;

  constructor() {
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => this.startDrawing(destroyRef));
  }

  private startDrawing(destroyRef: DestroyRef): void {
    const canvas = this.canvas().nativeElement;
    const context = canvas.getContext('2d');
    if (!context) {
      console.error('Canvas drawing is not available, so ECG cannot be shown');
      return;
    }
    const colors = readColors(canvas);
    let frameId = 0;
    const drawFrame = (): void => {
      this.draw(canvas, context, colors);
      frameId = requestAnimationFrame(drawFrame);
    };
    drawFrame();
    destroyRef.onDestroy(() => cancelAnimationFrame(frameId));
  }

  private draw(
    canvas: HTMLCanvasElement,
    context: CanvasRenderingContext2D,
    colors: EcgChartColors,
  ): void {
    const size = { width: canvas.clientWidth, height: canvas.clientHeight };
    fitToScreenPixels(canvas, context);
    const visible = this.timeline().windowAt(performance.now(), VISIBLE_MS);
    this.range = followVoltage(this.range, visible);
    drawEcg(context, size, visible, this.range, colors);
  }
}

function readColors(element: HTMLElement): EcgChartColors {
  const styles = getComputedStyle(element);
  return {
    minorGrid: styles.getPropertyValue('--color-grid-minor'),
    majorGrid: styles.getPropertyValue('--color-grid-major'),
    trace: styles.getPropertyValue('--color-ink'),
  };
}

function fitToScreenPixels(canvas: HTMLCanvasElement, context: CanvasRenderingContext2D): void {
  const ratio = window.devicePixelRatio || 1;
  const width = Math.round(canvas.clientWidth * ratio);
  const height = Math.round(canvas.clientHeight * ratio);
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }
  context.setTransform(ratio, 0, 0, ratio, 0, 0);
}
