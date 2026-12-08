# MediSlot – Clinic Appointment Booking System

ITUE301 Advanced Web Development Frameworks Practical Examination (Set B)

## Tech Stack
- **Frontend:** React.js (Vite), `react-router-dom`, CSS
- **Backend:** Node.js, Express.js
- **Database:** MongoDB with Mongoose
- **Auth:** `jsonwebtoken`, `bcrypt`
- **Caching & Events:** `node-cache`, Node.js `EventEmitter`

## Project Structure
```text
MediSlot/
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── context/
│   │   ├── services/
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── index.css
│   ├── .env.example
│   └── package.json
├── backend/
│   ├── config/
│   ├── models/
│   ├── controllers/
│   ├── routes/
│   ├── middleware/
│   ├── events/
│   ├── listeners/
│   ├── scripts/
│   ├── MediSlot.postman_collection.json
│   ├── server.js
│   ├── .env.example
│   └── package.json
├── .gitignore
└── README.md
```

## Setup & Running Locally

### 1. Backend Setup
```bash
cd backend
cp .env.example .env
# Update MONGO_URI and JWT_SECRET in backend/.env
npm install
npm run seed
npm run dev
```
The backend runs on `http://localhost:5000`.

### 2. Frontend Setup
```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```
The frontend runs on `http://localhost:5173`.

## REST API & Authentication (`/api/v1`)

Protected routes require the `Authorization: Bearer <token>` header. JWTs issued by `/api/v1/auth/login` contain `{ id, role }` and expire in `1h`.

| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| POST | `/api/v1/auth/register` | Public | Register a patient (`role` always forced to `patient`, bcrypt-hashed password) |
| POST | `/api/v1/auth/login` | Public | Verify credentials and issue 1-hour JWT + safe user object |
| GET | `/api/v1/doctors` | Public | List doctors with consultation fees and availability |
| PATCH | `/api/v1/doctors/:id` | Doctor only | Toggle `isAvailable` for a doctor |
| POST | `/api/v1/appointments` | Patient only | Validate input, enforce slot & fee rules, save appointment (`201`) |
| GET | `/api/v1/appointments/my` | Patient only | List logged-in patient's appointments sorted newest first with doctor details |
| PATCH | `/api/v1/appointments/:id/cancel` | Owner only | Cancel a `booked` appointment (`403` if non-owner, `400` if not `booked`) |
| PATCH | `/api/v1/appointments/:id/status` | Doctor only | Move status forward (`booked → checked-in → in-consultation → completed`) |

An importable Postman collection is available at `backend/MediSlot.postman_collection.json`.

### Richardson Maturity Model
This API achieves **Richardson Maturity Model Level 2**.
It exposes distinct resource-based URIs (`/api/v1/doctors`, `/api/v1/appointments`) and uses standard HTTP verbs (`GET`, `POST`, `PATCH`) paired with semantic HTTP status codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`, `500`), without HATEOAS hypermedia links.

## Frontend Lazy Loading Performance (`npm run build`)

| Stage | Main JS Bundle | DoctorPanel Chunk |
| --- | --- | --- |
| Before lazy loading | `dist/assets/index-CHutiqXd.js` — 280.98 kB (gzip: 88.63 kB) | Not split (bundled in main JS) |
| After lazy loading (`React.lazy` + `Suspense`) | `dist/assets/index-DI7XCJyk.js` — 281.66 kB (gzip: 88.98 kB) | `dist/assets/DoctorPanel-CRPeMfA-.js` — 0.76 kB (gzip: 0.44 kB) |

## Caching Response-Time Evidence (`GET /api/v1/doctors`)

Measure in Postman (use `PATCH /api/v1/doctors/:id` or wait 60s TTL between pairs so each MISS is fresh, then immediately repeat `GET /api/v1/doctors` for the HIT):

| Attempt | MISS response time (ms) | HIT response time (ms) |
| --- | --- | --- |
| 1 | Pending (Postman) | Pending (Postman) |
| 2 | Pending (Postman) | Pending (Postman) |
| 3 | Pending (Postman) | Pending (Postman) |
| Average | Pending (Postman) | Pending (Postman) |

*Interpretation (complete after recording Postman times):* Cache `HIT` responses are served directly from in-memory `node-cache`, avoiding MongoDB Atlas network round-trips and query execution, which significantly lowers response latency compared to `MISS` requests.

## Scaling Analysis (3 Backend Instances Behind a Load Balancer)

Running MediSlot across three load-balanced instances breaks **stateless service design** because both `node-cache` and `EventEmitter` store state in each instance's local memory: each server maintains an isolated cache (so `PATCH /api/v1/doctors/:id` only invalidates one instance while the others serve stale data), and in-process `appointment-booked` events are neither shared across instances nor durable if a process crashes. Additionally, the `findOne()` slot-clash check followed by `Appointment.create()` is vulnerable to a race condition when two patients simultaneously book the same slot on different instances. To make the API truly stateless and horizontally scalable, replace `node-cache` with a shared **Redis** cache (centralized get/set/del invalidation), replace the in-process `EventEmitter` with a durable message queue (**RabbitMQ** or Redis-backed **BullMQ**) consumed by background workers, and enforce atomic slot uniqueness in MongoDB using a **partial unique index** on `{ doctorId: 1, date: 1, timeSlot: 1 }` for non-cancelled bookings while mapping duplicate-key (`11000`) errors to HTTP `409`.
