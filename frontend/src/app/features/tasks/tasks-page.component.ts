import { Component } from '@angular/core';
import { TaskTableComponent } from './task-table.component';

@Component({
  selector: 'app-tasks-page',
  standalone: true,
  imports: [TaskTableComponent],
  template: `
    <div class="page-bg">
      <div class="container">
        <div class="page-header">
          <div>
            <h1>Tasks</h1>
            <p>Search, filter, create, and manage all team tasks.</p>
          </div>
        </div>
        <app-task-table />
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
    .page-header { margin-bottom: 1.5rem; }
    h1 {
      margin: 0;
      font-size: 1.55rem;
      font-weight: 700;
      letter-spacing: -0.025em;
      color: var(--text-primary);
    }
    p {
      margin: 0.3rem 0 0;
      font-size: 0.875rem;
      color: var(--text-secondary);
    }
  `],
})
export class TasksPageComponent {}
