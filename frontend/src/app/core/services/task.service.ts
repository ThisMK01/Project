import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { PaginatedResponse } from '../models/pagination.model';
import { Task, TaskFilterParams, TaskPayload, TaskSummary } from '../models/task.model';

@Injectable({ providedIn: 'root' })
export class TaskService {
  private http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/tasks/`;

  getTasks(filters: TaskFilterParams = {}): Observable<PaginatedResponse<Task>> {
    let params = new HttpParams();
    if (filters.search?.trim()) params = params.set('search', filters.search.trim());
    if (filters.status) params = params.set('status', filters.status);
    if (filters.priority) params = params.set('priority', filters.priority);
    if (filters.assigned_to) params = params.set('assigned_to', String(filters.assigned_to));
    if (filters.ordering) params = params.set('ordering', filters.ordering);
    if (filters.page) params = params.set('page', String(filters.page));
    if (filters.page_size) params = params.set('page_size', String(filters.page_size));

    return this.http.get<PaginatedResponse<Task>>(this.baseUrl, { params });
  }

  getSummary(): Observable<TaskSummary> {
    return this.http.get<TaskSummary>(`${this.baseUrl}summary/`);
  }

  createTask(payload: TaskPayload): Observable<Task> {
    return this.http.post<Task>(this.baseUrl, payload);
  }

  updateTask(id: number, payload: TaskPayload): Observable<Task> {
    return this.http.put<Task>(`${this.baseUrl}${id}/`, payload);
  }

  deleteTask(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}${id}/`);
  }
}
