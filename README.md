# Community Share (React + Django) Prototype

This is a runnable full-stack prototype:
- Django + Django REST Framework backend (JWT auth)
- React (Vite) frontend

## Prereqs
- Python 3.10+
- Node.js 18+

## Quick start (dev)

### 1) Backend
```bash
cd backend
python -m venv .venv
# Windows:
.venv\Scripts\activate
# macOS/Linux:
# source .venv/bin/activate

pip install -r requirements.txt
cp .env.example .env  # Windows: copy .env.example .env
python manage.py migrate
python manage.py seed
python manage.py runserver
```

Backend runs at: http://127.0.0.1:8000

### 2) Frontend
Open a new terminal:
```bash
cd frontend
npm install
npm run dev
```

Frontend runs at: http://127.0.0.1:5173

## Demo users (seeded)
- alex / password123
- maya / password123
- sam / password123

## Features
- Profiles with skill description + general location
- Communities by (city, state) and auto-join on profile save
- Posts in communities
- Messaging between profiles
- Search profiles and communities

## Switching to a “real” database
This project uses SQLite by default. To use Postgres:
1) Set `DATABASE_URL` in `backend/.env`
2) Install `psycopg[binary]`
3) Update `communityshare/settings.py` (see comments there)
