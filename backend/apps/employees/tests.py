from django.contrib.auth import get_user_model
from rest_framework import status
from rest_framework.test import APITestCase
from .models import Employee

User = get_user_model()


class EmployeeAPITestCase(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(
            username='alex',
            email='alex@taskflow.dev',
            password='password123',
        )
        self.client.force_authenticate(user=self.user)

    def test_requires_authentication(self):
        self.client.force_authenticate(user=None)
        res = self.client.get('/api/employees/')
        self.assertEqual(res.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_create_list_update_delete_employee(self):
        create_res = self.client.post(
            '/api/employees/',
            {'name': 'David Kim', 'email': 'david@taskflow.dev'},
            format='json',
        )
        self.assertEqual(create_res.status_code, status.HTTP_201_CREATED)
        emp_id = create_res.data['id']

        list_res = self.client.get('/api/employees/')
        self.assertEqual(list_res.status_code, status.HTTP_200_OK)
        self.assertEqual(len(list_res.data), 1)
        self.assertEqual(list_res.data[0]['name'], 'David Kim')

        update_res = self.client.put(
            f'/api/employees/{emp_id}/',
            {'name': 'David K.', 'email': 'david@taskflow.dev'},
            format='json',
        )
        self.assertEqual(update_res.status_code, status.HTTP_200_OK)
        self.assertEqual(update_res.data['name'], 'David K.')

        delete_res = self.client.delete(f'/api/employees/{emp_id}/')
        self.assertEqual(delete_res.status_code, status.HTTP_204_NO_CONTENT)
        self.assertFalse(Employee.objects.filter(id=emp_id).exists())
