# AquaNova Backend API Contract

Base URL: `http://localhost:8080`

## Authentication

| Method | Endpoint | Access | Request | Response |
|---|---|---|---|---|
| POST | `/api/auth/register` | Public | `name`, `email`, `password`, `role`, `invitationCode` | User registration summary |
| POST | `/api/auth/login` | Public | `email`, `password` | `userId`, `name`, `email`, `role`, `dashboard`, `token`, `tokenType` |

JWT Bearer authentication is required for every endpoint below.

## Citizen

| Method | Endpoint | Request | Response |
|---|---|---|---|
| POST | `/api/issues` | `title`, `description`, `category`, `severity`, `latitude`, `longitude`, `address` | Created `WaterIssue` |
| POST | `/api/media/report/{issueId}` | Multipart `file` | Media metadata; bytes stored in MySQL |
| GET | `/api/issues/my-reports` | - | Citizen's `WaterIssue[]` |
| GET | `/api/dashboard/citizen` | - | Citizen report counts and `reports` |
| POST | `/api/feedback/{issueId}` | `rating`, `comments`, `issueResolved` | `Feedback` |
| GET | `/api/feedback/my-feedback` | - | Citizen feedback list |

## Coordinator

| Method | Endpoint | Request | Response |
|---|---|---|---|
| GET | `/api/issues` | - | All `WaterIssue[]` |
| GET | `/api/issues/{id}` | - | One `WaterIssue` |
| GET | `/api/issues/priority/{priority}` | - | Issues by priority |
| GET | `/api/issues/{id}/duplicates` | - | Computes and persists comparisons, returns qualifying possible matches |
| GET | `/api/issues/{id}/duplicate-comparisons` | Coordinator | Persisted GPS, address, image and combined comparison scores |
| GET | `/api/dashboard/coordinator` | - | Counts, priority totals, and ranked incidents |
| GET | `/api/dashboard/technicians` | - | Technician id/name/email list |
| GET | `/api/dashboard/pending-verifications` | - | Work orders awaiting verification |
| POST | `/api/work-orders/assign` | `issueId`, `technicianId` | Created `WorkOrder` |
| POST | `/api/verification/{workOrderId}` | `approved`, `comments` | Updated main `WaterIssue` |
| GET | `/api/priority/ranked` | - | Ranked incidents |
| PUT | `/api/priority/{id}` | Priority update body | Updated `WaterIssue` |
| GET | `/api/priority/level/{priority}` | - | Incidents at a priority level |
| POST | `/api/duplicates/group` | Duplicate group body | Updated canonical incident |
| GET | `/api/duplicates/incidents` | - | Main incidents |
| GET | `/api/duplicates/{id}/reports` | - | Grouped reports |
| GET | `/api/duplicates/{id}/count` | - | Canonical/total/duplicate report counts |
| GET | `/api/feedback/all` | - | All feedback |
| PATCH | `/api/duplicates/comparisons/{comparisonId}` | `decisionStatus`, optional `canonicalIssueId`, `decisionReason` | Persisted coordinator acknowledgement; confirmed grouping remains a coordinator action |
| GET | `/api/profiles/technicians` | - | Technician profiles; missing fields remain null |
| PUT | `/api/profiles/technicians/{userId}/employment` | Department, employee ID, designation, experience, skills, service area/base location | Updated technician profile |
| GET | `/api/dispatch/technicians` | - | Work-order-derived workload/performance and consented location |
| GET | `/api/dispatch/decisions` | - | Assignment decision history |
| GET | `/api/escalations` | - | Open citizen complaint escalations |

## Technician

| Method | Endpoint | Request | Response |
|---|---|---|---|
| GET | `/api/dashboard/technician` | - | Assignment counts and `workOrders` |
| GET | `/api/work-orders/my-assignments` | - | Technician `WorkOrder[]` |
| PUT | `/api/work-orders/{workOrderId}/start` | - | Updated `WorkOrder` |
| POST | `/api/work-orders/{workOrderId}/submit-completion` | `repairNotes`, `latitude`, `longitude`, `gpsAccuracyMeters` (optional), `leakageStopped`, `pipeChecked` | Updated `WorkOrder`, including server verification timestamp |
| POST | `/api/media/repair/{workOrderId}` | Multipart `evidenceType`, `file` | Media metadata; evidence type is `BEFORE_REPAIR` or `AFTER_REPAIR` |
| PUT | `/api/profiles/me` | Phone, alternate phone, address | Updated own contact profile |
| PUT | `/api/profiles/me/employment` | Department, employee ID, designation, experience, skills, service area/base location | Updated own staff profile |
| PUT | `/api/profiles/technicians/me/dispatch` | Availability, capacity, explicit location consent, GPS coordinates/accuracy | Updated dispatch profile; coordinates are cleared when consent is withdrawn |

## Shared authenticated endpoints

| Method | Endpoint | Access | Request | Response |
|---|---|---|---|---|
| GET | `/api/profiles/me` | Any authenticated role | - | Own profile; unconfigured attributes are null |
| PUT | `/api/profiles/me` | Any authenticated role | Phone, alternate phone, address | Updated own contact profile |
| GET | `/api/notifications` | Any authenticated role | - | Recipient's persistent notifications |
| PUT | `/api/notifications/{id}/read` | Any authenticated role | - | Marks only the recipient's notification as read |
| GET | `/api/escalations/my` | REPORTER | - | Escalations opened by the signed-in citizen |

An unresolved feedback response reopens the canonical incident and creates a
linked escalation. The next assignment creates a distinct work-order attempt;
verification-rejected attempts are retained as history when a retry starts.
Only one work order in `ASSIGNED`, `IN_PROGRESS`, or `PENDING_VERIFICATION`
may be active for one incident.

## Media

| Method | Endpoint | Access | Response |
|---|---|---|---|
| GET | `/api/media/issue/{issueId}` | REPORTER, COORDINATOR, assigned TECHNICIAN | `IssueMediaResponse[]` metadata only |
| GET | `/api/media/view/{mediaId}` | REPORTER, COORDINATOR, assigned TECHNICIAN | Inline image bytes from MySQL BLOB storage (legacy file fallback until opt-in import) |

Uploaded citizen and repair photographs are stored as `LONGBLOB` rows in
`issue_media_content`; normal metadata responses never include the bytes or
filesystem paths. See `DATABASE_MIGRATION.sql` and
`DATABASE_VERIFICATION.md` for the required, not-yet-executed schema changes.

Database credentials are read from `AQUANOVA_DB_USERNAME` and
`AQUANOVA_DB_PASSWORD`. Hibernate runs with `ddl-auto=validate`; the application
will not create or alter schema automatically.

The Phase 1 profile, availability, dispatch-history, notification, reopening,
multi-attempt, and duplicate-acknowledgement foundation requires the separate
`DATABASE_AUTOMATION_MIGRATION.sql`. It has not been executed. Nearest-eligible
automatic assignment and automatic duplicate merging are intentionally
reserved for Phase 2 after migration approval.
