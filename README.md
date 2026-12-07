# FreelanceFlow — Freelance Project & Client Management SaaS Platform

A full-stack, production-ready Freelance Project & Client Management SaaS platform built with **Next.js 16 (App Router)**, **React 19**, **Tailwind CSS**, **Radix UI**, **MongoDB + Mongoose**, **Recharts**, **React Hook Form**, and **Zod**.

FreelanceFlow gives solo freelancers a centralized workspace to manage clients, plan projects, organize tasks on a Kanban board, track milestones and deliverables, log manual payments with automatic balance enforcement, and monitor business performance via live analytics.

---

## Key Features

- **Overview Dashboard (`/dashboard`)**
  - Dynamic KPI cards: Total Clients, Total Projects, Active Projects, Completed Projects, Total Earnings (INR ₹), and Pending Payments.
  - Interactive **Monthly Revenue** AreaChart and **Project Status Distribution** Donut Chart (Recharts).
  - Live feeds for Upcoming Deadlines, Recent Projects, Recent Activities, and Recent Payments.
- **Client Management (`/clients`, `/clients/[id]`)**
  - Searchable, filterable, and paginated client table with add/edit forms and cascade delete confirmation.
  - Client details view with associated projects, total contract value, paid amount, outstanding balance, and payment history.
- **Project Management (`/projects`, `/projects/[id]`)**
  - Grid and List views with search, status/priority/client filters, and multi-field sorting (`deadline`, `budget`, `priority`, `newest`).
  - Tabbed Project Details workspace combining Tasks, Milestones, Deliverables, and Payments.
- **Tasks & Milestones (`/tasks`)**
  - 3-column **Kanban Board** (`To Do`, `In Progress`, `Completed`) with drag-and-drop and quick status transition actions.
  - Overdue task detection & filtering, milestone tracking, and automatic project progress calculation from completed tasks.
- **Deliverables Management (`/deliverables`)**
  - Manage client handoffs, asset URLs, submission dates, and approval statuses (`Pending`, `Submitted`, `Approved`, `Revision Required`).
- **Manual Payment Tracking (`/payments`)**
  - Record `Advance`, `Subsequent`, and `Final` payments across `Bank Transfer`, `UPI`, `Cash`, and `Other`.
  - Server-side budget validation prevents successful payments from exceeding the project budget and tracks `Outstanding Balance = Budget - Total Paid`.
- **Reports & Analytics (`/reports`)**
  - Date-range and project-status filters, client-wise earnings, project performance metrics, outstanding payment breakdowns, and CSV exports.

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | Next.js 16 (App Router, JavaScript), React 19, Tailwind CSS, Radix UI, Lucide React |
| **Charts & Forms** | Recharts, React Hook Form, Zod, date-fns, Sonner |
| **Backend** | Next.js API Route Handlers (REST JSON API) |
| **Database** | MongoDB + Mongoose ODM |
| **API Testing** | Postman Collection v2.1 + Newman CLI |

---

## Project Structure

```text
app/
  api/
    health/route.js
    dashboard/route.js
    clients/route.js & [id]/route.js
    projects/route.js & [id]/route.js
    tasks/route.js & [id]/route.js
    milestones/route.js & [id]/route.js
    deliverables/route.js & [id]/route.js
    payments/route.js & [id]/route.js
  dashboard/page.jsx
  clients/page.jsx & [id]/page.jsx
  projects/page.jsx & [id]/page.jsx
  tasks/page.jsx
  deliverables/page.jsx
  payments/page.jsx
  reports/page.jsx
components/
  layout/          # Persistent Sidebar, Topbar, AppShell
  clients/         # ClientFormDialog
  projects/        # ProjectFormDialog
  tasks/           # TaskFormDialog, MilestoneFormDialog
  deliverables/    # DeliverableFormDialog
  payments/        # PaymentFormDialog
  shared/          # PageHeader, StatusBadge, EmptyState, ErrorState, ConfirmDialog
  ui/              # Reusable Radix + Tailwind primitives
lib/
  mongodb.js       # Cached Mongoose connection
  api-helpers.js   # JSON responses, regex escaping, error handling
  project-helpers.js # Progress recalculation, financials, cascade deletes
  utils.js         # INR currency formatting, dates, URL sanitization, CSV export
  validations/schemas.js
models/            # Client, Project, Task, Milestone, Deliverable, Payment
services/api.js    # Frontend REST API client
scripts/seed.mjs   # MongoDB seed script (Indian freelance demo data)
postman/           # Exported Postman Collection & Environment
docs/              # API & Final Project Audit Reports
```

---

## Getting Started Locally

### 1. Prerequisites

- **Node.js** v18+ (tested with v22.20.0)
- **MongoDB** running locally (`mongodb://127.0.0.1:27017`) or a MongoDB Atlas URI

### 2. Install Dependencies

```bash
npm install
```

### 3. Configure Environment Variables

Create a `.env.local` file from `.env.example`:

```bash
cp .env.example .env.local
```

Set `MONGODB_URI`:

```env
MONGODB_URI=mongodb://127.0.0.1:27017/freelanceflow_saas
```

### 4. Seed Sample Data (Optional)

Populate MongoDB with 8 Indian clients, 12 projects, 24 milestones, 48 tasks, 21 deliverables, and 15 INR payments:

```bash
npm run seed
```

### 5. Run the Application

```bash
# Development mode
npm run dev

# Production build & start
npm run build
npm run start
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## REST API Endpoints

| Resource | Endpoints |
| --- | --- |
| **Health** | `GET /api/health` |
| **Dashboard** | `GET /api/dashboard` |
| **Clients** | `GET /api/clients`, `POST /api/clients`, `GET /api/clients/[id]`, `PATCH /api/clients/[id]`, `DELETE /api/clients/[id]` |
| **Projects** | `GET /api/projects`, `POST /api/projects`, `GET /api/projects/[id]`, `PATCH /api/projects/[id]`, `DELETE /api/projects/[id]` |
| **Tasks** | `GET /api/tasks`, `POST /api/tasks`, `GET /api/tasks/[id]`, `PATCH /api/tasks/[id]`, `DELETE /api/tasks/[id]` |
| **Milestones** | `GET /api/milestones`, `POST /api/milestones`, `GET /api/milestones/[id]`, `PATCH /api/milestones/[id]`, `DELETE /api/milestones/[id]` |
| **Deliverables** | `GET /api/deliverables`, `POST /api/deliverables`, `GET /api/deliverables/[id]`, `PATCH /api/deliverables/[id]`, `DELETE /api/deliverables/[id]` |
| **Payments** | `GET /api/payments`, `POST /api/payments`, `GET /api/payments/[id]`, `PATCH /api/payments/[id]`, `DELETE /api/payments/[id]` |

---

## Postman & Newman API Testing

Import `postman/Freelance-Management-API.postman_collection.json` directly into Postman Desktop (all requests use explicit `http://localhost:3000/api/...` URLs and collection variables so they work out of the box), or run automated tests via Newman while the server is running:

```bash
npx newman run postman/Freelance-Management-API.postman_collection.json
```

See [docs/API-TESTING-REPORT.md](docs/API-TESTING-REPORT.md) and [docs/FINAL-PROJECT-REPORT.md](docs/FINAL-PROJECT-REPORT.md) for detailed test results.

---

## Deployment (Vercel)

1. Push this repository to GitHub.
2. Import the repository into [Vercel](https://vercel.com/new).
3. Add the `MONGODB_URI` environment variable in Vercel Project Settings (using a MongoDB Atlas connection string).
4. Deploy!
