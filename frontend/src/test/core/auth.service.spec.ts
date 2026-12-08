import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AuthService } from '../../app/core/services/auth.service';
import { environment } from '../../environments/environment';

describe('AuthService', () => {
  let service: AuthService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(AuthService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
  });

  it('should store access and refresh tokens on login and clear them on logout', () => {
    service.login('alex@taskflow.dev', 'secret').subscribe();

    const req = httpMock.expectOne(`${environment.apiUrl}/auth/token/`);
    expect(req.request.method).toBe('POST');
    req.flush({
      access: 'access-1',
      refresh: 'refresh-1',
      user: { id: 1, name: 'Alex', email: 'alex@taskflow.dev', role: 'Member' },
    });

    expect(service.getToken()).toBe('access-1');
    expect(service.getRefreshToken()).toBe('refresh-1');
    expect(service.isAuthenticated()).toBeTrue();

    service.logout();
    expect(service.getToken()).toBeNull();
    expect(service.getRefreshToken()).toBeNull();
    expect(service.isAuthenticated()).toBeFalse();
  });

  it('should refresh access token via /auth/token/refresh/', () => {
    localStorage.setItem('taskflow_refresh_token', 'refresh-1');

    let newAccess = '';
    service.refreshToken().subscribe((token) => {
      newAccess = token;
    });

    const req = httpMock.expectOne(`${environment.apiUrl}/auth/token/refresh/`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ refresh: 'refresh-1' });
    req.flush({ access: 'access-2' });

    expect(newAccess).toBe('access-2');
    expect(service.getToken()).toBe('access-2');
  });
});
