import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Employee } from '../../core/models/employee.model';
import { EmployeeService } from '../../core/services/employee.service';
import { ConfirmDialogComponent } from '../../shared/components/confirm-dialog.component';

@Component({
  selector: 'app-employees-page',
  standalone: true,
  imports: [ReactiveFormsModule, ConfirmDialogComponent],
  template: `
    <div class="page-bg">
      <div class="container">
        <div class="page-header">
          <div>
            <h1>Employees</h1>
            <p>Manage team members available for task assignment.</p>
          </div>
          <button type="button" class="btn-primary-glow" (click)="openCreate()">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4">
              <line x1="12" y1="5" x2="12" y2="19"></line>
              <line x1="5" y1="12" x2="19" y2="12"></line>
            </svg>
            Add Employee
          </button>
        </div>

        @if (errorMessage()) {
          <div class="error-banner">{{ errorMessage() }}</div>
        }

        <div class="table-card">
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Name</th>
                <th>Email</th>
                <th class="text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              @if (loading()) {
                @for (i of [1, 2, 3, 4]; track i) {
                  <tr>
                    <td><div class="skeleton" style="height: 14px; width: 32px;"></div></td>
                    <td><div class="skeleton" style="height: 20px; width: 150px;"></div></td>
                    <td><div class="skeleton" style="height: 14px; width: 210px;"></div></td>
                    <td><div class="skeleton" style="height: 22px; width: 52px; margin-left: auto;"></div></td>
                  </tr>
                }
              } @else if (employees().length === 0) {
                <tr>
                  <td colspan="4" class="empty-cell">No employees found. Add your first team member.</td>
                </tr>
              } @else {
                @for (emp of employees(); track emp.id) {
                  <tr>
                    <td class="font-mono muted">#{{ emp.id }}</td>
                    <td>
                      <div class="emp-cell">
                        <span class="emp-avatar">{{ getInitials(emp.name) }}</span>
                        <span class="emp-name">{{ emp.name }}</span>
                      </div>
                    </td>
                    <td class="muted">{{ emp.email }}</td>
                    <td class="text-right">
                      <div class="row-actions">
                        <button type="button" class="icon-btn" (click)="openEdit(emp)" title="Edit employee">
                          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <path d="M12 20h9"></path>
                            <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path>
                          </svg>
                        </button>
                        <button type="button" class="icon-btn danger" (click)="deletingEmployee.set(emp)" title="Delete employee">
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
      </div>
    </div>

    @if (modalOpen()) {
      <div class="backdrop" (click)="closeModal()">
        <div class="modal" (click)="$event.stopPropagation()">
          <h2>{{ editingEmployee() ? 'Edit Employee' : 'Add Employee' }}</h2>
          @if (modalError()) {
            <div class="error-banner">{{ modalError() }}</div>
          }
          <form [formGroup]="form" (ngSubmit)="saveEmployee()" class="form-body">
            <div class="field">
              <label for="emp-name">Full Name</label>
              <input id="emp-name" type="text" class="input-control" formControlName="name" placeholder="e.g., Elena Rostova" />
              @if (form.get('name')?.invalid && form.get('name')?.touched) {
                <span class="field-error">Name is required</span>
              }
            </div>
            <div class="field">
              <label for="emp-email">Email</label>
              <input id="emp-email" type="email" class="input-control" formControlName="email" placeholder="elena@taskflow.dev" />
              @if (form.get('email')?.invalid && form.get('email')?.touched) {
                <span class="field-error">Valid email is required</span>
              }
            </div>
            <div class="modal-footer">
              <button type="button" class="btn-secondary" (click)="closeModal()">Cancel</button>
              <button type="submit" class="btn-primary-glow" [disabled]="saving()">
                {{ saving() ? 'Saving...' : 'Save Employee' }}
              </button>
            </div>
          </form>
        </div>
      </div>
    }

    <app-confirm-dialog
      [open]="!!deletingEmployee()"
      title="Delete Employee"
      [message]="'Remove ' + (deletingEmployee()?.name ?? '') + '? Any tasks assigned to them will be unassigned.'"
      confirmLabel="Delete"
      (cancelled)="deletingEmployee.set(null)"
      (confirmed)="deleteEmployee()"
    />
  `,
  styles: [`
    .page-bg { min-height: calc(100vh - 58px); background-image: var(--ambient-spotlight); }
    .container { max-width: 1280px; margin: 0 auto; padding: 2rem 1.5rem 3rem; }
    .page-header {
      display: flex;
      align-items: flex-end;
      justify-content: space-between;
      gap: 1rem;
      margin-bottom: 1.5rem;
    }
    h1 { margin: 0; font-size: 1.55rem; font-weight: 700; letter-spacing: -0.025em; color: var(--text-primary); }
    .page-header p { margin: 0.3rem 0 0; font-size: 0.875rem; color: var(--text-secondary); }
    .table-card {
      background: var(--bg-surface);
      border: 1px solid var(--border-hairline);
      border-radius: 14px;
      overflow: hidden;
    }
    table { width: 100%; border-collapse: collapse; text-align: left; }
    th {
      padding: 0.75rem 1.25rem;
      font-size: 0.75rem;
      font-weight: 600;
      color: var(--text-muted);
      border-bottom: 1px solid var(--border-hairline);
    }
    td {
      padding: 0.9rem 1.25rem;
      font-size: 0.86rem;
      border-bottom: 1px solid var(--border-hairline);
    }
    tbody tr:hover { background: var(--bg-hover); }
    tbody tr:last-child td { border-bottom: none; }
    .muted { color: var(--text-secondary); }
    .emp-cell { display: inline-flex; align-items: center; gap: 0.6rem; }
    .emp-avatar {
      width: 28px;
      height: 28px;
      border-radius: 9999px;
      background: var(--cta-bg);
      color: var(--cta-text);
      font-size: 0.72rem;
      font-weight: 600;
      display: inline-flex;
      align-items: center;
      justify-content: center;
    }
    .emp-name { font-weight: 600; color: var(--text-primary); }
    .text-right { text-align: right; }
    .row-actions { display: inline-flex; gap: 0.25rem; }
    .icon-btn {
      background: transparent;
      border: 1px solid transparent;
      color: var(--text-muted);
      padding: 0.35rem;
      border-radius: 6px;
      cursor: pointer;
    }
    .icon-btn:hover { background: var(--bg-subtle); border-color: var(--border-hairline); color: var(--text-primary); }
    .icon-btn.danger:hover { color: var(--prio-high-text); background: var(--prio-high-bg); border-color: var(--prio-high-border); }
    .empty-cell { text-align: center; padding: 2.5rem; color: var(--text-muted); }
    .backdrop {
      position: fixed; inset: 0; z-index: 50;
      background: rgba(0,0,0,0.55); backdrop-filter: blur(4px);
      display: flex; align-items: center; justify-content: center; padding: 1rem;
    }
    .modal {
      width: 100%; max-width: 420px;
      background: var(--bg-surface); border: 1px solid var(--border-hairline);
      border-radius: 14px; padding: 1.5rem;
    }
    .modal h2 { margin: 0 0 1rem; font-size: 1.1rem; font-weight: 700; }
    .form-body { display: flex; flex-direction: column; gap: 1rem; }
    .field { display: flex; flex-direction: column; gap: 0.35rem; }
    label { font-size: 0.8rem; font-weight: 600; }
    .field-error { font-size: 0.75rem; color: var(--danger-text); }
    .error-banner {
      background: var(--danger-bg); border: 1px solid var(--danger-border); color: var(--danger-text);
      padding: 0.65rem 0.85rem; border-radius: 8px; font-size: 0.83rem; margin-bottom: 1rem;
    }
    .modal-footer { display: flex; justify-content: flex-end; gap: 0.65rem; padding-top: 0.75rem; border-top: 1px solid var(--border-hairline); }
  `],
})
export class EmployeesPageComponent implements OnInit {
  private employeeService = inject(EmployeeService);
  private fb = inject(FormBuilder);

