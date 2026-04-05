# Finance Dashboard Backend

A clean, role-based REST API for managing financial records and dashboard analytics. Built with **Node.js + Express + MongoDB**.

---

## Table of Contents

- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Setup](#setup)
- [Environment Variables](#environment-variables)
- [Seeding Demo Data](#seeding-demo-data)
- [Role Model](#role-model)
- [API Reference](#api-reference)
  - [Auth](#auth)
  - [Users](#users)
  - [Transactions](#transactions)
  - [Dashboard](#dashboard)
- [Access Control Matrix](#access-control-matrix)
- [Design Decisions & Assumptions](#design-decisions--assumptions)
- [Error Handling](#error-handling)

---

## Tech Stack

| Layer        | Choice                    |
|--------------|---------------------------|
| Runtime      | Node.js                   |
| Framework    | Express 4                 |
| Database     | MongoDB via Mongoose      |
| Auth         | JWT (Bearer token)        |
| Validation   | express-validator         |
| Security     | helmet, bcryptjs          |
| Logging      | morgan                    |

---

## Project Structure

```
src/
├── app.js                  # Express app entry point
├── seed.js                 # Demo data seeder
├── config/
│   └── db.js               # MongoDB connection
├── models/
│   ├── User.js             # User schema (name, email, role, status)
│   └── Transaction.js      # Transaction schema (amount, type, category, date)
├── controllers/
│   ├── authController.js       # register, login, getMe
│   ├── userController.js       # CRUD for users (admin only)
│   ├── transactionController.js # CRUD + filtering for transactions
│   └── dashboardController.js  # Aggregation-based analytics
├── routes/
│   ├── authRoutes.js
│   ├── userRoutes.js
│   ├── transactionRoutes.js
│   └── dashboardRoutes.js
└── middleware/
    ├── auth.js             # protect (JWT verify) + authorize (RBAC)
    └── errorHandler.js     # global error handler + validateRequest
```

---

## Setup

### Prerequisites

- Node.js v18+
- MongoDB running locally (default: `mongodb://localhost:27017`) or a MongoDB Atlas URI

### Install

```bash
git clone <repo-url>
cd finance-backend
npm install
```

### Configure

```bash
cp .env.example .env
# Edit .env with your MongoDB URI and a strong JWT_SECRET
```

### Run

```bash
# Development
npm run dev

# Production
npm start
```

Server starts on `http://localhost:3000` (or the `PORT` in your `.env`).

---

## Environment Variables

| Variable       | Description                          | Default                              |
|----------------|--------------------------------------|--------------------------------------|
| `PORT`         | Port to listen on                    | `3000`                               |
| `MONGO_URI`    | MongoDB connection string            | `mongodb://localhost:27017/finance_dashboard` |
| `JWT_SECRET`   | Secret key for signing JWTs          | *(required — set a strong value)*    |
| `JWT_EXPIRES_IN` | Token expiry duration              | `7d`                                 |
| `NODE_ENV`     | Environment (`development`/`production`) | `development`                   |

---

## Seeding Demo Data

Populates the database with 3 demo users and 60 sample transactions spanning 6 months:

```bash
node src/seed.js
```

**Demo credentials:**

| Email               | Password      | Role     |
|---------------------|---------------|----------|
| admin@demo.com      | password123   | admin    |
| analyst@demo.com    | password123   | analyst  |
| viewer@demo.com     | password123   | viewer   |

---

## Role Model

| Role      | Description                                              |
|-----------|----------------------------------------------------------|
| `viewer`  | Can view transactions and recent activity only           |
| `analyst` | Can view transactions and access all dashboard analytics |
| `admin`   | Full access: create, update, delete records and users    |

---

## API Reference

All protected routes require the header:

```
Authorization: Bearer <token>
```

---

### Auth

#### `POST /api/auth/register`

Create a new user account.

**Body:**
```json
{
  "name": "Alice Admin",
  "email": "alice@example.com",
  "password": "password123",
  "role": "admin"
}
```

- `role` is optional; defaults to `viewer`

**Response `201`:**
```json
{
  "status": "success",
  "token": "<jwt>",
  "data": {
    "user": { "_id": "...", "name": "Alice Admin", "email": "alice@example.com", "role": "admin", "status": "active" }
  }
}
```

---

#### `POST /api/auth/login`

Authenticate and receive a JWT.

**Body:**
```json
{
  "email": "admin@demo.com",
  "password": "password123"
}
```

**Response `200`:**
```json
{
  "status": "success",
  "token": "<jwt>",
  "data": { "user": { ... } }
}
```

---

#### `GET /api/auth/me` 🔒

Returns the currently authenticated user.

---

### Users

> All user routes require **admin** role.

#### `GET /api/users`

List all users. Supports filtering and pagination.

**Query params:**

| Param    | Type   | Description                    |
|----------|--------|--------------------------------|
| `role`   | string | Filter by role                 |
| `status` | string | Filter by `active` / `inactive`|
| `page`   | number | Page number (default: 1)       |
| `limit`  | number | Per page (default: 20)         |

**Response `200`:**
```json
{
  "status": "success",
  "data": {
    "users": [...],
    "total": 3,
    "page": 1,
    "pages": 1
  }
}
```

---

#### `GET /api/users/:id`

Get a single user by ID.

---

#### `PATCH /api/users/:id`

Update a user's `name`, `role`, or `status`.

**Body (all fields optional):**
```json
{
  "role": "analyst",
  "status": "inactive",
  "name": "New Name"
}
```

---

#### `DELETE /api/users/:id`

Permanently delete a user. Admins cannot delete their own account.

---

### Transactions

#### `GET /api/transactions` 🔒 *(viewer, analyst, admin)*

List transactions with filtering, sorting, and pagination.

**Query params:**

| Param       | Type   | Description                                   |
|-------------|--------|-----------------------------------------------|
| `type`      | string | `income` or `expense`                         |
| `category`  | string | e.g. `salary`, `food`, `transport`            |
| `startDate` | string | ISO date — filter from this date              |
| `endDate`   | string | ISO date — filter up to this date             |
| `search`    | string | Full-text search on `notes` field             |
| `sortBy`    | string | Field to sort by (default: `date`)            |
| `order`     | string | `asc` or `desc` (default: `desc`)             |
| `page`      | number | Page number (default: 1)                      |
| `limit`     | number | Results per page (default: 20, max: no limit) |

**Example:**
```
GET /api/transactions?type=expense&category=food&startDate=2024-01-01&page=1&limit=10
```

---

#### `GET /api/transactions/:id` 🔒 *(viewer, analyst, admin)*

Get a single transaction by ID.

---

#### `POST /api/transactions` 🔒 *(admin only)*

Create a new financial record.

**Body:**
```json
{
  "amount": 2500.00,
  "type": "income",
  "category": "salary",
  "date": "2024-06-01",
  "notes": "June salary"
}
```

**Valid types:** `income`, `expense`

**Valid categories:** `salary`, `freelance`, `investment`, `rental`, `gift`, `food`, `transport`, `utilities`, `healthcare`, `entertainment`, `shopping`, `education`, `taxes`, `other`

---

#### `PATCH /api/transactions/:id` 🔒 *(admin only)*

Update any fields of a transaction. All body fields are optional.

---

#### `DELETE /api/transactions/:id` 🔒 *(admin only)*

Soft-deletes the transaction (sets `isDeleted: true`). Records are excluded from all queries automatically via a Mongoose pre-find hook.

---

### Dashboard

#### `GET /api/dashboard/recent` 🔒 *(viewer, analyst, admin)*

Returns the N most recent transactions.

**Query params:**

| Param   | Type   | Description                        |
|---------|--------|------------------------------------|
| `limit` | number | Number of records (default: 10, max: 50) |

---

#### `GET /api/dashboard/summary` 🔒 *(analyst, admin)*

Returns aggregated financial totals.

**Query params:** `startDate`, `endDate` (both optional ISO dates)

**Response:**
```json
{
  "status": "success",
  "data": {
    "totalIncome": 24500.00,
    "totalExpenses": 8320.50,
    "netBalance": 16179.50,
    "transactionCount": 42
  }
}
```

---

#### `GET /api/dashboard/by-category` 🔒 *(analyst, admin)*

Returns totals broken down by category and type.

**Query params:** `startDate`, `endDate`, `type` (optional)

**Response:**
```json
{
  "status": "success",
  "data": {
    "categories": {
      "salary":  { "income": 18000, "incomeCount": 3 },
      "food":    { "expense": 1200, "expenseCount": 15 }
    }
  }
}
```

---

#### `GET /api/dashboard/trends` 🔒 *(analyst, admin)*

Returns income/expense totals grouped by month or week.

**Query params:**

| Param       | Type   | Description                             |
|-------------|--------|-----------------------------------------|
| `period`    | string | `monthly` (default) or `weekly`         |
| `startDate` | string | Optional ISO date                       |
| `endDate`   | string | Optional ISO date                       |

**Response:**
```json
{
  "status": "success",
  "data": {
    "period": "monthly",
    "trends": [
      { "_id": { "year": 2024, "month": 1, "type": "income" }, "total": 5000, "count": 2 },
      { "_id": { "year": 2024, "month": 1, "type": "expense" }, "total": 1200, "count": 8 }
    ]
  }
}
```

---

## Access Control Matrix

| Endpoint                        | viewer | analyst | admin |
|---------------------------------|:------:|:-------:|:-----:|
| POST /auth/register             | ✅     | ✅      | ✅    |
| POST /auth/login                | ✅     | ✅      | ✅    |
| GET  /auth/me                   | ✅     | ✅      | ✅    |
| GET  /users                     | ❌     | ❌      | ✅    |
| PATCH/DELETE /users/:id         | ❌     | ❌      | ✅    |
| GET  /transactions              | ✅     | ✅      | ✅    |
| POST /transactions              | ❌     | ❌      | ✅    |
| PATCH/DELETE /transactions/:id  | ❌     | ❌      | ✅    |
| GET  /dashboard/recent          | ✅     | ✅      | ✅    |
| GET  /dashboard/summary         | ❌     | ✅      | ✅    |
| GET  /dashboard/by-category     | ❌     | ✅      | ✅    |
| GET  /dashboard/trends          | ❌     | ✅      | ✅    |

---

## Design Decisions & Assumptions

**Soft deletes for transactions**
Transactions use `isDeleted: true` instead of hard deletion. Financial records should be auditable; permanent deletion could corrupt historical reporting. A Mongoose pre-find hook automatically excludes soft-deleted records from all queries without any changes needed in business logic.

**Password never returned in API responses**
The `password` field has `select: false` in the Mongoose schema. It is only selected explicitly during login to verify the credential.

**Roles are flat, not hierarchical**
Rather than a permission chain where `admin` implies `analyst`, each route explicitly lists the allowed roles (`authorize('viewer', 'analyst', 'admin')`). This keeps access rules readable and easy to change independently.

**Registration is open (no invite system)**
Any caller can register with any role. In a production system, self-registration would either be restricted to `viewer`, or require an existing admin to create accounts. This was kept open to make the assignment easy to test.

**Date filtering uses the `date` field, not `createdAt`**
Transactions have an explicit `date` field representing when the financial event occurred. This can differ from `createdAt` (when the record was entered). Filtering and trends use `date` for business accuracy.

**Pagination is cursor-free (offset-based)**
Standard `page` + `limit` offset pagination is used. Keyset/cursor pagination would be better for very large datasets but adds complexity that isn't warranted here.

**No soft delete on users**
Users are hard-deleted but can be set to `inactive` to block login without removing the record. This preserves referential integrity on transactions (the `createdBy` field).

---

## Error Handling

All error responses follow a consistent shape:

```json
{
  "status": "error",
  "message": "Human-readable description"
}
```

Validation errors include a field-level breakdown:

```json
{
  "status": "error",
  "message": "Validation failed",
  "errors": [
    { "field": "amount", "message": "Amount must be a positive number" },
    { "field": "type",   "message": "Type must be one of: income, expense" }
  ]
}
```

| Scenario                    | Status Code |
|-----------------------------|-------------|
| Missing / invalid JWT       | 401         |
| Insufficient role           | 403         |
| Resource not found          | 404         |
| Validation failure          | 422         |
| Duplicate unique field      | 409         |
| Bad ObjectId format         | 400         |
| Unhandled server error      | 500         |
