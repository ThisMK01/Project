import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { of } from 'rxjs';
import { EmployeeService } from '../../app/core/services/employee.service';
import { TaskService } from '../../app/core/services/task.service';
import { TaskTableComponent } from '../../app/features/tasks/task-table.component';

describe('TaskTableComponent', () => {
  let fixture: ComponentFixture<TaskTableComponent>;
  let component: TaskTableComponent;
  let taskServiceSpy: jasmine.SpyObj<TaskService>;
  let employeeServiceSpy: jasmine.SpyObj<EmployeeService>;

  beforeEach(async () => {
    taskServiceSpy = jasmine.createSpyObj('TaskService', ['getTasks', 'createTask', 'updateTask', 'deleteTask']);
    employeeServiceSpy = jasmine.createSpyObj('EmployeeService', ['getEmployees']);

    taskServiceSpy.getTasks.and.returnValue(of({ count: 26, next: null, previous: null, results: [] }));
    employeeServiceSpy.getEmployees.and.returnValue(of([]));

    await TestBed.configureTestingModule({
      imports: [TaskTableComponent],
      providers: [
        { provide: TaskService, useValue: taskServiceSpy },
        { provide: EmployeeService, useValue: employeeServiceSpy },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(TaskTableComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should use pageSize = 5 and compute totalPages correctly', () => {
    expect(component.pageSize).toBe(5);
    expect(component.totalPages()).toBe(6);
    expect(component.rangeStart).toBe(1);
    expect(component.rangeEnd).toBe(5);
  });

  it('should show all pages when totalPages <= 5', () => {
    component.totalCount.set(25);
    expect(component.pages()).toEqual([1, 2, 3, 4, 5]);
  });

  it('should collapse pages with ellipsis when totalPages > 5', () => {
    component.totalCount.set(26);
    component.currentPage.set(1);
    expect(component.pages()).toEqual([1, 2, 3, '...', 5, 6]);

    component.totalCount.set(500);
    component.currentPage.set(50);
    expect(component.pages()).toEqual([1, '...', 49, 50, 51, '...', 100]);
  });

  it('should call getTasks with new page when goToPage is invoked', () => {
    taskServiceSpy.getTasks.calls.reset();
    component.goToPage(3);
    expect(component.currentPage()).toBe(3);
    expect(taskServiceSpy.getTasks).toHaveBeenCalledWith(
      jasmine.objectContaining({ page: 3, page_size: 5 })
    );
  });

  it('should debounce search input before calling getTasks', fakeAsync(() => {
    taskServiceSpy.getTasks.calls.reset();
    component.searchTerm = 'JWT';
    component.onSearchChange('J');
    component.onSearchChange('JW');
    component.onSearchChange('JWT');

    tick(200);
    expect(taskServiceSpy.getTasks).not.toHaveBeenCalled();

    tick(100);
    expect(taskServiceSpy.getTasks).toHaveBeenCalledTimes(1);
    expect(taskServiceSpy.getTasks).toHaveBeenCalledWith(
      jasmine.objectContaining({ search: 'JWT', page: 1 })
    );
  }));

  it('should allow searching the same term again after clearFilters without duplicate reloads', fakeAsync(() => {
    taskServiceSpy.getTasks.calls.reset();

    component.searchTerm = 'API';
    component.onSearchChange('API');
    tick(300);
    expect(taskServiceSpy.getTasks).toHaveBeenCalledTimes(1);
    expect(taskServiceSpy.getTasks).toHaveBeenCalledWith(
      jasmine.objectContaining({ search: 'API', page: 1 })
    );

    taskServiceSpy.getTasks.calls.reset();
    component.clearFilters();
    expect(component.searchTerm).toBe('');
    expect(taskServiceSpy.getTasks).toHaveBeenCalledTimes(1);
    expect(taskServiceSpy.getTasks).toHaveBeenCalledWith(
      jasmine.objectContaining({ search: '', page: 1 })
    );

    // Ensure clearing filters does not trigger a delayed reload from the search stream.
    tick(300);
    expect(taskServiceSpy.getTasks).toHaveBeenCalledTimes(1);

    taskServiceSpy.getTasks.calls.reset();
    component.searchTerm = 'API';
    component.onSearchChange('API');
    tick(300);
    expect(taskServiceSpy.getTasks).toHaveBeenCalledTimes(1);
    expect(taskServiceSpy.getTasks).toHaveBeenCalledWith(
      jasmine.objectContaining({ search: 'API', page: 1 })
    );
  }));

  it('should cancel a pending debounced search when clearFilters is called', fakeAsync(() => {
    taskServiceSpy.getTasks.calls.reset();

    component.searchTerm = 'API';
    component.onSearchChange('API');
    tick(150);

    component.clearFilters();
    expect(taskServiceSpy.getTasks).toHaveBeenCalledTimes(1);
    expect(taskServiceSpy.getTasks).toHaveBeenCalledWith(
      jasmine.objectContaining({ search: '', page: 1 })
    );

    tick(300);
    expect(taskServiceSpy.getTasks).toHaveBeenCalledTimes(1);
  }));
});
