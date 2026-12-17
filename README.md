# CourtManager

![CI](https://github.com/Nils371/CourtManager/actions/workflows/ci.yml/badge.svg)

Full-stack court booking and facility management platform built with **Spring Boot 4 (Java 21)** and **React 19 (Vite)**. Designed around real-world domain rules rather than basic CRUD: conflict-free slot reservations, role-based access control, guest checkout, and dedicated dashboards for both players and facility owners.

## Preview

| Public Booking Matrix | Owner Dashboard |
| :---: | :---: |
| ![Public Booking Matrix](docs/screenshots/booking-matrix.png) | ![Owner Dashboard](docs/screenshots/owner-dashboard.png) |

## Key Features & Engineering Highlights

* **Race-Condition- & Deadlock-Safe Booking Engine:** Prevents double bookings under concurrent requests via pessimistic row locking (`PESSIMISTIC_WRITE` on the court entity), deterministic lock ordering across multi-court checkouts, and JPQL overlap detection — verified by multi-threaded Testcontainers integration tests against PostgreSQL 16.
* **Domain Validation Rules:** Enforces facility opening hours, full-hour slot boundaries, future-only bookings, and a 12-hour customer cancellation window (bypassable by facility owners and admins).
* **Flexible Checkout Flows:** Supports account-free guest checkout (preventing duplicate/dummy user records and email conflicts with registered accounts), inline login, and inline registration in a single flow, followed by asynchronous email confirmations (`@Async`).
* **Stateless JWT & Role-Based Security:** Separate `CUSTOMER`, `OWNER`, and `ADMIN` roles enforced at both endpoint (`@PreAuthorize`) and service-layer ownership checks.
* **Owner & Customer Dashboards:** Facility owners manage multiple facilities, courts, 7-day schedules, and payment confirmations; customers track upcoming/past bookings, cancel within policy, and manage account settings.
* **Interactive API Docs:** OpenAPI / Swagger UI configured with Bearer JWT authentication.
* **Integration test suite with Testcontainers against real PostgreSQL

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Backend** | Java 21, Spring Boot 4, Spring Security (JWT), Spring Data JPA, Jakarta Validation, Lombok |
| **Database** | PostgreSQL 16 (production/local & Testcontainers integration tests), H2 (fast unit/slice tests) |
| **Frontend** | React 19, Vite, React Router 7, Axios (centralized client & interceptors), Custom Hooks |
| **Tooling & CI** | Gradle, Docker Compose (PostgreSQL + Mailpit), GitHub Actions, Oxlint, Swagger / OpenAPI |

## Architecture Overview

* `backend/src/main/java/.../controller` – Thin REST controllers with DTO validation (`@Valid`) and role guards
* `backend/src/main/java/.../service` – Core business rules, ownership authorization, locking, and async mail dispatch
* `backend/src/main/java/.../repository` – Spring Data JPA repositories with custom overlap and locking queries
* `backend/src/main/java/.../dto` – Immutable Java `record` contracts separating persistence entities from API payloads
* `frontend/src/api/client.js` – Centralized Axios instance with automatic JWT injection and 401 session handling
* `frontend/src/hooks/` – Domain-specific custom hooks (`useFacilities`, `useCourts`, `useFacilityBookings`)

## Getting Started (Local Setup)

### Prerequisites
* Java 21, Node.js 22+, Docker Desktop (or your own PostgreSQL instance)

### 1. Start PostgreSQL & Mailpit
```bash
docker compose up -d
```
* Mailpit Web UI (inspect confirmation emails): `http://localhost:8025`

### 2. Run the Backend
```bash
cd backend
./gradlew bootRun
```
* REST API: `http://localhost:8080`
* Swagger UI: `http://localhost:8080/swagger-ui.html`

> On first startup (outside `prod`/`test` profiles), `DataInitializer` automatically seeds a sample facility (**Big Beach**), a court (**Court 1**), and demo accounts.

### 3. Run the Frontend
```bash
cd frontend
npm install
npm run dev
```
* App: `http://localhost:5173`
* Public Booking View: `http://localhost:5173/facility/1`

## Demo Accounts (Seeded Locally)

| Role | Email | Password | Redirects To |
| :--- | :--- | :--- | :--- |
| **Owner** | `owner@test.de` | `owner123` | `/owner-dashboard` |
| **Admin** | `admin@test.de` | `admin123` | `/owner-dashboard` |
| **Customer** | Register via Checkout or `/api/auth/register` | min. 8 chars | `/dashboard` |

## Running Tests & Linting

```bash
# Backend unit, WebMvc & Testcontainers concurrency integration tests (requires Docker)
cd backend && ./gradlew test

# Frontend lint & production build
cd frontend && npm run lint && npm run build
```

## Planned Improvements (Roadmap)

* Waitlist notifications when booked slots are cancelled
* Online payment provider integration (e.g., Stripe Checkout webhooks)