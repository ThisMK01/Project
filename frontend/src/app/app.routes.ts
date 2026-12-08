import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { LoginPageComponent } from './features/auth/login-page.component';
import { DashboardPageComponent } from './features/dashboard/dashboard-page.component';
import { EmployeesPageComponent } from './features/employees/employees-page.component';
import { TasksPageComponent } from './features/tasks/tasks-page.component';

export const routes: Routes = [
  { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
  { path: 'login', component: LoginPageComponent },
  { path: 'dashboard', component: DashboardPageComponent, canActivate: [authGuard] },
  { path: 'tasks', component: TasksPageComponent, canActivate: [authGuard] },
  { path: 'employees', component: EmployeesPageComponent, canActivate: [authGuard] },
  { path: '**', redirectTo: 'dashboard' },
];
