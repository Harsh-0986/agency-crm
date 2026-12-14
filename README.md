# Agency CRM - Employee Management System

A modern, full-stack employee management system built with Next.js 16, React 19, Prisma, and PostgreSQL (Neon DB).

## Features

### 🔐 Authentication & Roles
- **Owner Login** - Full access to all features
- **Employee Login** - Limited to own attendance
- **Secure password hashing** with bcryptjs
- **First-login password change** enforcement
- **Session management** with NextAuth v5

### 👥 Employee Management (Owner Only)
- Create/edit/delete employees
- Employee profiles with ID, department, position, contact info
- Activate/deactivate employees
- Default password generation

### ⏰ Attendance Tracking
- **Punch In/Out** with real-time tracking
- **Employee view** - Own attendance only
- **Owner view** - Team attendance dashboard with:
  - Monthly calendar heatmap
  - Statistical charts (Recharts)
  - Employee summary tables
  - Export capability

### 📊 Analytics & Reports
- Daily/Monthly attendance statistics
- Visual charts: bar charts, line charts
- Work hours calculation
- Status tracking (Present, Late, Absent, Half Day, On Leave)

## Tech Stack

- **Framework**: Next.js 16 (App Router, Server Components)
- **Language**: TypeScript
- **Database**: PostgreSQL (Neon DB) with Prisma ORM
- **Authentication**: NextAuth v5 (Credentials provider)
- **Styling**: Tailwind CSS v4 + shadcn/ui (Base UI)
- **Charts**: Recharts
- **Forms**: React Hook Form + Zod
- **Notifications**: Sonner
- **Date Handling**: date-fns

## Getting Started

### Prerequisites
- Node.js 18+
- PostgreSQL database (Neon DB recommended)
- npm or pnpm

### Installation

1. **Clone and install dependencies**
```bash
cd agency-crm-plus-employee-management
npm install
```

2. **Set up environment variables**
```bash
cp .env.example .env
```
Edit `.env` with your database URL and auth secret:
```env
DATABASE_URL="postgresql://user:password@host:5432/database?schema=public"
AUTH_SECRET="generate-with-openssl-rand-base64-32"
NEXT_PUBLIC_APP_URL="http://localhost:3000"
```

3. **Set up the database**
```bash
# Generate Prisma client
npm run db:generate

# Push schema to database
npm run db:push

# Seed with sample data
npm run db:seed
```

4. **Start development server**
```bash
npm run dev
```

Visit `http://localhost:3000`

## Test Accounts

After seeding:
- **Owner**: `owner@agency.com` / `owner123`
- **Employees**: `john.doe@agency.com` / `password123` (must change on first login)

## Project Structure

```
src/
├── app/
│   ├── api/                 # API routes
│   │   ├── auth/           # NextAuth routes
│   │   ├── attendance/     # Punch in/out endpoints
│   │   └── employees/      # Employee CRUD endpoints
│   ├── dashboard/          # Protected dashboard pages
│   │   ├── attendance/     # Employee attendance view
│   │   ├── team-attendance/ # Owner team view with charts
│   │   └── employees/      # Employee management
│   ├── login/              # Login page
│   ├── change-password/    # First login password change
│   ├── layout.tsx          # Root layout
│   └── page.tsx            # Home redirect
├── components/
│   ├── ui/                 # shadcn/ui components
│   ├── providers.tsx       # Session & Toast providers
│   └── ...
├── lib/
│   ├── auth.ts             # NextAuth configuration
│   ├── db.ts               # Prisma client
│   └── utils.ts            # Utility functions
├── proxy.ts               # Route protection (Next.js 16 proxy)
└── types/                  # TypeScript declarations
```

## Available Scripts

```bash
npm run dev          # Start development server
npm run build        # Build for production
npm run start        # Start production server
npm run lint         # Run ESLint
npm run db:generate  # Generate Prisma client
npm run db:push      # Push schema changes
npm run db:migrate   # Run migrations
npm run db:studio    # Open Prisma Studio
npm run db:seed      # Seed database
```

## Database Schema

### User
- `id`, `email`, `name`, `password`, `role` (OWNER/EMPLOYEE)
- `employeeId`, `department`, `position`, `phone`, `address`
- `hireDate`, `isActive`, `mustChangePassword`
- `createdAt`, `updatedAt`

### Attendance
- `id`, `userId`, `date`, `punchIn`, `punchOut`
- `status` (PRESENT/LATE/ABSENT/HALF_DAY/ON_LEAVE)
- `notes`, `createdAt`, `updatedAt`
- Unique constraint on `userId + date`

## Deployment

### Vercel (Recommended)
1. Push to GitHub
2. Import in Vercel
3. Add environment variables
4. Deploy

### Database (Neon DB)
1. Create Neon DB project
2. Copy connection string to `DATABASE_URL`
3. Run `npm run db:push` and `npm run db:seed`

## Security Notes

- Passwords hashed with bcryptjs (12 rounds)
- JWT-based sessions with httpOnly cookies
- Route protection via proxy
- Role-based access control
- CSRF protection via NextAuth
- SQL injection prevention via Prisma

## License

MIT