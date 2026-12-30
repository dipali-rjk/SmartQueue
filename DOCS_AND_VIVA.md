# SmartQueue — Project Documentation, PPT Outline & Viva Questions

## 1. Project Overview
**SmartQueue** is an intelligent appointment booking and real-time queue management system designed to eliminate physical waiting lines at clinics, hospitals, banks, and service centers.

### Problem Statement
Traditional appointment systems only book a slot and leave users unaware of delays or current queue progress, causing crowded waiting rooms and wasted time.

### Solution
SmartQueue combines **slot-based appointment booking**, **atomic daily token generation**, **QR code verification**, **real-time Socket.IO queue updates**, **estimated waiting time calculation**, and **turn notifications** into a unified role-based web platform.

---

## 2. System Architecture
```
[ React 19 + Tailwind CSS + Recharts + Socket.IO Client ]
                         │
            HTTP REST API + WebSockets
                         │
[ Node.js + Express 5 + JWT Auth + Socket.IO Server ]
                         │
                   Mongoose ODM
                         │
[ MongoDB (Users, Services, Appointments, Tokens, Counters, Notifications) ]
```

---

## 3. Database Schema
1. **Users**: `name`, `email`, `password` (bcrypt hashed), `phone`, `role` (`user`, `staff`, `admin`), `assignedService`, `isActive`.
2. **Services**: `name`, `category`, `providerName`, `centerName`, `prefix` (e.g. `A`, `C`), `avgDurationMinutes`, `workingHours`, `maxDailyTokens`, `isActive`.
3. **Counters**: `key` (`${serviceId}_${date}`), `seq` — ensures atomic, collision-free token numbers.
4. **Appointments**: `userId`, `serviceId`, `date`, `timeSlot`, `status` (`Booked`, `CheckedIn`, `Completed`, `Cancelled`), `qrCodeData`, `tokenId`.
5. **Tokens**: `tokenNumber`, `sequenceNumber`, `userId`, `serviceId`, `appointmentId`, `date`, `status` (`Waiting`, `Serving`, `Completed`, `Skipped`, `Cancelled`).
6. **Notifications**: `userId`, `title`, `message`, `type`, `isRead`, `emailSent`.

---

## 4. Presentation (PPT) Slide Outline (10 Slides)
1. **Title Slide**: SmartQueue — Intelligent Appointment & Live Queue Management System.
2. **Introduction & Problem Statement**: Why waiting rooms fail & how SmartQueue solves it.
3. **Objectives**: Zero-wait experience, real-time transparency, role-based automation.
4. **Technology Stack**: React.js, Tailwind CSS, Node.js, Express.js, MongoDB, Socket.IO, JWT, Recharts, QRCode.
5. **System Architecture**: Client ↔ REST API + WebSockets ↔ MongoDB.
6. **Database Design**: 6 MongoDB collections & atomic Counter mechanism.
7. **Core Modules**: Auth, Booking, Atomic Token System, Live Queue, Notifications, Admin Analytics.
8. **Advanced Features**: QR Check-In, Printable Receipts, Duplicate Booking Prevention, EWT calculation.
9. **Live Demo / Screenshots**: Home, Booking, Live Queue Board, Staff Desk, Admin Charts.
10. **Conclusion & Future Scope**: SMS/WhatsApp integration, AI wait-time prediction, multi-branch mobile app.

---

## 5. Top Viva Questions & Answers

**Q1. How do you prevent duplicate token numbers if two users book at the exact same millisecond?**  
**A:** We use a dedicated MongoDB `Counter` collection with `Counter.findOneAndUpdate({ key }, { $inc: { seq: 1 } }, { new: true, upsert: true })`. Because MongoDB `findOneAndUpdate` is atomic at the document level, two concurrent requests never receive the same sequence number.

**Q2. How does real-time queue updating work without refreshing the page?**  
**A:** We use **Socket.IO**. When a user opens the Live Queue page, the client joins a room `queue:<serviceId>:<date>`. Whenever staff calls the next token or updates a token status, the backend emits `queue:updated` to that room, and all connected clients refresh immediately.

**Q3. How is Estimated Waiting Time (EWT) calculated?**  
**A:** `EWT = peopleAhead * service.avgDurationMinutes`. We count all `Waiting` tokens with a lower `sequenceNumber` than the user's token (plus 1 if someone is currently `Serving`) and multiply by the service's average consultation duration.

**Q4. How is authentication and role-based access implemented?**  
**A:** Passwords are hashed using `bcryptjs` with a salt. On login, the server issues a signed **JWT**. Protected routes use the `protect` middleware to verify the JWT and `authorize(...roles)` to restrict endpoints to `user`, `staff`, or `admin`.

**Q5. How do you prevent a user from booking the same slot twice?**  
**A:** Before creating an appointment, the backend checks both whether the user already has an active (`Booked` or `CheckedIn`) appointment for that service on that date, and whether another user already occupies that `serviceId + date + timeSlot`.
