from django.db.models import Case, IntegerField, Value, When
from rest_framework import filters, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response
from django_filters.rest_framework import DjangoFilterBackend
from .filters import TaskFilter
from .models import Task
from .pagination import TaskPagination
from .serializers import TaskSerializer
from .services import get_task_summary


class TaskOrderingFilter(filters.OrderingFilter):
    """Map semantic priority and status ordering fields to integer rank annotations."""

    _FIELD_MAP = {
        'priority': 'priority_rank',
        '-priority': '-priority_rank',
        'status': 'status_rank',
        '-status': '-status_rank',
    }

    def get_ordering(self, request, queryset, view):
        ordering = super().get_ordering(request, queryset, view)
        if not ordering:
            return ordering
        return [self._FIELD_MAP.get(field, field) for field in ordering]


class TaskViewSet(viewsets.ModelViewSet):
    queryset = Task.objects.select_related('assigned_to').annotate(
        priority_rank=Case(
            When(priority='Low', then=Value(1)),
            When(priority='Medium', then=Value(2)),
            When(priority='High', then=Value(3)),
            default=Value(0),
            output_field=IntegerField(),
        ),
        status_rank=Case(
            When(status='Pending', then=Value(1)),
            When(status='In Progress', then=Value(2)),
            When(status='Completed', then=Value(3)),
            default=Value(0),
            output_field=IntegerField(),
        ),
    )
    serializer_class = TaskSerializer
    pagination_class = TaskPagination
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, TaskOrderingFilter]
    filterset_class = TaskFilter
    search_fields = ['title']
    ordering_fields = ['due_date', 'created_at', 'priority', 'status']

    @action(detail=False, methods=['get'], url_path='summary')
    def summary(self, request):
        return Response(get_task_summary())
