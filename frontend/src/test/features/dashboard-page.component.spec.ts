import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { TaskService } from '../../app/core/services/task.service';
import { DashboardPageComponent } from '../../app/features/dashboard/dashboard-page.component';

describe('DashboardPageComponent', () => {
  let fixture: ComponentFixture<DashboardPageComponent>;
  let component: DashboardPageComponent;
  let taskServiceSpy: jasmine.SpyObj<TaskService>;

  beforeEach(async () => {
    taskServiceSpy = jasmine.createSpyObj('TaskService', ['getSummary', 'getTasks']);
    taskServiceSpy.getSummary.and.returnValue(
      of({ total: 20, pending: 10, in_progress: 6, completed: 4 })
    );
    taskServiceSpy.getTasks.and.returnValue(
      of({ count: 0, next: null, previous: null, results: [] })
    );

    await TestBed.configureTestingModule({
      imports: [DashboardPageComponent],
      providers: [
        provideRouter([]),
        { provide: TaskService, useValue: taskServiceSpy },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(DashboardPageComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should load KPI summary and overview lists on init', () => {
    expect(component.summary()).toEqual({ total: 20, pending: 10, in_progress: 6, completed: 4 });
    expect(component.pct(10)).toBe(50);
    expect(taskServiceSpy.getTasks).toHaveBeenCalledWith({ ordering: 'due_date', page_size: 5 });
    expect(taskServiceSpy.getTasks).toHaveBeenCalledWith({
      priority: 'High',
      ordering: 'due_date',
      page_size: 5,
    });
  });

  it('should detect overdue non-completed tasks', () => {
    expect(
      component.isOverdue({
        id: 1,
        title: 'Old Task',
        description: '',
        assigned_to: null,
        priority: 'High',
        status: 'Pending',
        due_date: '2020-01-01',
        created_at: '2020-01-01T00:00:00Z',
      })
    ).toBeTrue();

    expect(
      component.isOverdue({
        id: 2,
        title: 'Done Task',
        description: '',
        assigned_to: null,
        priority: 'High',
        status: 'Completed',
        due_date: '2020-01-01',
        created_at: '2020-01-01T00:00:00Z',
      })
    ).toBeFalse();
  });
});
