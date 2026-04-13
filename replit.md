# Football Predictions - ניחושי כדורגל

## Overview

A full-stack Hebrew (RTL) football prediction web app for a private group of 15-20 users. Features user authentication, round management, predictions, scoring, and an admin panel.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Frontend**: React + Vite (RTL/Hebrew)
- **Routing**: Wouter
- **UI**: Tailwind CSS + Radix UI + Framer Motion
- **Auth**: JWT (bcryptjs + jsonwebtoken), stored in localStorage
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)

## Key Features

- Full Hebrew interface (RTL layout)
- User registration/login with username + password
- Single-page design for users:
  - Leaderboard preview (top 3 + expandable full table)
  - Current round with match predictions or results
  - Previous round summary
- Prediction stats (% home win / draw / away win) as colored bars
- Admin panel at `/admin`:
  - Admin login (password protected)
  - Manage rounds (create, set status, mark as current)
  - Manage matches (add, edit, delete with optional logos/dates)
  - Set results and auto-calculate points
  - View/delete users
  - Season and full reset

## Scoring System

- Exact score: 3 points
- Correct winner/draw: 1 point
- Wrong: 0 points

## Admin Password

Default admin password is `admin123` (set via `ADMIN_PASSWORD` environment variable).

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/api-server run dev` — run API server locally

## Database Schema

- `users` — id, username, password (hashed), is_admin
- `rounds` — id, number, is_current, status (OPEN/LOCKED/FINISHED)
- `matches` — id, round_id, home_team, away_team, logos, date, scores
- `predictions` — id, user_id, match_id, predicted_home, predicted_away (unique per user/match)
- `points` — id, user_id, total_points

## Routes

- `GET /api/healthz` — health check
- `POST /api/auth/register` — register new user
- `POST /api/auth/login` — login
- `GET /api/auth/me` — get current user (requires auth)
- `GET /api/rounds/current` — current round with match details (requires auth)
- `GET /api/rounds/previous` — last finished round (requires auth)
- `POST /api/predictions` — save predictions (requires auth, round must be OPEN)
- `GET /api/leaderboard` — full leaderboard (public)
- `POST /api/admin/login` — admin login
- `GET/POST /api/admin/rounds` — manage rounds (requires admin)
- `PATCH/DELETE /api/admin/rounds/:id` — update/delete round
- `GET/POST /api/admin/rounds/:id/matches` — manage matches
- `PATCH/DELETE /api/admin/matches/:id` — update/delete match
- `POST /api/admin/matches/:id/result` — set result + recalculate points
- `GET /api/admin/users` — view all users
- `DELETE /api/admin/users/:id` — delete user
- `POST /api/admin/reset/predictions` — reset season
- `POST /api/admin/reset/full` — full reset
