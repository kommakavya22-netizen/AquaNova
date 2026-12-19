-- AquaNova Phase 1 automation foundation.
-- REVIEW ONLY: this migration has NOT been executed.
-- Apply DATABASE_MIGRATION.sql first if its media/duplicate tables are not
-- already present. Take and verify database and uploads backups before use.
-- No existing application rows or uploaded files are deleted or rewritten.
-- Newly added profile fields remain NULL/unconfigured; GPS consent defaults
-- to false. MySQL DDL may implicitly commit.

USE aquanova;

-- Stop and investigate if any incident already has multiple active work orders.
SELECT issue_id, COUNT(*) AS active_work_orders
FROM work_orders
WHERE status IN (
    'ASSIGNED', 'IN_PROGRESS', 'PENDING_VERIFICATION'
)
GROUP BY issue_id
HAVING COUNT(*) > 1;

-- Review current unique indexes before the migration replaces the old
-- one-work-order-ever and one-feedback-ever constraints.
SELECT table_name,
       index_name,
       GROUP_CONCAT(column_name ORDER BY seq_in_index) AS indexed_columns
FROM information_schema.STATISTICS
WHERE table_schema = DATABASE()
  AND table_name IN ('work_orders', 'feedback')
  AND non_unique = 0
GROUP BY table_name, index_name
ORDER BY table_name, index_name;

SELECT issue_id, user_id, COUNT(*) AS feedback_rows
FROM feedback
GROUP BY issue_id, user_id
HAVING COUNT(*) > 1;

