import {
  HttpClient,
  HttpErrorResponse,
  HttpHeaders,
  provideHttpClient,
  withInterceptors,
} from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { authInterceptor } from '../../app/core/interceptors/auth.interceptor';
import { errorInterceptor } from '../../app/core/interceptors/error.interceptor';
import { AuthService } from '../../app/core/services/auth.service';
import { environment } from '../../environments/environment';

describe('errorInterceptor', () => {
  describe('with mocked AuthService', () => {
    let http: HttpClient;
    let httpMock: HttpTestingController;
    let authServiceSpy: jasmine.SpyObj<AuthService>;

    beforeEach(() => {
      authServiceSpy = jasmine.createSpyObj('AuthService', [
        'getRefreshToken',
        'refreshToken',
        'logout',
      ]);

      TestBed.configureTestingModule({
        providers: [
          provideHttpClient(withInterceptors([errorInterceptor])),
          provideHttpClientTesting(),
          { provide: AuthService, useValue: authServiceSpy },
        ],
      });

      http = TestBed.inject(HttpClient);
      httpMock = TestBed.inject(HttpTestingController);
    });

    afterEach(() => {
      httpMock.verify();
    });

    it('should refresh token and retry the failed 401 request with the new Bearer token', () => {
      authServiceSpy.getRefreshToken.and.returnValue('refresh-1');
      authServiceSpy.refreshToken.and.returnValue(of('access-2'));

      let responseBody: { ok: boolean } | undefined;
      http
        .get<{ ok: boolean }>(`${environment.apiUrl}/tasks/`, {
          headers: new HttpHeaders({ Authorization: 'Bearer stale-access' }),
        })
        .subscribe((res) => {
          responseBody = res;
        });

      const initialReq = httpMock.expectOne(`${environment.apiUrl}/tasks/`);
      expect(initialReq.request.headers.get('Authorization')).toBe('Bearer stale-access');
      initialReq.flush({ detail: 'Token expired' }, { status: 401, statusText: 'Unauthorized' });

      expect(authServiceSpy.refreshToken).toHaveBeenCalledTimes(1);

      const retriedReq = httpMock.expectOne(`${environment.apiUrl}/tasks/`);
      expect(retriedReq.request.headers.get('Authorization')).toBe('Bearer access-2');
      retriedReq.flush({ ok: true });

      expect(responseBody).toEqual({ ok: true });
      expect(authServiceSpy.logout).not.toHaveBeenCalled();
    });

    it('should logout and throw extracted error message when refreshToken fails with HttpErrorResponse', () => {
      authServiceSpy.getRefreshToken.and.returnValue('refresh-1');
      authServiceSpy.refreshToken.and.returnValue(
        throwError(
          () =>
            new HttpErrorResponse({
              status: 401,
              statusText: 'Unauthorized',
              error: { detail: 'Refresh token expired' },
            })
        )
      );

      let caughtError: Error | undefined;
      http.get(`${environment.apiUrl}/tasks/`).subscribe({
        error: (err: Error) => {
          caughtError = err;
        },
      });

      const req = httpMock.expectOne(`${environment.apiUrl}/tasks/`);
      req.flush({ detail: 'Token expired' }, { status: 401, statusText: 'Unauthorized' });

      expect(authServiceSpy.refreshToken).toHaveBeenCalledTimes(1);
      expect(authServiceSpy.logout).toHaveBeenCalledTimes(1);
      expect(caughtError?.message).toBe('Refresh token expired');
    });

    it('should logout and throw fallback session-expired error when refresh fails with non-HttpErrorResponse', () => {
      authServiceSpy.getRefreshToken.and.returnValue('refresh-1');
      authServiceSpy.refreshToken.and.returnValue(
        throwError(() => new Error('Network or wrapped refresh error'))
      );

      let caughtError: Error | undefined;
      http.get(`${environment.apiUrl}/tasks/`).subscribe({
        error: (err: Error) => {
          caughtError = err;
        },
      });

      const req = httpMock.expectOne(`${environment.apiUrl}/tasks/`);
      req.flush({ detail: 'Token expired' }, { status: 401, statusText: 'Unauthorized' });

      expect(authServiceSpy.logout).toHaveBeenCalledTimes(1);
      expect(caughtError?.message).toBe('Session expired. Please sign in again.');
    });

    it('should logout when the retried request also fails after token refresh', () => {
      authServiceSpy.getRefreshToken.and.returnValue('refresh-1');
      authServiceSpy.refreshToken.and.returnValue(of('access-2'));

      let caughtError: Error | undefined;
      http.get(`${environment.apiUrl}/tasks/`).subscribe({
        error: (err: Error) => {
          caughtError = err;
        },
      });

      const initialReq = httpMock.expectOne(`${environment.apiUrl}/tasks/`);
      initialReq.flush({ detail: 'Token expired' }, { status: 401, statusText: 'Unauthorized' });

      const retriedReq = httpMock.expectOne(`${environment.apiUrl}/tasks/`);
      expect(retriedReq.request.headers.get('Authorization')).toBe('Bearer access-2');
      retriedReq.flush({ detail: 'User is inactive' }, { status: 401, statusText: 'Unauthorized' });

      expect(authServiceSpy.logout).toHaveBeenCalledTimes(1);
      expect(caughtError?.message).toBe('User is inactive');
    });

    it('should logout without refreshing when 401 occurs and no refresh token exists', () => {
      authServiceSpy.getRefreshToken.and.returnValue(null);

      let caughtError: Error | undefined;
      http.get(`${environment.apiUrl}/tasks/`).subscribe({
        error: (err: Error) => {
          caughtError = err;
        },
      });

      const req = httpMock.expectOne(`${environment.apiUrl}/tasks/`);
      req.flush(
        { detail: 'Authentication credentials were not provided.' },
        { status: 401, statusText: 'Unauthorized' }
      );

      expect(authServiceSpy.refreshToken).not.toHaveBeenCalled();
      expect(authServiceSpy.logout).toHaveBeenCalledTimes(1);
      expect(caughtError?.message).toBe('Authentication credentials were not provided.');
    });

    it('should not refresh or logout on 401 from /auth/token/ login endpoint', () => {
      authServiceSpy.getRefreshToken.and.returnValue('refresh-1');

      let caughtError: Error | undefined;
      http
        .post(`${environment.apiUrl}/auth/token/`, { email: 'a@b.com', password: 'wrong' })
        .subscribe({
          error: (err: Error) => {
            caughtError = err;
          },
        });

      const req = httpMock.expectOne(`${environment.apiUrl}/auth/token/`);
      req.flush(
        { detail: 'No active account found with the given credentials' },
        { status: 401, statusText: 'Unauthorized' }
      );

      expect(authServiceSpy.refreshToken).not.toHaveBeenCalled();
      expect(authServiceSpy.logout).not.toHaveBeenCalled();
      expect(caughtError?.message).toBe('No active account found with the given credentials');
    });

    it('should extract field validation errors without calling refreshToken or logout on 400', () => {
      authServiceSpy.getRefreshToken.and.returnValue('refresh-1');

      let caughtError: Error | undefined;
      http.post(`${environment.apiUrl}/tasks/`, {}).subscribe({
        error: (err: Error) => {
          caughtError = err;
        },
      });

      const req = httpMock.expectOne(`${environment.apiUrl}/tasks/`);
      req.flush({ title: ['This field is required.'] }, { status: 400, statusText: 'Bad Request' });

      expect(authServiceSpy.refreshToken).not.toHaveBeenCalled();
      expect(authServiceSpy.logout).not.toHaveBeenCalled();
      expect(caughtError?.message).toBe('This field is required.');
    });
  });

  describe('integration with AuthService and authInterceptor', () => {
    let http: HttpClient;
    let httpMock: HttpTestingController;
    let authService: AuthService;
    let router: Router;

    beforeEach(() => {
      localStorage.clear();
      TestBed.configureTestingModule({
        providers: [
          provideRouter([]),
          provideHttpClient(withInterceptors([authInterceptor, errorInterceptor])),
          provideHttpClientTesting(),
        ],
      });

      http = TestBed.inject(HttpClient);
      httpMock = TestBed.inject(HttpTestingController);
      authService = TestBed.inject(AuthService);
      router = TestBed.inject(Router);
      spyOn(router, 'navigate').and.resolveTo(true);
    });

    afterEach(() => {
      httpMock.verify();
      localStorage.clear();
    });

    it('should refresh via /auth/token/refresh/ and retry concurrent 401 requests', () => {
      localStorage.setItem('taskflow_access_token', 'expired-access');
      localStorage.setItem('taskflow_refresh_token', 'refresh-1');

      let res1: { page: number } | undefined;
      let res2: { summary: boolean } | undefined;

      http.get<{ page: number }>(`${environment.apiUrl}/tasks/`).subscribe((r) => {
        res1 = r;
      });
      http.get<{ summary: boolean }>(`${environment.apiUrl}/tasks/summary/`).subscribe((r) => {
        res2 = r;
      });

      const initialTasks = httpMock.expectOne(`${environment.apiUrl}/tasks/`);
      const initialSummary = httpMock.expectOne(`${environment.apiUrl}/tasks/summary/`);
      expect(initialTasks.request.headers.get('Authorization')).toBe('Bearer expired-access');
      expect(initialSummary.request.headers.get('Authorization')).toBe('Bearer expired-access');

      initialTasks.flush({ detail: 'Token expired' }, { status: 401, statusText: 'Unauthorized' });
      initialSummary.flush({ detail: 'Token expired' }, { status: 401, statusText: 'Unauthorized' });

      const refreshReq = httpMock.expectOne(`${environment.apiUrl}/auth/token/refresh/`);
      expect(refreshReq.request.body).toEqual({ refresh: 'refresh-1' });
      refreshReq.flush({ access: 'fresh-access' });

      const retriedTasks = httpMock.expectOne(`${environment.apiUrl}/tasks/`);
      const retriedSummary = httpMock.expectOne(`${environment.apiUrl}/tasks/summary/`);
      expect(retriedTasks.request.headers.get('Authorization')).toBe('Bearer fresh-access');
      expect(retriedSummary.request.headers.get('Authorization')).toBe('Bearer fresh-access');

      retriedTasks.flush({ page: 1 });
      retriedSummary.flush({ summary: true });

      expect(res1).toEqual({ page: 1 });
      expect(res2).toEqual({ summary: true });
      expect(authService.getToken()).toBe('fresh-access');
      expect(router.navigate).not.toHaveBeenCalled();
    });

    it('should clear stored tokens and redirect to /login when /auth/token/refresh/ returns 401', () => {
      localStorage.setItem('taskflow_access_token', 'expired-access');
      localStorage.setItem('taskflow_refresh_token', 'invalid-refresh');

      let caughtError: Error | undefined;
      http.get(`${environment.apiUrl}/tasks/`).subscribe({
        error: (err: Error) => {
          caughtError = err;
        },
      });

      const initialReq = httpMock.expectOne(`${environment.apiUrl}/tasks/`);
      initialReq.flush({ detail: 'Token expired' }, { status: 401, statusText: 'Unauthorized' });

      const refreshReq = httpMock.expectOne(`${environment.apiUrl}/auth/token/refresh/`);
      refreshReq.flush(
        { detail: 'Token is invalid or expired' },
        { status: 401, statusText: 'Unauthorized' }
      );

      expect(authService.getToken()).toBeNull();
      expect(authService.getRefreshToken()).toBeNull();
      expect(authService.isAuthenticated()).toBeFalse();
      expect(router.navigate).toHaveBeenCalledWith(['/login']);
      expect(caughtError?.message).toBe('Session expired. Please sign in again.');
    });
  });
});
