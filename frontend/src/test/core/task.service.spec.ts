import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { TaskService } from '../../app/core/services/task.service';
import { environment } from '../../environments/environment';

describe('TaskService', () => {
  let service: TaskService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(TaskService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should send filter, ordering, and pagination query params in getTasks', () => {
    service
      .getTasks({
        search: 'JWT',
        status: 'Pending',
        priority: 'High',
        assigned_to: 2,
        ordering: 'due_date',
        page: 2,
        page_size: 5,
      })
      .subscribe();

    const req = httpMock.expectOne((r) => r.url === `${environment.apiUrl}/tasks/`);
    expect(req.request.method).toBe('GET');
    expect(req.request.params.get('search')).toBe('JWT');
    expect(req.request.params.get('status')).toBe('Pending');
    expect(req.request.params.get('priority')).toBe('High');
    expect(req.request.params.get('assigned_to')).toBe('2');
    expect(req.request.params.get('ordering')).toBe('due_date');
    expect(req.request.params.get('page')).toBe('2');
    expect(req.request.params.get('page_size')).toBe('5');
    req.flush({ count: 0, next: null, previous: null, results: [] });
  });

  it('should fetch task summary from /tasks/summary/', () => {
    const mockSummary = { total: 10, pending: 4, in_progress: 3, completed: 3 };
    service.getSummary().subscribe((res) => {
      expect(res).toEqual(mockSummary);
    });

    const req = httpMock.expectOne(`${environment.apiUrl}/tasks/summary/`);
    expect(req.request.method).toBe('GET');
    req.flush(mockSummary);
  });
});
