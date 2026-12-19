# AquaNova — Full-Stack Smart Water Loss Reporting & Management Platform

> *"Every Drop Matters. Every Report Counts."*

AquaNova connects **Citizens**, **Service Coordinators**, and **Field Technicians** to report, prioritize, deduplicate, dispatch, and verify municipal water wastage repairs with interactive OpenStreetMap tracking, live analytics, and before/after repair photo evidence.

---

## Architecture Overview

- **Frontend (`/src`)**: React 19, TypeScript, Vite, Tailwind CSS, Axios, React Router, Leaflet + OpenStreetMap, Recharts, Lucide Icons.
- **Backend (`/backend`)**: Java 21, Spring Boot 3.5, Maven, Spring Web, Spring Data JPA, Spring Security (BCrypt + Stateless JWT with server-side token revocation), Bean Validation, MySQL 8, Multipart File Storage (`/api/v1/files/*`).
- **API Proxy & Integration**:
  - Frontend Axios client reads `VITE_API_BASE_URL` (default `http://localhost:8080/api/v1`).
  - Vite dev server proxies `/api/*` requests to `http://localhost:8080` so both `http://localhost:3000` and `http://localhost:5173` resolve API calls and uploaded media seamlessly.

---

## Prerequisites

- **Node.js 18+** & **npm**
- **Java 21** (JDK 21+)
- **Maven 3.9+**
- **MySQL 8.x**

---

## 1. MySQL & Spring Boot Backend Setup

1. **Create the MySQL database** (or let `createDatabaseIfNotExist=true` create `aquanova_db` automatically):
   ```sql
   CREATE DATABASE IF NOT EXISTS aquanova_db
     CHARACTER SET utf8mb4
     COLLATE utf8mb4_unicode_ci;
   ```

2. **Configure backend environment variables** (refer to `backend/.env.example`):
   ```bash
   export SERVER_PORT=8080
   export MYSQL_URL="jdbc:mysql://localhost:3306/aquanova_db?createDatabaseIfNotExist=true&useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC"
   export MYSQL_USER="root"
   export MYSQL_PASSWORD="your_mysql_password"
   export JWT_SECRET="replace-with-a-strong-random-secret-at-least-32-chars"
   export AQUANOVA_CORS_ORIGINS="http://localhost:3000,http://localhost:5173"
   export AQUANOVA_UPLOAD_DIR="./uploads"
   export AQUANOVA_SEED_ENABLED=true
   ```
   > If `JWT_SECRET` is omitted locally, `JwtService` generates an ephemeral in-memory signing key at startup (tokens reset on restart). Set a 32+ character `JWT_SECRET` for persistent sessions.

3. **Run backend tests & start the API server**:
   ```bash
   cd backend
   mvn clean test
   mvn spring-boot:run
   ```
   The Spring Boot backend listens on `http://localhost:8080` and seeds initial demo data on first startup when `AQUANOVA_SEED_ENABLED=true`.

---

## 2. React + Vite Frontend Setup

1. **Configure frontend environment variables** (root `.env`, see `.env.example`):
   ```env
   VITE_API_BASE_URL=http://localhost:8080/api/v1
   ```

2. **Install dependencies & start Vite**:
   ```bash
   npm install
   npm run dev
   ```
   Open `http://localhost:3000` (or `http://localhost:5173`).

3. **Production build**:
   ```bash
   npm run build
   ```

---

## Demo Seeded Accounts

All seeded accounts are stored in MySQL with BCrypt-hashed passwords when `AQUANOVA_SEED_ENABLED=true`:

| Role | Full Name | Email | Password |
| :--- | :--- | :--- | :--- |
| **Coordinator** | Elena Vance | `coordinator@aquanova.org` | `admin123` |
| **Citizen** | Maya Lin | `citizen@aquanova.org` | `citizen123` |
| **Citizen** | David Okafor | `david.okafor@aquanova.org` | `citizen123` |
| **Technician** | Marcus Cole | `technician@aquanova.org` | `tech123` |
| **Technician** | Priya Nair | `priya.tech@aquanova.org` | `tech123` |
| **Technician** | Carlos Mendez | `carlos.tech@aquanova.org` | `tech123` |
| **Technician** | Hannah Sato | `hannah.tech@aquanova.org` | `tech123` |

---

## Implemented Security Safeguards

- **Stateless JWT + Server-Side Revocation**: Protected endpoints require a valid signed JWT Bearer token; signing out revokes the token hash in MySQL so it cannot be reused.
- **Role-Based & Ownership Access Control**: Coordinators control triage, priorities, duplicate linking, and technician accounts; Technicians can only access and update their own assigned work orders and upload evidence while repairs are open; Citizens can only submit feedback or reopen their own reports.
- **PII & Internal Note Redaction**: Public tracking (`GET /api/v1/public/reports/{id}/tracking`) and Citizen map endpoints (`GET /api/v1/reports/map`) redact reporter contact details, coordinator notes, and internal assignment history, exposing repair evidence publicly only after a report is resolved.
- **Active Account Enforcement**: Deactivated technician accounts are blocked from signing in and cannot be assigned new work orders.
