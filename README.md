# School Management System

A MERN application for running a school: students, teachers, classes, attendance, exams and report cards, and fees. Three roles (admin, teacher, student or parent) each see only what they need.

- **Frontend:** React 18 (Vite), Tailwind CSS, React Router 6, Axios, Recharts, Lucide icons
- **Backend:** Node.js, Express, MongoDB with Mongoose, JWT authentication, express-validator
- **Deploy:** Render (API), Vercel (website), MongoDB Atlas (database). See [DEPLOYMENT.md](DEPLOYMENT.md)

## Run it on your computer

You need Node.js 18 or newer and a MongoDB database (a local MongoDB, or a free MongoDB Atlas cluster).

```bash
# 1. API
cd backend
npm install
cp .env.example .env        # then set MONGO_URI, JWT_SECRET and CORS_ORIGIN (see below)
npm run seed                # optional: loads a demo school into an EMPTY database
npm run dev                 # http://localhost:5000/api/health

# 2. Website (second terminal)
cd frontend
npm install
cp .env.example .env        # leave VITE_API_URL empty: the dev server forwards /api to the backend
npm run dev                 # http://localhost:5173
```

Required in `backend/.env`: `MONGO_URI`, `JWT_SECRET` (any long random string) and `CORS_ORIGIN` (`http://localhost:5173`). If one is missing, the server tells you which.

### Demo logins (after `npm run seed`)

| Role | Email | Password |
|---|---|---|
| Admin | `admin@school.com` | `admin123` |
| Teacher (class teacher of Grade 5 - A) | `teacher@school.com` | `teacher123` |
| Student / parent (Ali Khan) | `student@school.com` | `student123` |

These passwords are public. Use them on your own computer or a demo site only.

## Backend scripts

| Command | What it does |
|---|---|
| `npm run dev` / `npm start` | start the API with auto-restart / normally |
| `npm run seed` | load the demo school (only into an empty database) |
| `npm run seed:reset` | wipe the database, then load the demo school (asks you to confirm) |
| `npm run seed:destroy` | wipe the database (asks you to confirm) |
| `npm run seed:admin` | create only the first admin from `ADMIN_EMAIL` and `ADMIN_PASSWORD` (for real schools) |
| `npm test` | end-to-end API tests against a real MongoDB (`MONGO_TEST_URI`, default `mongodb://127.0.0.1:27017/sms_e2e_test`; the database is wiped, so its name must contain "test") |

## What each role can do

| | Admin | Teacher | Student / parent |
|---|---|---|---|
| Students | add, edit, delete | view (own classes) | view own record |
| Teachers, classes, subjects | manage | view own classes | view own class |
| Attendance | any class | own classes | view own |
| Exams and marks | create, publish | create and enter marks (own subjects) | view published results |
| Fees | invoices, payments, defaulters | none | view own invoices |
| Announcements | post | read | read |

## Project layout

```
backend/    Express API: models/, controllers/, routes/, middleware/, validators/, seeder/, tests/
frontend/   React app: pages/, components/, context/, services/, hooks/, config/
render.yaml            Render Blueprint for the API
frontend/vercel.json   Vercel settings for the website
DEPLOYMENT.md          step-by-step: Atlas, Render, Vercel
```

## API overview

Everything is under `/api`. Send `Authorization: Bearer <token>` (returned by `POST /auth/login`).

| Area | Endpoints |
|---|---|
| Auth | `POST /auth/login`, `POST /auth/logout`, `GET /auth/me`, `PUT /auth/profile`, `PUT /auth/change-password`, `POST /auth/register` (admin) |
| Users | `GET /users`, `PUT /users/:id/password`, `PUT /users/:id/status` (admin) |
| Subjects, classes | `/subjects`, `/classes` (+ `/:id/students`, `/:id/subjects`, `/:id/timetable`) |
| People | `/teachers` (+ `/me/timetable`), `/students` |
| Attendance | `POST /attendance`, `GET /attendance/sheet`, `/class-summary`, `/student/:id` |
| Exams | `/exams` (+ `PATCH /:id/publish`), `PUT /results/exam/:id`, `GET /results/exam/:id`, `/results/exam/:id/sheet`, `/results/student/:id`, `/results/report-card/:examId/:studentId` |
| Fees | `/fees` (+ `/generate`, `/summary`, `/:id/payments`, `/structures`) |
| Other | `/announcements`, `/dashboard/admin`, `/dashboard/teacher`, `/dashboard/student`, `GET /health` |

## Status

Everything in the plan is built and tested against a real MongoDB:

- **Admin:** dashboard with charts, students, teachers, classes (subjects, teachers and weekly timetable), subjects, attendance, exams and marks entry, ranked results, printable report cards, fees (structures, invoices, payments, defaulters), announcements.
- **Teacher:** dashboard, own students, attendance, exams and marks (only for the subjects they teach), timetable, announcements.
- **Student or parent:** dashboard, attendance, published results and report cards, fees (read-only), announcements.

Ideas for later: SMS or email reminders for fees, student photo upload, bulk import of students from a spreadsheet, a self-service "forgot password" flow.
