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

Copy `.env.example` to `.env` and configure either **Neon PostgreSQL** (`DATABASE_PROVIDER=neon`) or **Cloud SQL / Standard PostgreSQL** (`DATABASE_PROVIDER=cloudsql`), along with your JWT and QR signing secrets:

```bash
cp .env.example .env
```

EventHub uses Drizzle ORM (`src/db/index.ts`, `src/db/config.ts`, `src/db/drizzle.config.ts`) and selects the PostgreSQL provider via `DATABASE_PROVIDER`:

- **Neon PostgreSQL (`DATABASE_PROVIDER=neon`)**:
  - **Runtime (`src/db/index.ts`)**: `NEON_HOST` (pooled hostname), `NEON_PORT=5432`, `NEON_DB_NAME`, `NEON_USER`, `NEON_PASSWORD`, `NEON_SSL=true` (enforces TLS with `rejectUnauthorized: true`). Never falls back to `SQL_*`.
  - **Migrations (`src/db/drizzle.config.ts`)**: `NEON_MIGRATION_HOST` (direct non-pooler hostname), `NEON_PORT=5432`, `NEON_DB_NAME`, `NEON_ADMIN_USER`, `NEON_ADMIN_PASSWORD`, `NEON_SSL=true`.
  - **Isolated Integration Tests (`npm test`)**: `NEON_TEST_HOST`, `NEON_TEST_DB_NAME`, `NEON_TEST_USER`, `NEON_TEST_PASSWORD` (must target a separate Neon branch or database from production).
- **Cloud SQL / Standard PostgreSQL (`DATABASE_PROVIDER=cloudsql`, default when omitted)**:
  - **Runtime**: `SQL_HOST`, `SQL_PORT`, `SQL_DB_NAME`, `SQL_USER`, `SQL_PASSWORD`, `SQL_SSL`.
  - **Migrations**: `SQL_MIGRATION_HOST` (or `SQL_HOST`), `SQL_PORT`, `SQL_DB_NAME`, `SQL_ADMIN_USER`, `SQL_ADMIN_PASSWORD`, `SQL_SSL`.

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

Run the automated integration & RBAC test suite (Vitest + Supertest against PostgreSQL; uses `NEON_TEST_*` when `DATABASE_PROVIDER=neon`):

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

- Root directory: `.`
- Build command: `npm run build`
- Output directory: `dist`
- `vercel.json` is preconfigured with SPA rewrites so direct links like `/events`, `/organizer`, and `/admin/pending-approvals` resolve cleanly.
- Set `VITE_API_BASE_URL` to your deployed backend URL (e.g., `https://eventhub-api.onrender.com`, without a trailing slash) when hosting the frontend separately from the Express API.

### Backend (Render / Railway / Cloud Run) + Neon PostgreSQL or Cloud SQL

- Root directory: `.`
- Build command: `npm ci`
- Start command: `npm start` (`NODE_ENV=production tsx server.ts`)
- Configure required environment variables:
  - **If using Neon**: `DATABASE_PROVIDER=neon`, `NEON_HOST` (pooled host), `NEON_MIGRATION_HOST` (direct host for migrations), `NEON_PORT=5432`, `NEON_DB_NAME=neondb`, `NEON_USER`, `NEON_PASSWORD`, `NEON_ADMIN_USER`, `NEON_ADMIN_PASSWORD`, `NEON_SSL=true`
  - **If using Cloud SQL**: `DATABASE_PROVIDER=cloudsql`, `SQL_HOST`, `SQL_MIGRATION_HOST`, `SQL_PORT=5432`, `SQL_DB_NAME`, `SQL_USER`, `SQL_PASSWORD`, `SQL_ADMIN_USER`, `SQL_ADMIN_PASSWORD`, `SQL_SSL=true`
  - **Security & CORS**: `NODE_ENV=production`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `JWT_ACCESS_TTL=15m`, `JWT_REFRESH_DAYS=7`, `QR_SIGNING_SECRET`, `CLIENT_ORIGIN=https://your-vercel-app.vercel.app`, `APP_URL=https://your-vercel-app.vercel.app`, `COOKIE_SECURE=true` (enables `HttpOnly; Secure; SameSite=None; Partitioned` refresh cookies over HTTPS)
  - **Optional**: `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` (recommended on Render for persistent media storage) and `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`
- Run schema push (`npx drizzle-kit push --config src/db/drizzle.config.ts`) and provision your Superuser via `npm run create-superuser`.
