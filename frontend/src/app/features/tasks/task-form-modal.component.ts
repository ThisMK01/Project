import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Employee } from '../../core/models/employee.model';
import { Task, TaskPayload, TaskPriority, TaskStatus } from '../../core/models/task.model';

@Component({
  selector: 'app-task-form-modal',
  standalone: true,
  imports: [ReactiveFormsModule],
  template: `
    @if (open) {
      <div class="backdrop" (click)="closed.emit()">
        <div class="modal" (click)="$event.stopPropagation()">
          <div class="modal-header">
            <div>
              <h2>{{ task ? 'Edit Task' : 'Create New Task' }}</h2>
              <p>{{ task ? 'Update task details, assignee, or status.' : 'Assign a new engineering task with a due date.' }}</p>
            </div>
            <button type="button" class="close-btn" (click)="closed.emit()" aria-label="Close">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <line x1="18" y1="6" x2="6" y2="18"></line>
                <line x1="6" y1="6" x2="18" y2="18"></line>
              </svg>
            </button>
          </div>

          @if (serverError) {
            <div class="error-banner">{{ serverError }}</div>
          }

          <form [formGroup]="form" (ngSubmit)="onSubmit()" class="form-body">
            <div class="field">
              <label for="task-title">Task Title <span class="req">*</span></label>
              <input
                id="task-title"
                type="text"
                class="input-control"
                formControlName="title"
                placeholder="e.g., Implement JWT Authentication"
              />
              @if (showError('title')) {
                <span class="field-error">Title is required</span>
              }
            </div>

            <div class="field">
              <label for="task-desc">Description</label>
              <textarea
                id="task-desc"
                rows="3"
                class="input-control"
                formControlName="description"
                placeholder="Brief implementation details or acceptance criteria..."
              ></textarea>
            </div>

            <div class="grid-2">
              <div class="field">
                <label for="task-emp">Employee <span class="req">*</span></label>
                <select id="task-emp" class="input-control" formControlName="assigned_to">
                  <option [ngValue]="null">Select employee...</option>
                  @for (emp of employees; track emp.id) {
                    <option [ngValue]="emp.id">{{ emp.name }}</option>
                  }
                </select>
                @if (showError('assigned_to')) {
                  <span class="field-error">Please select an employee</span>
                }
              </div>

              <div class="field">
                <label for="task-due">Due Date <span class="req">*</span></label>
                <input
                  id="task-due"
                  type="date"
                  class="input-control font-mono"
                  formControlName="due_date"
                />
                @if (showError('due_date')) {
                  <span class="field-error">Due date is required</span>
                }
                @if (!task && isPastDueDate()) {
                  <span class="field-error">Due date cannot be in the past when creating a new task</span>
                }
              </div>
            </div>

            <div class="grid-2">
              <div class="field">
                <label for="task-priority">Priority</label>
                <select id="task-priority" class="input-control" formControlName="priority">
                  @for (p of priorities; track p) {
                    <option [value]="p">{{ p }}</option>
                  }
                </select>
              </div>

              <div class="field">
                <label for="task-status">Status</label>
                <select id="task-status" class="input-control" formControlName="status">
                  @for (s of statuses; track s) {
                    <option [value]="s">{{ s }}</option>
                  }
                </select>
              </div>
            </div>

            <div class="modal-footer">
              <button type="button" class="btn-secondary" (click)="closed.emit()">Cancel</button>
              <button type="submit" class="btn-primary-glow" [disabled]="saving">
                {{ saving ? 'Saving...' : (task ? 'Save Changes' : 'Create Task') }}
              </button>
            </div>
          </form>
        </div>
      </div>
    }
  `,
  styles: [`
    .backdrop {
      position: fixed;
      inset: 0;
      z-index: 50;
      background: rgba(0, 0, 0, 0.55);
      backdrop-filter: blur(4px);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 1rem;
    }
    .modal {
      width: 100%;
      max-width: 540px;
      background: var(--bg-surface);
      border: 1px solid var(--border-hairline);
      border-radius: 14px;
      padding: 1.5rem;
      box-shadow: 0 24px 60px -12px rgba(0, 0, 0, 0.35);
    }
    .modal-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      margin-bottom: 1.25rem;
    }
    .modal-header h2 {
      margin: 0;
      font-size: 1.125rem;
      font-weight: 700;
      letter-spacing: -0.02em;
      color: var(--text-primary);
    }
    .modal-header p {
      margin: 0.25rem 0 0;
      font-size: 0.82rem;
      color: var(--text-muted);
    }
    .close-btn {
      background: transparent;
      border: none;
      color: var(--text-muted);
      cursor: pointer;
      padding: 0.25rem;
      border-radius: 6px;
    }
    .close-btn:hover {
      background: var(--bg-hover);
      color: var(--text-primary);
    }
    .error-banner {
      background: var(--danger-bg);
      border: 1px solid var(--danger-border);
      color: var(--danger-text);
      border-radius: 8px;
      padding: 0.65rem 0.85rem;
      font-size: 0.83rem;
      margin-bottom: 1rem;
    }
    .form-body {
      display: flex;
      flex-direction: column;
      gap: 1rem;
    }
    .grid-2 {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 0.9rem;
    }
    .field {
      display: flex;
      flex-direction: column;
      gap: 0.38rem;
    }
    label {
      font-size: 0.8rem;
      font-weight: 600;
      color: var(--text-primary);
    }
    .req { color: #e11d48; }
    .field-error {
      font-size: 0.76rem;
      color: var(--danger-text);
      font-weight: 500;
    }
    .modal-footer {
      display: flex;
      justify-content: flex-end;
      gap: 0.65rem;
      margin-top: 0.5rem;
      padding-top: 1rem;
      border-top: 1px solid var(--border-hairline);
    }
    @media (max-width: 540px) {
      .grid-2 { grid-template-columns: 1fr; }
    }
  `],
})
export class TaskFormModalComponent implements OnChanges {
  private fb = inject(FormBuilder);

