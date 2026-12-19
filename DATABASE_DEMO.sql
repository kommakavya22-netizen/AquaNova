-- Read-only faculty demonstration queries for the live AquaNova database.
-- Run only after both approved schema migrations have been applied.
-- These statements SELECT metadata and records only; none contain passwords
-- or return photo bytes.
-- Select the existing aquanova schema in Workbench before executing.

-- 1. Confirm real application rows exist.
SELECT 'users' AS table_name, COUNT(*) AS persisted_rows FROM users
UNION ALL
SELECT 'water_issues', COUNT(*) FROM water_issues
UNION ALL
SELECT 'issue_media', COUNT(*) FROM issue_media
UNION ALL
SELECT 'issue_media_content', COUNT(*) FROM issue_media_content
UNION ALL
SELECT 'work_orders', COUNT(*) FROM work_orders
UNION ALL
SELECT 'issue_events', COUNT(*) FROM issue_events
UNION ALL
SELECT 'duplicate_detection_results', COUNT(*)
FROM duplicate_detection_results
UNION ALL
SELECT 'feedback', COUNT(*) FROM feedback;
-- Phase 1 automation tables. These queries are read-only.
SELECT 'user_profiles' AS table_name, COUNT(*) AS persisted_rows
FROM user_profiles
UNION ALL
SELECT 'dispatch_decisions', COUNT(*) FROM dispatch_decisions
UNION ALL
SELECT 'notifications', COUNT(*) FROM notifications
UNION ALL
SELECT 'complaint_escalations', COUNT(*) FROM complaint_escalations;

-- 2. Show persisted incident priority components and last material update.
SELECT id, title, category, status, priority_level, priority_score,
       category_score, description_severity_score,
       location_sensitivity_score, time_elapsed_score,
       confirmed_duplicate_score, priority_calculated_at
FROM water_issues
ORDER BY reported_at DESC
LIMIT 25;

-- 3. Show duplicate grouping without removing any citizen report.
SELECT child.id AS report_id,
       child.title AS report_title,
       child.status AS report_status,
       parent.id AS canonical_incident_id,
       parent.title AS canonical_title
FROM water_issues child
LEFT JOIN water_issues parent
       ON parent.id = child.canonical_issue_id
WHERE child.canonical_issue_id IS NOT NULL
ORDER BY child.id
LIMIT 25;

-- 4. Show technician assignment, repair GPS validation, checklist and
-- coordinator decision data. Names are included; emails and credentials are
-- intentionally excluded.
SELECT wo.id AS work_order_id,
       wo.issue_id,
       technician.name AS technician_name,
       wo.status,
       wo.assigned_at,
       wo.started_at,
       wo.completed_at,
       wo.repair_distance,
       wo.gps_accuracy_meters,
       wo.gps_verified_at,
       wo.location_verified,
       wo.leakage_stopped,
       wo.pipe_checked,
       wo.verification_decision,
       wo.verified_at,
       coordinator.name AS verified_by_name,
       wo.verification_comments
FROM work_orders wo
LEFT JOIN users technician ON technician.id = wo.technician_id
LEFT JOIN users coordinator ON coordinator.id = wo.verified_by
ORDER BY wo.id DESC
LIMIT 25;

-- 5. Show image metadata, evidence type and byte counts without returning
-- binary photo content.
SELECT media.id AS media_id,
       media.issue_id,
       media.work_order_id,
       media.evidence_type,
       media.media_type,
       media.file_size AS recorded_bytes,
       OCTET_LENGTH(content.content) AS mysql_blob_bytes,
       media.image_hash,
       media.uploaded_at
FROM issue_media media
JOIN issue_media_content content
  ON content.issue_media_id = media.id
ORDER BY media.id DESC
LIMIT 50;

-- 6. Show persisted report, media, assignment, repair and verification events.
SELECT event.id,
       event.issue_id,
       event.work_order_id,
       event.event_type,
       event.previous_status,
       event.new_status,
       event.description,
       event.created_at,
       actor.role AS performed_by_role
