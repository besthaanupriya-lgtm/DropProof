# DropProof

**Every Litre Claimed. Every Litre Accounted For.**

Water Delivery Verification and Dispute Resolution Platform — built with the **MERN Stack** (MongoDB, Express.js, React.js, Node.js) for the **Frigga Cloud Labs Software Developer Intern** assessment.

---

## 1. Problem Statement

Apartment communities across India frequently buy bulk water from private tanker suppliers. Because communities and suppliers maintain separate manual registers, the volume claimed by a supplier often differs from the estimated volume entering the apartment's storage tank. Without shared records, timestamps, calculations, and photo evidence, resolving disputes fairly is slow and contentious.

DropProof creates a shared, evidence-backed delivery record that compares four quantities for every delivery:

1. **Ordered Quantity** — requested by the apartment community.
2. **Supplier-Declared Quantity** — declared by the supplier when accepting/dispatching the order.
3. **Estimated Received Quantity** — calculated from before-delivery and after-delivery manual tank depth readings.
4. **Customer-Accepted Quantity** — acknowledged by the apartment for billing/reconciliation.

> **Measurement Disclaimer:** Tank volume calculations in DropProof are **estimated volumes** derived from manual depth readings and configured tank dimensions. They are **not** certified physical measurements.

---

## 2. Project Objectives

- Provide a shared digital ledger for apartments, water tanker suppliers, and platform admins.
- Enforce role-based access control and organization-level data isolation.
- Replace ad-hoc mental math with a reusable, tested tank geometry & discrepancy engine.
- Capture OTP-verified arrivals, reading logs, authenticated photo evidence, and an immutable audit trail.
- Streamline discrepancy resolution with structured claims, supplier responses, and closure summaries.

---

## 3. Core Features

- JWT authentication with bcrypt password hashing and role-based authorization (`apartment_admin`, `supplier`, `admin`).
- Organization-scoped access control preventing cross-tenant data access.
- **Apartment Workspace:** live analytics dashboard, storage tank configuration (rectangular & cylindrical), water order creation, delivery tracking, OTP generation, before/after readings, discrepancy flags, dispute creation, and audit trail.
- **Supplier Workspace:** dashboard metrics, fleet & driver management, order acceptance/rejection with vehicle assignment and declared quantity, OTP verification, shared reading visibility, and dispute responses.
- **Platform Admin Workspace:** live cross-platform monitoring dashboard, dispute status pie chart, recent disputes, and full audit log stream.
- **Measurement & Discrepancy Engine:** reusable backend service supporting rectangular and vertical cylindrical tanks with strict validation for zero, negative, and out-of-bounds readings.
- **Secure Evidence Uploads:** Multer image uploads (JPEG/PNG/WEBP, max 5 MB) served only through an authenticated, ownership-checked API endpoint.
- **Live Charts:** Recharts bar and pie charts driven strictly by MongoDB aggregations (zero hardcoded stats).

---

## 4. Technology Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 18, JavaScript, Vite, Tailwind CSS, React Router v6, Axios, Recharts, Lucide React |
| **Backend** | Node.js, Express.js, JavaScript (CommonJS), Mongoose, JWT, bcryptjs, Zod, Multer, Helmet, CORS, Morgan, express-rate-limit |
| **Database** | MongoDB (local MongoDB 8.2 or MongoDB Atlas) |
| **Testing** | Jest, Supertest |

---

## 5. System Architecture

```text
dropProof/
├── backend/
│   ├── src/
│   │   ├── config/          # Environment loader & MongoDB connection
│   │   ├── controllers/     # Thin HTTP handlers delegating to models/services
│   │   ├── middleware/      # JWT auth, role checks, Zod validation, Multer upload, error handler
│   │   ├── models/          # 11 Mongoose schemas with validation, timestamps & indexes
│   │   ├── routes/          # Organized REST route modules
│   │   ├── services/        # Reusable measurement, OTP, and audit log services
│   │   ├── utils/           # ApiError, asyncHandler, JWT helpers, Zod schemas
│   │   ├── seeds/           # Idempotent demo data script
│   │   ├── app.js           # Express app setup (also imported by Supertest)
│   │   └── server.js        # Entry point with graceful shutdown
│   ├── tests/               # Jest unit tests & Supertest API integration tests
│   └── uploads/             # Local evidence image storage (.gitkeep tracked)
├── frontend/
│   └── src/
│       ├── components/      # Reusable UI primitives, QuantityComparisonCard, TankGaugePreview, EvidenceImage
│       ├── context/         # AuthContext (JWT session management)
│       ├── hooks/           # useApiQuery reusable fetching hook
│       ├── layouts/         # DashboardLayout (responsive sidebar) & AuthLayout
│       ├── pages/           # Landing, Auth, Apartment, Supplier, Shared, Admin pages
│       ├── services/        # Axios instance with auth & 401 interceptors
│       └── utilities/       # Formatting & error helpers
└── docs/
    └── CODE0_ACTIVITIES.md  # Template for the 5 required Code0 activities
```

