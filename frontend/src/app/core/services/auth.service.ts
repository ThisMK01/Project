import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, finalize, map, shareReplay, tap, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface AuthUser {
  id: number;
  name: string;
  email: string;
  role: string;
}

export interface LoginResponse {
  access: string;
  refresh: string;
  user?: AuthUser;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private http = inject(HttpClient);
  private router = inject(Router);

  private readonly tokenKey = 'taskflow_access_token';
  private readonly refreshTokenKey = 'taskflow_refresh_token';
  private readonly userKey = 'taskflow_user';
  private refreshInFlight$: Observable<string> | null = null;

  readonly currentUser = signal<AuthUser | null>(this.loadStoredUser());

  isAuthenticated(): boolean {
    return !!this.getToken();
  }

  getToken(): string | null {
    return localStorage.getItem(this.tokenKey);
  }

  getRefreshToken(): string | null {
    return localStorage.getItem(this.refreshTokenKey);
  }

  login(email: string, password: string): Observable<LoginResponse> {
    return this.http
      .post<LoginResponse>(`${environment.apiUrl}/auth/token/`, {
        email,
        password,
      })
      .pipe(
        tap((res) => {
          localStorage.setItem(this.tokenKey, res.access);
          if (res.refresh) {
            localStorage.setItem(this.refreshTokenKey, res.refresh);
          }
          const user = res.user ?? { id: 0, name: email.split('@')[0], email, role: 'Member' };
          localStorage.setItem(this.userKey, JSON.stringify(user));
          this.currentUser.set(user);
        })
      );
  }

  refreshToken(): Observable<string> {
    if (this.refreshInFlight$) {
      return this.refreshInFlight$;
    }

    const refresh = this.getRefreshToken();
    if (!refresh) {
      return throwError(() => new Error('No refresh token available.'));
    }

    this.refreshInFlight$ = this.http
      .post<{ access: string; refresh?: string }>(`${environment.apiUrl}/auth/token/refresh/`, {
        refresh,
      })
      .pipe(
        tap((res) => {
          localStorage.setItem(this.tokenKey, res.access);
          if (res.refresh) {
            localStorage.setItem(this.refreshTokenKey, res.refresh);
          }
        }),
        map((res) => res.access),
        finalize(() => {
          this.refreshInFlight$ = null;
        }),
        shareReplay(1)
      );

    return this.refreshInFlight$;
  }

  logout(): void {
    localStorage.removeItem(this.tokenKey);
    localStorage.removeItem(this.refreshTokenKey);
    localStorage.removeItem(this.userKey);
    this.currentUser.set(null);
    this.router.navigate(['/login']);
  }

  private loadStoredUser(): AuthUser | null {
    const token = this.getToken();
    if (!token) {
      localStorage.removeItem(this.tokenKey);
      localStorage.removeItem(this.refreshTokenKey);
      localStorage.removeItem(this.userKey);
      return null;
    }
    const raw = localStorage.getItem(this.userKey);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as AuthUser;
    } catch {
      return null;
    }
  }
}
