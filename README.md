# EventHub — University Event Management Platform

EventHub is a full-stack campus event discovery, registration, QR check-in, and administrative governance platform built with React, TypeScript, Tailwind CSS, Express, Drizzle ORM, and PostgreSQL (Cloud SQL).

## Architecture Overview

- **Frontend (`src/`)**: React 19 + TypeScript SPA on Vite, styled with Tailwind CSS, History API client-side routing, in-memory JWT access tokens, silent HttpOnly cookie refresh, and responsive collapsible dashboards.
- **Backend (`server.ts`, `src/server/`)**: Express REST API (`/api/v1/*`), Zod request validation, Helmet + CORS + anti-CSRF + rate limiting middleware, Multer/Cloudinary image uploads, Nodemailer email integration, and Swagger/OpenAPI docs at `/api/docs`.
- **Database (`src/db/`)**: PostgreSQL accessed via Drizzle ORM (`drizzle-orm` + `pg`) with transactional row-level locking (`SELECT ... FOR UPDATE`) for seat capacity enforcement and atomic QR check-ins.
- **Strict 3-Role RBAC**:
  - `PARTICIPANT`: Discover events, register for seats, view/rotate/cancel QR passes, save events, manage profile, and submit an Organizer access request.
  - `ORGANIZER`: Create and manage own events (`DRAFT` / `PENDING_APPROVAL` / `PUBLISHED`), submit campus venue proposals (`PENDING_APPROVAL`), view participant rosters, export CSVs, and verify/confirm QR passes for their own events.
  - `SUPERUSER`: Provisioned exclusively via CLI (never through public signup or seeded accounts). Approves/rejects organizer requests, pending events, and venue proposals; creates active venues directly; manages categories, users, platform settings, broadcast announcements, and immutable audit logs.

---

## Local Development Setup

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment Variables

Copy `.env.example` to `.env` and fill in your PostgreSQL (`SQL_*`), JWT, and QR signing secrets:

```bash
cp .env.example .env
```

> Note: Cloud SQL / PostgreSQL connections use `SQL_HOST`, `SQL_USER`, `SQL_PASSWORD`, `SQL_DB_NAME`, `SQL_ADMIN_USER`, and `SQL_ADMIN_PASSWORD` with Drizzle ORM (`src/db/index.ts` and `src/db/drizzle.config.ts`).

### 3. Push Database Schema & Seed Sample Data

```bash
npx drizzle-kit push --config src/db/drizzle.config.ts
npm run seed
```

`npm run seed` populates platform settings, categories, active venues, sample events, and sample `PARTICIPANT` and `ORGANIZER` accounts (default password from `SEED_DEMO_PASSWORD`, falling back to `CampusPass#2026` in dev). **Zero `SUPERUSER` accounts are created by seeding.**

### 4. Provision a Superuser via CLI

Create your first `SUPERUSER` account using the interactive CLI or flags:

```bash
npm run create-superuser -- --email=admin@university.edu --name="Dr. Hassan Raza" --password="SuperUserPass#2026"
```

### 5. Start Development Server

```bash
npm run dev
```

- Web App: `http://localhost:3000`
- Swagger API Docs: `http://localhost:3000/api/docs`
- Health Check: `http://localhost:3000/api/health`

---

## Verification & Testing

Run the automated integration & RBAC test suite (Vitest + Supertest against PostgreSQL):

```bash
npm test
```

Run TypeScript static type-checking and Vite production build:

```bash
npm run lint
npm run build
```

---

## Deployment Guide

### Frontend (Vercel)

- Connect the repository to Vercel.
- `vercel.json` is preconfigured with SPA rewrites so direct links like `/events`, `/organizer`, and `/admin/pending-approvals` resolve cleanly.
- Set `VITE_API_BASE_URL` to your deployed backend URL (e.g., `https://api.eventhub.university.edu`) when hosting the frontend separately from the Express API.

### Backend (Render / Railway / Cloud Run) + Managed PostgreSQL + Cloudinary

- Build command: `npm run build`
- Start command: `npm start`
- Configure required environment variables:
  - `SQL_HOST`, `SQL_USER`, `SQL_PASSWORD`, `SQL_DB_NAME`, `SQL_ADMIN_USER`, `SQL_ADMIN_PASSWORD`, `SQL_SSL=true`
  - `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `QR_SIGNING_SECRET`
  - `CLIENT_ORIGIN=https://your-vercel-app.vercel.app`
  - `COOKIE_SECURE=true` and `COOKIE_SAME_SITE=none` (required for cross-origin HttpOnly refresh cookies over HTTPS)
  - Optional: `CLOUDINARY_*` for persistent media storage and `SMTP_*` for transactional emails
- Run schema push (`npx drizzle-kit push --config src/db/drizzle.config.ts`) and provision your Superuser via `npm run create-superuser`.