---

## 6. Database Structure (11 Mongoose Models)

1. `User` — account details, bcrypt `passwordHash` (`select: false`), `role`, links to `Organization` or `Supplier`.
2. `Organization` — apartment community metadata, units, and default discrepancy tolerance %.
3. `Supplier` — tanker company profile, service areas, rate per 1,000 L.
4. `Vehicle` — tanker registration number (unique per supplier), capacity, type, driver details.
5. `Tank` — shape (`rectangular` / `cylindrical`), dimensions in meters, auto-calculated `capacityLitres`, tolerance %.
6. `Order` — unique `orderCode`, ordered litres, rate/amount, scheduled time, status lifecycle, linked `Delivery`.
7. `Delivery` — unique `deliveryCode`, all 4 quantities, `measurementSummary`, bcrypt-hashed arrival OTP with expiry & attempt counter, status.
8. `Reading` — unique `(deliveryId, stage)` before/after depth readings in meters, estimated level, method, notes.
9. `Evidence` — uploaded image metadata (`storedName`, `mimeType`, `sizeBytes`, `category`, `caption`) linked to delivery/dispute.
10. `Dispute` — unique `disputeCode`, claimed shortfall, status lifecycle, embedded `supplierResponses`, resolution metadata.
11. `AuditLog` — immutable action log recording actor, role, entity type/id, summary, and metadata.

### Tank Measurement Formulas (`backend/src/services/measurement.service.js`)

- **Rectangular Tank:**
  `Estimated Litres = Length (m) × Width (m) × ΔDepth (m) × 1000`
- **Vertical Cylindrical Tank:**
  `Estimated Litres = π × Radius (m)² × ΔDepth (m) × 1000`
- **Discrepancy %:**
  `((Supplier Declared − Estimated Received) / Supplier Declared) × 100`
  (Positive = shortage, Negative = surplus; flagged when shortage exceeds tank tolerance, default `5%`.)

---

## 7. API Documentation (Base URL: `/api`)

| Group | Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- | --- |
| Health | GET | `/health` | Public | Server & MongoDB status |
| Auth | POST | `/auth/register` | Public | Register apartment admin or supplier |
| Auth | POST | `/auth/login` | Public | Authenticate and receive JWT |
| Auth | GET | `/auth/me` | Auth | Current user profile |
| Orgs | GET/PUT | `/organizations/me` | Apartment | View/update apartment settings |
| Suppliers | GET | `/suppliers` | Auth | List active suppliers with reliability metrics |
| Vehicles | GET/POST/PUT/DELETE | `/vehicles` | Supplier (write) | Manage fleet tankers & drivers |
| Tanks | GET/POST/PUT/DELETE | `/tanks` | Apartment | Configure storage tanks |
| Tanks | POST | `/tanks/:id/preview-calculation` | Apartment/Admin | Preview backend volume calc |
| Orders | GET/POST | `/orders` | Auth / Apartment | List or create water orders |
| Orders | POST | `/orders/:id/accept` | Supplier | Accept order, assign tanker, schedule delivery |
| Orders | POST | `/orders/:id/reject` | Supplier | Reject pending order with reason |
| Orders | POST | `/orders/:id/cancel` | Apartment/Admin | Cancel pending/accepted order |
| Deliveries | GET | `/deliveries` | Auth (scoped) | List deliveries (filter by status or discrepant) |
| Deliveries | GET | `/deliveries/:id` | Auth (scoped) | Full delivery, readings & evidence |
| Deliveries | POST | `/deliveries/:id/otp/generate` | Apartment/Admin | Generate fresh 6-digit arrival OTP |
| Deliveries | POST | `/deliveries/:id/otp/verify` | Auth (scoped) | Verify arrival OTP |
| Deliveries | POST | `/deliveries/:id/readings/before` | Apartment/Admin | Record before-delivery depth |
| Deliveries | POST | `/deliveries/:id/readings/after` | Apartment/Admin | Record after depth & run discrepancy engine |
| Deliveries | POST | `/deliveries/:id/complete` | Apartment/Admin | Record accepted quantity & finalize |
| Deliveries | POST | `/deliveries/:id/evidence` | Auth (scoped) | Upload up to 5 images (`images` field) |
| Deliveries | GET | `/deliveries/evidence/:evidenceId/file` | Auth (scoped) | Authenticated evidence image download |
| Disputes | GET/POST | `/disputes` | Auth / Apartment | List or raise discrepancy disputes |
| Disputes | GET | `/disputes/:id` | Auth (scoped) | View dispute thread & linked evidence |
| Disputes | POST | `/disputes/:id/respond` | Supplier | Respond with proposed action/credit |
| Disputes | PATCH | `/disputes/:id/resolve` | Apartment/Admin | Resolve, mark under review, or reject dispute |
| Dashboard | GET | `/dashboard/apartment` | Apartment | Live apartment metrics & chart series |
| Dashboard | GET | `/dashboard/supplier` | Supplier | Live supplier metrics & chart series |
| Admin | GET | `/admin/overview` | Admin | Live platform-wide analytics & audit log |
| Admin | GET | `/admin/users` | Admin | List all platform users |

