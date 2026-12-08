import { Component, Input } from '@angular/core';
import { TaskPriority } from '../../core/models/task.model';

@Component({
  selector: 'app-priority-badge',
  standalone: true,
  template: `
    <span class="pill" [class]="'pill-' + priority.toLowerCase()">
      <span class="dot"></span>
      {{ priority }}
    </span>
  `,
  styles: [`
    .pill {
      display: inline-flex;
      align-items: center;
      gap: 0.375rem;
      padding: 0.2rem 0.65rem;
      border-radius: 9999px;
      font-size: 0.75rem;
      font-weight: 600;
      letter-spacing: -0.01em;
      white-space: nowrap;
      border: 1px solid transparent;
    }
    .dot {
      width: 6px;
      height: 6px;
      border-radius: 9999px;
    }
    .pill-high {
      background: var(--prio-high-bg);
      border-color: var(--prio-high-border);
      color: var(--prio-high-text);
    }
    .pill-high .dot { background: var(--prio-high-dot); }

    .pill-medium {
      background: var(--prio-med-bg);
      border-color: var(--prio-med-border);
      color: var(--prio-med-text);
    }
    .pill-medium .dot { background: var(--prio-med-dot); }

    .pill-low {
      background: var(--prio-low-bg);
      border-color: var(--prio-low-border);
      color: var(--prio-low-text);
    }
    .pill-low .dot { background: var(--prio-low-dot); }
  `],
})
export class PriorityBadgeComponent {
  @Input({ required: true }) priority!: TaskPriority;
}
