# EliteCare — Backend

Node.js + Express + MySQL REST API. JWT auth, role-based access (`patient`, `doctor`, `admin`).

## Setup

```bash
cd backend
npm install
cp .env.example .env
# edit .env: set DB_USER / DB_PASSWORD / DB_NAME / JWT_SECRET
npm run db:init     # creates tables + seeds demo accounts (see below)
npm run dev          # starts on http://localhost:5000
```

See the root `SETUP_GUIDE.md` for full MySQL install + setup steps.

## Demo accounts (created by `npm run db:init`)

| Role | Email | Password |
|---|---|---|
| Patient | john.doe@example.com | patient123 |
| Doctor | doctor@elitecare.com | doctor123 |
| Admin | admin@elitecare.com | admin123 |

## API reference

All routes are prefixed `/api`. Protected routes require header `Authorization: Bearer <token>` (token returned from login/register).

### Auth
| Method | Route | Access | Description |
|---|---|---|---|
| POST | `/auth/register` | public | Create account (`fullName`, `email`, `password`, `role?`, `phone?`) |
| POST | `/auth/login` | public | `{ email, password }` → `{ token, user }` |
| GET | `/auth/me` | any logged-in | Current user info |

### Patients
| Method | Route | Access | Description |
|---|---|---|---|
| GET | `/patients/profile` | patient (self) / doctor+admin (`?patientId=`) | Profile + medical flags |
| PUT | `/patients/profile` | patient | Update own profile |
| GET | `/patients/appointments` | patient / doctor+admin (`?patientId=`) | List appointments |
| POST | `/patients/appointments` | patient | Book appointment |
| PUT | `/patients/appointments/:id/cancel` | patient | Cancel own appointment |
| GET | `/patients/medical-history` | patient / doctor+admin (`?patientId=`) | **Medical History** feature |
| POST | `/patients/medical-history` | doctor, admin | Add a record for a patient |
| GET | `/patients/prescriptions` | patient / doctor+admin (`?patientId=`) | **Prescription History** feature |
| POST | `/patients/prescriptions` | doctor | Write a prescription (`medicines: [{name, dosage, frequency, duration, instructions}]`) |

### Doctors
| Method | Route | Access | Description |
|---|---|---|---|
| GET | `/doctors` | public | List doctors (`?specialization=`) |
| GET | `/doctors/:id` | public | Doctor detail + open slots |
| GET | `/doctors/me/profile` | doctor | Own profile |
| PUT | `/doctors/me/profile` | doctor | Update own profile |
| GET | `/doctors/me/appointments` | doctor | Own appointment list |
| PUT | `/doctors/me/appointments/:id` | doctor | Update status (`Scheduled/Completed/Cancelled`) |
| GET | `/doctors/me/patients` | doctor | Patients this doctor has treated |

### Admin
| Method | Route | Access | Description |
|---|---|---|---|
| GET | `/admin/stats` | admin | Dashboard counters |
| GET | `/admin/users` | admin | List users (`?role=&search=`) |
| POST | `/admin/users` | admin | Create a user (any role) |
| PUT | `/admin/users/:id` | admin | Update status/role/name/phone |
| DELETE | `/admin/users/:id` | admin | Delete a user |
| GET | `/admin/appointments` | admin | All appointments (any patient/doctor) |
| GET | `/admin/hospitals` | admin | List hospitals |
| POST | `/admin/hospitals` | admin | Add a hospital |

### Public
| Method | Route | Description |
|---|---|---|
| GET | `/hospitals` | Public hospital list (Nearby Hospitals page) |
| GET | `/health` | Health check |

### AI (Symptom Checker / Medicine Scanner / Chatbot)
| Method | Route | Access |
|---|---|---|
| POST | `/ai/symptoms` | logged-in |
| POST | `/ai/scan-med` | logged-in |
| POST | `/ai/chat` | logged-in |

Runs in mock mode automatically if `GEMINI_API_KEY` is blank in `.env`.

## Project layout

```
backend/
  config/db.js          MySQL connection pool
  controllers/           request handlers (business logic + SQL)
  routes/                Express routers, one per resource
  middleware/auth.js      JWT verification + role guard
  middleware/errorHandler.js
  sql/schema.sql          all CREATE TABLE statements
  sql/initDb.js           runs schema.sql + inserts demo/seed data
  server.js               app entry point
```
