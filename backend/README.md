# AquaNova Backend (Spring Boot 3.5 + Java 21 + MySQL)

Production-ready REST API backend for **AquaNova – Smart Water Loss Reporting & Management Platform**, designed to integrate seamlessly with the existing React + TypeScript + Axios frontend.

## Architecture

```
com.aquanova
├── config        # Startup DataSeeder
├── controller    # REST API controllers (/api/v1/*)
├── service       # Service interfaces & @Transactional implementations
├── repository    # Spring Data JPA repositories
├── entity        # JPA entities (Users, Technicians, WaterIssues, WorkOrders, RepairEvidence, Notifications, RevokedTokens)
├── dto           # Bean-validated Request & Role-filtered Response DTOs
├── security      # Stateless JWT filter, BCrypt, UserDetailsService, SecurityConfig
├── exception     # RFC 7807 ProblemDetail GlobalExceptionHandler
├── enums         # Domain enums matching src/types/aquanova.ts
└── util          # PriorityEngine, DuplicateDetector, DtoMapper
```

## Prerequisites

- **Java 21** (JDK 21+)
- **Maven 3.9+**
- **MySQL 8.x**

## Local Setup

1. **Create the MySQL database:**
   ```sql
   CREATE DATABASE aquanova CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
   ```

2. **Configure environment variables** (copy `.env.example` or export in your shell):
   ```bash
   export MYSQL_URL="jdbc:mysql://localhost:3306/aquanova?createDatabaseIfNotExist=true&useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC"
   export MYSQL_USER="root"
   export MYSQL_PASSWORD="your_mysql_password"
   export JWT_SECRET="replace-with-a-strong-32-byte-or-longer-random-secret"
   export CORS_ALLOWED_ORIGINS="http://localhost:3000,http://localhost:5173"
   ```

3. **Run unit and integration tests (uses H2 in MySQL compatibility mode):**
   ```bash
   cd backend
   mvn test
   ```

4. **Start the Spring Boot server on port `8080`:**
   ```bash
   mvn spring-boot:run
   ```

5. **Connect the existing React frontend:**
   In the frontend root `.env`, set:
   ```env
   VITE_API_BASE_URL=http://localhost:8080/api/v1
   ```

## Demo Seed Accounts (Local Development)

When `aquanova.seed.enabled=true` (default) and the database is empty, `DataSeeder` populates the sample civic water-loss dataset matching `src/data/seedData.ts`:

| Role | Email | Demo Password |
| :--- | :--- | :--- |
| Citizen | `citizen@aquanova.org` | `citizen123` |
| Coordinator | `coordinator@aquanova.org` | `admin123` |
| Technician | `technician@aquanova.org` | `tech123` |

## Key API Endpoints

- **Auth**: `POST /api/v1/auth/login`, `POST /api/v1/auth/logout`, `GET /api/v1/auth/me`
- **Public**: `GET /api/v1/public/stats`, `GET /api/v1/public/reports/{id}`
- **Reports**:
  - `POST /api/v1/reports` (Citizen)
  - `GET /api/v1/reports/my-reports` (Citizen)
  - `GET /api/v1/reports` & `GET /api/v1/reports/map` (Coordinator / Map)
  - `GET /api/v1/reports/{id}` (Authenticated, role-scoped)
  - `PATCH /api/v1/reports/{id}/status` (Coordinator)
  - `PATCH /api/v1/reports/{id}/priority` (Coordinator; override reason required)
  - `GET /api/v1/reports/{id}/duplicates` & `POST /api/v1/reports/{id}/duplicates` (Coordinator)
  - `POST /api/v1/reports/{id}/assign` (Coordinator)
  - `POST /api/v1/reports/{id}/feedback` & `POST /api/v1/reports/{id}/reopen` (Citizen owner)
- **Technicians**: `GET/POST /api/v1/technicians`, `GET/PUT /api/v1/technicians/{id}`, `PATCH /api/v1/technicians/{id}/toggle-active`, `GET /api/v1/technicians/{id}/work-orders` (Coordinator)
- **Work Orders & Evidence**:
  - `GET /api/v1/work-orders`, `GET /api/v1/work-orders/{id}`
  - `PATCH /api/v1/work-orders/{id}/status` (Technician; enforces 4-point resolution evidence check)
  - `GET /api/v1/work-orders/{id}/evidence`, `GET /api/v1/reports/{reportId}/evidence`
  - `POST /api/v1/work-orders/{id}/evidence` (supports both `multipart/form-data` and JSON URL payload)
  - `DELETE /api/v1/repair-evidence/{id}` (Technician before resolution)
- **Analytics & Notifications**: `GET /api/v1/analytics/dashboard`, `GET /api/v1/analytics/service`, `GET /api/v1/notifications`, `PATCH /api/v1/notifications/{id}/read`, `PATCH /api/v1/notifications/read-all`
- **Files**: `POST /api/v1/files/upload`, `GET /api/v1/files/{filename}`
