# Deployment

| Part | Host | URL |
|---|---|---|
| Database | Neon (PostgreSQL, London) | private connection string |
| Backend (api/) | Render, Web Service | https://safechild-api.onrender.com |
| Frontend (client/) | Vercel | https://safechild-indol.vercel.app/ |

## Backend on Render

1. Created a Web Service from the GitHub repo `Angela-Paul/child-safety-monitoring`.
2. Settings:
   - Root Directory: `api`
   - Build Command: `npm install --include=dev && npx prisma generate && npm run build && npx prisma migrate deploy`
   - Start Command: `node dist/main.js`
   - Instance type: Free
3. Environment variables: `DATABASE_URL` (Neon direct connection string) and `JWT_SECRET` (a new random value, different from local).
4. `main.ts` listens on `process.env.PORT`, because Render assigns the port.
5. Checked the deployment by opening `/children`, which returns 401 (the route exists and requires login).

## Frontend on Vercel

1. Imported the same repository with Root Directory `client` and the Vite preset.
2. Environment variable: `VITE_API_URL=https://safechild-api.onrender.com` (no trailing slash).
3. Added `client/vercel.json` so React Router pages such as `/parent` work on refresh:
   `{ "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }] }`

## Database

Used a separate Neon project for this app. The schema was applied with `npx prisma migrate dev` locally and `npx prisma migrate deploy` on Render. The staff and admin accounts come from the seed script.

## Issues and how they were resolved

| Issue | Cause | Fix |
|---|---|---|
| `P1001: Can't reach database server` | Neon free databases sleep when idle | Opened the Neon console to wake it, then retried |
| `prisma migrate dev` said "Already in sync" with no tables created | `schema.prisma` still had the default content | Pasted the real models, saved, and migrated again |
| Connection string failed | It ended with `&channel_binding=require` | Removed that part so it ends with `?sslmode=require` |
| Nested Git repository (`master` in the prompt) | `nest new` and Vite create their own `.git` folder | Deleted the inner `.git` so the root repository tracks everything |
| `EADDRINUSE: port 3000` locally | An earlier backend was still running | Stopped the old process, then restarted |
| Jest: "Must use import to load ES Module" | `@nestjs/common` ships as ESM | Run Jest with `node --experimental-vm-modules` and removed the default placeholder test |
| Blank page after login on localhost | An old login from another app was stored in the browser on the same port | Cleared local storage and made the home page ignore unknown roles |
| Pages returned 404 on refresh on Vercel | Single-page app routing | Added `vercel.json` rewrites |
| First request is slow in production | Render's free plan sleeps when idle | Documented it; open the API link once before using the app |