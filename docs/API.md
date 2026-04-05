# Zorvyn Finance API — Complete Documentation

> **Finance Data Processing & Access Control Backend**  
> Production-grade REST API built with Node.js + Express + MongoDB

---

## Table of Contents

- [Project Overview](#project-overview)
- [Base URL](#base-url)
- [Authentication](#authentication)
- [Roles & Access Control](#roles--access-control)
- [API Endpoints](#api-endpoints)
  - [Auth](#-auth)
  - [Users](#-users-admin-only)
  - [Financial Records](#-financial-records)
  - [Dashboard](#-dashboard)
  - [Security Tests](#-security-tests)
- [Rate Limiting](#rate-limiting)
- [Error Handling](#error-handling)
- [Postman Collection](#postman-collection)
- [Example Workflow](#example-workflow)
- [Security Best Practices](#security-best-practices)

---

## Project Overview

**Zorvyn Finance API** is a secure, production-ready backend for processing and managing financial data. It provides granular role-based access control, enabling multiple personas — admins, analysts, and viewers — to interact with financial records at appropriate privilege levels.

### Key Features

| Feature | Description |
|---|---|
| 🔐 **JWT Authentication** | Stateless token-based auth with 24-hour expiry |
| 🛡️ **RBAC** | Three-tier role system: `admin`, `analyst`, `viewer` |
| 💰 **Financial Records** | Full CRUD with soft-delete and audit trail (`createdBy` / `updatedBy`) |
| 📊 **Dashboard Analytics** | Aggregated summaries, category breakdowns, monthly trends, recent activity |
| 🚦 **Rate Limiting** | Per-IP limits on auth routes (20/15min) and globally (200/15min) |
| 🔒 **Security Headers** | Helmet.js for HTTP security headers |
| ✅ **Input Validation** | express-validator on all write endpoints |
| 🗄️ **MongoDB** | Mongoose ORM with Decimal128 for financial precision |

---

## Base URL

```
http://localhost:3000/api
```

> **Production:** Replace `http://localhost:3000` with your deployed server URL (e.g., `https://api.zorvyn.com`).

All API endpoints are prefixed with `/api`. The health check endpoint is available at the root: `GET /health`.

---

## Authentication

Zorvyn uses **JWT (JSON Web Token)** Bearer authentication.

### How It Works

1. Register or log in to receive a JWT token.
2. Include the token in the `Authorization` header for all protected routes.
3. Tokens expire after **24 hours** (`JWT_EXPIRES_IN` in `.env`).

### Using the Token

```http
Authorization: Bearer <your_jwt_token>
```

**Example:**
```http
GET /api/records HTTP/1.1
Host: localhost:3000
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

### Token Payload

The JWT payload contains:
```json
{
  "id": "664abc123def456789012345",
  "iat": 1712312400,
  "exp": 1712398800
}
```

### Token Errors

| Scenario | HTTP Status | Message |
|---|---|---|
| No token provided | `401` | `"No token provided. Please log in."` |
| Malformed / invalid token | `401` | `"Invalid token."` |
| Expired token | `401` | `"Token has expired. Please log in again."` |
| Inactive user account | `403` | `"Your account is inactive. Please contact an administrator."` |

---

## Roles & Access Control

All users register with the default role of **`viewer`**. Only an `admin` can promote or change roles.

### Role Matrix

| Permission | Admin | Analyst | Viewer |
|---|:---:|:---:|:---:|
| Register / Login | ✅ | ✅ | ✅ |
| View own profile (`GET /auth/me`) | ✅ | ✅ | ✅ |
| List all users | ✅ | ❌ | ❌ |
| Change user roles | ✅ | ❌ | ❌ |
| Activate / deactivate users | ✅ | ❌ | ❌ |
| Create financial records | ✅ | ❌ | ❌ |
| Read financial records | ✅ | ✅ | ✅ |
| Update financial records | ✅ | ❌ | ❌ |
| Delete financial records (soft) | ✅ | ❌ | ❌ |
| Access dashboard analytics | ✅ | ✅ | ❌ |

### Role Descriptions

**`admin`**  
Full system access. Can manage users (list, promote, deactivate), perform all CRUD on financial records, and access all dashboard analytics.

**`analyst`**  
Read access to financial records and full access to dashboard analytics. Cannot create, update, or delete records and cannot manage users.

**`viewer`**  
Basic read-only access to financial records only. Cannot access the dashboard or manage users.

> **Note:** Attempting a forbidden action returns `HTTP 403` with a message indicating the required role(s).

---

## API Endpoints

---

### 🔐 Auth

Base path: `/api/auth`

---

#### 1. Register User

| Property | Details |
|---|---|
| **Method** | `POST` |
| **URL** | `/api/auth/register` |
| **Description** | Creates a new user account with the default role of `viewer`. |
| **Access** | Public (no token required) |
| **Rate Limit** | Auth limiter — 20 requests / 15 min |

**Request Headers**
```http
Content-Type: application/json
```

**Request Body**
```json
{
  "name": "Alice Analyst",
  "email": "analyst@zorvyn.com",
  "password": "Analyst@123"
}
```

| Field | Type | Required | Constraints |
|---|---|---|---|
| `name` | string | ✅ | Non-empty |
| `email` | string | ✅ | Valid email format, must be unique |
| `password` | string | ✅ | Min 6 characters recommended |

**Success Response — `201 Created`**
```json
{
  "success": true,
  "user": {
    "id": "664abc123def456789012345",
    "name": "Alice Analyst",
    "email": "analyst@zorvyn.com",
    "role": "viewer"
  },
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**Error Responses**

| Status | Scenario | Response |
|---|---|---|
| `400` | Validation failure (bad email, empty name, etc.) | `{ "success": false, "errors": [...] }` |
| `409` | Email already registered | `{ "success": false, "message": "Email is already registered." }` |
| `429` | Rate limit exceeded | `{ "success": false, "message": "Too many requests from this IP..." }` |
| `500` | Internal server error | `{ "success": false, "message": "Internal Server Error" }` |

---

#### 2. Login

| Property | Details |
|---|---|
| **Method** | `POST` |
| **URL** | `/api/auth/login` |
| **Description** | Authenticates a user and returns a JWT token. |
| **Access** | Public (no token required) |
| **Rate Limit** | Auth limiter — 20 requests / 15 min |

**Request Headers**
```http
Content-Type: application/json
```

**Request Body**
```json
{
  "email": "admin@zorvyn.com",
  "password": "Admin@123"
}
```

| Field | Type | Required |
|---|---|---|
| `email` | string | ✅ |
| `password` | string | ✅ |

**Success Response — `200 OK`**
```json
{
  "success": true,
  "user": {
    "id": "664abc000def456789000001",
    "name": "Admin User",
    "email": "admin@zorvyn.com",
    "role": "admin"
  },
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**Error Responses**

| Status | Scenario | Response |
|---|---|---|
| `401` | Wrong email or password | `{ "success": false, "message": "Invalid email or password." }` |
| `403` | Account is inactive | `{ "success": false, "message": "Account is inactive. Contact an administrator." }` |
| `429` | Rate limit exceeded | `{ "success": false, "message": "Too many requests from this IP..." }` |
| `500` | Internal server error | `{ "success": false, "message": "Internal Server Error" }` |

---

#### 3. Get Current User (Me)

| Property | Details |
|---|---|
| **Method** | `GET` |
| **URL** | `/api/auth/me` |
| **Description** | Returns the profile of the currently authenticated user. |
| **Access** | Admin, Analyst, Viewer (any authenticated user) |

**Request Headers**
```http
Authorization: Bearer <token>
```

**Success Response — `200 OK`**
```json
{
  "success": true,
  "user": {
    "_id": "664abc000def456789000001",
    "name": "Admin User",
    "email": "admin@zorvyn.com",
    "role": "admin",
    "status": "active",
    "createdAt": "2026-04-01T10:00:00.000Z",
    "updatedAt": "2026-04-01T10:00:00.000Z"
  }
}
```

**Error Responses**

| Status | Scenario | Response |
|---|---|---|
| `401` | Missing or invalid token | `{ "success": false, "message": "No token provided. Please log in." }` |
| `500` | Internal server error | `{ "success": false, "message": "Internal Server Error" }` |

---

### 👥 Users (Admin Only)

Base path: `/api/users`

> All endpoints in this group require an **Admin** JWT token.

---

#### 4. List All Users

| Property | Details |
|---|---|
| **Method** | `GET` |
| **URL** | `/api/users` |
| **Description** | Returns a list of all registered users in the system. |
| **Access** | Admin only |

**Request Headers**
```http
Authorization: Bearer <admin_token>
```

**Success Response — `200 OK`**
```json
{
  "success": true,
  "users": [
    {
      "_id": "664abc000def456789000001",
      "name": "Admin User",
      "email": "admin@zorvyn.com",
      "role": "admin",
      "status": "active",
      "createdAt": "2026-04-01T10:00:00.000Z"
    },
    {
      "_id": "664abc111def456789000002",
      "name": "Alice Analyst",
      "email": "analyst@zorvyn.com",
      "role": "analyst",
      "status": "active",
      "createdAt": "2026-04-02T09:00:00.000Z"
    },
    {
      "_id": "664abc222def456789000003",
      "name": "Bob Viewer",
      "email": "viewer@zorvyn.com",
      "role": "viewer",
      "status": "active",
      "createdAt": "2026-04-02T09:30:00.000Z"
    }
  ]
}
```

**Error Responses**

| Status | Scenario | Response |
|---|---|---|
| `401` | Missing or invalid token | `{ "success": false, "message": "No token provided. Please log in." }` |
| `403` | Non-admin token used | `{ "success": false, "message": "Access denied. This action requires one of: [admin]." }` |
| `500` | Internal server error | `{ "success": false, "message": "Internal Server Error" }` |

---

#### 5. Update User Role

| Property | Details |
|---|---|
| **Method** | `PATCH` |
| **URL** | `/api/users/:id/role` |
| **Description** | Promotes or changes the role of a specific user. |
| **Access** | Admin only |

**Request Headers**
```http
Authorization: Bearer <admin_token>
Content-Type: application/json
```

**URL Parameters**

| Parameter | Description |
|---|---|
| `id` | MongoDB ObjectId of the user to update |

**Request Body**
```json
{
  "role": "analyst"
}
```

| Field | Type | Required | Allowed Values |
|---|---|---|---|
| `role` | string | ✅ | `"viewer"`, `"analyst"`, `"admin"` |

**Success Response — `200 OK`**
```json
{
  "success": true,
  "user": {
    "_id": "664abc111def456789000002",
    "name": "Alice Analyst",
    "email": "analyst@zorvyn.com",
    "role": "analyst",
    "status": "active"
  }
}
```

**Error Responses**

| Status | Scenario | Response |
|---|---|---|
| `401` | Missing or invalid token | `{ "success": false, "message": "No token provided. Please log in." }` |
| `403` | Non-admin token | `{ "success": false, "message": "Access denied. This action requires one of: [admin]." }` |
| `404` | User not found | `{ "success": false, "message": "User not found." }` |
| `500` | Internal server error | `{ "success": false, "message": "Internal Server Error" }` |

---

#### 6. Update User Status (Activate / Deactivate)

| Property | Details |
|---|---|
| **Method** | `PATCH` |
| **URL** | `/api/users/:id/status` |
| **Description** | Activates or deactivates a user account. Inactive users cannot log in or access protected routes. |
| **Access** | Admin only |

**Request Headers**
```http
Authorization: Bearer <admin_token>
Content-Type: application/json
```

**URL Parameters**

| Parameter | Description |
|---|---|
| `id` | MongoDB ObjectId of the user to update |

**Request Body**
```json
{
  "status": "inactive"
}
```

| Field | Type | Required | Allowed Values |
|---|---|---|---|
| `status` | string | ✅ | `"active"`, `"inactive"` |

**Success Response — `200 OK`**
```json
{
  "success": true,
  "user": {
    "_id": "664abc111def456789000002",
    "name": "Alice Analyst",
    "email": "analyst@zorvyn.com",
    "role": "analyst",
    "status": "inactive"
  }
}
```

**Error Responses**

| Status | Scenario | Response |
|---|---|---|
| `401` | Missing or invalid token | `{ "success": false, "message": "No token provided. Please log in." }` |
| `403` | Non-admin token | `{ "success": false, "message": "Access denied. This action requires one of: [admin]." }` |
| `404` | User not found | `{ "success": false, "message": "User not found." }` |
| `500` | Internal server error | `{ "success": false, "message": "Internal Server Error" }` |

---

### 💰 Financial Records

Base path: `/api/records`

> **Create / Update / Delete** → Admin only  
> **Read** → Admin, Analyst, Viewer

---

#### 7. Create Financial Record

| Property | Details |
|---|---|
| **Method** | `POST` |
| **URL** | `/api/records` |
| **Description** | Creates a new financial record (income or expense). The `createdBy` field is automatically set to the authenticated user. |
| **Access** | Admin only |

**Request Headers**
```http
Authorization: Bearer <admin_token>
Content-Type: application/json
```

**Request Body**
```json
{
  "amount": 75000,
  "type": "income",
  "category": "salary",
  "date": "2026-04-01",
  "notes": "April monthly salary"
}
```

| Field | Type | Required | Constraints |
|---|---|---|---|
| `amount` | number | ✅ | Must be a positive number (> 0) |
| `type` | string | ✅ | `"income"` or `"expense"` |
| `category` | string | ✅ | Non-empty string (e.g., `"salary"`, `"rent"`, `"freelance"`) |
| `date` | string | ✅ | ISO 8601 date format — `YYYY-MM-DD` |
| `notes` | string | ❌ | Optional description |

**Success Response — `201 Created`**
```json
{
  "success": true,
  "record": {
    "_id": "664rec001abc123456789001",
    "amount": "75000",
    "type": "income",
    "category": "salary",
    "date": "2026-04-01T00:00:00.000Z",
    "notes": "April monthly salary",
    "isDeleted": false,
    "createdBy": {
      "_id": "664abc000def456789000001",
      "name": "Admin User",
      "email": "admin@zorvyn.com"
    },
    "createdAt": "2026-04-05T12:00:00.000Z",
    "updatedAt": "2026-04-05T12:00:00.000Z"
  }
}
```

**Error Responses**

| Status | Scenario | Response |
|---|---|---|
| `400` | Validation failure (e.g., negative amount, invalid type) | `{ "success": false, "errors": [{ "field": "amount", "message": "Amount must be a positive number" }] }` |
| `401` | Missing or invalid token | `{ "success": false, "message": "No token provided. Please log in." }` |
| `403` | Non-admin token (Analyst or Viewer) | `{ "success": false, "message": "Access denied. This action requires one of: [admin]." }` |
| `429` | Rate limit exceeded | `{ "success": false, "message": "Request limit exceeded. Please try again later." }` |
| `500` | Internal server error | `{ "success": false, "message": "Internal Server Error" }` |

---

#### 8. Get All Financial Records

| Property | Details |
|---|---|
| **Method** | `GET` |
| **URL** | `/api/records` |
| **Description** | Returns a paginated list of all non-deleted financial records. Supports filtering by type, category, and date range. Results are sorted by date descending. |
| **Access** | Admin, Analyst, Viewer |

**Request Headers**
```http
Authorization: Bearer <token>
```

**Query Parameters**

| Parameter | Type | Required | Description | Example |
|---|---|---|---|---|
| `page` | integer | ❌ | Page number (default: `1`) | `?page=2` |
| `limit` | integer | ❌ | Records per page, max 100 (default: `10`) | `?limit=25` |
| `type` | string | ❌ | Filter by `"income"` or `"expense"` | `?type=income` |
| `category` | string | ❌ | Filter by category (case-insensitive regex) | `?category=salary` |
| `startDate` | string | ❌ | Filter records on or after this date (`YYYY-MM-DD`) | `?startDate=2026-04-01` |
| `endDate` | string | ❌ | Filter records on or before this date (`YYYY-MM-DD`) | `?endDate=2026-04-30` |

**Example Requests**
```
GET /api/records
GET /api/records?page=1&limit=10
GET /api/records?type=income
GET /api/records?category=salary
GET /api/records?startDate=2026-04-01&endDate=2026-04-30
GET /api/records?type=expense&category=rent&page=1&limit=5
```

**Success Response — `200 OK`**
```json
{
  "success": true,
  "records": [
    {
      "_id": "664rec001abc123456789001",
      "amount": "75000",
      "type": "income",
      "category": "salary",
      "date": "2026-04-01T00:00:00.000Z",
      "notes": "April monthly salary",
      "isDeleted": false,
      "createdBy": {
        "_id": "664abc000def456789000001",
        "name": "Admin User",
        "email": "admin@zorvyn.com"
      },
      "updatedBy": null,
      "createdAt": "2026-04-05T12:00:00.000Z",
      "updatedAt": "2026-04-05T12:00:00.000Z"
    }
  ],
  "pagination": {
    "total": 42,
    "page": 1,
    "limit": 10,
    "totalPages": 5
  }
}
```

**Error Responses**

| Status | Scenario | Response |
|---|---|---|
| `401` | Missing or invalid token | `{ "success": false, "message": "No token provided. Please log in." }` |
| `429` | Rate limit exceeded | `{ "success": false, "message": "Request limit exceeded. Please try again later." }` |
| `500` | Internal server error | `{ "success": false, "message": "Internal Server Error" }` |

---

#### 9. Get Record by ID

| Property | Details |
|---|---|
| **Method** | `GET` |
| **URL** | `/api/records/:id` |
| **Description** | Retrieves a single financial record by its MongoDB ObjectId. Soft-deleted records return `404`. |
| **Access** | Admin, Analyst, Viewer |

**Request Headers**
```http
Authorization: Bearer <token>
```

**URL Parameters**

| Parameter | Description |
|---|---|
| `id` | MongoDB ObjectId of the financial record |

**Success Response — `200 OK`**
```json
{
  "success": true,
  "record": {
    "_id": "664rec001abc123456789001",
    "amount": "75000",
    "type": "income",
    "category": "salary",
    "date": "2026-04-01T00:00:00.000Z",
    "notes": "April monthly salary",
    "isDeleted": false,
    "createdBy": {
      "_id": "664abc000def456789000001",
      "name": "Admin User",
      "email": "admin@zorvyn.com"
    },
    "updatedBy": null,
    "createdAt": "2026-04-05T12:00:00.000Z",
    "updatedAt": "2026-04-05T12:00:00.000Z"
  }
}
```

**Error Responses**

| Status | Scenario | Response |
|---|---|---|
| `401` | Missing or invalid token | `{ "success": false, "message": "No token provided. Please log in." }` |
| `404` | Record not found or is soft-deleted | `{ "success": false, "message": "Financial record not found." }` |
| `500` | Internal server error | `{ "success": false, "message": "Internal Server Error" }` |

---

#### 10. Update Financial Record

| Property | Details |
|---|---|
| **Method** | `PATCH` |
| **URL** | `/api/records/:id` |
| **Description** | Partially updates an existing financial record. All fields are optional — only provided fields are changed. The `updatedBy` field is automatically set to the authenticated user. |
| **Access** | Admin only |

**Request Headers**
```http
Authorization: Bearer <admin_token>
Content-Type: application/json
```

**URL Parameters**

| Parameter | Description |
|---|---|
| `id` | MongoDB ObjectId of the financial record |

**Request Body** (all fields optional)
```json
{
  "amount": 80000,
  "notes": "Updated: April salary with bonus"
}
```

| Field | Type | Required | Constraints |
|---|---|---|---|
| `amount` | number | ❌ | Must be > 0 if provided |
| `type` | string | ❌ | `"income"` or `"expense"` |
| `category` | string | ❌ | Non-empty string |
| `date` | string | ❌ | ISO 8601 date format |
| `notes` | string | ❌ | Any string |

**Success Response — `200 OK`**
```json
{
  "success": true,
  "record": {
    "_id": "664rec001abc123456789001",
    "amount": "80000",
    "type": "income",
    "category": "salary",
    "date": "2026-04-01T00:00:00.000Z",
    "notes": "Updated: April salary with bonus",
    "isDeleted": false,
    "createdBy": {
      "_id": "664abc000def456789000001",
      "name": "Admin User",
      "email": "admin@zorvyn.com"
    },
    "updatedBy": {
      "_id": "664abc000def456789000001",
      "name": "Admin User",
      "email": "admin@zorvyn.com"
    },
    "createdAt": "2026-04-05T12:00:00.000Z",
    "updatedAt": "2026-04-05T14:30:00.000Z"
  }
}
```

**Error Responses**

| Status | Scenario | Response |
|---|---|---|
| `400` | Validation failure | `{ "success": false, "errors": [...] }` |
| `401` | Missing or invalid token | `{ "success": false, "message": "No token provided. Please log in." }` |
| `403` | Non-admin token | `{ "success": false, "message": "Access denied. This action requires one of: [admin]." }` |
| `404` | Record not found or is soft-deleted | `{ "success": false, "message": "Financial record not found." }` |
| `500` | Internal server error | `{ "success": false, "message": "Internal Server Error" }` |

---

#### 11. Delete Financial Record (Soft Delete)

| Property | Details |
|---|---|
| **Method** | `DELETE` |
| **URL** | `/api/records/:id` |
| **Description** | Soft-deletes a financial record by setting `isDeleted: true`. The record is retained in the database but excluded from all read queries. |
| **Access** | Admin only |

**Request Headers**
```http
Authorization: Bearer <admin_token>
```

**URL Parameters**

| Parameter | Description |
|---|---|
| `id` | MongoDB ObjectId of the financial record |

**Success Response — `200 OK`**
```json
{
  "success": true,
  "message": "Record deleted successfully."
}
```

**Error Responses**

| Status | Scenario | Response |
|---|---|---|
| `401` | Missing or invalid token | `{ "success": false, "message": "No token provided. Please log in." }` |
| `403` | Non-admin token (Viewer or Analyst) | `{ "success": false, "message": "Access denied. This action requires one of: [admin]." }` |
| `404` | Record not found or already deleted | `{ "success": false, "message": "Financial record not found." }` |
| `500` | Internal server error | `{ "success": false, "message": "Internal Server Error" }` |

---

### 📊 Dashboard

Base path: `/api/dashboard`

> All dashboard endpoints require **Admin** or **Analyst** role. Viewers receive `403 Forbidden`.

---

#### 12. Financial Summary

| Property | Details |
|---|---|
| **Method** | `GET` |
| **URL** | `/api/dashboard/summary` |
| **Description** | Returns aggregated totals — total income, total expenses, and net balance across all non-deleted records. |
| **Access** | Admin, Analyst |

**Request Headers**
```http
Authorization: Bearer <admin_or_analyst_token>
```

**Success Response — `200 OK`**
```json
{
  "success": true,
  "totalIncome": 93000,
  "totalExpenses": 15700,
  "netBalance": 77300
}
```

**Error Responses**

| Status | Scenario | Response |
|---|---|---|
| `401` | Missing or invalid token | `{ "success": false, "message": "No token provided. Please log in." }` |
| `403` | Viewer token used | `{ "success": false, "message": "Access denied. This action requires one of: [admin, analyst]." }` |
| `500` | Internal server error | `{ "success": false, "message": "Internal Server Error" }` |

---

#### 13. Category Totals

| Property | Details |
|---|---|
| **Method** | `GET` |
| **URL** | `/api/dashboard/categories` |
| **Description** | Returns spending/income totals grouped by category and type, sorted by total descending. |
| **Access** | Admin, Analyst |

**Request Headers**
```http
Authorization: Bearer <admin_or_analyst_token>
```

**Success Response — `200 OK`**
```json
{
  "success": true,
  "data": [
    {
      "category": "salary",
      "type": "income",
      "total": 75000,
      "count": 1
    },
    {
      "category": "freelance",
      "type": "income",
      "total": 18000,
      "count": 1
    },
    {
      "category": "rent",
      "type": "expense",
      "total": 12500,
      "count": 1
    },
    {
      "category": "groceries",
      "type": "expense",
      "total": 3200,
      "count": 1
    }
  ]
}
```

**Error Responses**

| Status | Scenario | Response |
|---|---|---|
| `401` | Missing or invalid token | `{ "success": false, "message": "No token provided. Please log in." }` |
| `403` | Viewer token used | `{ "success": false, "message": "Access denied. This action requires one of: [admin, analyst]." }` |
| `500` | Internal server error | `{ "success": false, "message": "Internal Server Error" }` |

---

#### 14. Monthly Trends

| Property | Details |
|---|---|
| **Method** | `GET` |
| **URL** | `/api/dashboard/trends` |
| **Description** | Returns monthly income and expense totals grouped by year, month, and type — sorted newest first. Use this for charting time-series financial data. |
| **Access** | Admin, Analyst |

**Request Headers**
```http
Authorization: Bearer <admin_or_analyst_token>
```

**Success Response — `200 OK`**
```json
{
  "success": true,
  "data": [
    {
      "year": 2026,
      "month": 4,
      "type": "income",
      "total": 75000,
      "count": 1
    },
    {
      "year": 2026,
      "month": 4,
      "type": "expense",
      "total": 15700,
      "count": 2
    },
    {
      "year": 2026,
      "month": 3,
      "type": "income",
      "total": 18000,
      "count": 1
    }
  ]
}
```

**Error Responses**

| Status | Scenario | Response |
|---|---|---|
| `401` | Missing or invalid token | `{ "success": false, "message": "No token provided. Please log in." }` |
| `403` | Viewer token used | `{ "success": false, "message": "Access denied. This action requires one of: [admin, analyst]." }` |
| `500` | Internal server error | `{ "success": false, "message": "Internal Server Error" }` |

---

#### 15. Recent Activity

| Property | Details |
|---|---|
| **Method** | `GET` |
| **URL** | `/api/dashboard/recent` |
| **Description** | Returns the 10 most recently created financial records (non-deleted), sorted by `createdAt` descending. Includes creator info. |
| **Access** | Admin, Analyst |

**Request Headers**
```http
Authorization: Bearer <admin_or_analyst_token>
```

**Success Response — `200 OK`**
```json
{
  "success": true,
  "data": [
    {
      "_id": "664rec001abc123456789001",
      "amount": "75000",
      "type": "income",
      "category": "salary",
      "date": "2026-04-01T00:00:00.000Z",
      "notes": "April monthly salary",
      "createdBy": {
        "_id": "664abc000def456789000001",
        "name": "Admin User",
        "email": "admin@zorvyn.com"
      },
      "createdAt": "2026-04-05T12:00:00.000Z"
    }
  ]
}
```

**Error Responses**

| Status | Scenario | Response |
|---|---|---|
| `401` | Missing or invalid token | `{ "success": false, "message": "No token provided. Please log in." }` |
| `403` | Viewer token used | `{ "success": false, "message": "Access denied. This action requires one of: [admin, analyst]." }` |
| `500` | Internal server error | `{ "success": false, "message": "Internal Server Error" }` |

---

### 🔒 Security Tests

These endpoints exist in the Postman collection to verify security behavior.

---

#### 16. No Token — 401 Test

| Property | Details |
|---|---|
| **Method** | `GET` |
| **URL** | `/api/records` |
| **Description** | Calling a protected route without any Authorization header returns `401`. |
| **Access** | None (intentionally unauthenticated) |

**Expected Response — `401 Unauthorized`**
```json
{
  "success": false,
  "message": "No token provided. Please log in."
}
```

---

#### 17. Invalid Token — 401 Test

| Property | Details |
|---|---|
| **Method** | `GET` |
| **URL** | `/api/records` |
| **Description** | Calling a protected route with a malformed or tampered JWT returns `401`. |

**Request Headers**
```http
Authorization: Bearer this.is.not.valid
```

**Expected Response — `401 Unauthorized`**
```json
{
  "success": false,
  "message": "Invalid token."
}
```

---

#### 18. Health Check

| Property | Details |
|---|---|
| **Method** | `GET` |
| **URL** | `http://localhost:3000/health` |
| **Description** | Checks if the API server is alive and running. No token required. Use this for uptime monitoring. |
| **Access** | Public |

**Success Response — `200 OK`**
```json
{
  "success": true,
  "message": "Zorvyn Finance API is running."
}
```

---

## Rate Limiting

Zorvyn implements IP-based rate limiting at two levels to protect against abuse and brute-force attacks.

| Limiter | Applied To | Limit | Window |
|---|---|---|---|
| **Auth Limiter** | `POST /api/auth/register`, `POST /api/auth/login` | 20 requests | 15 minutes |
| **Global Limiter** | All API endpoints | 200 requests | 15 minutes |

Rate limit information is communicated via standard `RateLimit-*` response headers (`standardHeaders: true`).

### Example 429 Response

When the rate limit is exceeded, the API responds with:

```http
HTTP/1.1 429 Too Many Requests
Content-Type: application/json
RateLimit-Limit: 20
RateLimit-Remaining: 0
RateLimit-Reset: 1712400000
```

```json
{
  "success": false,
  "message": "Too many requests from this IP. Please try again after 15 minutes."
}
```

> **Tip:** Use exponential backoff with jitter in your client application when you receive a `429`. Retry after the `RateLimit-Reset` timestamp.

---

## Error Handling

All API errors follow a consistent JSON structure:

```json
{
  "success": false,
  "message": "Human-readable error message",
  "errors": []
}
```

### Standard HTTP Status Codes

| Status Code | Meaning | When It Occurs |
|---|---|---|
| `200` | OK | Successful GET, PATCH, DELETE |
| `201` | Created | Successful POST (new resource created) |
| `400` | Bad Request | Validation failure — missing fields, invalid formats |
| `401` | Unauthorized | Missing token, invalid token, expired token, user not found |
| `403` | Forbidden | Valid token but insufficient role; inactive account |
| `404` | Not Found | Record or user does not exist; route not found |
| `409` | Conflict | Duplicate email on registration |
| `429` | Too Many Requests | Rate limit exceeded |
| `500` | Internal Server Error | Unhandled server-side error |

### Validation Error Format

When input validation fails, the response includes an `errors` array:

```json
{
  "success": false,
  "errors": [
    {
      "type": "field",
      "msg": "Amount must be a positive number",
      "path": "amount",
      "location": "body"
    },
    {
      "type": "field",
      "msg": "Type must be either income or expense",
      "path": "type",
      "location": "body"
    }
  ]
}
```

---

## Postman Collection

A complete Postman collection is included at the root of the repository:

```
Zorvyn_Finance_API.postman_collection.json
```

### Importing the Collection

1. Open **Postman**
2. Click **Import** → **Upload Files**
3. Select `Zorvyn_Finance_API.postman_collection.json`
4. Click **Import**

### Collection Variables

The collection uses the following variables (auto-populated by test scripts):

| Variable | Description | Auto-Set? |
|---|---|---|
| `base_url` | API base URL (`http://localhost:3000/api`) | Manual |
| `admin_token` | JWT token for admin user | ✅ Auto-set on login |
| `analyst_token` | JWT token for analyst user | ✅ Auto-set on login |
| `viewer_token` | JWT token for viewer user | ✅ Auto-set on login |
| `record_id` | ID of the last created record | ✅ Auto-set on create |

### Postman Tips

- **Run in order:** Execute requests in the order listed (Auth → Users → Records → Dashboard) so that collection variables are populated correctly before they're needed.
- **Environment:** Create a Postman Environment to override `base_url` without editing the collection.
- **Test Runner:** Use the Postman Collection Runner to execute all requests at once and verify the full API surface.
- **403 tests:** The "Viewer Forbidden" and "Analyst Forbidden" requests deliberately test access control — expect `403` responses.

---

## Example Workflow

A typical end-to-end usage flow for the Zorvyn Finance API:

```
1. REGISTER (Viewer)
   POST /api/auth/register
   Body: { name, email, password }
   ↓ Returns JWT token (role: viewer)

2. ADMIN PROMOTES USER
   PATCH /api/users/:id/role          (Admin token required)
   Body: { "role": "analyst" }
   ↓ User is now an analyst

3. LOGIN (Analyst)
   POST /api/auth/login
   Body: { email, password }
   ↓ Returns JWT token (role: analyst)

4. ADMIN CREATES RECORD
   POST /api/records                  (Admin token required)
   Body: { amount, type, category, date, notes }
   ↓ Returns created record with _id

5. READ RECORDS (Any role)
   GET /api/records?type=income&page=1&limit=10
   ↓ Returns paginated records

6. GET RECORD BY ID (Any role)
   GET /api/records/:record_id
   ↓ Returns single record

7. DASHBOARD ANALYTICS (Admin or Analyst)
   GET /api/dashboard/summary         → totals
   GET /api/dashboard/categories      → per-category breakdown
   GET /api/dashboard/trends          → monthly trends
   GET /api/dashboard/recent          → recent 10 records

8. ADMIN UPDATES RECORD
   PATCH /api/records/:record_id      (Admin token required)
   Body: { amount: 80000, notes: "Updated" }

9. ADMIN SOFT-DELETES RECORD
   DELETE /api/records/:record_id     (Admin token required)
   ↓ Record marked as isDeleted: true (not erased)

10. ADMIN DEACTIVATES USER
    PATCH /api/users/:id/status       (Admin token required)
    Body: { "status": "inactive" }
    ↓ User blocked from all protected routes
```

---

## Security Best Practices

### For API Consumers

- **Never expose your JWT token** in logs, URLs, or client-side code.
- **Store tokens securely:** Use `httpOnly` cookies or secure storage (not `localStorage`) in browser clients.
- **Refresh tokens:** Implement a token refresh mechanism before the 24-hour expiry to avoid forced re-logins.
- **Use HTTPS:** Always communicate with the API over HTTPS in production to prevent token interception.

### For System Administrators

- **Rotate `JWT_SECRET` regularly** in your `.env` and deploy, which invalidates all active tokens.
- **Deactivate users immediately** via `PATCH /api/users/:id/status` when access should be revoked — the middleware blocks inactive users on every request.
- **Monitor 429 logs** — a spike in rate-limit hits may indicate a brute-force or denial-of-service attempt.
- **Use Helmet headers** — the API already sets `X-Content-Type-Options`, `X-Frame-Options`, `Strict-Transport-Security`, and other security headers via Helmet.js.

### Password Policy (Recommended)

Enforce strong passwords by requiring:
- Minimum **8 characters**
- At least **one uppercase letter**
- At least **one number**
- At least **one special character** (e.g., `Admin@123`)

---

*Generated from `Zorvyn_Finance_API.postman_collection.json` · Zorvyn Finance Backend · April 2026*