FROM issue_events event
LEFT JOIN users actor ON actor.id = event.performed_by
ORDER BY event.created_at DESC
LIMIT 50;

-- 7. Show backend duplicate comparison scores and qualification decisions.
SELECT source_issue_id,
       candidate_issue_id,
       distance_m,
       gps_score,
       address_score,
       image_score,
       combined_score,
       same_category,
       qualifies_as_candidate,
       compared_at
FROM duplicate_detection_results
ORDER BY compared_at DESC, combined_score DESC
LIMIT 50;

-- 8. Show feedback persistence as aggregate statistics, not free-text comments.
SELECT COUNT(*) AS feedback_rows,
       ROUND(AVG(rating), 2) AS average_rating,
       SUM(issue_resolved = b'1') AS marked_resolved,
       SUM(issue_resolved = b'0') AS marked_unresolved
FROM feedback;

-- 9. Show actual repair attempts and active/verified work-order history.
SELECT issue_id,
       COUNT(*) AS repair_attempts,
       SUM(status IN ('ASSIGNED', 'IN_PROGRESS', 'PENDING_VERIFICATION'))
           AS active_work_orders,
       SUM(status = 'VERIFIED') AS verified_attempts,
       MAX(attempt_number) AS latest_attempt_number
FROM work_orders
GROUP BY issue_id
ORDER BY latest_attempt_number DESC, issue_id
LIMIT 25;

-- 10. Show assignment decisions without exposing contact data.
SELECT decision.id,
       decision.issue_id,
       decision.work_order_id,
       decision.assignment_method,
       decision.distance_meters,
       decision.decision_reason,
       decision.decided_at,
       decision.dispatch_status
FROM dispatch_decisions decision
ORDER BY decision.decided_at DESC
LIMIT 25;

-- 11. Show configured technician profile coverage and workload without
-- returning phone numbers or consented GPS coordinates.
SELECT profile.user_id,
       profile.department,
       profile.designation,
       profile.experience_years,
       profile.availability_status,
       profile.max_active_assignments,
       profile.location_consent,
       COUNT(work_order.id) AS historical_work_orders,
       SUM(work_order.status IN (
           'ASSIGNED', 'IN_PROGRESS', 'PENDING_VERIFICATION'))
           AS active_work_orders
FROM user_profiles profile
JOIN users technician ON technician.id = profile.user_id
LEFT JOIN work_orders work_order
       ON work_order.technician_id = technician.id
WHERE technician.role = 'TECHNICIAN'
GROUP BY profile.user_id, profile.department, profile.designation,
         profile.experience_years, profile.availability_status,
         profile.max_active_assignments, profile.location_consent
ORDER BY profile.user_id
LIMIT 25;

-- 12. Show unresolved citizen escalations and their repair-attempt linkage.
SELECT escalation.id,
       escalation.issue_id,
       escalation.feedback_id,
       escalation.previous_work_order_id,
       escalation.reassignment_work_order_id,
       escalation.status,
       escalation.opened_at,
       escalation.reassigned_at,
       escalation.resolved_at
FROM complaint_escalations escalation
ORDER BY escalation.opened_at DESC
LIMIT 25;

-- 13. Show persistent duplicate decisions and coordinator acknowledgements.
SELECT result.source_issue_id,
       result.candidate_issue_id,
       result.combined_score,
       result.qualifies_as_candidate,
       result.decision_status,
       result.canonical_issue_id,
       result.acknowledged_by,
       result.acknowledged_at
FROM duplicate_detection_results result
ORDER BY result.compared_at DESC
LIMIT 25;

-- 14. Show notification counts by role/read status, not message content.
SELECT recipient.role,
       notification.read_at IS NOT NULL AS is_read,
       COUNT(*) AS notification_count
FROM notifications notification
JOIN users recipient ON recipient.id = notification.recipient_id
GROUP BY recipient.role, notification.read_at IS NOT NULL
ORDER BY recipient.role, is_read;
