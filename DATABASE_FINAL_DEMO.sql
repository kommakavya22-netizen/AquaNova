-- AquaNova read-only faculty demonstration
-- Execute only after DATABASE_MIGRATION.sql,
-- DATABASE_AUTOMATION_MIGRATION.sql and
-- DATABASE_NOTIFICATION_SLA_MIGRATION.sql have been approved and applied.
-- No passwords or photograph binary content are returned by these queries.

USE aquanova;

-- 1. Database tables
SELECT table_name, table_rows
FROM information_schema.tables
WHERE table_schema = DATABASE()
ORDER BY table_name;

-- 2-4. Citizen, coordinator and technician accounts
SELECT id, name, email, role, created_at
FROM users WHERE role = 'REPORTER' ORDER BY id;
SELECT id, name, email, role, created_at
FROM users WHERE role = 'COORDINATOR' ORDER BY id;
SELECT id, name, email, role, created_at
FROM users WHERE role = 'TECHNICIAN' ORDER BY id;

-- 5. BCrypt format and hash length without exposing the full hash
SELECT role,
       SUM(password LIKE '$2a$%' OR password LIKE '$2b$%' OR password LIKE '$2y$%') AS bcrypt_hash_count,
       AVG(CHAR_LENGTH(password)) AS average_hash_length
FROM users GROUP BY role;

-- 6-12. Profiles, complaint details, GPS, priority and duplicates
SELECT * FROM user_profiles ORDER BY user_id;
SELECT id, title, category, description, status, address, landmark,
       latitude, longitude, reported_at, priority_level, priority_score
FROM water_issues ORDER BY reported_at DESC;
SELECT id, title, priority_level, priority_score,
       category_score, description_severity_score,
       location_sensitivity_score, time_elapsed_score,
       confirmed_duplicate_score, priority_calculated_at
FROM water_issues ORDER BY priority_score DESC;
SELECT * FROM duplicate_detection_results
ORDER BY combined_score DESC;

-- 13-15. Assignment deadlines and remaining repair time
SELECT wo.id, wo.issue_id, wo.technician_id, wo.status,
       wo.assigned_at, wo.priority_at_assignment,
       wo.sla_duration_hours, wo.original_deadline_at, wo.deadline_at,
       TIMESTAMPDIFF(MINUTE, NOW(), wo.deadline_at) AS remaining_minutes,
       wo.sla_status, wo.completed_within_deadline
FROM work_orders wo
ORDER BY wo.assigned_at DESC;

SELECT wo.id, wi.id AS issue_id, wi.title, wo.deadline_at,
       TIMESTAMPDIFF(MINUTE, NOW(), wo.deadline_at) AS remaining_minutes
FROM work_orders wo JOIN water_issues wi ON wi.id = wo.issue_id
WHERE wo.status IN ('ASSIGNED','IN_PROGRESS')
  AND wo.deadline_at IS NOT NULL
  AND NOW() < wo.deadline_at
  AND TIMESTAMPDIFF(HOUR, NOW(), wo.deadline_at) <= 2;

SELECT wo.id, wi.id AS issue_id, wi.title, wo.deadline_at,
       TIMESTAMPDIFF(MINUTE, wo.deadline_at, NOW()) AS overdue_minutes
FROM work_orders wo JOIN water_issues wi ON wi.id = wo.issue_id
WHERE wo.status IN ('ASSIGNED','IN_PROGRESS')
  AND wo.deadline_at IS NOT NULL
  AND NOW() >= wo.deadline_at;

-- 16-21. Notifications, reminders, escalations and reassignment
SELECT n.*, u.name AS recipient_name, u.role AS recipient_role
FROM notifications n JOIN users u ON u.id = n.recipient_id
ORDER BY n.created_at DESC;
SELECT COUNT(*) AS unread_notifications
FROM notifications WHERE read_at IS NULL;
SELECT * FROM deadline_reminder_history ORDER BY sent_at DESC;
SELECT * FROM work_order_deadline_escalations ORDER BY created_at DESC;
SELECT * FROM deadline_extensions ORDER BY created_at DESC;
SELECT wo.id, wi.id AS issue_id, wo.attempt_number,
       wo.technician_id, wo.status, wo.assigned_at
FROM work_orders wo JOIN water_issues wi ON wi.id = wo.issue_id
ORDER BY wo.issue_id, wo.attempt_number;

-- 22. Technician workload and performance
SELECT u.id, u.name,
       COUNT(wo.id) AS total_assignments,
       SUM(wo.status IN ('ASSIGNED','IN_PROGRESS','PENDING_VERIFICATION')) AS active_assignments,
       SUM(wo.status = 'VERIFIED') AS completed_repairs,
       SUM(wo.completed_within_deadline = TRUE) AS completed_within_deadline,
       SUM(wo.completed_within_deadline = FALSE) AS completed_after_deadline,
       SUM(wo.sla_status = 'OVERDUE') AS currently_overdue,
       SUM(wo.verification_decision = 'REJECTED') AS verification_rejections
FROM users u
LEFT JOIN work_orders wo ON wo.technician_id = u.id
WHERE u.role = 'TECHNICIAN'
GROUP BY u.id, u.name
ORDER BY u.id;

-- 23-28. Repair progress, evidence bytes, GPS and checklist
SELECT wo.id, wo.issue_id, wo.status, wo.assigned_at,
       wo.started_at, wo.completed_at, wo.repair_submitted_at,
       wo.repair_notes, wo.location_verified, wo.repair_distance,
       wo.repair_latitude, wo.repair_longitude, wo.gps_accuracy_meters,
       wo.leakage_stopped, wo.pipe_checked,
       wo.verification_decision, wo.verified_at, wo.verification_comments
FROM work_orders wo ORDER BY wo.id DESC;

SELECT media.id, media.issue_id, media.work_order_id,
       media.evidence_type, OCTET_LENGTH(content.content) AS mysql_blob_bytes,
       media.file_size, media.uploaded_at
FROM issue_media media
JOIN issue_media_content content ON content.issue_media_id = media.id
ORDER BY media.id DESC;

-- 29-32. Feedback, reopened complaints and complete event history
SELECT f.*, u.name AS citizen_name
FROM feedback f JOIN users u ON u.id = f.user_id
ORDER BY f.submitted_at DESC;
SELECT id, title, status, canonical_issue_id
FROM water_issues
WHERE status = 'OPEN'
  AND id IN (SELECT issue_id FROM complaint_escalations WHERE status IN ('OPEN','REASSIGNED'));
SELECT ie.id, ie.issue_id, ie.work_order_id, ie.event_type,
       ie.previous_status, ie.new_status, ie.description, ie.created_at
FROM issue_events ie ORDER BY ie.created_at DESC;

SELECT priority_level, COUNT(*) AS complaint_count
FROM water_issues GROUP BY priority_level;
SELECT status, COUNT(*) AS complaint_count
FROM water_issues GROUP BY status;
