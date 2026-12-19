# DataPilot

Production-grade data analytics SaaS — React frontend + Node.js/Express backend.

## Tech Stack

- **Frontend:** React, Vite, Tailwind CSS, Zustand, React Router
- **Backend:** Node.js, Express, Prisma, PostgreSQL
- **Auth:** JWT (access + refresh tokens in httpOnly cookies), bcrypt

## Project Structure

```
DataPilot/
├── frontend/          # React app (port 5173)
└── backend/           # Express API (port 3001)
```

## Getting Started

### Prerequisites

- Node.js 18+
- PostgreSQL 14+

### 1. Database Setup

Create a PostgreSQL database:

```sql
CREATE DATABASE datapilot;
```

### 2. Backend

```bash
cd backend
cp .env.example .env
# Edit .env with your DATABASE_URL and JWT secrets

npm install
npm run db:generate
npm run db:push
npm run dev
```

### 3. Frontend

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173

## Auth API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Create account + org |
| POST | `/api/auth/login` | Login |
| POST | `/api/auth/refresh` | Refresh access token |
| POST | `/api/auth/logout` | Logout |
| GET | `/api/auth/me` | Get current user |
| POST | `/api/auth/forgot-password` | Send reset email |
| POST | `/api/auth/reset-password` | Reset password |
| POST | `/api/auth/verify-email` | Verify email |
| POST | `/api/auth/resend-verification` | Resend verification |
| POST | `/api/auth/change-password` | Change password |

## Implementation Progress

- [x] Phase 1: Database schema + Prisma
- [x] Phase 2: Auth backend
- [x] Phase 3: Auth frontend (login, signup, forgot/reset password)
- [x] Phase 4: Protected routing + layout system (sidebar, navbar)
- [x] Phase 5: Landing page + pricing page
- [ ] Phase 6: File upload + data sources
- [ ] Phase 7: Dashboard with charts
- [ ] Phase 8: AI insights
- [ ] Phase 9: Reports + sharing
- [ ] Phase 10: Team management
- [ ] Phase 11: Stripe billing
- [ ] Phase 12: Notifications + alerts
- [ ] Phase 13: Export features
- [ ] Phase 14: Onboarding wizard
- [ ] Phase 15: Polish (dark mode, mobile, skeletons)
