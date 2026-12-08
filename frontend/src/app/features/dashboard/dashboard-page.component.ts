import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Task, TaskSummary } from '../../core/models/task.model';
import { TaskService } from '../../core/services/task.service';
import { PriorityBadgeComponent } from '../../shared/components/priority-badge.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge.component';

@Component({
  selector: 'app-dashboard-page',
  standalone: true,
  imports: [RouterLink, PriorityBadgeComponent, StatusBadgeComponent],
  template: `
    <div class="page-bg">
      <div class="container">
        <div class="page-header">
          <div>
            <h1>Engineering Workspace</h1>
            <p>Monitor sprint velocity, active bottlenecks, and task ownership.</p>
          </div>
          <div class="header-actions">
            <span class="sprint-pill">
              <span class="sprint-dot"></span>
              Sprint 24 · Q2 Release
            </span>
            <a routerLink="/tasks" class="btn-primary-glow manage-link">
              Manage Tasks
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">
                <line x1="5" y1="12" x2="19" y2="12"></line>
                <polyline points="12 5 19 12 12 19"></polyline>
              </svg>
            </a>
          </div>
        </div>

        <!-- KPI Summary Strip -->
        <div class="kpi-grid">
          <div class="kpi-card">
            <div class="kpi-top">
              <span class="kpi-label">Total Tasks</span>
              <span class="kpi-icon neutral">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <polygon points="12 2 2 7 12 12 22 7 12 2"></polygon>
                  <polyline points="2 17 12 22 22 17"></polyline>
                  <polyline points="2 12 12 17 22 12"></polyline>
                </svg>
              </span>
            </div>
            <div class="kpi-mid">
              @if (loadingSummary()) {
                <div class="skeleton" style="height: 32px; width: 48px;"></div>
              } @else {
                <span class="kpi-value font-mono">{{ summary().total }}</span>
              }
              <span class="kpi-chip">100% scope</span>
            </div>
            <div class="progress-track"><div class="progress-fill neutral" style="width: 100%"></div></div>
          </div>

          <div class="kpi-card">
            <div class="kpi-top">
              <span class="kpi-label">Pending</span>
              <span class="kpi-icon amber">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <circle cx="12" cy="12" r="10"></circle>
                  <polyline points="12 6 12 12 16 14"></polyline>
                </svg>
              </span>
            </div>
            <div class="kpi-mid">
              @if (loadingSummary()) {
                <div class="skeleton" style="height: 32px; width: 48px;"></div>
              } @else {
                <span class="kpi-value font-mono">{{ summary().pending }}</span>
              }
              <span class="kpi-chip">{{ pct(summary().pending) }}% queued</span>
            </div>
            <div class="progress-track"><div class="progress-fill amber" [style.width.%]="pct(summary().pending)"></div></div>
          </div>

          <div class="kpi-card">
            <div class="kpi-top">
              <span class="kpi-label">In Progress</span>
              <span class="kpi-icon active">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <polyline points="23 4 23 10 17 10"></polyline>
                  <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"></path>
                </svg>
              </span>
            </div>
            <div class="kpi-mid">
              @if (loadingSummary()) {
                <div class="skeleton" style="height: 32px; width: 48px;"></div>
              } @else {
                <span class="kpi-value font-mono">{{ summary().in_progress }}</span>
              }
              <span class="kpi-chip active">{{ pct(summary().in_progress) }}% active</span>
            </div>
            <div class="progress-track"><div class="progress-fill active" [style.width.%]="pct(summary().in_progress)"></div></div>
          </div>

          <div class="kpi-card">
            <div class="kpi-top">
              <span class="kpi-label">Completed</span>
              <span class="kpi-icon emerald">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
                  <polyline points="22 4 12 14.01 9 11.01"></polyline>
                </svg>
              </span>
            </div>
            <div class="kpi-mid">
              @if (loadingSummary()) {
                <div class="skeleton" style="height: 32px; width: 48px;"></div>
              } @else {
                <span class="kpi-value font-mono">{{ summary().completed }}</span>
              }
              <span class="kpi-chip emerald">{{ pct(summary().completed) }}% shipped</span>
            </div>
            <div class="progress-track"><div class="progress-fill emerald" [style.width.%]="pct(summary().completed)"></div></div>
          </div>
        </div>

        <!-- Overview Panels -->
        <div class="overview-grid">
          <!-- Upcoming Deadlines -->
          <section class="panel-card">
            <div class="panel-header">
              <div>
                <h2>Upcoming Deadlines</h2>
                <p>Earliest scheduled tasks across the workspace</p>
              </div>
              <a routerLink="/tasks" class="panel-link">View all →</a>
            </div>
            <div class="panel-body">
              @if (loadingLists()) {
                @for (row of [1, 2, 3, 4, 5]; track row) {
                  <div class="list-row">
                    <div class="skeleton" style="height: 14px; width: 55%;"></div>
                    <div class="skeleton" style="height: 20px; width: 78px; border-radius: 9999px;"></div>
                  </div>
                }
              } @else if (upcomingTasks().length === 0) {
                <p class="empty-msg">No tasks scheduled yet.</p>
              } @else {
                @for (task of upcomingTasks(); track task.id) {
                  <div class="list-row">
                    <div class="row-main">
                      <div class="row-title">{{ task.title }}</div>
                      <div class="row-meta">
                        <span>{{ task.assigned_to_detail?.name || 'Unassigned' }}</span>
                        <span class="dot">·</span>
                        <span class="font-mono" [class.overdue]="isOverdue(task)">Due {{ task.due_date }}</span>
                      </div>
                    </div>
                    <app-status-badge [status]="task.status" />
                  </div>
                }
              }
            </div>
          </section>

          <!-- High Priority Focus -->
          <section class="panel-card">
            <div class="panel-header">
              <div>
                <h2>High-Priority Focus</h2>
                <p>Critical items requiring immediate attention</p>
              </div>
              <a routerLink="/tasks" class="panel-link">View all →</a>
            </div>
            <div class="panel-body">
              @if (loadingLists()) {
                @for (row of [1, 2, 3, 4, 5]; track row) {
                  <div class="list-row">
                    <div class="skeleton" style="height: 14px; width: 55%;"></div>
                    <div class="skeleton" style="height: 20px; width: 78px; border-radius: 9999px;"></div>
                  </div>
                }
              } @else if (highPriorityTasks().length === 0) {
                <p class="empty-msg">No high-priority tasks right now.</p>
              } @else {
                @for (task of highPriorityTasks(); track task.id) {
                  <div class="list-row">
                    <div class="row-main">
                      <div class="row-title">{{ task.title }}</div>
                      <div class="row-meta">
                        <span>{{ task.assigned_to_detail?.name || 'Unassigned' }}</span>
                        <span class="dot">·</span>
                        <span class="font-mono">{{ task.due_date }}</span>
                      </div>
                    </div>
                    <div class="row-badges">
                      <app-priority-badge [priority]="task.priority" />
                      <app-status-badge [status]="task.status" />
                    </div>
                  </div>
                }
              }
            </div>
          </section>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .page-bg {
      min-height: calc(100vh - 58px);
      background-image: var(--ambient-spotlight);
    }
    .container {
      max-width: 1280px;
      margin: 0 auto;
      padding: 2rem 1.5rem 3rem;
    }
    .page-header {
      display: flex;
      flex-wrap: wrap;
      align-items: flex-end;
      justify-content: space-between;
      gap: 1rem;
      margin-bottom: 1.5rem;
    }
    h1 {
      margin: 0;
      font-size: 1.55rem;
      font-weight: 700;
      letter-spacing: -0.025em;
      color: var(--text-primary);
    }
    .page-header p {
      margin: 0.3rem 0 0;
      font-size: 0.875rem;
      color: var(--text-secondary);
    }
    .sprint-pill {
      display: inline-flex;
      align-items: center;
      gap: 0.45rem;
      padding: 0.35rem 0.8rem;
      border-radius: 9999px;
      background: var(--bg-surface);
      border: 1px solid var(--border-hairline);
      font-size: 0.78rem;
      font-weight: 500;
      color: var(--text-secondary);
    }
    .sprint-dot {
      width: 6px;
      height: 6px;
      border-radius: 9999px;
      background: var(--stat-prog-dot);
    }
    .kpi-grid {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 1rem;
      margin-bottom: 1.5rem;
    }
    .kpi-card {
      background: var(--bg-surface);
      border: 1px solid var(--border-hairline);
      border-radius: 14px;
      padding: 1.15rem 1.25rem;
      display: flex;
      flex-direction: column;
      gap: 0.85rem;
      transition: box-shadow 0.22s ease, border-color 0.22s ease, transform 0.22s ease;
    }
    .kpi-card:hover {
      border-color: var(--active-card-border-top);
      box-shadow: var(--active-card-glow);
      transform: translateY(-2px);
    }
    .kpi-top {
      display: flex;
      align-items: center;
      justify-content: space-between;
    }
    .kpi-label {
      font-size: 0.82rem;
      font-weight: 500;
      color: var(--text-secondary);
    }
    .kpi-icon {
      width: 30px;
      height: 30px;
      border-radius: 8px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      border: 1px solid var(--border-hairline);
    }
    .kpi-icon.neutral { background: var(--bg-subtle); color: var(--text-secondary); }
    .kpi-icon.amber { background: var(--prio-med-bg); border-color: var(--prio-med-border); color: var(--prio-med-text); }
    .kpi-icon.active { background: var(--cta-bg); border-color: transparent; color: var(--cta-text); }
    .kpi-icon.emerald { background: var(--stat-done-bg); border-color: var(--stat-done-border); color: var(--stat-done-text); }
    .kpi-mid {
      display: flex;
      align-items: baseline;
      justify-content: space-between;
      gap: 0.5rem;
    }
    .kpi-value {
      font-size: 1.85rem;
      font-weight: 600;
      line-height: 1;
      color: var(--text-primary);
    }
    .kpi-chip {
      font-size: 0.72rem;
      font-weight: 500;
      padding: 0.18rem 0.55rem;
      border-radius: 9999px;
      background: var(--bg-subtle);
      border: 1px solid var(--border-hairline);
      color: var(--text-secondary);
    }
    .kpi-chip.active {
      background: var(--stat-prog-bg);
      border-color: var(--stat-prog-border);
      color: var(--stat-prog-text);
    }
    .kpi-chip.emerald {
      background: var(--stat-done-bg);
      border-color: var(--stat-done-border);
      color: var(--stat-done-text);
    }
    .progress-track {
      height: 3px;
      background: var(--bg-subtle);
      border-radius: 9999px;
      overflow: hidden;
    }
    .progress-fill { height: 100%; border-radius: 9999px; transition: width 0.3s ease; }
    .progress-fill.neutral { background: var(--text-muted); }
    .progress-fill.amber { background: var(--prio-med-dot); }
    .progress-fill.active { background: var(--active-card-border-top); }
    .progress-fill.emerald { background: var(--stat-done-dot); }
    .header-actions {
      display: flex;
      align-items: center;
      gap: 0.75rem;
      flex-wrap: wrap;
    }
    .manage-link {
      text-decoration: none;
    }
    .overview-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 1rem;
    }
    .panel-card {
      background: var(--bg-surface);
      border: 1px solid var(--border-hairline);
      border-radius: 14px;
      overflow: hidden;
    }
    .panel-header {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 1rem;
      padding: 1.1rem 1.25rem;
      border-bottom: 1px solid var(--border-hairline);
    }
    .panel-header h2 {
      margin: 0;
      font-size: 0.98rem;
      font-weight: 600;
      color: var(--text-primary);
    }
    .panel-header p {
      margin: 0.2rem 0 0;
      font-size: 0.78rem;
      color: var(--text-muted);
    }
    .panel-link {
      font-size: 0.8rem;
      font-weight: 500;
      color: var(--text-secondary);
      text-decoration: none;
      white-space: nowrap;
      transition: color 0.12s ease;
    }
    .panel-link:hover {
      color: var(--text-primary);
    }
    .panel-body {
      padding: 0.25rem 0;
    }
    .list-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 0.75rem;
      padding: 0.8rem 1.25rem;
      border-bottom: 1px solid var(--border-hairline);
    }
    .list-row:last-child {
      border-bottom: none;
    }
    .row-main {
      min-width: 0;
      flex: 1;
    }
    .row-title {
      font-size: 0.86rem;
      font-weight: 600;
      color: var(--text-primary);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .row-meta {
      display: flex;
      align-items: center;
      gap: 0.4rem;
      margin-top: 0.2rem;
      font-size: 0.76rem;
      color: var(--text-muted);
    }
    .row-meta .overdue {
      color: var(--prio-high-text);
      font-weight: 600;
    }
    .row-badges {
      display: inline-flex;
      align-items: center;
      gap: 0.4rem;
      flex-shrink: 0;
    }
    .empty-msg {
      margin: 0;
      padding: 2rem 1.25rem;
      text-align: center;
      font-size: 0.84rem;
      color: var(--text-muted);
    }
    @media (max-width: 960px) {
      .kpi-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      .overview-grid { grid-template-columns: 1fr; }
    }
    @media (max-width: 540px) {
      .kpi-grid { grid-template-columns: 1fr; }
    }
  `],
})
export class DashboardPageComponent implements OnInit {
  private taskService = inject(TaskService);

