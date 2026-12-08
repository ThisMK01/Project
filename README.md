# TaskFlow — Full Stack Task Management Application

TaskFlow is a task management application built with Django REST Framework and Angular 19.

## Requirements

- Python 3.13
- Node.js 22 and npm
- Docker Desktop, if you want to use Docker

## Run locally

### Start the backend

In PowerShell, from the project root:

```powershell
cd backend
py -3.13 -m venv venv
.\venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
python manage.py migrate
python manage.py seed_demo
python manage.py runserver
```

The backend API is available at `http://localhost:8000/api/`. The `seed_demo` command creates a demo account and sample employees and tasks.

### Start the frontend

Open a second PowerShell terminal from the project root:

```powershell
cd frontend
npm install
npm start
```

Open the app at `http://localhost:4200`.

## Demo account and Django admin

After running `python manage.py seed_demo`, sign in to the app with:

- Email: `alex.rivera@taskflow.dev`
- Password: `demo1234`

To create a separate Django administrator account, run this from the `backend` directory with the virtual environment active:

```powershell
python manage.py createsuperuser
```

The Django admin site is at `http://localhost:8000/admin/`.

## Run with Docker Compose

Make sure Docker Desktop is running, then run these commands from the project root:

```powershell
docker compose up --build -d
docker compose ps
```

Compose builds the backend image, runs database migrations when the backend starts, and starts the Angular development server in the frontend container. On a new database, seed the demo account and sample data with:

```powershell
docker compose exec backend python manage.py seed_demo
```

To create a Django administrator in the backend container:

```powershell
docker compose exec backend python manage.py createsuperuser
```

Open the app at `http://localhost:4200`. The API is at `http://localhost:8000/api/`, and Django admin is at `http://localhost:8000/admin/`.

Useful Docker commands:

```powershell
docker compose logs -f
docker compose down
```

The Docker Compose configuration uses development settings and a development-only secret key. Do not use it as-is for a production deployment.

## Tests

Run backend tests from the `backend` directory:

```powershell
python manage.py test
```

Run frontend tests from the `frontend` directory:

```powershell
npm test
```
