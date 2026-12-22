# Deploying the School Management System

```
Browser  ->  Vercel (React app)  ->  Render (Express API)  ->  MongoDB Atlas (database)
```

You will create three things, in this order. The order matters because each step needs a value from the previous one.

| # | Service | What you get | You will copy out |
|---|---|---|---|
| 1 | MongoDB Atlas | the database | the connection string (`MONGO_URI`) |
| 2 | Render | the API | the API address, e.g. `https://sms-api.onrender.com` |
| 3 | Vercel | the website | the site address, e.g. `https://my-school.vercel.app` |

After step 3 you go back to Render once, to tell the API which website is allowed to call it (`CORS_ORIGIN`).

> Free plans change over time. The limits quoted below were checked in December 2026. Confirm them on each provider's pricing page before relying on them.

---

## 0. Before you start

1. Put the project on GitHub (one repository containing the `backend/` and `frontend/` folders):

   ```bash
   cd school-management-system
   git init
   git add .
   git commit -m "School management system"
   git branch -M main
   git remote add origin https://github.com/<you>/<repo>.git
   git push -u origin main
   ```

   The `.gitignore` already keeps `.env` files out of Git. Never commit a real `.env`.

2. Run `npm install` once inside `backend/` and inside `frontend/` and commit the generated `package-lock.json` files, so the hosts install exactly the versions you tested.

3. Decide what you are deploying:
   - **A real school:** use `npm run seed:admin` in step 5. No demo accounts.
   - **A demo or portfolio site:** use `npm run seed` in step 5. The demo logins are public, so never put real student data in that database.

---

## 1. MongoDB Atlas (the database)

1. Create an account at <https://www.mongodb.com/atlas> and create a project.
2. **Create a Free cluster.** Choose a region near your users, and use the same region for Render in step 2 where possible.
3. **Database Access, then Add New Database User.**
   - Authentication: Password. Username `sms_app`, and a long unique password.
   - Use letters and digits only. If the password contains `@ : / ? # %` it must be URL-encoded inside the connection string.
   - Privileges: give the user *Read and write* on the one database `school_management` only (Specific Privileges), not on every database.
4. **Network Access, then Add IP Address, then Allow Access From Anywhere** (`0.0.0.0/0`).
   Render's free instances do not have a fixed IP address, so a narrower list would lock the API out. The database password is then the thing protecting the data, so keep it strong.
5. **Connect, then Drivers**, and copy the connection string. Replace `<password>` and **add the database name before the `?`**:

   ```
   mongodb+srv://sms_app:YOUR_PASSWORD@cluster0.xxxxx.mongodb.net/school_management?retryWrites=true&w=majority
   ```

   That whole line is your `MONGO_URI`.

**Free cluster limits:** 0.5 GB of storage, 100 operations per second, and 10 GB in and out per rolling 7 days. That is plenty for a few hundred students. Storage does not grow automatically.

---

## 2. Render (the API)

### Option A: Blueprint (fewest clicks)

1. Render dashboard, **New, then Blueprint**, and select your GitHub repository.
2. Render reads `render.yaml` and asks for two values:
   - `MONGO_URI`: the string from step 1.
   - `CORS_ORIGIN`: not known yet, so enter `https://placeholder.vercel.app` for now.
3. `JWT_SECRET` is generated for you. Click **Apply**.

### Option B: by hand

**New, then Web Service**, pick the repository, then:

| Setting | Value |
|---|---|
| Root Directory | `backend` |
| Runtime | Node |
| Build Command | `npm install` |
| Start Command | `npm start` |
| Health Check Path | `/api/health` |
| Instance type | Free (to try it out) |

Environment variables:

| Key | Value |
|---|---|
| `NODE_ENV` | `production` |
| `MONGO_URI` | your Atlas string |
| `JWT_SECRET` | 32+ random characters. Generate one with `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"` |
| `CORS_ORIGIN` | `https://placeholder.vercel.app` for now |
| `JWT_EXPIRE` | `7d` |
| `JWT_COOKIE_EXPIRE` | `7` |
| `SCHOOL_UTC_OFFSET_MINUTES` | minutes ahead of UTC. `300` for UTC+5. This decides when "today" starts for attendance |

Do **not** set `PORT`; Render sets it.

### Check it

Open the **Logs** tab. You should see `MongoDB connected` and `SMS API running in production mode`. If a required variable is wrong, the log says exactly which one and the service stops, instead of failing later.

Then open `https://<your-service>.onrender.com/api/health`. It should show `"database": "connected"`. Copy the service address; you need it in step 3.

**Free instances sleep.** Render spins a free web service down after 15 minutes without traffic. The next request wakes it, which takes about a minute. Render also says free instances should not be used for production applications. For a real school, use a paid instance so the first login of the morning is not slow.

---

## 3. Vercel (the website)

1. <https://vercel.com>, **Add New, then Project**, import the same repository.
2. Set **Root Directory** to `frontend`. The framework is detected as Vite (build `npm run build`, output `dist`).
3. Add environment variables:

   | Key | Value |
   |---|---|
   | `VITE_API_URL` | `https://<your-service>.onrender.com/api` (note the `/api` at the end) |
   | `VITE_SCHOOL_NAME` | your school's name |
   | `VITE_CURRENCY` | e.g. `PKR` |
   | `VITE_LOCALE` | e.g. `en-PK` |

4. **Deploy.** Copy the production address, e.g. `https://my-school.vercel.app`.

Two things to know:

- `VITE_` values are baked into the site when it is built. If you change one later, **redeploy** the frontend for it to take effect.
- `frontend/vercel.json` makes addresses such as `/admin/students` open correctly when someone refreshes the page or opens a saved link. Without it, Vercel would answer 404.

