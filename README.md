# SafeChild: Child Safety and Monitoring System

SafeChild helps parents control exactly who collects their child from a daycare. A parent approves named guardians, then generates a one-time pickup code for one guardian. Daycare staff verify the code at pickup, and every attempt is logged.

**SDG alignment:** SDG 16.2 (ending abuse, exploitation and violence against children) and SDG 4.2 (quality early childhood care).

## Live Demo

- **Frontend:** https://safechild-indol.vercel.app/
- **Backend API:** https://safechild-api.onrender.com
- The API runs on a free plan and sleeps when idle. Open the API link once and wait up to 50 seconds before using the app.

**Demo accounts**

| Role | Email | Password |
|---|---|---|
| Staff | staff@safechild.com | Staff123! |
| Admin | admin@safechild.com | Admin123! |
| Parent | register on the sign-up page | your own |

## The Problem

Daycares often release children on a verbal claim or a phone call. A parent cannot prove who was approved, and the daycare has no record of who collected a child. SafeChild makes the approval explicit, expires it quickly, and keeps an audit trail.

## Features

**Parents**
- Register and log in
- Add children
- Approve guardians (name, phone, relationship, last 4 digits of ID)
- Generate a one-time 6-digit pickup code for one guardian (valid for 30 minutes)
- See their own pickup history

**Staff**
- Verify a pickup by selecting the child and entering the code
- The system releases or refuses the child, and shows the guardian's name and the ID digits to check

**Staff and admin**
- Handover report with totals (released, refused) and every attempt

**Security rules enforced on the server**
- Role-based access (PARENT, STAFF, ADMIN) with guards; staff and admin accounts cannot be created through sign-up
- Pickup codes are stored only as bcrypt hashes
- A code works once, expires after 30 minutes, and creating a new code cancels the old one
- Wrong, expired and reused codes are refused and logged
- Only the last 4 digits of a guardian's ID are stored
- Passwords are hashed with bcrypt, and request bodies are validated with DTOs

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React, Vite, React Router, Context API |
| Backend | NestJS, TypeScript, Passport JWT |
| Database | PostgreSQL (Neon), Prisma ORM |
| Testing | Jest (unit tests with a mocked Prisma client) |
| Hosting | Vercel (frontend), Render (backend) |

## Project Structure

```
child-safety-monitoring/
├── api/        NestJS backend (auth, children, pickup, Prisma)
├── client/     React frontend
├── README.md
├── DEPLOYMENT.md
├── CONTRIBUTIONS.md
└── SYSTEM_DESIGN.md
```

## Setup Instructions

### Prerequisites
- Node.js LTS
- A PostgreSQL database (for example a free Neon project)

### Backend
1. `cd api`
2. `npm install`
3. Copy `.env.example` to `.env` and set `DATABASE_URL` and `JWT_SECRET`
4. `npx prisma migrate deploy`
5. `npx prisma db seed` (creates the staff and admin accounts)
6. `npm run start:dev` (runs on http://localhost:3000)

### Frontend
1. `cd client`
2. `npm install`
3. Create `client/.env` with `VITE_API_URL=http://localhost:3000`
4. `npm run dev` (runs on http://localhost:5173)

### Tests

```
cd api
npm test
```

## Main API Endpoints

| Method | Route | Access |
|---|---|---|
| POST | /auth/register, /auth/login | Public |
| POST | /children | Parent |
| GET | /children/mine | Parent |
| POST | /children/:id/guardians | Parent |
| POST | /pickup-codes | Parent |
| GET | /handover/mine | Parent |
| GET | /children | Staff, Admin |
| POST | /handover/verify | Staff, Admin |
| GET | /admin/handovers | Staff, Admin |

## Screenshots

| Screen | Image |
|---|---|
| Landing page | ![Landing](docs/screenshots/01-landing.png) |
| Parent: children and guardians | ![Parent](docs/screenshots/02-parent.png) |
| Parent: pickup code generated | ![Code](docs/screenshots/03-code.png) |
| Staff: code accepted | ![Accepted](docs/screenshots/04-accepted.png) |
| Staff: code refused | ![Refused](docs/screenshots/05-refused.png) |
| Handover report | ![Report](docs/screenshots/06-report.png) |

## Limitations and Future Work

- The parent shares the code with the guardian themselves; automatic SMS (for example through Africa's Talking) is planned
- Parents are not yet notified when a child is released
- No emergency override flow for when a parent cannot be reached
- Children's data is sensitive: a production version would add explicit parental consent and a privacy policy in line with the Kenya Data Protection Act, 2019

## Documentation

- [DEPLOYMENT.md](DEPLOYMENT.md)
- [CONTRIBUTIONS.md](CONTRIBUTIONS.md)
- [SYSTEM_DESIGN.md](SYSTEM_DESIGN.md)