  readonly summary = signal<TaskSummary>({ total: 0, pending: 0, in_progress: 0, completed: 0 });
  readonly loadingSummary = signal(true);
  readonly upcomingTasks = signal<Task[]>([]);
  readonly highPriorityTasks = signal<Task[]>([]);
  readonly loadingLists = signal(true);

  ngOnInit(): void {
    this.loadSummary();
    this.loadOverviewLists();
  }

  loadSummary(): void {
    this.loadingSummary.set(true);
    this.taskService.getSummary().subscribe({
      next: (data) => {
        this.summary.set(data);
        this.loadingSummary.set(false);
      },
      error: () => this.loadingSummary.set(false),
    });
  }

  loadOverviewLists(): void {
    this.loadingLists.set(true);
    this.taskService.getTasks({ ordering: 'due_date', page_size: 5 }).subscribe({
      next: (res) => {
        this.upcomingTasks.set(res.results);
        this.loadingLists.set(false);
      },
      error: () => this.loadingLists.set(false),
    });

    this.taskService.getTasks({ priority: 'High', ordering: 'due_date', page_size: 5 }).subscribe({
      next: (res) => this.highPriorityTasks.set(res.results),
    });
  }

  isOverdue(task: Task): boolean {
    if (task.status === 'Completed' || !task.due_date) return false;
    const today = new Date().toISOString().slice(0, 10);
    return task.due_date < today;
  }

  pct(value: number): number {
    const total = this.summary().total;
    return total > 0 ? Math.round((value / total) * 100) : 0;
  }
}
