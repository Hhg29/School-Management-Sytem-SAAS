# SMS Backend

## Setup checklist

1. `cp .env.example .env`
2. Set these three values in `.env` - **required**:

| Variable | What it is | If missing / wrong |
|---|---|---|
| `MONGO_URI` | MongoDB connection string | Server will not start |
| `JWT_SECRET` | Long random string (32+ chars in production) | Server will not start; otherwise every login would fail |
| `CORS_ORIGIN` | Frontend URL, e.g. `https://my-school.vercel.app` (comma-separate several) | Browser blocks every frontend request. In production the server will not start |

(`CLIENT_URL` still works as an alias for `CORS_ORIGIN`.)

3. `npm install && npm run dev`
4. Open `http://localhost:5000/api/health` - it should report `"database": "connected"`.

On startup the server prints exactly which variable is wrong, instead of failing silently.

## Tests

`npm test` runs an end-to-end suite (62 checks across auth, RBAC, every module and cascades) against a real MongoDB.
It uses `MONGO_TEST_URI` (default `mongodb://127.0.0.1:27017/sms_e2e_test`) and **drops that database**, so the name must contain "test".

## Seeding

| Command | Use |
|---|---|
| `npm run seed` | Demo school (22 students, 4 teachers, attendance, fees, results). Refuses unless the database is empty. |
| `npm run seed:reset` | Wipes everything, then loads the demo school. Asks you to type the database name. |
| `npm run seed:destroy` | Wipes everything. Asks you to type the database name. |
| `npm run seed:admin` | Creates one admin from `ADMIN_EMAIL`, `ADMIN_PASSWORD` (and optional `ADMIN_NAME`). Use this for a real school. |

Add `--yes` to skip the confirmation (for scripts). With `NODE_ENV=production` the demo data is refused (its passwords are public); use `seed:admin`.
