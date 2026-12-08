import { Component, DestroyRef, EventEmitter, OnInit, Output, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { Subject, catchError, debounceTime, distinctUntilChanged, of, skip, startWith, switchMap } from 'rxjs';
import { Employee } from '../../core/models/employee.model';
import { Task, TaskPayload, TaskPriority, TaskStatus } from '../../core/models/task.model';
import { EmployeeService } from '../../core/services/employee.service';
import { TaskService } from '../../core/services/task.service';
import { ConfirmDialogComponent } from '../../shared/components/confirm-dialog.component';
import { PriorityBadgeComponent } from '../../shared/components/priority-badge.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge.component';
import { TaskFormModalComponent } from './task-form-modal.component';

@Component({
  selector: 'app-task-table',
  standalone: true,
  imports: [
    FormsModule,
    PriorityBadgeComponent,
    StatusBadgeComponent,
    TaskFormModalComponent,
    ConfirmDialogComponent,
  ],
  template: `
    <section class="table-card">
      <!-- Toolbar -->
      <div class="toolbar">
        <div class="filters">
          <div class="search-wrap">
            <svg class="search-icon" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <circle cx="11" cy="11" r="8"></circle>
              <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
            </svg>
            <input
              type="text"
              class="input-control search-input"
              placeholder="Search by task title..."
              [(ngModel)]="searchTerm"
              (ngModelChange)="onSearchChange($event)"
            />
          </div>

          <select class="input-control filter-select" [(ngModel)]="statusFilter" (ngModelChange)="onFilterChange()">
            <option value="">Status: All</option>
            <option value="Pending">Pending</option>
            <option value="In Progress">In Progress</option>
            <option value="Completed">Completed</option>
          </select>

          <select class="input-control filter-select" [(ngModel)]="priorityFilter" (ngModelChange)="onFilterChange()">
            <option value="">Priority: All</option>
            <option value="High">High</option>
            <option value="Medium">Medium</option>
            <option value="Low">Low</option>
          </select>

          <select class="input-control filter-select" [(ngModel)]="employeeFilter" (ngModelChange)="onFilterChange()">
            <option value="">Assigned To: All</option>
            @for (emp of employees(); track emp.id) {
              <option [value]="emp.id">{{ emp.name }}</option>
            }
          </select>
        </div>

        <button type="button" class="btn-primary-glow" (click)="openCreateModal()">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4">
            <line x1="12" y1="5" x2="12" y2="19"></line>
            <line x1="5" y1="12" x2="19" y2="12"></line>
          </svg>
          New Task
        </button>
      </div>

      <!-- Error Banner -->
      @if (errorMessage()) {
        <div class="error-banner">
          <span>{{ errorMessage() }}</span>
          <button type="button" class="retry-btn" (click)="loadTasks()">Retry</button>
        </div>
      }

      <!-- Table -->
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Task</th>
              <th>Employee</th>
              <th>Priority</th>
              <th>Status</th>
              <th>Due Date</th>
              <th class="text-right">Action</th>
            </tr>
          </thead>
          <tbody>
            @if (loading()) {
              @for (row of [1, 2, 3, 4, 5, 6]; track row) {
                <tr>
                  <td>
                    <div class="skeleton" style="height: 14px; width: 220px; margin-bottom: 6px;"></div>
                    <div class="skeleton" style="height: 11px; width: 300px;"></div>
                  </td>
                  <td><div class="skeleton" style="height: 24px; width: 130px;"></div></td>
                  <td><div class="skeleton" style="height: 22px; width: 72px; border-radius: 9999px;"></div></td>
                  <td><div class="skeleton" style="height: 22px; width: 92px; border-radius: 9999px;"></div></td>
                  <td><div class="skeleton" style="height: 14px; width: 88px;"></div></td>
                  <td><div class="skeleton" style="height: 24px; width: 56px; margin-left: auto;"></div></td>
                </tr>
              }
            } @else if (tasks().length === 0) {
              <tr>
                <td colspan="6" class="empty-cell">
                  <div class="empty-state">
                    <p class="empty-title">No tasks found</p>
                    <p class="empty-sub">Try adjusting your search or filter criteria, or create a new task.</p>
                    @if (hasActiveFilters()) {
                      <button type="button" class="btn-secondary" (click)="clearFilters()">Clear filters</button>
                    }
                  </div>
                </td>
              </tr>
            } @else {
              @for (task of tasks(); track task.id) {
                <tr>
                  <td class="task-col">
                    <div class="task-title">{{ task.title }}</div>
                    @if (task.description) {
                      <div class="task-desc">{{ task.description }}</div>
                    }
                  </td>
                  <td>
                    @if (task.assigned_to_detail; as emp) {
                      <div class="emp-cell">
                        <span class="emp-avatar">
                          {{ getInitials(emp.name) }}
                        </span>
                        <span class="emp-name">{{ emp.name }}</span>
                      </div>
                    } @else {
                      <span class="unassigned">Unassigned</span>
                    }
                  </td>
                  <td><app-priority-badge [priority]="task.priority" /></td>
                  <td><app-status-badge [status]="task.status" /></td>
                  <td>
                    <span class="font-mono due-date" [class.overdue]="isOverdue(task)">
                      {{ task.due_date }}
                    </span>
                  </td>
                  <td class="text-right">
                    <div class="row-actions">
                      <button type="button" class="icon-btn" (click)="openEditModal(task)" title="Edit task">
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                          <path d="M12 20h9"></path>
                          <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path>
                        </svg>
                      </button>
                      <button type="button" class="icon-btn danger" (click)="confirmDelete(task)" title="Delete task">
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                          <polyline points="3 6 5 6 21 6"></polyline>
                          <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                        </svg>
                      </button>
                    </div>
                  </td>
                </tr>
              }
            }
          </tbody>
        </table>
      </div>

      <!-- Pagination Footer -->
      <div class="table-footer">
        <span class="showing-text">
          Showing {{ rangeStart }}–{{ rangeEnd }} of {{ totalCount() }} tasks
        </span>
        <div class="pagination">
          <button type="button" class="page-btn" [disabled]="currentPage() === 1" (click)="goToPage(currentPage() - 1)">
            Previous
          </button>
          @for (p of pages(); track $index) {
            @if (p === '...') {
              <span class="page-ellipsis" aria-hidden="true">&hellip;</span>
            } @else {
              <button
                type="button"
                class="page-btn num"
                [class.active]="p === currentPage()"
                (click)="goToPage(p)"
              >
                {{ p }}
              </button>
            }
          }
          <button type="button" class="page-btn" [disabled]="currentPage() >= totalPages()" (click)="goToPage(currentPage() + 1)">
            Next
          </button>
        </div>
      </div>
    </section>

    <app-task-form-modal
      [open]="modalOpen()"
      [task]="editingTask()"
      [employees]="employees()"
      [saving]="saving()"
      [serverError]="modalError()"
      (closed)="closeModal()"
      (submitted)="handleSaveTask($event)"
    />

    <app-confirm-dialog
      [open]="!!deletingTask()"
      title="Delete Task"
      [message]="deleteConfirmMessage()"
      confirmLabel="Delete Task"
      (cancelled)="deletingTask.set(null)"
      (confirmed)="handleDeleteTask()"
    />
  `,
  styles: [`
    .table-card {
      background: var(--bg-surface);
      border: 1px solid var(--border-hairline);
      border-radius: 14px;
      overflow: hidden;
    }
    .toolbar {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 0.75rem;
      padding: 1rem 1.25rem;
      border-bottom: 1px solid var(--border-hairline);
    }
    .filters {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 0.6rem;
      flex: 1;
    }
    .search-wrap {
      position: relative;
      min-width: 220px;
      flex: 1;
      max-width: 300px;
    }
    .search-icon {
      position: absolute;
      left: 0.7rem;
      top: 50%;
      transform: translateY(-50%);
      color: var(--text-muted);
      pointer-events: none;
    }
    .search-input { padding-left: 2.1rem; }
    .filter-select {
      width: auto;
      min-width: 138px;
      cursor: pointer;
    }
    .error-banner {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin: 1rem 1.25rem 0;
      padding: 0.7rem 1rem;
      border-radius: 8px;
      background: var(--danger-bg);
      border: 1px solid var(--danger-border);
      color: var(--danger-text);
      font-size: 0.85rem;
    }
    .retry-btn {
      background: transparent;
      border: 1px solid currentColor;
      color: inherit;
      border-radius: 6px;
      padding: 0.2rem 0.6rem;
      font-size: 0.78rem;
      font-weight: 600;
      cursor: pointer;
    }
    .table-wrap { overflow-x: auto; }
    table {
      width: 100%;
      border-collapse: collapse;
      text-align: left;
    }
    th {
      padding: 0.75rem 1.25rem;
      font-size: 0.75rem;
      font-weight: 600;
      color: var(--text-muted);
      border-bottom: 1px solid var(--border-hairline);
      white-space: nowrap;
    }
    td {
      padding: 0.95rem 1.25rem;
      font-size: 0.86rem;
      border-bottom: 1px solid var(--border-hairline);
      vertical-align: middle;
    }
    tbody tr {
      transition: background-color 0.12s ease;
    }
    tbody tr:hover { background: var(--bg-hover); }
    tbody tr:last-child td { border-bottom: none; }
    .task-col { max-width: 360px; }
    .task-title {
      font-weight: 600;
      color: var(--text-primary);
      letter-spacing: -0.01em;
    }
    .task-desc {
      margin-top: 0.2rem;
      font-size: 0.78rem;
      color: var(--text-muted);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .emp-cell {
      display: inline-flex;
      align-items: center;
      gap: 0.55rem;
      white-space: nowrap;
    }
    .emp-avatar {
      width: 26px;
      height: 26px;
      border-radius: 9999px;
      font-size: 0.7rem;
      font-weight: 700;
      background: var(--bg-subtle);
      color: var(--text-primary);
      border: 1px solid var(--border-hairline);
      display: inline-flex;
      align-items: center;
      justify-content: center;
    }
    .emp-name {
      font-weight: 500;
      color: var(--text-primary);
    }
    .unassigned {
      font-size: 0.8rem;
      color: var(--text-muted);
      font-style: italic;
    }
    .due-date {
      font-size: 0.8rem;
      color: var(--text-secondary);
      white-space: nowrap;
    }
    .due-date.overdue {
      color: var(--prio-high-text);
      font-weight: 600;
    }
    .text-right { text-align: right; }
    .row-actions {
      display: inline-flex;
      align-items: center;
      gap: 0.25rem;
    }
    .icon-btn {
      background: transparent;
      border: 1px solid transparent;
      color: var(--text-muted);
      padding: 0.35rem;
      border-radius: 6px;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      transition: all 0.12s ease;
    }
    .icon-btn:hover {
      background: var(--bg-subtle);
      border-color: var(--border-hairline);
      color: var(--text-primary);
    }
    .icon-btn.danger:hover {
      color: var(--prio-high-text);
      background: var(--prio-high-bg);
      border-color: var(--prio-high-border);
    }
    .empty-cell { padding: 3rem 1.25rem; text-align: center; }
    .empty-title {
      margin: 0 0 0.3rem;
      font-size: 0.95rem;
      font-weight: 600;
      color: var(--text-primary);
    }
    .empty-sub {
      margin: 0 0 1rem;
      font-size: 0.83rem;
      color: var(--text-muted);
    }
    .table-footer {
      display: grid;
      grid-template-columns: 1fr auto 1fr;
      align-items: center;
      gap: 0.75rem;
      padding: 0.85rem 1.25rem;
      border-top: 1px solid var(--border-hairline);
    }
    .showing-text {
      font-size: 0.8rem;
      color: var(--text-muted);
      justify-self: start;
    }
    .pagination {
      display: inline-flex;
      align-items: center;
      gap: 0.3rem;
      justify-self: center;
    }
    @media (max-width: 640px) {
      .table-footer {
        grid-template-columns: 1fr;
        justify-items: center;
      }
      .showing-text {
        justify-self: center;
      }
    }
    .page-btn {
      background: var(--bg-surface);
      color: var(--text-secondary);
      border: 1px solid var(--border-hairline);
      border-radius: 7px;
      padding: 0.35rem 0.7rem;
      font-size: 0.8rem;
      font-weight: 500;
      cursor: pointer;
      transition: all 0.12s ease;
    }
    .page-btn:hover:not(:disabled) {
      background: var(--bg-hover);
      color: var(--text-primary);
    }
    .page-btn.active {
      background: var(--cta-bg);
      color: var(--cta-text);
      border-color: transparent;
      box-shadow: var(--cta-glow);
    }
    .page-btn:disabled {
      opacity: 0.4;
      cursor: not-allowed;
    }
    .page-ellipsis {
      color: var(--text-muted);
      padding: 0 0.35rem;
      font-size: 0.85rem;
      user-select: none;
    }
  `],
})
export class TaskTableComponent implements OnInit {
  private taskService = inject(TaskService);
  private employeeService = inject(EmployeeService);
  private destroyRef = inject(DestroyRef);
  private search$ = new Subject<string>();
  private resetSearch$ = new Subject<void>();
  private loadTasks$ = new Subject<void>();

  @Output() tasksMutated = new EventEmitter<void>();

  readonly tasks = signal<Task[]>([]);
  readonly employees = signal<Employee[]>([]);
  readonly totalCount = signal(0);
  readonly currentPage = signal(1);
  readonly pageSize = 5;
  readonly loading = signal(true);
  readonly errorMessage = signal<string | null>(null);

  readonly modalOpen = signal(false);
  readonly editingTask = signal<Task | null>(null);
  readonly saving = signal(false);
  readonly modalError = signal<string | null>(null);
  readonly deletingTask = signal<Task | null>(null);

  searchTerm = '';
  statusFilter: TaskStatus | '' = '';
  priorityFilter: TaskPriority | '' = '';
  employeeFilter = '';

  ngOnInit(): void {
    this.resetSearch$
      .pipe(
        startWith(undefined),
        switchMap(() =>
          this.search$.pipe(debounceTime(300), startWith(''), distinctUntilChanged(), skip(1))
        ),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe(() => {
        this.currentPage.set(1);
        this.loadTasks();
      });

    this.loadTasks$
      .pipe(
        switchMap(() => {
          this.loading.set(true);
          this.errorMessage.set(null);
          return this.taskService
            .getTasks({
              search: this.searchTerm,
              status: this.statusFilter,
              priority: this.priorityFilter,
              assigned_to: this.employeeFilter ? Number(this.employeeFilter) : '',
              page: this.currentPage(),
              page_size: this.pageSize,
            })
            .pipe(
              catchError((err: Error) => {
                this.errorMessage.set(err.message || 'Failed to load tasks.');
                this.loading.set(false);
                return of(null);
              })
            );
        }),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe((res) => {
        if (!res) return;
        this.tasks.set(res.results);
        this.totalCount.set(res.count);
        this.loading.set(false);
      });

    this.loadEmployees();
    this.loadTasks();
  }

  loadEmployees(): void {
    this.employeeService.getEmployees().subscribe({
      next: (list) => this.employees.set(list),
    });
  }

  loadTasks(): void {
    this.loadTasks$.next();
  }

  onSearchChange(term: string): void {
    this.search$.next(term);
  }

  onFilterChange(): void {
    this.currentPage.set(1);
    this.loadTasks();
  }

  hasActiveFilters(): boolean {
    return !!(this.searchTerm || this.statusFilter || this.priorityFilter || this.employeeFilter);
  }

  clearFilters(): void {
    this.searchTerm = '';
    this.statusFilter = '';
    this.priorityFilter = '';
    this.employeeFilter = '';
    // Reset the debounced search pipeline so repeating the previous query isn't suppressed.
    this.resetSearch$.next();
    this.currentPage.set(1);
    this.loadTasks();
  }

  totalPages(): number {
    return Math.max(1, Math.ceil(this.totalCount() / this.pageSize));
  }

  pages(): (number | '...')[] {
    const total = this.totalPages();
    const current = this.currentPage();

    if (total <= 5) {
      return Array.from({ length: total }, (_, i) => i + 1);
    }

    if (current <= 2) {
      return [1, 2, 3, '...', total - 1, total];
    }

    if (current === 3) {
      return [1, 2, 3, 4, '...', total];
    }

    if (current === total - 2) {
      return [1, '...', total - 3, total - 2, total - 1, total];
    }

    if (current >= total - 1) {
      return [1, 2, '...', total - 2, total - 1, total];
    }

    return [1, '...', current - 1, current, current + 1, '...', total];
  }

  get rangeStart(): number {
    if (this.totalCount() === 0) return 0;
    return (this.currentPage() - 1) * this.pageSize + 1;
  }

  get rangeEnd(): number {
    return Math.min(this.currentPage() * this.pageSize, this.totalCount());
  }

  goToPage(page: number): void {
    if (page < 1 || page > this.totalPages()) return;
    this.currentPage.set(page);
    this.loadTasks();
  }

  openCreateModal(): void {
    this.editingTask.set(null);
    this.modalError.set(null);
    this.modalOpen.set(true);
  }

  openEditModal(task: Task): void {
    this.editingTask.set(task);
    this.modalError.set(null);
    this.modalOpen.set(true);
  }

  closeModal(): void {
    this.modalOpen.set(false);
    this.editingTask.set(null);
    this.modalError.set(null);
  }

  handleSaveTask(payload: TaskPayload): void {
    this.saving.set(true);
    this.modalError.set(null);

    const editing = this.editingTask();
    const request$ = editing
      ? this.taskService.updateTask(editing.id, payload)
      : this.taskService.createTask(payload);

    request$.subscribe({
      next: () => {
        this.saving.set(false);
        this.closeModal();
        this.loadTasks();
        this.tasksMutated.emit();
      },
      error: (err: Error) => {
        this.saving.set(false);
        this.modalError.set(err.message);
      },
    });
  }

  confirmDelete(task: Task): void {
    this.deletingTask.set(task);
  }

  deleteConfirmMessage(): string {
    const title = this.deletingTask()?.title ?? '';
    return `Are you sure you want to delete "${title}"? This action cannot be undone.`;
  }

  handleDeleteTask(): void {
    const target = this.deletingTask();
    if (!target) return;

    this.taskService.deleteTask(target.id).subscribe({
      next: () => {
        this.deletingTask.set(null);
        if (this.tasks().length === 1 && this.currentPage() > 1) {
          this.currentPage.update((p) => p - 1);
        }
        this.loadTasks();
        this.tasksMutated.emit();
      },
      error: (err: Error) => {
        this.deletingTask.set(null);
        this.errorMessage.set(err.message);
      },
    });
  }

  isOverdue(task: Task): boolean {
    if (task.status === 'Completed') return false;
    const today = new Date().toISOString().split('T')[0];
    return task.due_date < today;
  }

  getInitials(name: string): string {
    return name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .slice(0, 2)
      .toUpperCase();
  }
}
