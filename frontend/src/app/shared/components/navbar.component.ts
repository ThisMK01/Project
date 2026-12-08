import { Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { ThemeService } from '../../core/services/theme.service';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [RouterLink, RouterLinkActive],
  template: `
    <header class="navbar">
      <div class="nav-inner">
        <div class="nav-left">
          <a routerLink="/dashboard" class="brand">
            <span class="brand-icon">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
                <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"></polygon>
              </svg>
            </span>
            <span class="brand-text">TaskFlow</span>
          </a>

          <nav class="nav-links">
            <a routerLink="/dashboard" routerLinkActive="active" class="nav-link">Dashboard</a>
            <a routerLink="/tasks" routerLinkActive="active" class="nav-link">Tasks</a>
            <a routerLink="/employees" routerLinkActive="active" class="nav-link">Employees</a>
          </nav>
        </div>

        <div class="nav-right">
          <button
            type="button"
            class="theme-toggle"
            (click)="themeService.toggleTheme()"
            [attr.aria-label]="'Switch to ' + (themeService.theme() === 'light' ? 'dark' : 'light') + ' mode'"
            title="Toggle Light / Dark Mode"
          >
            <span class="toggle-item" [class.selected]="themeService.theme() === 'light'">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <circle cx="12" cy="12" r="4"></circle>
                <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"></path>
              </svg>
            </span>
            <span class="toggle-item" [class.selected]="themeService.theme() === 'dark'">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"></path>
              </svg>
            </span>
          </button>

          @if (authService.currentUser(); as user) {
            <div class="user-chip">
              <span class="avatar">{{ getInitials(user.name) }}</span>
              <span class="user-name">{{ user.name }}</span>
            </div>
            <button type="button" class="logout-btn" (click)="authService.logout()" title="Sign out">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path>
                <polyline points="16 17 21 12 16 7"></polyline>
                <line x1="21" y1="12" x2="9" y2="12"></line>
              </svg>
            </button>
          }
        </div>
      </div>
    </header>
  `,
  styles: [`
    .navbar {
      position: sticky;
      top: 0;
      z-index: 40;
      height: 58px;
      background: var(--bg-nav);
      backdrop-filter: blur(12px);
      border-bottom: 1px solid var(--border-hairline);
    }
    .nav-inner {
      max-width: 1280px;
      height: 100%;
      margin: 0 auto;
      padding: 0 1.5rem;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 1rem;
    }
    .nav-left {
      display: flex;
      align-items: center;
      gap: 2rem;
    }
    .brand {
      display: inline-flex;
      align-items: center;
      gap: 0.6rem;
      text-decoration: none;
      color: var(--text-primary);
      font-weight: 700;
      font-size: 0.95rem;
      letter-spacing: -0.02em;
    }
    .brand-icon {
      width: 28px;
      height: 28px;
      border-radius: 7px;
      background: var(--cta-bg);
      color: var(--cta-text);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      box-shadow: var(--cta-glow);
    }
    .nav-links {
      display: flex;
      align-items: center;
      gap: 0.35rem;
    }
    .nav-link {
      text-decoration: none;
      color: var(--text-secondary);
      font-size: 0.85rem;
      font-weight: 500;
      padding: 0.4rem 0.8rem;
      border-radius: 8px;
      transition: color 0.15s ease, background-color 0.15s ease;
    }
    .nav-link:hover {
      color: var(--text-primary);
      background: var(--bg-hover);
    }
    .nav-link.active {
      background: var(--nav-active-bg);
      color: var(--nav-active-text);
      box-shadow: var(--nav-active-glow);
    }
    .nav-right {
      display: flex;
      align-items: center;
      gap: 0.85rem;
    }
    .theme-toggle {
      display: inline-flex;
      align-items: center;
      gap: 2px;
      padding: 3px;
      border-radius: 9999px;
      background: var(--bg-subtle);
      border: 1px solid var(--border-hairline);
      cursor: pointer;
    }
    .toggle-item {
      width: 26px;
      height: 24px;
      border-radius: 9999px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      color: var(--text-muted);
      transition: background-color 0.15s ease, color 0.15s ease;
    }
    .toggle-item.selected {
      background: var(--bg-surface);
      color: var(--text-primary);
      box-shadow: 0 1px 3px rgba(0, 0, 0, 0.12);
    }
    .user-chip {
      display: inline-flex;
      align-items: center;
      gap: 0.5rem;
    }
    .avatar {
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
    .user-name {
      font-size: 0.84rem;
      font-weight: 500;
      color: var(--text-primary);
    }
    .logout-btn {
      background: transparent;
      border: 1px solid transparent;
      color: var(--text-muted);
      padding: 0.4rem;
      border-radius: 8px;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
    }
    .logout-btn:hover {
      color: var(--text-primary);
      background: var(--bg-hover);
      border-color: var(--border-hairline);
    }
    @media (max-width: 640px) {
      .user-name { display: none; }
      .nav-left { gap: 0.85rem; }
    }
  `],
})
export class NavbarComponent {
  themeService = inject(ThemeService);
  authService = inject(AuthService);

  getInitials(name: string): string {
    return name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .slice(0, 2)
      .toUpperCase();
  }
}
