import { Component, Input, computed, inject, signal } from '@angular/core';
import { Heartbeat } from '../../models/pulsewatch.models';
import { ThemeService } from '../../services/theme.service';

export interface ChartPoint {
  x: number;
  y: number;
  time: string;
  latency: number;
  status: string;
  code: number;
}

@Component({
  selector: 'app-latency-chart',
  standalone: true,
  template: `
    <div class="relative w-full h-64 select-none">
      @if (points().length === 0) {
        <div class="h-full flex items-center justify-center text-xs text-slate-500">
          Awaiting heartbeat check data points...
        </div>
      } @else {
        <svg
          [attr.viewBox]="'0 0 ' + svgWidth + ' ' + svgHeight"
          class="w-full h-full overflow-visible"
          preserveAspectRatio="none"
        >
          <defs>
            <linearGradient id="latencyGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stop-color="#0ea5e9" stop-opacity="0.4" />
              <stop offset="95%" stop-color="#0ea5e9" stop-opacity="0.0" />
            </linearGradient>
          </defs>

          <!-- Horizontal Grid Lines & Y-Axis Labels -->
          @for (tick of yTicks(); track tick.label) {
            <line
              [attr.x1]="padLeft"
              [attr.x2]="svgWidth - padRight"
              [attr.y1]="tick.y"
              [attr.y2]="tick.y"
              [attr.stroke]="themeService.isDark() ? '#1e293b' : '#e2e8f0'"
              stroke-dasharray="3 3"
              stroke-width="1"
            />
            <text
              [attr.x]="padLeft - 8"
              [attr.y]="tick.y + 4"
              text-anchor="end"
              fill="#64748b"
              font-size="11"
            >
              {{ tick.label }}
            </text>
          }

          <!-- X-Axis Labels -->
          @for (xTick of xTicks(); track $index) {
            <text
              [attr.x]="xTick.x"
              [attr.y]="svgHeight - 6"
              text-anchor="middle"
              fill="#64748b"
              font-size="11"
            >
              {{ xTick.label }}
            </text>
          }

          <!-- Area Fill -->
          <path [attr.d]="areaPath()" fill="url(#latencyGradient)" />

          <!-- Stroke Line -->
          <path
            [attr.d]="linePath()"
            fill="none"
            stroke="#0ea5e9"
            stroke-width="2"
            stroke-linejoin="round"
            stroke-linecap="round"
          />

          <!-- Hover Guide Line & Active Dot -->
          @if (hoveredPoint()) {
            <line
              [attr.x1]="hoveredPoint()!.x"
              [attr.x2]="hoveredPoint()!.x"
              [attr.y1]="padTop"
              [attr.y2]="svgHeight - padBottom"
              [attr.stroke]="themeService.isDark() ? '#334155' : '#cbd5e1'"
              stroke-dasharray="3 3"
              stroke-width="1"
            />
            <circle
              [attr.cx]="hoveredPoint()!.x"
              [attr.cy]="hoveredPoint()!.y"
              r="5"
              fill="#0ea5e9"
              [attr.stroke]="themeService.isDark() ? '#0f172a' : '#ffffff'"
              stroke-width="2"
            />
          }

          <!-- Invisible Hover Targets -->
          @for (pt of points(); track $index) {
            <rect
              [attr.x]="pt.x - hitWidth() / 2"
              [attr.y]="padTop"
              [attr.width]="hitWidth()"
              [attr.height]="plotHeight"
              fill="transparent"
              class="cursor-crosshair"
              (mouseenter)="hoveredPoint.set(pt)"
              (mouseleave)="hoveredPoint.set(null)"
            />
          }
        </svg>

        <!-- Tooltip -->
        @if (hoveredPoint()) {
          <div
            class="absolute top-2 pointer-events-none z-20 p-3 bg-slate-900 border border-slate-700 rounded-lg shadow-xl text-xs space-y-1 min-w-[160px]"
            [style.left.%]="tooltipLeftPercent()"
            style="transform: translateX(-50%);"
          >
            <p class="font-semibold text-slate-200">{{ hoveredPoint()!.time }}</p>
            <p class="text-sky-400 font-bold">Latency: {{ hoveredPoint()!.latency }}ms</p>
            <p class="text-slate-400">
              Status: {{ hoveredPoint()!.status }} (HTTP {{ hoveredPoint()!.code }})
            </p>
          </div>
        }
      }
    </div>
  `,
})
export class LatencyChartComponent {
  protected themeService = inject(ThemeService);
  private readonly _heartbeats = signal<Heartbeat[]>([]);

