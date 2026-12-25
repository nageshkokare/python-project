from threading import Lock

# Deliberately in-memory storage: no database, ORM, or file persistence.
_tasks = []
_next_id = 1
_lock = Lock()

def list_tasks():
    with _lock:
        return [task.copy() for task in _tasks]

def get_task(task_id):
    with _lock:
        for task in _tasks:
            if task["id"] == task_id:
                return task.copy()
    return None

def create_task(title, description="", priority="medium"):
    global _next_id
    with _lock:
        task = {
            "id": _next_id,
            "title": title,
            "description": description,
            "priority": priority,
            "completed": False,
        }
        _next_id += 1
        _tasks.append(task)
        return task.copy()

def update_task(task_id, updates):
    allowed = {"title", "description", "priority", "completed"}
    with _lock:
        for task in _tasks:
            if task["id"] == task_id:
                for key, value in updates.items():
                    if key in allowed:
                        task[key] = value
                return task.copy()
    return None

def delete_task(task_id):
    with _lock:
        for index, task in enumerate(_tasks):
            if task["id"] == task_id:
                del _tasks[index]
                return True
    return False
