# AquaNova faculty database demonstration

This demonstration uses live AquaNova MySQL rows. It does not insert sample
records, fabricate successful operations, or display password data.

## Before presenting

1. Use the existing database after the owner has approved the migration and a
   verified backup has been made.
2. Confirm that the backend is configured with environment variables and
   `spring.jpa.hibernate.ddl-auto=validate`.
3. Open `DATABASE_DEMO.sql` in MySQL Workbench and execute its read-only
   statements. The file returns counts, operational metadata, and image byte
   lengths, not image payloads or credentials.

## Suggested walkthrough

1. The first query shows real row counts in the users, incidents, media BLOB,
   work-order, event, duplicate-result, and feedback tables.
2. The priority query shows a report's saved component scores and calculation
   timestamp.
3. The grouping query shows how a duplicate remains linked to its canonical
   incident rather than being deleted.
4. The work-order query demonstrates technician assignment, GPS distance and
   accuracy, checklist completion, and the coordinator's decision.
5. The media query joins metadata to `issue_media_content` and compares the
   recorded file size to MySQL's actual BLOB byte length without returning the
   photograph bytes.
6. The event query shows recorded report, media, assignment, repair, and
   verification transitions.
7. Duplicate comparison rows show the saved GPS/address/image/combined scores
   and backend candidate decision.
8. Feedback is summarized by count, average rating, and resolution response;
   free-text comments are omitted.

The read-only inspection found current rows in the local database, but that
inspection predates the proposed schema migration. No migration or BLOB import
has been performed, so do not claim new BLOB/event/comparison columns have
live data until the approved migration and actual application workflows have
completed.