  @Input() set heartbeats(value: Heartbeat[]) {
    this._heartbeats.set(value || []);
  }

  readonly svgWidth = 800;
  readonly svgHeight = 256;
  readonly padLeft = 52;
  readonly padRight = 16;
  readonly padTop = 14;
  readonly padBottom = 26;
  readonly plotWidth = this.svgWidth - this.padLeft - this.padRight;
  readonly plotHeight = this.svgHeight - this.padTop - this.padBottom;

  readonly hoveredPoint = signal<ChartPoint | null>(null);

  readonly maxLatency = computed(() => {
    const hbs = this._heartbeats();
    if (hbs.length === 0) return 100;
    const max = Math.max(...hbs.map((h) => h.responseTimeMs), 50);
    return Math.ceil(max / 50) * 50;
  });

  readonly points = computed<ChartPoint[]>(() => {
    const hbs = this._heartbeats();
    if (hbs.length === 0) return [];
    const max = this.maxLatency();
    const n = hbs.length;

    return hbs.map((hb, idx) => {
      const x =
        n === 1 ? this.padLeft + this.plotWidth / 2 : this.padLeft + (idx / (n - 1)) * this.plotWidth;
      const ratio = Math.min(1, Math.max(0, hb.responseTimeMs / max));
      const y = this.padTop + this.plotHeight - ratio * this.plotHeight;
      return {
        x,
        y,
        time: new Date(hb.checkedAt).toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        }),
        latency: hb.responseTimeMs,
        status: hb.status,
        code: hb.statusCode,
      };
    });
  });

  readonly hitWidth = computed(() => {
    const n = this.points().length;
    return n <= 1 ? this.plotWidth : Math.max(8, this.plotWidth / n);
  });

  readonly linePath = computed(() => {
    const pts = this.points();
    if (pts.length === 0) return '';
    return pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
  });

  readonly areaPath = computed(() => {
    const pts = this.points();
    if (pts.length === 0) return '';
    const baseY = this.padTop + this.plotHeight;
    const line = this.linePath();
    return `${line} L ${pts[pts.length - 1].x.toFixed(1)} ${baseY} L ${pts[0].x.toFixed(1)} ${baseY} Z`;
  });

  readonly yTicks = computed(() => {
    const max = this.maxLatency();
    const steps = 4;
    return Array.from({ length: steps + 1 }, (_, i) => {
      const val = Math.round((max / steps) * i);
      const y = this.padTop + this.plotHeight - (i / steps) * this.plotHeight;
      return { label: `${val}ms`, y };
    });
  });

  readonly xTicks = computed(() => {
    const pts = this.points();
    if (pts.length === 0) return [];
    const maxLabels = Math.min(6, pts.length);
    const result: Array<{ x: number; label: string }> = [];
    for (let i = 0; i < maxLabels; i++) {
      const idx =
        maxLabels === 1 ? 0 : Math.round((i / (maxLabels - 1)) * (pts.length - 1));
      result.push({ x: pts[idx].x, label: pts[idx].time });
    }
    return result;
  });

  readonly tooltipLeftPercent = computed(() => {
    const pt = this.hoveredPoint();
    if (!pt) return 50;
    const pct = (pt.x / this.svgWidth) * 100;
    return Math.min(85, Math.max(15, pct));
  });
}
