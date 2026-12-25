# TaskFlow — Python + Django Full-Stack Task Manager

A small full-stack task management app built with Django, HTML, CSS, and vanilla JavaScript.

## Features

- Create, view, update, and delete tasks
- Mark tasks as completed / pending
- Search tasks by title or description
- Filter by all, pending, and completed
- Dashboard counts for total, pending, and completed tasks
- JSON API backend
- No database, ORM, migrations, or external frontend framework

## Requirements

- Python 3.10+
- pip

## Run locally (Windows Git Bash)

Open this folder in VS Code, then run:

```bash
python -m venv venv
source venv/Scripts/activate
python -m pip install -r requirements.txt
python manage.py runserver
```

Open: http://127.0.0.1:8000/

Stop the server with `Ctrl + C`.

## Run locally (Windows PowerShell)

```powershell
python -m venv venv
.\venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
python manage.py runserver
```

## API endpoints

Base URL: `http://127.0.0.1:8000`

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/health/` | Health check |
| GET | `/api/tasks/` | List tasks |
| POST | `/api/tasks/` | Create task |
| GET | `/api/tasks/<id>/` | Get one task |
| PATCH | `/api/tasks/<id>/` | Update task |
| DELETE | `/api/tasks/<id>/` | Delete task |

### Create task example

POST `/api/tasks/`

```json
{
  "title": "Learn Django",
  "description": "Understand URL routing and views",
  "priority": "high"
}
```

### Update task example

PATCH `/api/tasks/1/`

```json
{
  "completed": true
}
```

### List filters

- `/api/tasks/?status=all`
- `/api/tasks/?status=pending`
- `/api/tasks/?status=completed`
- `/api/tasks/?q=django`

## Important: in-memory data only

Tasks are stored in a Python list inside the running Django process. Data disappears whenever the server restarts. This is intentional because this learning project does not use a database.

For a simple VPS demo, run a single Gunicorn worker so the in-memory task list is shared by requests handled by that one process. Multiple workers would each have separate memory and show different task lists.

## VPS deployment outline (Ubuntu)

After cloning/uploading this project to your VPS:

```bash
sudo apt update
sudo apt install -y python3 python3-venv python3-pip
cd taskflow-django
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
pip install gunicorn
gunicorn config.wsgi:application --bind 127.0.0.1:8000 --workers 1
```

This starts Gunicorn locally on the VPS. NGINX reverse proxy and domain/HTTPS configuration are separate deployment steps.

Before exposing a real public deployment, replace `SECRET_KEY`, set `DEBUG = False`, configure `ALLOWED_HOSTS`, and serve static files appropriately. This project is a learning/demo app, not a production-ready persistent task service.
