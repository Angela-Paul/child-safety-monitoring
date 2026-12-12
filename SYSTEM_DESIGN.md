# System Design: SafeChild

SafeChild lets a parent approve who may collect a child, issue a one-time pickup code for one approved guardian, and lets daycare staff verify that code at handover. Every attempt is logged.

This document explains how the system is put together and why.

## 1. Architecture

```mermaid
flowchart LR
    U1["Parent (browser or phone)"] --> FE
    U2["Staff or Admin (browser)"] --> FE
    FE["React frontend<br/>Vercel"] -->|"HTTPS, JSON, Bearer token"| API
    API["NestJS API<br/>Render"] -->|"Prisma"| DB[("PostgreSQL<br/>Neon")]
```

| Part | Technology | Hosted on | Responsibility |
|---|---|---|---|
| Frontend | React, Vite, React Router | Vercel | Screens for parents, staff and admin; stores the login token in the browser |
| Backend | NestJS, TypeScript | Render | Authentication, role checks, all business rules, logging |
| Database | PostgreSQL via Prisma | Neon | Stores users, children, guardians, codes and the handover log |

The frontend never talks to the database. Every rule that matters (who may do what, whether a code is valid) is enforced on the backend, because anyone can call an API directly and skip the frontend.

## 2. Database design

```mermaid
erDiagram
    USER ||--o{ CHILD : "is parent of"
    CHILD ||--o{ GUARDIAN : "has approved"
    CHILD ||--o{ PICKUPCODE : "has"
    GUARDIAN ||--o{ PICKUPCODE : "is named on"
    CHILD ||--o{ HANDOVERLOG : "is recorded in"
    GUARDIAN |o--o{ HANDOVERLOG : "collects in"
    USER ||--o{ HANDOVERLOG : "staff records"

    USER {
        int id PK
        string email UK
        string name
        string phone
        string password "bcrypt hash"
        enum role "PARENT, STAFF, ADMIN"
    }
    CHILD {
        int id PK
        string name
        int parentId FK
    }
    GUARDIAN {
        int id PK
        int childId FK
        string name
        string phone
        string relationship
        string idLast4 "last 4 digits only"
    }
    PICKUPCODE {
        int id PK
        int childId FK
        int guardianId FK
        string codeHash "bcrypt hash, never the code"
        enum status "ACTIVE, USED, EXPIRED, CANCELLED"
        datetime expiresAt
    }
    HANDOVERLOG {
        int id PK
        int childId FK
        int guardianId FK "nullable"
        int staffId FK
        enum outcome "RELEASED, REFUSED"
        string reason
        datetime createdAt
    }
```

Key decisions:

- **Enums for roles, code status and outcome.** PostgreSQL rejects any other value, and TypeScript catches typos before the code runs.
- **Foreign keys everywhere.** A guardian cannot exist without a child, and a log entry cannot point to a child that does not exist.
- **The code is stored only as a hash.** If the database leaked, the codes could not be read. The real code is shown once to the parent and never saved.
- **Only the last 4 digits of the guardian's ID are stored.** Staff can compare them with the physical ID without the system holding full ID numbers. This keeps children's and guardians' data to the minimum needed.
- **`guardianId` on the log is optional.** A refusal can happen when there is no active code, so there may be no guardian to record.

## 3. Main flows

### Parent creates a pickup code

```mermaid
sequenceDiagram
    actor P as Parent
    participant FE as React app
    participant API as NestJS API
    participant DB as PostgreSQL

    P->>FE: Choose guardian, click Generate code
    FE->>API: POST /pickup-codes (token, childId, guardianId)
    API->>API: JwtAuthGuard and RolesGuard check PARENT
    API->>DB: Does this child belong to this parent?
    API->>DB: Is this guardian approved for this child?
    API->>DB: Cancel older ACTIVE codes for the child
    API->>API: Generate 6-digit code, hash it, set 30 minute expiry
    API->>DB: Save hash and expiry
    API-->>FE: The plain code, shown once
    FE-->>P: Code on screen, parent shares it with the guardian
```

