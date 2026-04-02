TITLE

Title: S-CLASS MERCHANTS ONLINE CAR RENTAL MANAGEMENT SYSTEM

DECLARATION

This backend documentation describes the server-side implementation of the S-Class Merchants Online Car Rental Management System.

Abstract

The backend powers authentication, vehicle inventory, bookings, payments, admin operations, reporting, and media upload integration for the S-Class Merchants platform.

Contents

CHAPTER 1: INTRODUCTION
CHAPTER 2: SYSTEM ANALYSIS AND DESIGN
CHAPTER 3: IMPLEMENTATION
CHAPTER 4: TESTING AND RESULTS
CHAPTER 5: CONCLUSION AND RECOMMENDATIONS

CHAPTER 3: IMPLEMENTATION

3.0 Technology Stack

- Runtime: Node.js
- Framework: Hono
- Language: TypeScript
- Database: Microsoft SQL Server

3.1 Backend Modules

- `auth`
- `users`
- `vehicles`
- `bookings`
- `payment`
- `admin`
- `support`
- `uploads`

3.2 Core Features

- Role-based auth (user/admin)
- Booking status transitions and stock updates
- Payment flows: Paystack, M-Pesa, Pay Later (pending)
- Report endpoints
- Cloudinary upload signature endpoint

Setup

```bash
pnpm install
pnpm dev
```

API base URL: `http://localhost:4000`
