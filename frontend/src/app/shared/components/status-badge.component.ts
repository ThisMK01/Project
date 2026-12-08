import { Component, Input } from '@angular/core';
import { TaskStatus } from '../../core/models/task.model';

@Component({
  selector: 'app-status-badge',
  standalone: true,
  template: `
    <span class="pill" [class]="statusClass">
      <span class="dot"></span>
      {{ status }}
    </span>
  `,
  styles: [`
    .pill {
      display: inline-flex;
      align-items: center;
      gap: 0.4rem;
      padding: 0.2rem 0.68rem;
      border-radius: 9999px;
      font-size: 0.75rem;
      font-weight: 500;
      white-space: nowrap;
      border: 1px solid transparent;
    }
    .dot {
      width: 6px;
      height: 6px;
      border-radius: 9999px;
    }
    .status-progress {
      background: var(--stat-prog-bg);
      border-color: var(--stat-prog-border);
      color: var(--stat-prog-text);
    }
    .status-progress .dot {
      background: var(--stat-prog-dot);
      box-shadow: var(--stat-prog-dot-glow);
    }
    .status-completed {
      background: var(--stat-done-bg);
      border-color: var(--stat-done-border);
      color: var(--stat-done-text);
    }
    .status-completed .dot { background: var(--stat-done-dot); }

    .status-pending {
      background: var(--stat-pend-bg);
      border-color: var(--stat-pend-border);
      color: var(--stat-pend-text);
    }
    .status-pending .dot { background: var(--stat-pend-dot); }
  `],
})
export class StatusBadgeComponent {
  @Input({ required: true }) status!: TaskStatus;

  get statusClass(): string {
    if (this.status === 'In Progress') return 'status-progress';
    if (this.status === 'Completed') return 'status-completed';
    return 'status-pending';
  }
}
