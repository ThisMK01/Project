import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { ThemeService } from '../../core/services/theme.service';

@Component({
  selector: 'app-login-page',
  standalone: true,
  imports: [ReactiveFormsModule],
  template: `
    <div class="login-wrap">
      <div class="login-card">
        <div class="brand-row">
          <span class="brand-icon">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4">
              <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"></polygon>
            </svg>
          </span>
          <span class="brand-name">TaskFlow</span>
        </div>

        <h1>Sign in to workspace</h1>
        <p class="subtitle">Enter your credentials to access your team's tasks.</p>

        @if (error()) {
          <div class="error-banner">{{ error() }}</div>
        }

        <form [formGroup]="form" (ngSubmit)="onSubmit()" class="form-body">
          <div class="field">
            <label for="login-email">Email</label>
            <input id="login-email" type="email" class="input-control" formControlName="email" />
          </div>
          <div class="field">
            <label for="login-pass">Password</label>
            <input id="login-pass" type="password" class="input-control" formControlName="password" />
          </div>
          <button type="submit" class="btn-primary-glow submit-btn" [disabled]="loading()">
            {{ loading() ? 'Signing in...' : 'Sign In' }}
          </button>
        </form>
      </div>
    </div>
  `,
  styles: [`
    .login-wrap {
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 1.5rem;
      background-image: var(--ambient-spotlight);
    }
    .login-card {
      width: 100%;
      max-width: 390px;
      background: var(--bg-surface);
      border: 1px solid var(--border-hairline);
      border-radius: 16px;
      padding: 2rem;
      box-shadow: var(--active-card-glow);
    }
    .brand-row {
      display: inline-flex;
      align-items: center;
      gap: 0.6rem;
      margin-bottom: 1.25rem;
    }
    .brand-icon {
      width: 32px;
      height: 32px;
      border-radius: 8px;
      background: var(--cta-bg);
      color: var(--cta-text);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      box-shadow: var(--cta-glow);
    }
    .brand-name { font-weight: 700; font-size: 1.05rem; }
    h1 { margin: 0; font-size: 1.3rem; font-weight: 700; letter-spacing: -0.02em; }
    .subtitle { margin: 0.35rem 0 1.4rem; font-size: 0.85rem; color: var(--text-secondary); }
    .form-body { display: flex; flex-direction: column; gap: 1rem; }
    .field { display: flex; flex-direction: column; gap: 0.35rem; }
    label { font-size: 0.8rem; font-weight: 600; }
    .submit-btn { width: 100%; justify-content: center; margin-top: 0.4rem; padding: 0.65rem; }
    .error-banner {
      background: var(--danger-bg); border: 1px solid var(--danger-border); color: var(--danger-text);
      padding: 0.6rem 0.8rem; border-radius: 8px; font-size: 0.82rem; margin-bottom: 1rem;
    }
  `],
})
export class LoginPageComponent {
  private fb = inject(FormBuilder);
  private authService = inject(AuthService);
  private router = inject(Router);
  private themeService = inject(ThemeService);

  readonly loading = signal(false);
  readonly error = signal<string | null>(null);

  form = this.fb.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required]],
  });

  onSubmit(): void {
    if (this.form.invalid) return;
    this.loading.set(true);
    this.error.set(null);

    this.authService
      .login(this.form.value.email ?? '', this.form.value.password ?? '')
      .subscribe({
        next: () => {
          this.loading.set(false);
          this.router.navigate(['/dashboard']);
        },
        error: (err: Error) => {
          this.loading.set(false);
          this.error.set(err.message);
        },
      });
  }
}
