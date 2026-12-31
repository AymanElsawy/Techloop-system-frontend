import { Component, computed, input } from '@angular/core';

/** Bar colour: reached / halfway / below. */
export function barClass(progress: number): string {
  if (progress >= 100) return 'bg-yale-blue';
  if (progress >= 50) return 'bg-soft-apricot-300';
  return 'bg-vibrant-coral-400';
}

/** Progress bar shared between the targets table and the rep dashboard card. */
@Component({
  selector: 'app-target-bar',
  template: `
    <div class="mt-1 flex items-center gap-2">
      <div
        class="h-2 flex-1 overflow-hidden rounded-full bg-alabaster-grey-800"
        role="progressbar"
        [attr.aria-valuenow]="progress()"
        aria-valuemin="0"
        aria-valuemax="100"
        [attr.aria-label]="label() || null"
      >
        <div
          class="h-full rounded-full"
          [class]="color()"
          [style.width.%]="width()"
        ></div>
      </div>
      <span class="min-w-10 shrink-0 text-end text-xs font-semibold tabular-nums">{{ progress() }}%</span>
    </div>
  `,
})
export class TargetBarComponent {
  readonly progress = input.required<number>();
  readonly label = input('');

  protected readonly color = computed(() => barClass(this.progress()));
  protected readonly width = computed(() => Math.min(100, Math.max(0, this.progress())));
}
