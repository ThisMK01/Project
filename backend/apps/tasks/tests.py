from datetime import timedelta
from django.contrib.auth import get_user_model
from django.utils import timezone
from rest_framework import status
from rest_framework.test import APITestCase
from apps.employees.models import Employee
from .models import Task

User = get_user_model()


class TaskAPITestCase(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(
            username='alex',
            email='alex@taskflow.dev',
            password='password123',
        )
        self.client.force_authenticate(user=self.user)
        self.employee = Employee.objects.create(
            name='Elena Rostova',
            email='elena@taskflow.dev',
        )
        self.today = timezone.localdate()

    def test_create_task_success(self):
        payload = {
            'title': 'Implement JWT Auth',
            'description': 'Add SimpleJWT endpoints',
            'assigned_to': self.employee.id,
            'priority': 'High',
            'status': 'Pending',
            'due_date': (self.today + timedelta(days=3)).isoformat(),
        }
        res = self.client.post('/api/tasks/', payload, format='json')
        self.assertEqual(res.status_code, status.HTTP_201_CREATED)
        self.assertEqual(res.data['title'], 'Implement JWT Auth')
        self.assertEqual(res.data['assigned_to_detail']['name'], 'Elena Rostova')

    def test_reject_past_due_date_on_create(self):
        payload = {
            'title': 'Past Due Task',
            'assigned_to': self.employee.id,
            'priority': 'Medium',
            'status': 'Pending',
            'due_date': (self.today - timedelta(days=1)).isoformat(),
        }
        res = self.client.post('/api/tasks/', payload, format='json')
        self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)

    def test_reject_completed_without_employee(self):
        payload = {
            'title': 'Unassigned Completed Task',
            'assigned_to': None,
            'priority': 'Low',
            'status': 'Completed',
            'due_date': (self.today + timedelta(days=2)).isoformat(),
        }
        res = self.client.post('/api/tasks/', payload, format='json')
        self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)

    def test_filter_tasks_by_status_priority_and_search(self):
        Task.objects.create(
            title='Fix API Validation',
            assigned_to=self.employee,
            priority='High',
            status='Pending',
            due_date=self.today + timedelta(days=2),
        )
        Task.objects.create(
            title='Setup Docker',
            assigned_to=self.employee,
            priority='Low',
            status='Completed',
            due_date=self.today + timedelta(days=5),
        )

        res = self.client.get('/api/tasks/?status=Pending&priority=High&search=Validation')
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(res.data['count'], 1)
        self.assertEqual(res.data['results'][0]['title'], 'Fix API Validation')

    def test_task_summary_endpoint(self):
        Task.objects.create(
            title='Task 1',
            assigned_to=self.employee,
            priority='Medium',
            status='Pending',
            due_date=self.today + timedelta(days=1),
        )
        Task.objects.create(
            title='Task 2',
            assigned_to=self.employee,
            priority='High',
            status='In Progress',
            due_date=self.today + timedelta(days=2),
        )
        Task.objects.create(
            title='Task 3',
            assigned_to=self.employee,
            priority='Low',
            status='Completed',
            due_date=self.today + timedelta(days=3),
        )

        res = self.client.get('/api/tasks/summary/')
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(res.data, {'total': 3, 'pending': 1, 'in_progress': 1, 'completed': 1})

    def test_pagination_max_page_size_is_5(self):
        for i in range(6):
            Task.objects.create(
                title=f'Paginated Task {i + 1}',
                assigned_to=self.employee,
                priority='Medium',
                status='Pending',
                due_date=self.today + timedelta(days=i + 1),
            )

        res = self.client.get('/api/tasks/?page_size=10')
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(res.data['count'], 6)
        self.assertEqual(len(res.data['results']), 5)

    def test_ordering_by_due_date(self):
        Task.objects.create(
            title='Later Task',
            assigned_to=self.employee,
            priority='Low',
            status='Pending',
            due_date=self.today + timedelta(days=10),
        )
        Task.objects.create(
            title='Sooner Task',
            assigned_to=self.employee,
            priority='High',
            status='Pending',
            due_date=self.today + timedelta(days=1),
        )

        res = self.client.get('/api/tasks/?ordering=due_date')
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        titles = [item['title'] for item in res.data['results']]
        self.assertEqual(titles, ['Sooner Task', 'Later Task'])

    def test_update_and_delete_task(self):
        task = Task.objects.create(
            title='Initial Title',
            assigned_to=self.employee,
            priority='Low',
            status='Pending',
            due_date=self.today + timedelta(days=4),
        )

        update_res = self.client.put(
            f'/api/tasks/{task.id}/',
            {
                'title': 'Updated Title',
                'description': 'Done',
                'assigned_to': self.employee.id,
                'priority': 'High',
                'status': 'Completed',
                'due_date': (self.today + timedelta(days=4)).isoformat(),
            },
            format='json',
        )
        self.assertEqual(update_res.status_code, status.HTTP_200_OK)
        self.assertEqual(update_res.data['status'], 'Completed')

        delete_res = self.client.delete(f'/api/tasks/{task.id}/')
        self.assertEqual(delete_res.status_code, status.HTTP_204_NO_CONTENT)
        self.assertFalse(Task.objects.filter(id=task.id).exists())

    def test_semantic_ordering_by_priority_and_status(self):
        Task.objects.create(
            title='Medium Task',
            assigned_to=self.employee,
            priority='Medium',
            status='Completed',
            due_date=self.today + timedelta(days=2),
        )
        Task.objects.create(
            title='High Task',
            assigned_to=self.employee,
            priority='High',
            status='Pending',
            due_date=self.today + timedelta(days=2),
        )
        Task.objects.create(
            title='Low Task',
            assigned_to=self.employee,
            priority='Low',
            status='In Progress',
            due_date=self.today + timedelta(days=2),
        )

        prio_res = self.client.get('/api/tasks/?ordering=priority')
        self.assertEqual(prio_res.status_code, status.HTTP_200_OK)
        self.assertEqual(
            [item['priority'] for item in prio_res.data['results']],
            ['Low', 'Medium', 'High'],
        )

        status_res = self.client.get('/api/tasks/?ordering=status')
        self.assertEqual(status_res.status_code, status.HTTP_200_OK)
        self.assertEqual(
            [item['status'] for item in status_res.data['results']],
            ['Pending', 'In Progress', 'Completed'],
        )
