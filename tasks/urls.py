from django.urls import path
from . import views

urlpatterns = [
    path("", views.dashboard, name="dashboard"),
    path("api/health/", views.health, name="health"),
    path("api/tasks/", views.task_collection, name="task_collection"),
    path("api/tasks/<int:task_id>/", views.task_detail, name="task_detail"),
]
