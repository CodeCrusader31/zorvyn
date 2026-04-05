# Zorvyn — Finance Data Processing & Access Control Backend

A production-quality REST API backend for a finance dashboard system. Built with **Node.js**, **Express**, and **MongoDB (Mongoose)**.

---

## Features

- **JWT Authentication** — Stateless token-based auth (24h expiry)
- **Role-Based Access Control** — Viewer / Analyst / Admin with granular route protection
- **Financial Records** — Full CRUD with soft delete, filters, and pagination
- **Dashboard Analytics** — Aggregated summaries, category totals, monthly trends
- **Security** — Helmet headers + rate limiting (20 auth req/15min, 200 global req/15min)
- **Decimal128 Amounts** — Precise monetary storage, no floating-point issues
- **Input Validation** — express-validator on every endpoint
- **Audit Trail** — `createdBy` and `updatedBy` tracked per record

---

## Tech Stack

| Tool | Purpose |
|---|---|
| Node.js + Express | Server & routing |
| MongoDB + Mongoose | Database & ODM |
| bcryptjs | Password hashing |
| jsonwebtoken | JWT auth |
| express-validator | Input validation |
| helmet | HTTP security headers |
| express-rate-limit | Brute-force protection |

---

## Project Structure

```
zorvyn/
├── docs/
│   └── API.md                    # API 
├── Postman/
│   └── Zorvyn Finance API.postman_collection.json
├── src/
│   ├── config/db.js              # Mongoose connection
│   ├── middleware/
│   │   ├── auth.js               # JWT + active-user check
│   │   ├── authorize.js          # Role guard factory
│   │   ├── errorHandler.js       # Global error handler
│   │   └── rateLimiter.js        # Auth + global rate limits
│   ├── models/
│   │   ├── User.js               # User schema
│   │   └── FinancialRecord.js    # Record schema (Decimal128, indexes)
│   ├── controllers/              # HTTP layer — delegates to services
│   ├── routes/                   # Express router definitions
│   ├── services/                 # Business logic & DB queries
│   ├── validators/               # Input validation rules
│   └── app.js
├── seed.js                       # Seeds default admin user
├── .env.example
└── README.md
```

---

## Setup

### Prerequisites
- Node.js ≥ 18
- MongoDB running locally or a MongoDB Atlas URI

### Installation

```bash
# 1. Clone & install
cd zorvyn
npm install

# 2. Configure environment
cp .env.example .env
# Edit .env → set MONGO_URI and JWT_SECRET

# 3. Seed default admin
npm run seed

# 4. Start server
npm start        # production
npm run dev      # development (nodemon)
```

Server starts at **http://localhost:3000**

---

## Default Admin Account (seeded)

| Field | Value |
|---|---|
| Email | admin@zorvyn.com |
| Password | Admin@123 |
| Role | admin |

> ⚠️ Change the password in production.

---

## API Reference

All protected endpoints require:
```
Authorization: Bearer <token>
```

### Auth

| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | /api/auth/register | Public | Register (default role: viewer) |
| POST | /api/auth/login | Public | Login, returns JWT |
| GET | /api/auth/me | All | Get current user |

### Users (Admin only)

| Method | Endpoint | Description |
|---|---|---|
| GET | /api/users | List all users |
| PATCH | /api/users/:id/role | Update role |
| PATCH | /api/users/:id/status | Activate/deactivate |

### Financial Records

| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | /api/records | Admin | Create record |
| GET | /api/records | All | List (filters + pagination) |
| GET | /api/records/:id | All | Get single record |
| PATCH | /api/records/:id | Admin | Update record |
| DELETE | /api/records/:id | Admin | Soft delete |

**GET /api/records query params:**

| Param | Example | Description |
|---|---|---|
| type | income | Filter by type |
| category | salary | Case-insensitive search |
| startDate | 2026-01-01 | Date range start |
| endDate | 2026-12-31 | Date range end |
| page | 1 | Page number |
| limit | 10 | Items per page (max 100) |

### Dashboard (Analyst + Admin only)

| Method | Endpoint | Description |
|---|---|---|
| GET | /api/dashboard/summary | Total income, expenses, net balance |
| GET | /api/dashboard/categories | Category-wise totals |
| GET | /api/dashboard/trends | Monthly income/expense breakdown |
| GET | /api/dashboard/recent | Last 10 transactions |

---

## Role Access Matrix

| Action | Viewer | Analyst | Admin |
|---|:---:|:---:|:---:|
| Login / Register | ✅ | ✅ | ✅ |
| View financial records | ✅ | ✅ | ✅ |
| Create / Update / Delete records | ❌ | ❌ | ✅ |
| Access dashboard analytics | ❌ | ✅ | ✅ |
| Manage users (role/status) | ❌ | ❌ | ✅ |

---

## Assumptions & Design Decisions

1. **MongoDB** is used as the database. For local dev, ensure MongoDB is running on `localhost:27017`.
2. **Decimal128** is used for monetary amounts to avoid IEEE 754 floating-point precision issues. Amounts are serialized to plain floats in JSON responses via a `toJSON` transform.
3. **Soft delete** — records are never hard-deleted. `isDeleted: true` excludes them from all queries.
4. **Role elevation** — Self-registration always creates a `viewer`. Only an admin can promote users via `PATCH /api/users/:id/role`.
5. **Inactive users** are blocked at the auth middleware level, not just at login — every request with a valid token re-checks the user's status.
6. **`updatedBy`** is set to the requesting admin's ID on every record update or soft delete.
7. **Rate limiting**: Auth routes are capped at 20 req/15min per IP; all other routes at 200 req/15min.

---

## Error Response Format

All errors follow a consistent structure:

```json
{
  "success": false,
  "message": "Human-readable error description",
  "errors": [                        
    { "field": "email", "message": "A valid email is required" }
  ]
}
```

---

## Health Check

```
GET /
→ 200 { "success": true, "message": "Zorvyn Finance API is running." }
```
