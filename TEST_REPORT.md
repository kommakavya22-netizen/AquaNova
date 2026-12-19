# AquaNova implementation verification

## Passed

- `npm run lint`
- `npm run build` (production Vite bundle)
- `.\mvnw.cmd -DskipTests compile`
- Focused Maven suite:
  `PriorityServiceTest`, `GeocodingServiceTest`,
  `ImageStorageServiceTest`, and `DuplicateDetectionServiceTest`
  — 15 tests passed.
- Browser inspection of the public landing page, role portal, and login form.
  The responsive layout was checked at a 390 px viewport; no horizontal body
  overflow was measured.
- Read-only MySQL 8.0.46 schema and aggregate audit. The 8 existing image files
  matched their stored sizes and SHA-256 hashes.

## Not run / not claimed

- The Spring Boot application and full context tests were not run against the
  live database. `AQUANOVA_DB_USERNAME`, `AQUANOVA_DB_PASSWORD`, and
  `AQUANOVA_JWT_SECRET` are not configured in this environment, and the
  additive schema migration has not been approved or applied.
- No live upload, GPS capture, authenticated role flow, coordinator repair
  verification, external geocoding request, or post-migration BLOB persistence
  was performed.
- `mysqldump` was unavailable, so no database or upload backup was created.
- The database migration and legacy file-to-BLOB import were not executed.

Database-backed UI routes still require the approved migration and configured
backend environment before end-to-end validation can be performed.