-- New nullable extension tables do not backfill or fabricate profile data.
CREATE TABLE IF NOT EXISTS user_profiles (
    id BIGINT NOT NULL AUTO_INCREMENT,
    user_id BIGINT NOT NULL,
    phone_number VARCHAR(40) NULL,
    alternate_phone_number VARCHAR(40) NULL,
    address VARCHAR(500) NULL,
    department VARCHAR(150) NULL,
    employee_id VARCHAR(80) NULL,
    designation VARCHAR(120) NULL,
    joining_date DATE NULL,
    experience_years DOUBLE NULL,
    skills TEXT NULL,
    service_area VARCHAR(250) NULL,
    service_area_latitude DOUBLE NULL,
    service_area_longitude DOUBLE NULL,
    availability_status VARCHAR(20) NULL,
    max_active_assignments INT NULL,
    location_consent BIT(1) NOT NULL DEFAULT b'0',
    current_latitude DOUBLE NULL,
    current_longitude DOUBLE NULL,
    gps_accuracy_meters DOUBLE NULL,
    location_updated_at DATETIME(6) NULL,
    created_at DATETIME(6) NOT NULL,
    updated_at DATETIME(6) NOT NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uq_user_profiles_user (user_id),
    UNIQUE KEY uq_user_profiles_employee (employee_id),
    CONSTRAINT fk_user_profiles_user
        FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS dispatch_decisions (
    id BIGINT NOT NULL AUTO_INCREMENT,
    issue_id BIGINT NOT NULL,
    work_order_id BIGINT NULL,
    technician_id BIGINT NULL,
    decided_by BIGINT NULL,
    assignment_method VARCHAR(20) NOT NULL,
    distance_meters DOUBLE NULL,
    decision_reason VARCHAR(1000) NOT NULL,
    decided_at DATETIME(6) NOT NULL,
    dispatch_status VARCHAR(30) NOT NULL,
    PRIMARY KEY (id),
    KEY ix_dispatch_issue_time (issue_id, decided_at),
    KEY ix_dispatch_technician_time (technician_id, decided_at),
    CONSTRAINT fk_dispatch_issue
        FOREIGN KEY (issue_id) REFERENCES water_issues (id) ON DELETE RESTRICT,
    CONSTRAINT fk_dispatch_work_order
        FOREIGN KEY (work_order_id) REFERENCES work_orders (id) ON DELETE RESTRICT,
    CONSTRAINT fk_dispatch_technician
        FOREIGN KEY (technician_id) REFERENCES users (id) ON DELETE RESTRICT,
    CONSTRAINT fk_dispatch_decided_by
        FOREIGN KEY (decided_by) REFERENCES users (id) ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS notifications (
    id BIGINT NOT NULL AUTO_INCREMENT,
    recipient_id BIGINT NOT NULL,
    notification_type VARCHAR(40) NOT NULL,
    message VARCHAR(1000) NOT NULL,
    related_issue_id BIGINT NULL,
    related_work_order_id BIGINT NULL,
    created_at DATETIME(6) NOT NULL,
    read_at DATETIME(6) NULL,
    PRIMARY KEY (id),
    KEY ix_notifications_recipient_created (recipient_id, created_at),
    CONSTRAINT fk_notifications_recipient
        FOREIGN KEY (recipient_id) REFERENCES users (id) ON DELETE RESTRICT,
    CONSTRAINT fk_notifications_issue
        FOREIGN KEY (related_issue_id) REFERENCES water_issues (id) ON DELETE RESTRICT,
    CONSTRAINT fk_notifications_work_order
        FOREIGN KEY (related_work_order_id) REFERENCES work_orders (id) ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS complaint_escalations (
    id BIGINT NOT NULL AUTO_INCREMENT,
    feedback_id BIGINT NOT NULL,
    issue_id BIGINT NOT NULL,
    previous_work_order_id BIGINT NULL,
    reassignment_work_order_id BIGINT NULL,
    opened_by BIGINT NOT NULL,
    reason VARCHAR(1000) NULL,
    status VARCHAR(20) NOT NULL,
    opened_at DATETIME(6) NOT NULL,
    reassigned_at DATETIME(6) NULL,
    resolved_at DATETIME(6) NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uq_escalation_feedback (feedback_id),
    KEY ix_escalation_issue_status (issue_id, status),
    CONSTRAINT fk_escalation_feedback
        FOREIGN KEY (feedback_id) REFERENCES feedback (id) ON DELETE RESTRICT,
    CONSTRAINT fk_escalation_issue
        FOREIGN KEY (issue_id) REFERENCES water_issues (id) ON DELETE RESTRICT,
    CONSTRAINT fk_escalation_previous_order
        FOREIGN KEY (previous_work_order_id) REFERENCES work_orders (id) ON DELETE RESTRICT,
    CONSTRAINT fk_escalation_reassignment_order
        FOREIGN KEY (reassignment_work_order_id) REFERENCES work_orders (id) ON DELETE RESTRICT,
    CONSTRAINT fk_escalation_opened_by
        FOREIGN KEY (opened_by) REFERENCES users (id) ON DELETE RESTRICT
) ENGINE=InnoDB;

-- Include the existing comparison table definition for databases where the
-- earlier additive migration has not yet been applied.
CREATE TABLE IF NOT EXISTS duplicate_detection_results (
    id BIGINT NOT NULL AUTO_INCREMENT,
    source_issue_id BIGINT NOT NULL,
    candidate_issue_id BIGINT NOT NULL,
    distance_m DOUBLE NULL,
    gps_score DOUBLE NOT NULL,
    address_score DOUBLE NOT NULL,
    image_score DOUBLE NULL,
    combined_score DOUBLE NOT NULL,
    same_category BIT(1) NOT NULL,
    qualifies_as_candidate BIT(1) NOT NULL,
    compared_at DATETIME(6) NOT NULL,
    decision_status VARCHAR(30) NOT NULL DEFAULT 'PENDING_REVIEW',
    canonical_issue_id BIGINT NULL,
    decision_reason VARCHAR(1000) NULL,
    acknowledged_by BIGINT NULL,
    acknowledged_at DATETIME(6) NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uq_duplicate_source_candidate
        (source_issue_id, candidate_issue_id),
    KEY ix_duplicate_candidate (candidate_issue_id),
    CONSTRAINT fk_duplicate_source_issue
        FOREIGN KEY (source_issue_id) REFERENCES water_issues (id) ON DELETE RESTRICT,
    CONSTRAINT fk_duplicate_candidate_issue
        FOREIGN KEY (candidate_issue_id) REFERENCES water_issues (id) ON DELETE RESTRICT,
    CONSTRAINT fk_duplicate_canonical_issue
        FOREIGN KEY (canonical_issue_id) REFERENCES water_issues (id) ON DELETE RESTRICT,
    CONSTRAINT fk_duplicate_acknowledged_by
        FOREIGN KEY (acknowledged_by) REFERENCES users (id) ON DELETE RESTRICT
) ENGINE=InnoDB;

-- Idempotently add duplicate-decision columns to the earlier table definition.
SET @aqnova_ddl = IF(
    EXISTS (SELECT 1 FROM information_schema.COLUMNS
            WHERE TABLE_SCHEMA = DATABASE()
              AND TABLE_NAME = 'duplicate_detection_results'
              AND COLUMN_NAME = 'decision_status'),
    'SELECT 1',
    'ALTER TABLE duplicate_detection_results ADD COLUMN decision_status VARCHAR(30) NOT NULL DEFAULT ''PENDING_REVIEW'''
);
PREPARE aqnova_stmt FROM @aqnova_ddl;
EXECUTE aqnova_stmt;
DEALLOCATE PREPARE aqnova_stmt;

SET @aqnova_ddl = IF(
    EXISTS (SELECT 1 FROM information_schema.COLUMNS
            WHERE TABLE_SCHEMA = DATABASE()
              AND TABLE_NAME = 'duplicate_detection_results'
              AND COLUMN_NAME = 'canonical_issue_id'),
    'SELECT 1',
    'ALTER TABLE duplicate_detection_results ADD COLUMN canonical_issue_id BIGINT NULL'
);
PREPARE aqnova_stmt FROM @aqnova_ddl;
EXECUTE aqnova_stmt;
DEALLOCATE PREPARE aqnova_stmt;

SET @aqnova_ddl = IF(
    EXISTS (SELECT 1 FROM information_schema.COLUMNS
            WHERE TABLE_SCHEMA = DATABASE()
              AND TABLE_NAME = 'duplicate_detection_results'
              AND COLUMN_NAME = 'decision_reason'),
    'SELECT 1',
    'ALTER TABLE duplicate_detection_results ADD COLUMN decision_reason VARCHAR(1000) NULL'
);
PREPARE aqnova_stmt FROM @aqnova_ddl;
EXECUTE aqnova_stmt;
DEALLOCATE PREPARE aqnova_stmt;

SET @aqnova_ddl = IF(
    EXISTS (SELECT 1 FROM information_schema.COLUMNS
            WHERE TABLE_SCHEMA = DATABASE()
              AND TABLE_NAME = 'duplicate_detection_results'
              AND COLUMN_NAME = 'acknowledged_by'),
    'SELECT 1',
    'ALTER TABLE duplicate_detection_results ADD COLUMN acknowledged_by BIGINT NULL'
);
PREPARE aqnova_stmt FROM @aqnova_ddl;
EXECUTE aqnova_stmt;
DEALLOCATE PREPARE aqnova_stmt;

SET @aqnova_ddl = IF(
    EXISTS (SELECT 1 FROM information_schema.COLUMNS
            WHERE TABLE_SCHEMA = DATABASE()
              AND TABLE_NAME = 'duplicate_detection_results'
              AND COLUMN_NAME = 'acknowledged_at'),
    'SELECT 1',
    'ALTER TABLE duplicate_detection_results ADD COLUMN acknowledged_at DATETIME(6) NULL'
);
PREPARE aqnova_stmt FROM @aqnova_ddl;
EXECUTE aqnova_stmt;
DEALLOCATE PREPARE aqnova_stmt;

-- Existing scores stay intact. Initialize only the new decision classification.
UPDATE duplicate_detection_results
SET decision_status = CASE
    WHEN qualifies_as_candidate = b'1' THEN 'PENDING_REVIEW'
    ELSE 'NOT_DUPLICATE'
END
WHERE decision_status = 'PENDING_REVIEW'
  AND qualifies_as_candidate = b'0';

-- Preserve the canonical link for reports already grouped before this
-- migration. This populates only newly added decision metadata.
UPDATE duplicate_detection_results result
JOIN water_issues source_issue
  ON source_issue.id = result.source_issue_id
JOIN water_issues candidate_issue
  ON candidate_issue.id = result.candidate_issue_id
SET result.canonical_issue_id =
        COALESCE(candidate_issue.canonical_issue_id,
                 source_issue.canonical_issue_id),
    result.decision_status = 'CONFIRMED_DUPLICATE',
    result.decision_reason = COALESCE(
        result.decision_reason,
        'Existing canonical grouping recorded before this migration.')
WHERE result.canonical_issue_id IS NULL
  AND (source_issue.canonical_issue_id = candidate_issue.id
       OR candidate_issue.canonical_issue_id = source_issue.id
       OR (source_issue.canonical_issue_id IS NOT NULL
           AND source_issue.canonical_issue_id = candidate_issue.canonical_issue_id))
  AND result.decision_status IN ('PENDING_REVIEW', 'NOT_DUPLICATE');

-- Support successive historical attempts; the generated key is populated
-- only for active statuses, enforcing one active work order per incident.
SET @aqnova_ddl = IF(
    EXISTS (SELECT 1 FROM information_schema.COLUMNS
            WHERE TABLE_SCHEMA = DATABASE()
              AND TABLE_NAME = 'work_orders'
              AND COLUMN_NAME = 'attempt_number'),
    'SELECT 1',
    'ALTER TABLE work_orders ADD COLUMN attempt_number INT NOT NULL DEFAULT 1'
);
PREPARE aqnova_stmt FROM @aqnova_ddl;
EXECUTE aqnova_stmt;
DEALLOCATE PREPARE aqnova_stmt;

SET @aqnova_ddl = IF(
    EXISTS (SELECT 1 FROM information_schema.COLUMNS
            WHERE TABLE_SCHEMA = DATABASE()
              AND TABLE_NAME = 'work_orders'
              AND COLUMN_NAME = 'active_issue_id'),
    'SELECT 1',
    'ALTER TABLE work_orders ADD COLUMN active_issue_id BIGINT GENERATED ALWAYS AS (CASE WHEN status IN (''ASSIGNED'', ''IN_PROGRESS'', ''PENDING_VERIFICATION'') THEN issue_id ELSE NULL END) STORED'
);
PREPARE aqnova_stmt FROM @aqnova_ddl;
EXECUTE aqnova_stmt;
DEALLOCATE PREPARE aqnova_stmt;

-- Remove only single-column unique indexes on issue_id; preserve all other
-- constraints and rows. This releases the prior one-work-order-ever rule.
SELECT GROUP_CONCAT(
           CONCAT('DROP INDEX `', REPLACE(index_name, '`', '``'), '`')
           SEPARATOR ', ')
INTO @aqnova_drop_work_order_unique
FROM (
    SELECT index_name
    FROM information_schema.STATISTICS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'work_orders'
      AND NON_UNIQUE = 0
    GROUP BY index_name
    HAVING GROUP_CONCAT(column_name ORDER BY seq_in_index SEPARATOR ',') = 'issue_id'
) AS work_order_unique_indexes;
SET @aqnova_ddl = IF(
    @aqnova_drop_work_order_unique IS NULL,
    'SELECT 1',
    CONCAT('ALTER TABLE work_orders ', @aqnova_drop_work_order_unique)
);
PREPARE aqnova_stmt FROM @aqnova_ddl;
EXECUTE aqnova_stmt;
DEALLOCATE PREPARE aqnova_stmt;

SET @aqnova_ddl = IF(
    EXISTS (SELECT 1 FROM information_schema.STATISTICS
            WHERE TABLE_SCHEMA = DATABASE()
              AND TABLE_NAME = 'work_orders'
              AND INDEX_NAME = 'uq_work_orders_active_issue'),
    'SELECT 1',
    'ALTER TABLE work_orders ADD UNIQUE KEY uq_work_orders_active_issue (active_issue_id)'
);
PREPARE aqnova_stmt FROM @aqnova_ddl;
EXECUTE aqnova_stmt;
DEALLOCATE PREPARE aqnova_stmt;

-- Permit feedback for later repair attempts while enforcing one response per
-- user/work-order pair. Existing feedback rows remain unchanged with NULL
-- work_order_id and continue to be readable.
SET @aqnova_ddl = IF(
    EXISTS (SELECT 1 FROM information_schema.COLUMNS
            WHERE TABLE_SCHEMA = DATABASE()
              AND TABLE_NAME = 'feedback'
              AND COLUMN_NAME = 'work_order_id'),
    'SELECT 1',
    'ALTER TABLE feedback ADD COLUMN work_order_id BIGINT NULL'
);
PREPARE aqnova_stmt FROM @aqnova_ddl;
EXECUTE aqnova_stmt;
DEALLOCATE PREPARE aqnova_stmt;

SELECT GROUP_CONCAT(
           CONCAT('DROP INDEX `', REPLACE(index_name, '`', '``'), '`')
           SEPARATOR ', ')
INTO @aqnova_drop_feedback_unique
FROM (
    SELECT index_name
    FROM information_schema.STATISTICS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'feedback'
      AND NON_UNIQUE = 0
    GROUP BY index_name
    HAVING GROUP_CONCAT(column_name ORDER BY seq_in_index SEPARATOR ',')
           = 'issue_id,user_id'
) AS feedback_unique_indexes;
SET @aqnova_ddl = IF(
    @aqnova_drop_feedback_unique IS NULL,
    'SELECT 1',
    CONCAT('ALTER TABLE feedback ', @aqnova_drop_feedback_unique)
);
PREPARE aqnova_stmt FROM @aqnova_ddl;
EXECUTE aqnova_stmt;
DEALLOCATE PREPARE aqnova_stmt;

SET @aqnova_ddl = IF(
    EXISTS (SELECT 1 FROM information_schema.STATISTICS
            WHERE TABLE_SCHEMA = DATABASE()
              AND TABLE_NAME = 'feedback'
              AND INDEX_NAME = 'uq_feedback_work_order_user'),
    'SELECT 1',
    'ALTER TABLE feedback ADD UNIQUE KEY uq_feedback_work_order_user (work_order_id, user_id)'
);
PREPARE aqnova_stmt FROM @aqnova_ddl;
EXECUTE aqnova_stmt;
DEALLOCATE PREPARE aqnova_stmt;

-- Add nullable foreign keys only if their named constraints are absent.
SET @aqnova_ddl = IF(
    EXISTS (SELECT 1 FROM information_schema.REFERENTIAL_CONSTRAINTS
            WHERE CONSTRAINT_SCHEMA = DATABASE()
              AND TABLE_NAME = 'feedback'
              AND CONSTRAINT_NAME = 'fk_feedback_work_order'),
    'SELECT 1',
    'ALTER TABLE feedback ADD CONSTRAINT fk_feedback_work_order FOREIGN KEY (work_order_id) REFERENCES work_orders (id) ON DELETE RESTRICT'
);
PREPARE aqnova_stmt FROM @aqnova_ddl;
EXECUTE aqnova_stmt;
DEALLOCATE PREPARE aqnova_stmt;

SET @aqnova_ddl = IF(
    EXISTS (SELECT 1 FROM information_schema.REFERENTIAL_CONSTRAINTS
            WHERE CONSTRAINT_SCHEMA = DATABASE()
              AND TABLE_NAME = 'duplicate_detection_results'
              AND CONSTRAINT_NAME = 'fk_duplicate_canonical_issue'),
    'SELECT 1',
    'ALTER TABLE duplicate_detection_results ADD CONSTRAINT fk_duplicate_canonical_issue FOREIGN KEY (canonical_issue_id) REFERENCES water_issues (id) ON DELETE RESTRICT'
);
PREPARE aqnova_stmt FROM @aqnova_ddl;
EXECUTE aqnova_stmt;
DEALLOCATE PREPARE aqnova_stmt;

SET @aqnova_ddl = IF(
    EXISTS (SELECT 1 FROM information_schema.REFERENTIAL_CONSTRAINTS
            WHERE CONSTRAINT_SCHEMA = DATABASE()
              AND TABLE_NAME = 'duplicate_detection_results'
              AND CONSTRAINT_NAME = 'fk_duplicate_acknowledged_by'),
    'SELECT 1',
    'ALTER TABLE duplicate_detection_results ADD CONSTRAINT fk_duplicate_acknowledged_by FOREIGN KEY (acknowledged_by) REFERENCES users (id) ON DELETE RESTRICT'
);
PREPARE aqnova_stmt FROM @aqnova_ddl;
EXECUTE aqnova_stmt;
DEALLOCATE PREPARE aqnova_stmt;

-- IMPORTANT: inspect preflight result sets before execution; retain backups.
