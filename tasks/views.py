import json

from django.http import JsonResponse
from django.shortcuts import render
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_http_methods

from . import store

VALID_PRIORITIES = {"low", "medium", "high"}

def dashboard(request):
    return render(request, "tasks/index.html")

def health(request):
    return JsonResponse({"status": "ok", "message": "TaskFlow API is running."})

def _read_json(request):
    try:
        payload = json.loads(request.body or b"{}")
    except (json.JSONDecodeError, UnicodeDecodeError):
        return None, JsonResponse(
            {"error": "Request body must contain valid JSON."},
            status=400,
        )
    if not isinstance(payload, dict):
        return None, JsonResponse({"error": "JSON body must be an object."}, status=400)
    return payload, None

@csrf_exempt
@require_http_methods(["GET", "POST"])
def task_collection(request):
    if request.method == "GET":
        tasks = store.list_tasks()
        query = request.GET.get("q", "").strip().lower()
        status = request.GET.get("status", "all").lower()

        if query:
            tasks = [
                task for task in tasks
                if query in task["title"].lower()
                or query in task["description"].lower()
            ]

        if status == "pending":
            tasks = [task for task in tasks if not task["completed"]]
        elif status == "completed":
            tasks = [task for task in tasks if task["completed"]]

        tasks.sort(key=lambda item: item["id"], reverse=True)
        return JsonResponse({"tasks": tasks, "count": len(tasks)})

    payload, error = _read_json(request)
    if error:
        return error

    title = str(payload.get("title", "")).strip()
    description = str(payload.get("description", "")).strip()
    priority = str(payload.get("priority", "medium")).lower()

    if not title:
        return JsonResponse({"error": "Task title is required."}, status=400)
    if len(title) > 120:
        return JsonResponse({"error": "Title must be 120 characters or fewer."}, status=400)
    if len(description) > 500:
        return JsonResponse({"error": "Description must be 500 characters or fewer."}, status=400)
    if priority not in VALID_PRIORITIES:
        return JsonResponse({"error": "Priority must be low, medium, or high."}, status=400)

    task = store.create_task(title, description, priority)
    return JsonResponse({"message": "Task created.", "task": task}, status=201)

@csrf_exempt
@require_http_methods(["GET", "PATCH", "DELETE"])
def task_detail(request, task_id):
    if request.method == "GET":
        task = store.get_task(task_id)
        if task is None:
            return JsonResponse({"error": "Task not found."}, status=404)
        return JsonResponse({"task": task})

    if request.method == "DELETE":
        if not store.delete_task(task_id):
            return JsonResponse({"error": "Task not found."}, status=404)
        return JsonResponse({"message": "Task deleted."})

    payload, error = _read_json(request)
    if error:
        return error

    updates = {}
    if "title" in payload:
        title = str(payload["title"]).strip()
        if not title:
            return JsonResponse({"error": "Task title cannot be empty."}, status=400)
        if len(title) > 120:
            return JsonResponse({"error": "Title must be 120 characters or fewer."}, status=400)
        updates["title"] = title

    if "description" in payload:
        description = str(payload["description"]).strip()
        if len(description) > 500:
            return JsonResponse({"error": "Description must be 500 characters or fewer."}, status=400)
        updates["description"] = description

    if "priority" in payload:
        priority = str(payload["priority"]).lower()
        if priority not in VALID_PRIORITIES:
            return JsonResponse({"error": "Priority must be low, medium, or high."}, status=400)
        updates["priority"] = priority

    if "completed" in payload:
        if not isinstance(payload["completed"], bool):
            return JsonResponse({"error": "completed must be true or false."}, status=400)
        updates["completed"] = payload["completed"]

    if not updates:
        return JsonResponse({"error": "Provide at least one field to update."}, status=400)

    task = store.update_task(task_id, updates)
    if task is None:
        return JsonResponse({"error": "Task not found."}, status=404)
    return JsonResponse({"message": "Task updated.", "task": task})
