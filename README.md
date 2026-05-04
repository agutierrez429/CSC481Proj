# Community Share (React + Django) Prototype

This is a runnable full-stack prototype:

- **Backend:** Django + Django REST Framework (JWT auth)
- **Frontend:** React (Vite)
- **Database:** SQLite (development)

---

# 🛠 Prerequisites

All group members must have:

- **Python 3.10+** (3.12 recommended)
- **Node.js 18+**
- Git

Check versions:

```bash
python --version
node -v
```

Mac users may need:

```bash
python3 --version
```

---

# 🚀 First-Time Setup (Run Once Only)

After cloning the repository:

```bash
git clone <your-repo-url>
cd <repo-folder>
```

---

# 🔹 1) Backend Setup (Django)

Go into the backend folder:

```bash
cd backend
```

## Windows

```powershell
python -m venv .venv
.venv\Scripts\activate
python -m pip install -r requirements.txt
copy .env.example .env
python manage.py migrate
python manage.py seed
```

## macOS / Linux

```bash
python3 -m venv .venv
source .venv/bin/activate
python3 -m pip install -r requirements.txt
cp .env.example .env
python3 manage.py migrate
python3 manage.py seed
```

Backend runs at:

```
http://127.0.0.1:8000
```

Leave this terminal running when developing.

---

# 🔹 2) Frontend Setup (React)

Open a **new terminal**:

```bash
cd frontend
npm install
npm run dev
```

Frontend runs at:

```
http://localhost:5173
```

Open that in your browser.

Optional Google sign-in setup:

- Add `GOOGLE_OAUTH_CLIENT_ID` to `backend/.env`
- Add `VITE_GOOGLE_CLIENT_ID` to `frontend/.env`
- Use the same Google Web application client ID for both
- Install backend dependencies again after pulling this change: `python -m pip install -r requirements.txt`

---

# 👤 Demo Users (Seeded)

After running `python manage.py seed`, you can log in with:

- alex / password123
- maya / password123
- sam / password123

---

# 🔁 Running the App After First Setup

You DO NOT need to reinstall everything again.

Each time you want to start the app:

---

## Step 1 – Start Backend

### Windows

```powershell
cd backend
.venv\Scripts\activate
python manage.py runserver
```

### Mac

```bash
cd backend
source .venv/bin/activate
python3 manage.py runserver
```

---

## Step 2 – Start Frontend (New Terminal)

```bash
cd frontend
npm run dev
```

---

# 🛑 Stopping the App

In each terminal:

```
CTRL + C
```

---

# ❗ Important Notes for Group Members

- Backend and frontend must BOTH be running in development.
- The database is local (SQLite).
- Do NOT commit:
  - `.venv`
  - `node_modules`
  - `.env`
  - `db.sqlite3`

---

# 🧯 Troubleshooting

## If `.venv` breaks (common after moving folders)

Delete and recreate it.

### Windows

```powershell
cd backend
Remove-Item -Recurse -Force .venv
python -m venv .venv
.venv\Scripts\activate
python -m pip install -r requirements.txt
```

### Mac

```bash
cd backend
rm -rf .venv
python3 -m venv .venv
source .venv/bin/activate
python3 -m pip install -r requirements.txt
```

---

## If Python version issues occur

Recommended version: **Python 3.12**

Check installed versions:

```bash
py -0p
```

---

## If Google sign-in says support is not installed

The backend is running outside the virtual environment. Start Django with the backend venv Python:

### Windows

```powershell
cd backend
.\.venv\Scripts\python.exe manage.py runserver 127.0.0.1:8000
```

### Mac

```bash
cd backend
source .venv/bin/activate
python3 manage.py runserver 127.0.0.1:8000
```

If it still happens, reinstall backend dependencies inside the venv:

```powershell
cd backend
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
```

---

# 📦 Features

- Profiles with skill description + general location
- Communities by (city, state) and auto-join on profile save
- Posts in communities
- Messaging between profiles
- Search profiles and communities

---

# 🗄 Switching to a “Real” Database (Optional)

This project uses SQLite by default.

To switch to Postgres:

1. Set `DATABASE_URL` in `backend/.env`
2. Install:
   ```
   pip install psycopg[binary]
   ```
3. Update `communityshare/settings.py`