  readonly employees = signal<Employee[]>([]);
  readonly loading = signal(true);
  readonly errorMessage = signal<string | null>(null);
  readonly modalOpen = signal(false);
  readonly editingEmployee = signal<Employee | null>(null);
  readonly deletingEmployee = signal<Employee | null>(null);
  readonly saving = signal(false);
  readonly modalError = signal<string | null>(null);

  form = this.fb.group({
    name: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
  });

  ngOnInit(): void {
    this.loadEmployees();
  }

  loadEmployees(): void {
    this.loading.set(true);
    this.employeeService.getEmployees().subscribe({
      next: (list) => {
        this.employees.set(list);
        this.loading.set(false);
      },
      error: (err: Error) => {
        this.errorMessage.set(err.message);
        this.loading.set(false);
      },
    });
  }

  openCreate(): void {
    this.editingEmployee.set(null);
    this.modalError.set(null);
    this.form.reset({ name: '', email: '' });
    this.modalOpen.set(true);
  }

  openEdit(emp: Employee): void {
    this.editingEmployee.set(emp);
    this.modalError.set(null);
    this.form.reset({ name: emp.name, email: emp.email });
    this.modalOpen.set(true);
  }

  closeModal(): void {
    this.modalOpen.set(false);
  }

  saveEmployee(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid) return;

    this.saving.set(true);
    this.modalError.set(null);
    const payload = {
      name: this.form.value.name ?? '',
      email: this.form.value.email ?? '',
    };

    const editing = this.editingEmployee();
    const req$ = editing
      ? this.employeeService.updateEmployee(editing.id, payload)
      : this.employeeService.createEmployee(payload);

    req$.subscribe({
      next: () => {
        this.saving.set(false);
        this.closeModal();
        this.loadEmployees();
      },
      error: (err: Error) => {
        this.saving.set(false);
        this.modalError.set(err.message);
      },
    });
  }

  deleteEmployee(): void {
    const target = this.deletingEmployee();
    if (!target) return;
    this.employeeService.deleteEmployee(target.id).subscribe({
      next: () => {
        this.deletingEmployee.set(null);
        this.loadEmployees();
      },
      error: (err: Error) => {
        this.deletingEmployee.set(null);
        this.errorMessage.set(err.message);
      },
    });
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
