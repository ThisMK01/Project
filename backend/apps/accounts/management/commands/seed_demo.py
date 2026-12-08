from datetime import timedelta
from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand
from django.utils import timezone
from apps.employees.models import Employee
from apps.tasks.models import Task

User = get_user_model()


class Command(BaseCommand):
    help = 'Create default login user and sample employees/tasks in the database.'

    def handle(self, *args, **options):
        user, created = User.objects.get_or_create(
            username='alex.rivera',
            defaults={
                'email': 'alex.rivera@taskflow.dev',
                'first_name': 'Alex',
                'last_name': 'Rivera',
                'is_staff': True,
            },
        )
        if created:
            user.set_password('demo1234')
            user.save()
            self.stdout.write(self.style.SUCCESS('Created demo user: alex.rivera@taskflow.dev / demo1234'))

        if Employee.objects.exists():
            self.stdout.write('Employees already exist; skipping seed.')
            return

        elena = Employee.objects.create(name='Elena Rostova', email='elena.rostova@taskflow.dev')
        marcus = Employee.objects.create(name='Marcus Chen', email='marcus.chen@taskflow.dev')
        priya = Employee.objects.create(name='Priya Nair', email='priya.nair@taskflow.dev')
        david = Employee.objects.create(name='David Kim', email='david.kim@taskflow.dev')

        today = timezone.localdate()
        Task.objects.bulk_create([
            Task(
                title='Implement JWT Authentication',
                description='Configure access and refresh token rotation with SimpleJWT.',
                assigned_to=elena,
                priority='High',
                status='In Progress',
                due_date=today + timedelta(days=5),
            ),
            Task(
                title='Add Task Summary Endpoint',
                description='Aggregate task counts via GET /api/tasks/summary/.',
                assigned_to=marcus,
                priority='Medium',
                status='In Progress',
                due_date=today + timedelta(days=7),
            ),
            Task(
                title='Fix Due Date Validation',
                description='Reject past dates when creating a new task.',
                assigned_to=priya,
                priority='High',
                status='Pending',
                due_date=today + timedelta(days=3),
            ),
            Task(
                title='Optimize Database Indexes',
                description='Add composite indexes on status, priority, and due_date.',
                assigned_to=david,
                priority='Medium',
                status='Completed',
                due_date=today + timedelta(days=1),
            ),
        ])
        self.stdout.write(self.style.SUCCESS('Seeded employees and tasks into SQLite database.'))