Vercel's free Hobby plan is meant for personal, non-commercial use. Check Vercel's current terms before using it for a school.

---

## 4. Tell the API which website may call it

Back on Render, open the service, **Environment**, and change:

```
CORS_ORIGIN = https://my-school.vercel.app
```

Rules: scheme and host only (`https://...`), **no trailing slash and no path**. Several sites can be listed, separated by commas (for example a custom domain as well). Save; Render redeploys automatically.

Preview deployments on Vercel get their own random addresses. They are blocked unless you add them to `CORS_ORIGIN`.

---

## 5. Create the first admin

The API has no public sign-up, so the first account is created from your own computer, pointed at the Atlas database.

**Real school (recommended):** creates one admin and nothing else.

macOS or Linux:

```bash
cd backend
npm install
MONGO_URI="mongodb+srv://sms_app:...@cluster0.xxxxx.mongodb.net/school_management?retryWrites=true&w=majority" \
ADMIN_EMAIL="principal@yourschool.org" \
ADMIN_PASSWORD="a-long-unique-password" \
npm run seed:admin
```

Windows PowerShell:

```powershell
cd backend
npm install
$env:MONGO_URI = "mongodb+srv://sms_app:...@cluster0.xxxxx.mongodb.net/school_management?retryWrites=true&w=majority"
$env:ADMIN_EMAIL = "principal@yourschool.org"
$env:ADMIN_PASSWORD = "a-long-unique-password"
npm run seed:admin
```

The password must be at least 8 characters and not an obvious one. Running it again is harmless; it will say the account already exists.

**Demo or portfolio site only:**

```bash
MONGO_URI="..." npm run seed
```

This loads a demo school (22 students, 4 teachers, 2 classes, attendance, fees, results) with these public logins: `admin@school.com / admin123`, `teacher@school.com / teacher123`, `student@school.com / student123`. It refuses to run if the database already has data. `npm run seed:reset` wipes the database first and asks you to type the database name to confirm.

---

## 6. Check that everything works

- [ ] `https://<api>/api/health` shows `"database": "connected"`.
- [ ] Opening the Vercel address shows the sign-in page.
- [ ] You can sign in with the admin account.
- [ ] Refreshing on `/admin/students` still shows the page (no 404).
- [ ] The browser console (F12) shows no red CORS errors.
- [ ] Sign out and sign in as a teacher or student account and confirm they only see their own menus.

---

## 7. Updating the site later

Push to `main`. Render and Vercel both redeploy on their own. Changing `JWT_SECRET` signs everyone out, which is the right thing to do if it ever leaks.

## 8. Backups

Take your own copies of the data on a schedule. With the [MongoDB Database Tools](https://www.mongodb.com/try/download/database-tools) installed:

```bash
mongodump --uri="<MONGO_URI>" --out=backup-$(date +%Y%m%d)
```

Keep the dump somewhere private; it contains student and guardian details. Restore with `mongorestore`.

---

## Before real students use it

- [ ] Real admin created with `seed:admin`. Demo data is **not** loaded.
- [ ] `JWT_SECRET` is random and 32+ characters, and is stored only in Render.
- [ ] The Atlas user can only read and write the `school_management` database.
- [ ] `CORS_ORIGIN` lists only your real site(s).
- [ ] Everyone knows to change the password they were given (My profile, then Password).
- [ ] You have a backup routine (section 8) and a paid Render instance.

## Troubleshooting

| What you see | Likely cause and fix |
|---|---|
| Red CORS error in the browser console | `CORS_ORIGIN` on Render does not match the site address exactly. Check `https`, spelling, and that there is no trailing `/`. Redeploy after changing it. |
| Sign-in page says "Cannot reach the server" | `VITE_API_URL` is wrong or missing the `/api` ending, or the free API is still waking up (wait a minute). After fixing `VITE_API_URL`, **redeploy** the frontend. |
| Render logs show `MONGO_URI is not set` or `JWT_SECRET ...` | Add or correct the variable in Render, then redeploy. The message names the exact variable. |
| Render logs show `MongooseServerSelectionError` | Atlas is refusing the connection. Check Network Access has `0.0.0.0/0`, and that the username and password in `MONGO_URI` are right (URL-encode special characters). |
| `Authentication failed` from Atlas | Wrong database user or password, or the user lacks access to `school_management`. |
| Everyone was signed out suddenly | `JWT_SECRET` changed, or the API was redeployed with a different one. Sign in again. |
| 404 when refreshing a page on Vercel | `frontend/vercel.json` is missing from the deployed folder. Make sure Root Directory is `frontend`. |
| "Attendance for the wrong day" near midnight | Set `SCHOOL_UTC_OFFSET_MINUTES` (for example `300`). |
| First request each morning takes about a minute | The free Render instance was asleep. Use a paid instance. |
| `npm run seed` says the database already contains data | It protects existing data. Use `seed:reset` only if you really want to wipe it. |

---

## Setting up a new school (after the first admin exists)

Everything is done from the screens. Follow this order, because each step needs the one before it:

1. **Subjects:** add the subjects your school teaches.
2. **Teachers:** add staff, tick the subjects each can teach, and create a login for each teacher.
3. **Classes:** add each class and section. Open **Manage** on a class to give every subject a teacher (Subjects tab) and to lay out the weekly timetable (Timetable tab).
4. **Students:** admit students into a class. Tick "Create a login" to give a family access to attendance, results and fees.
5. **Fees:** open **Fee structures**, enter what each class pays (tuition and so on), then **Generate invoices** each month.
6. **Exams:** create an exam for a class, let teachers enter marks, then **Publish results** so families can see report cards.

Teachers and families sign in with the logins you create; they only ever see their own classes or their own child.