### Staff verifies a pickup

```mermaid
sequenceDiagram
    actor S as Staff
    participant FE as React app
    participant API as NestJS API
    participant DB as PostgreSQL

    S->>FE: Select child, type the code
    FE->>API: POST /handover/verify (token, childId, code)
    API->>API: Guards check STAFF or ADMIN
    API->>DB: Find the ACTIVE code for this child
    alt no active code
        API->>DB: Log REFUSED (no active code)
        API-->>FE: 403 Do not release
    else code expired
        API->>DB: Mark EXPIRED, log REFUSED
        API-->>FE: 403 Do not release
    else code does not match
        API->>DB: Log REFUSED (incorrect code)
        API-->>FE: 403 Do not release
    else code matches
        API->>DB: Transaction: mark code USED and log RELEASED
        API-->>FE: Guardian name, relationship, phone, ID last 4
        FE-->>S: Release the child after checking the ID
    end
```

The release and the "code used" update run in one database transaction, so a code cannot be marked used without the log entry, or the reverse.

## 4. Roles and access

| Role | How the account is created | Can do |
|---|---|---|
| PARENT | Self sign-up | Add children and guardians, generate codes, see their own pickup history |
| STAFF | Seeded by the system | Verify handovers, see the report |
| ADMIN | Seeded by the system | Same as staff |

Sign-up always creates a PARENT, so nobody can make themselves staff or admin. Role checks run in a reusable `JwtAuthGuard` and `RolesGuard` on the server. The frontend also hides pages by role, but that is only convenience.

## 5. Security measures

| Risk | Measure |
|---|---|
| Stolen database | Passwords and pickup codes are bcrypt hashes; only the last 4 ID digits are stored |
| Guessing a code | 6 digits, one use, 30 minute expiry, only one active code per child, every wrong attempt is logged |
| Reusing a code | Status becomes USED in the same transaction as the release |
| Someone calling the API directly | Token verification and role guards on every protected route |
| Bad input | DTO validation with `ValidationPipe` (`whitelist: true` strips unknown fields) |
| Parent accessing another family's child | Every parent action checks that the child's `parentId` matches the logged-in user |
| Secrets in the repository | `.env` is git-ignored; production secrets live in Render and Vercel settings |

## 6. Technology choices

| Choice | Reason |
|---|---|
| NestJS and TypeScript | Enforced structure (modules, controllers, services), dependency injection, and the same language as the frontend |
| PostgreSQL | The data is relational (parents, children, guardians and codes link together) and benefits from foreign keys and transactions |
| Prisma | A typed client generated from one schema file, plus migrations |
| JWT | Stateless login that works across a separate frontend and backend |
| React and Vite | Fast development and a mobile-friendly single-page app |
| Neon, Render, Vercel | Free tiers, deploy straight from GitHub |

## 7. Deployment layout

```mermaid
flowchart TB
    GH["GitHub repository<br/>child-safety-monitoring"] -->|"auto deploy, root: client"| V["Vercel<br/>safechild-indol.vercel.app"]
    GH -->|"auto deploy, root: api"| R["Render<br/>safechild-api.onrender.com"]
    V -->|"VITE_API_URL"| R
    R -->|"DATABASE_URL, JWT_SECRET"| N[("Neon PostgreSQL")]
```

| Setting | Where | Purpose |
|---|---|---|
| `VITE_API_URL` | Vercel | Address of the backend |
| `DATABASE_URL` | Render | Neon connection string |
| `JWT_SECRET` | Render | Key used to sign login tokens |

See [DEPLOYMENT.md](DEPLOYMENT.md) for the steps and the issues solved along the way.

## 8. Limitations and next steps

- The parent shares the code with the guardian manually; automatic SMS delivery would remove that step.
- Parents are not notified when their child is released.
- There is no emergency override for when a parent cannot be reached; it would need a logged reason from an admin.
- A production version needs parental consent, a privacy policy and a retention rule for handover logs, in line with the Kenya Data Protection Act, 2019.
- The free hosting plan sleeps when idle, so the first request can take up to 50 seconds.
