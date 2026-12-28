import { Component, Input, computed, signal } from '@angular/core';
import { Heartbeat } from '../../models/pulsewatch.models';

@Component({
  selector: 'app-segmented-heartbeat-bar',
  standalone: true,
  template: `
    <div class="relative group">
      @if (hoveredPoint()) {
        <div
          class="absolute -top-12 left-1/2 -translate-x-1/2 px-2.5 py-1 rounded bg-slate-900 border border-slate-700 text-[11px] text-slate-200 shadow-xl pointer-events-none z-30 whitespace-nowrap flex items-center gap-2"
        >
          <span
            class="w-2 h-2 rounded-full"
            [class]="hoveredPoint()!.status === 'UP' ? 'bg-emerald-400' : 'bg-rose-500'"
          ></span>
          <span class="font-semibold">{{ hoveredPoint()!.status }}</span>
          <span class="text-slate-400">|</span>
          <span>{{ hoveredPoint()!.statusCode }}</span>
          <span class="text-slate-400">|</span>
          <span class="text-sky-400">{{ hoveredPoint()!.responseTimeMs }}ms</span>
          <span class="text-slate-400">|</span>
          <span class="text-slate-400">{{ formatTime(hoveredPoint()!.checkedAt) }}</span>
        </div>
      }

      <div class="flex items-center gap-[3px] h-6 py-1">
        @for (slot of emptySlots(); track $index) {
          <div class="flex-1 h-full rounded-sm bg-slate-800/40" title="No check record"></div>
        }

        @for (hb of paddedBars(); track hb._id) {
          <div
            (mouseenter)="hoveredPoint.set(hb)"
            (mouseleave)="hoveredPoint.set(null)"
            class="flex-1 h-full rounded-sm transition-all cursor-pointer hover:scale-y-125"
            [class]="
              hb.status === 'UP'
                ? 'bg-emerald-500/80 hover:bg-emerald-400'
                : 'bg-rose-500 hover:bg-rose-400'
            "
          ></div>
        }
      </div>
    </div>
  `,
})
export class SegmentedHeartbeatBarComponent {
  private readonly _heartbeats = signal<Heartbeat[]>([]);
  private readonly _barsCount = signal<number>(30);

  @Input() set heartbeats(value: Heartbeat[]) {
    this._heartbeats.set(value || []);
  }

  @Input() set barsCount(value: number) {
    this._barsCount.set(value || 30);
  }

  readonly hoveredPoint = signal<Heartbeat | null>(null);

  readonly paddedBars = computed(() => {
    const count = this._barsCount();
    return this._heartbeats().slice(-count);
  });

  readonly emptySlots = computed(() => {
    const emptyCount = Math.max(0, this._barsCount() - this.paddedBars().length);
    return Array.from({ length: emptyCount });
  });

  formatTime(iso: string): string {
    return new Date(iso).toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  }
}
