# SmartQueue — Intelligent Appointment & Queue Management System

SmartQueue is a full-stack real-time appointment booking and queue management platform built with **React, Tailwind CSS, Node.js, Express, MongoDB, Mongoose, Socket.IO, Recharts, and QRCode**.

## Key Features
- **JWT Authentication & Role-Based Access**: Patient (`user`), Staff (`staff`), and Admin (`admin`) roles with password hashing (`bcryptjs`) and Forgot/Reset password support.
- **Appointment Booking**: Browse available doctors/services, pick dates, view real-time available time slots, prevent duplicate bookings, reschedule, or cancel.
- **Atomic Smart Token System**: Collision-free daily token generation (`A101`, `C101`, etc.) using a MongoDB atomic `Counter` (`findOneAndUpdate` + `$inc`).
- **Real-Time Live Queue (Socket.IO)**: Live "Now Serving" display, people ahead of you, and estimated waiting time.
- **QR Code Check-In & Printable Receipts**: Every booking generates a unique QR code (`SQ-...`) for reception verification and printable receipts.
- **Notifications & Email**: In-app real-time notifications via Socket.IO + Nodemailer email support (with graceful console fallback when SMTP is not configured).
- **Staff Desk & Admin Analytics**: Staff console for calling next tokens, completing/skipping tokens, and QR check-in; Admin dashboard with Recharts analytics, service CRUD, and user role management.

## Demo Accounts (Auto-seeded on first server start)
| Role | Email | Password |
| :--- | :--- | :--- |
| **Admin** | `admin@smartqueue.com` | `password123` |
| **Staff** | `staff@smartqueue.com` | `password123` |
| **Patient** | `user@smartqueue.com` | `password123` |

## Running Locally
1. Ensure MongoDB is running on `mongodb://127.0.0.1:27017/smartqueue` (or update `server/.env`).
2. Start Backend:
   ```bash
   cd server
   npm run dev
   ```
3. Start Frontend:
   ```bash
   cd client
   npm run dev
   ```
4. Open `http://localhost:5173`.
