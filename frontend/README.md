# AquaNova frontend

The existing React/Vite application provides the AquaNova public landing and
role-based citizen, coordinator, and technician workspaces. It uses live
Spring Boot API responses; UI reference screenshots are not rendered as page
backgrounds.

## Run locally

From this directory:

```powershell
npm install
npm run dev
```

Vite serves the frontend at `http://localhost:5173` and proxies `/api` requests
to the Spring Boot service at `http://localhost:8080`. Configure and start the
backend separately using the environment variables described in
`../DATABASE_VERIFICATION.md`. Do not add credentials to this project.

## Routes

- `/` — public AquaNova landing page
- `/portal`, `/login`, `/register` — role access and authentication
- `/citizen/*` — citizen dashboard, report/location flow, report tracking, map,
  and feedback
- `/coordinator/*` — operations overview, live map, report queue, duplicate
  comparisons, technician directory, verification, and analytics
- `/technician/*` — assigned repairs, evidence uploads, GPS verification, and
  repair checklist

Dashboard and queue views refresh from backend APIs every 10 seconds where
configured. Authentication uses the existing JWT client. Photo metadata is
returned separately from image bytes; image retrieval uses the authorized
media endpoint.

## Checks

```powershell
npm run lint
npm run build
```
