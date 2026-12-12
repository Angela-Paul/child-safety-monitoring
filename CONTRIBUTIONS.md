# Contributions

This was a solo capstone project, so all work was done by one person.

## Angela Wambui Wainaina

**Role:** Team Lead, Backend, Frontend, QA and Deployment (solo)

**What I built**
- Designed the database schema in Prisma (users, children, guardians, pickup codes, handover log, enums for roles, code status and outcome)
- Built the NestJS backend: JWT authentication, bcrypt password hashing, role guards, children and guardians endpoints, one-time pickup code generation and verification, handover logging and the report endpoint
- Built the React frontend: sign-up and login, protected routes by role, the parent screen, the staff handover screen and the report page
- Wrote 7 unit tests for the pickup service using a mocked Prisma client
- Deployed the backend to Render, the frontend to Vercel and the database to Neon
- Wrote the README, DEPLOYMENT.md and SYSTEM_DESIGN.md

**How I worked**
- Used the Week 1 to 5 coursework patterns (NestJS modules, DTO validation, guards, Prisma, React context and protected routes) as the base, and adapted them to a new problem
- Used an AI assistant (Claude) as a guide while building, for code drafts, debugging and explanations. I ran, tested and debugged everything myself, and I understand the code I submitted

**Honest notes**
- Solo project: there are no pull requests or teammate reviews
- Not yet done: end-to-end tests, automatic SMS delivery of codes, and parent notifications