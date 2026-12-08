from rest_framework import serializers
from apps.employees.serializers import EmployeeSerializer
from .models import Task
from .services import validate_task_business_rules


class TaskSerializer(serializers.ModelSerializer):
    assigned_to_detail = EmployeeSerializer(source='assigned_to', read_only=True)

    class Meta:
        model = Task
        fields = [
            'id',
            'title',
            'description',
            'assigned_to',
            'assigned_to_detail',
            'priority',
            'status',
            'due_date',
            'created_at',
        ]
        read_only_fields = ['id', 'created_at', 'assigned_to_detail']

    def validate_title(self, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise serializers.ValidationError('Title is required.')
        return cleaned

    def validate(self, attrs):
        validate_task_business_rules(attrs, instance=self.instance)
        return attrs
