# EliteCare — Full Setup Guide

This project is split into two independent folders:

```
EliteCare/
  backend/    Node.js + Express + MySQL REST API  (port 5000)
  frontend/   React + Vite web app                 (port 5173)
```

The frontend talks to the backend purely over HTTP (`VITE_API_URL`), so you can deploy, scale, or restart each one independently.

---

## Step 1 — Install MySQL

**Windows:** download & run the installer from https://dev.mysql.com/downloads/installer/ (choose "MySQL Server"). Remember the root password you set.

**macOS:**
```bash
brew install mysql
brew services start mysql
```

**Linux (Ubuntu/Debian):**
```bash
sudo apt update
sudo apt install mysql-server
sudo systemctl start mysql
sudo systemctl enable mysql
```

Verify it's running:
```bash
mysql --version
```

---

## Step 2 — Create the database and a dedicated user

Log in as root:
```bash
mysql -u root -p
```

Then run:
```sql
CREATE DATABASE elitecare_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'elitecare_user'@'localhost' IDENTIFIED BY 'change_this_password';
GRANT ALL PRIVILEGES ON elitecare_db.* TO 'elitecare_user'@'localhost';
FLUSH PRIVILEGES;
EXIT;
```

> Use a strong password in place of `change_this_password` — you'll put it in `backend/.env` next.

---

## Step 3 — Configure and start the backend

```bash
cd backend
npm install
cp .env.example .env
```

Edit `backend/.env`:
```env
DB_HOST=127.0.0.1
DB_PORT=3306
DB_USER=elitecare_user
DB_PASSWORD=change_this_password
DB_NAME=elitecare_db
JWT_SECRET=some_long_random_string_here
```
(Generate a good `JWT_SECRET` with `openssl rand -hex 32`.)

Create the tables and seed demo data (one command — creates all 10 tables + demo login accounts):
```bash
npm run db:init
```

You should see:
```
✅ Schema created / verified.
✅ Demo users ready: [ ... ]
🎉 Database seed complete. Demo logins:
   Patient -> john.doe@example.com / patient123
   Doctor  -> doctor@elitecare.com / doctor123
   Admin   -> admin@elitecare.com / admin123
```

Start the API server:
```bash
npm run dev
```
It runs at **http://localhost:5000**. Check it's alive: open http://localhost:5000/api/health in a browser — you should see `{"status":"ok", ...}`.

---

## Step 4 — Configure and start the frontend

Open a **second terminal**:
```bash
cd frontend
npm install
cp .env.example .env
```
`frontend/.env` should point at the backend (default is already correct for local dev):
```env
VITE_API_URL=http://localhost:5000/api
```

Start it:
```bash
npm run dev
```
Open **http://localhost:5173** in your browser.

---

## Step 5 — Log in

Use the "Quick Access Profiles" buttons on the login screen, or type the credentials manually:

| Role | Email | Password |
|---|---|---|
| Patient | john.doe@example.com | patient123 |
| Doctor | doctor@elitecare.com | doctor123 |
| Admin | admin@elitecare.com | admin123 |

Once logged in as the patient, open **Patient Dashboard** and scroll down — you'll see the new **Medical History** and **Prescription History** panels pulling live data from MySQL (a sample record and prescription are seeded so it isn't empty on first run).

---

## Verifying the database directly (optional)

```bash
mysql -u elitecare_user -p elitecare_db
SHOW TABLES;
SELECT * FROM users;
SELECT * FROM medical_records;
SELECT * FROM prescriptions;
```

---

## Inspecting the API with curl (optional)

```bash
# Login and grab a token
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"john.doe@example.com","password":"patient123"}'

# Use the returned token to call a protected route
curl http://localhost:5000/api/patients/medical-history \
  -H "Authorization: Bearer <PASTE_TOKEN_HERE>"
```

---

## What's already wired to real APIs

- Login & Registration (both dashboards route based on the role returned by the backend)
- Patient Dashboard: appointments, **Medical History**, **Prescription History**
- Full REST API exists for Doctor & Admin dashboards (`backend/README.md` has the full route table) — connecting each remaining panel is a matter of swapping its mock `useState` for a `useEffect` call into `frontend/src/services/doctorService.js` / `adminService.js`, following the same pattern already used in `PatientDashboard.jsx`.

## Troubleshooting

| Symptom | Fix |
|---|---|
| `❌ MySQL connection failed` on backend start | Check `DB_USER`/`DB_PASSWORD`/`DB_NAME` in `backend/.env`, and that MySQL is running (`sudo systemctl status mysql` / `brew services list`) |
| Login page shows "Something went wrong… check your connection" | Backend isn't running, or `VITE_API_URL` in `frontend/.env` doesn't match the backend's actual port |
| `ER_ACCESS_DENIED_ERROR` from MySQL | Re-run the `GRANT ALL PRIVILEGES` / `FLUSH PRIVILEGES` commands from Step 2 |
| CORS errors in browser console | Make sure `CORS_ORIGIN` in `backend/.env` matches the frontend URL exactly (`http://localhost:5173`) |