---

## 8. Installation & Setup

### Prerequisites
- Node.js 18+ (tested on Node v24.13.0)
- MongoDB running locally **or** a MongoDB Atlas cluster URI

### 1. Install Dependencies
```bash
npm run install:all
```

### 2. Environment Configuration
Copy the example env files (never commit real secrets or `.env` files):

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

Update `backend/.env`:
- `MONGODB_URI`: local URI (`mongodb://127.0.0.1:27017/dropproof`) or your MongoDB Atlas SRV URI (`mongodb+srv://<user>:<password>@<cluster>.mongodb.net/dropproof?retryWrites=true&w=majority`).
- `JWT_SECRET`: a strong random string (at least 32 characters).
- `CLIENT_URL`: frontend origin (default `http://localhost:5173`).

### 3. Seed Sample Data (Optional for Local Demo)
```bash
npm run seed
```

Demo accounts created by the seed script (password for all: `Demo@1234`):
- **Apartment Admin:** `apartment@dropproof.demo`
- **Water Supplier:** `supplier@dropproof.demo`
- **Platform Admin:** `admin@dropproof.demo`
- Active delivery `DLV-261230-ACTV` initial OTP: `482910` (can also be regenerated from the UI).

### 4. Start Backend
```bash
npm run dev:backend
```
Runs at `http://localhost:5000` (health check: `http://localhost:5000/api/health`).

### 5. Start Frontend
In a second terminal:
```bash
npm run dev:frontend
```
Runs at `http://localhost:5173`.

---

## 9. Testing Instructions

Run the Jest + Supertest suite (connects to `MONGODB_TEST_URI`, verifies real persistence, and cleans up automatically):

```bash
npm run test:backend
```

Test coverage includes:
- Tank capacity & volume formulas (rectangular & cylindrical)
- Zero depth change, negative readings, `after < before`, exceeding `maxHeight`, invalid dimensions, zero declared litres
- Discrepancy thresholds (`none`, `minor`, `major`, `critical`, surplus)
- Registration, invalid login (401), protected route blocking (401), role authorization (403)
- Tank creation validation, vehicle registration, order creation, supplier acceptance
- OTP generation/verification, before/after readings, automatic discrepancy detection
- Dispute creation, supplier response, MongoDB persistence checks, cross-organization isolation (403)

---

## 10. Screenshots

_[Add real screenshots of your running application before final submission:]_
- Landing Page
- Apartment Dashboard (with Recharts graph)
- Delivery Detail Page (OTP, Tank Gauge Preview, Quantity Comparison, Evidence)
- Supplier Dashboard & Order Acceptance Modal
- Dispute Resolution Thread
- Admin Platform Monitoring Dashboard

---

## 11. Known Limitations

- Tank volume calculations rely on manual depth inputs and assume uniform internal tank geometry (no sloped floors, internal pillars, or baffle deductions).
- Uploaded evidence images are stored locally under `backend/uploads/` rather than cloud object storage (e.g., S3/Cloudinary).
- Arrival OTPs are displayed to the apartment admin for manual sharing rather than sent via SMS/WhatsApp.
- Real-time push notifications (Socket.IO) are not yet included in this MVP.

---

## 12. Code0 AI Development Experience

The five required Code0 VS Code extension (`frigga.code0`) activities are tracked honestly in [docs/CODE0_ACTIVITIES.md](docs/CODE0_ACTIVITIES.md):

1. Understanding the existing project architecture *(Pending)*
2. Developing or improving a reusable React component *(Pending)*
3. Reviewing and improving an Express API *(Pending)*
4. Reviewing MongoDB schema validation and integration *(Pending)*
5. Debugging or generating tests for the measurement and discrepancy engine *(Pending)*

Update each entry only after completing and independently verifying it with Code0 inside VS Code.

---

## 13. Future Improvements

- Cloud object storage (AWS S3 / Cloudinary) for evidence photos with signed URLs.
- Socket.IO real-time notifications for order updates, OTP verification, and dispute replies.
- SMS/WhatsApp OTP delivery to drivers.
- PDF delivery receipt & dispute packet export for RWA committee audits.
- Optional IoT ultrasonic level sensor ingestion for automated readings alongside manual verification.
- Pagination and CSV export on delivery history and admin audit logs.
