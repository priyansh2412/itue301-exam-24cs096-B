# MediSlot Clinic Appointment Booking System (ITUE301 — Set B)

Full-stack clinic appointment booking web application built with **React (Vite)**, **Express.js**, and **MongoDB (Mongoose)**, featuring JWT authentication, role-based access control, route-level lazy loading, `node-cache` in-memory caching, and asynchronous event-driven reminders with Node.js `EventEmitter`.

---

## Folder Structure

```text
itue301-exam-24cs096-B/
├── backend/
│   ├── events/appointmentEvents.js
│   ├── listeners/reminderListener.js
│   ├── middleware/
│   │   ├── authGuard.js
│   │   ├── authorize.js
│   │   ├── errorHandler.js
│   │   ├── requestLogger.js
│   │   └── validateAppointment.js
│   ├── models/
│   │   ├── Appointment.js
│   │   ├── Doctor.js
│   │   └── User.js
│   ├── routes/
│   │   ├── appointmentRoutes.js
│   │   ├── authRoutes.js
│   │   └── doctorRoutes.js
│   ├── utils/cache.js
│   ├── .env.example
│   ├── package.json
│   ├── seed.js
│   └── server.js
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── AppointmentCard.jsx
│   │   │   ├── NavBar.jsx
│   │   │   └── ProtectedRoute.jsx
│   │   ├── context/AuthContext.jsx
│   │   ├── pages/
│   │   │   ├── BookAppointmentPage.jsx
│   │   │   ├── DoctorPanel.jsx
│   │   │   ├── LoginPage.jsx
│   │   │   └── MyAppointmentsPage.jsx
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── .gitignore
└── README.md
```

---

## MongoDB Setup & Seeding

1. Ensure local MongoDB is running on `mongodb://127.0.0.1:27017` (or configure `MONGO_URI` in `backend/.env`).
2. Copy environment examples:
   - `backend/.env.example` → `backend/.env` (`PORT=5000`, `MONGO_URI=mongodb://127.0.0.1:27017/medislot`, `JWT_SECRET=<your_secret>`)
   - `frontend/.env.example` → `frontend/.env` (`VITE_API_URL=http://localhost:5000`)
3. Seed initial doctors (4 doctors, including 1 with `isAvailable: false`) and demo accounts:
   ```bash
   cd backend
   npm install
   node seed.js
   ```
   Seeded demo accounts:
   - **Doctor:** `doctor@medislot.com` / `doctor123` (`role: "doctor"`)
   - **Patient:** `patient@medislot.com` / `patient123` (`role: "patient"`)

---

## Running Backend & Frontend

### Backend (`http://localhost:5000`)
```bash
cd backend
npm install
npm start        # or: node server.js
```

### Frontend (`http://localhost:5173`)
```bash
cd frontend
npm install
npm run dev
```

---

## REST API Endpoints (`/api/v1`) & Richardson Maturity Model

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| POST | `/api/v1/auth/register` | Public | Register patient (`bcrypt` hash, role forced to `patient`) |
| POST | `/api/v1/auth/login` | Public | Verify password, issue 1h JWT (`id`, `role`) |
| GET | `/api/v1/doctors` | Public | List doctors with fees (`node-cache`, `X-Cache: MISS/HIT`) |
| PATCH | `/api/v1/doctors/:id` | Doctor | Toggle `isAvailable` and invalidate `doctors:all` cache |
| POST | `/api/v1/appointments` | Patient | Validate & book appointment, compute fee, emit reminder |
| GET | `/api/v1/appointments/my` | Patient | List logged-in patient appointments (populated doctor) |
| PATCH | `/api/v1/appointments/:id/cancel` | Owner | Cancel own `booked` appointment (`403` if not owner) |
| PATCH | `/api/v1/appointments/:id/status` | Doctor | Forward-only status transition (`booked` → `checked-in` → `in-consultation` → `completed`) |

**Richardson Maturity Model Level:** **Level 2 (HTTP Verbs + Status Codes)**  
The API exposes distinct resource URIs (`/api/v1/doctors`, `/api/v1/appointments`) with semantic HTTP methods (`GET`, `POST`, `PATCH`) and accurate HTTP status codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`, `500`), without HATEOAS hypermedia links (Level 3).

---

## Task 2: Lazy-Loading Bundle Size Measurement

Measured with `npm run build` in `frontend/` before and after applying `React.lazy(() => import('./pages/DoctorPanel'))` and `<Suspense>`:

| Build Mode | Main JS Bundle (`dist/assets/index-*.js`) | Separate `DoctorPanel` Chunk |
|---|---|---|
| Before lazy loading (static import) | `277.69 kB` (`gzip: 87.49 kB`) | None (`0 kB`) |
| After lazy loading (`React.lazy` + `Suspense`) | `275.86 kB` (`gzip: 87.34 kB`) | `DoctorPanel-xLn2ikpY.js` — `3.14 kB` (`gzip: 1.29 kB`) |

---

## Task 5(b): `GET /api/v1/doctors` Cache Response-Time Evidence

Measured across 3 `MISS` (uncached MongoDB query) and 3 `HIT` (`node-cache` in-memory lookup) requests:

| Request # | `X-Cache: MISS` (Server / Client E2E) | `X-Cache: HIT` (Server / Client E2E) |
|---|---|---|
| 1 | `20.62 ms` / `40.04 ms` | `1.58 ms` / `10.06 ms` |
| 2 | `6.28 ms` / `10.55 ms` | `1.37 ms` / `9.60 ms` |
| 3 | `4.77 ms` / `22.16 ms` | `0.90 ms` / `9.90 ms` |
| **Average** | **`10.56 ms` / `24.25 ms`** | **`1.28 ms` / `9.85 ms`** |

**Interpretation:** Serving `GET /api/v1/doctors` from `node-cache` eliminates the MongoDB round-trip and deserialization overhead, reducing average server processing time from `10.56 ms` (`MISS`) to `1.28 ms` (`HIT`).

---

## Task 5(d): Scaling Analysis (3 Backend Instances Behind a Load Balancer)

When running 3 Node.js instances behind a load balancer, in-process `node-cache` causes stale and inconsistent reads because invalidating `doctors:all` on Instance A leaves stale data in Instances B and C; it should be replaced with a shared external cache such as **Redis**. An in-process `EventEmitter` only runs inside the instance that received the request and loses pending jobs if that process crashes or restarts, so it should be replaced with a durable distributed message queue such as **BullMQ (Redis)** or **RabbitMQ**. The read-then-write slot-clash check suffers from a TOCTOU race condition where two concurrent requests on different instances both read "slot free" and double-book; this must be enforced at the database layer using a **MongoDB partial unique index** on `{ doctorId: 1, date: 1, timeSlot: 1 }` with `partialFilterExpression: { status: { $ne: 'cancelled' } }` (or atomic transactions/distributed locks). Moving cache, events, and concurrency guarantees out of process memory keeps every backend instance **stateless** and horizontally scalable.
