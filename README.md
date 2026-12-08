# TaskFlow — Full Stack Task Management Application

Built with **Django REST Framework** (backend) and **Angular 19** (frontend).

## 1. Backend Setup (Django + DRF)

```powershell
cd backend
.\venv\Scripts\activate
python manage.py migrate
python manage.py seed_demo
python manage.py runserver
```

- API Base URL: `http://localhost:8000/api/`
- Demo Login: `alex.rivera@taskflow.dev` / `demo1234`
- Run Unit Tests: `python manage.py test`

## 2. Frontend Setup (Angular)

```powershell
cd frontend
npm install
npm start
```

- App URL: `http://localhost:4200`
