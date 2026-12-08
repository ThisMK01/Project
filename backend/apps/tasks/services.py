from django.db.models import Count, Q
from django.utils import timezone
from rest_framework.exceptions import ValidationError
from .models import Task


def validate_task_business_rules(attrs: dict, instance: Task | None = None) -> None:
    """Enforce core domain rules for task creation and updates."""
    is_create = instance is None

    title = attrs.get('title', instance.title if instance else '')
    if not title or not str(title).strip():
        raise ValidationError({'title': 'Title is required.'})

    due_date = attrs.get('due_date', instance.due_date if instance else None)
    if due_date is None:
        raise ValidationError({'due_date': 'Due date is required.'})

    if is_create and due_date < timezone.localdate():
        raise ValidationError({'due_date': 'Due date cannot be in the past when creating a new task.'})

    status_val = attrs.get('status', instance.status if instance else Task.Status.PENDING)
    assigned_to = attrs.get('assigned_to', instance.assigned_to if instance else None)

    if status_val == Task.Status.COMPLETED and assigned_to is None:
        raise ValidationError(
            {'status': 'A task cannot be marked Completed unless it has an employee assigned.'}
        )


def get_task_summary() -> dict[str, int]:
    """Compute dashboard summary counts directly in the database."""
    agg = Task.objects.aggregate(
        total=Count('id'),
        pending=Count('id', filter=Q(status=Task.Status.PENDING)),
        in_progress=Count('id', filter=Q(status=Task.Status.IN_PROGRESS)),
        completed=Count('id', filter=Q(status=Task.Status.COMPLETED)),
    )
    return {
        'total': agg['total'] or 0,
        'pending': agg['pending'] or 0,
        'in_progress': agg['in_progress'] or 0,
        'completed': agg['completed'] or 0,
    }