  @Input() open = false;
  @Input() task: Task | null = null;
  @Input() employees: Employee[] = [];
  @Input() saving = false;
  @Input() serverError: string | null = null;

  @Output() closed = new EventEmitter<void>();
  @Output() submitted = new EventEmitter<TaskPayload>();

  readonly priorities: TaskPriority[] = ['Low', 'Medium', 'High'];
  readonly statuses: TaskStatus[] = ['Pending', 'In Progress', 'Completed'];

  form = this.fb.group({
    title: ['', [Validators.required]],
    description: [''],
    assigned_to: [null as number | null, [Validators.required]],
    priority: ['Medium' as TaskPriority, [Validators.required]],
    status: ['Pending' as TaskStatus, [Validators.required]],
    due_date: ['', [Validators.required]],
  });

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['open'] && this.open) {
      if (this.task) {
        this.form.reset({
          title: this.task.title,
          description: this.task.description,
          assigned_to: this.task.assigned_to,
          priority: this.task.priority,
          status: this.task.status,
          due_date: this.task.due_date,
        });
      } else {
        const defaultDue = new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0];
        this.form.reset({
          title: '',
          description: '',
          assigned_to: null,
          priority: 'Medium',
          status: 'Pending',
          due_date: defaultDue,
        });
      }
      this.form.markAsUntouched();
    }
  }

  showError(controlName: string): boolean {
    const ctrl = this.form.get(controlName);
    return !!ctrl && ctrl.invalid && (ctrl.touched || ctrl.dirty);
  }

  isPastDueDate(): boolean {
    const val = this.form.get('due_date')?.value;
    if (!val) return false;
    const today = new Date().toISOString().split('T')[0];
    return val < today;
  }

  onSubmit(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid || (!this.task && this.isPastDueDate())) {
      return;
    }

    const raw = this.form.getRawValue();
    this.submitted.emit({
      title: raw.title ?? '',
      description: raw.description ?? '',
      assigned_to: raw.assigned_to,
      priority: raw.priority ?? 'Medium',
      status: raw.status ?? 'Pending',
      due_date: raw.due_date ?? '',
    });
  }
}
