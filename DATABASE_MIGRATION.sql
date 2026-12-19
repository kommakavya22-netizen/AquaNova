-- AquaNova additive migration plan for MySQL 8.0.46.
-- NOT EXECUTED. Do not execute until a verified backup exists and the owner
-- has explicitly approved this migration.
-- This script does not drop, truncate, recreate, or delete application data.
-- Run against the existing aquanova database during a maintenance window.

USE aquanova;

-- Review these conflict checks before applying the unique indexes below.
-- The inspected database had no duplicate feedback pairs or work orders.
SELECT issue_id, user_id, COUNT(*) AS duplicate_count
FROM feedback
GROUP BY issue_id, user_id
HAVING COUNT(*) > 1;

SELECT issue_id, COUNT(*) AS duplicate_count
FROM work_orders
WHERE issue_id IS NOT NULL
GROUP BY issue_id
HAVING COUNT(*) > 1;

-- Store each newly uploaded image in a dedicated row so routine media
-- listings never load the binary payload.
CREATE TABLE IF NOT EXISTS issue_media_content (
    issue_media_id BIGINT NOT NULL,
    content LONGBLOB NOT NULL,
    PRIMARY KEY (issue_media_id),
    CONSTRAINT fk_issue_media_content_media
        FOREIGN KEY (issue_media_id)
        REFERENCES issue_media (id)
        ON DELETE RESTRICT
) ENGINE=InnoDB;

-- Persist each backend duplicate comparison, including non-matches within
-- the supported 100-metre search radius.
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
    PRIMARY KEY (id),
    UNIQUE KEY uq_duplicate_source_candidate
        (source_issue_id, candidate_issue_id),
    KEY ix_duplicate_candidate (candidate_issue_id),
    CONSTRAINT fk_duplicate_source_issue
        FOREIGN KEY (source_issue_id)
        REFERENCES water_issues (id)
        ON DELETE RESTRICT,
    CONSTRAINT fk_duplicate_candidate_issue
        FOREIGN KEY (candidate_issue_id)
        REFERENCES water_issues (id)
        ON DELETE RESTRICT
) ENGINE=InnoDB;

-- Conditional ADD COLUMN statements make rerunning this additive migration
-- safe on MySQL versions that do not support ADD COLUMN IF NOT EXISTS.
SET @aqnova_ddl = IF(
    EXISTS (SELECT 1 FROM information_schema.COLUMNS
            WHERE TABLE_SCHEMA = DATABASE()
              AND TABLE_NAME = 'water_issues'
              AND COLUMN_NAME = 'priority_calculated_at'),
    'SELECT 1',
    'ALTER TABLE water_issues ADD COLUMN priority_calculated_at DATETIME(6) NULL'
);
PREPARE aqnova_stmt FROM @aqnova_ddl;
EXECUTE aqnova_stmt;
DEALLOCATE PREPARE aqnova_stmt;

SET @aqnova_ddl = IF(
    EXISTS (SELECT 1 FROM information_schema.COLUMNS
            WHERE TABLE_SCHEMA = DATABASE()
              AND TABLE_NAME = 'issue_events'
              AND COLUMN_NAME = 'previous_status'),
    'SELECT 1',
    'ALTER TABLE issue_events ADD COLUMN previous_status VARCHAR(40) NULL'
);
PREPARE aqnova_stmt FROM @aqnova_ddl;
EXECUTE aqnova_stmt;
DEALLOCATE PREPARE aqnova_stmt;

SET @aqnova_ddl = IF(
    EXISTS (SELECT 1 FROM information_schema.COLUMNS
            WHERE TABLE_SCHEMA = DATABASE()
              AND TABLE_NAME = 'issue_events'
              AND COLUMN_NAME = 'new_status'),
    'SELECT 1',
    'ALTER TABLE issue_events ADD COLUMN new_status VARCHAR(40) NULL'
);
PREPARE aqnova_stmt FROM @aqnova_ddl;
EXECUTE aqnova_stmt;
DEALLOCATE PREPARE aqnova_stmt;

SET @aqnova_ddl = IF(
    EXISTS (SELECT 1 FROM information_schema.COLUMNS
            WHERE TABLE_SCHEMA = DATABASE()
              AND TABLE_NAME = 'issue_events'
              AND COLUMN_NAME = 'work_order_id'),
    'SELECT 1',
    'ALTER TABLE issue_events ADD COLUMN work_order_id BIGINT NULL'
);
PREPARE aqnova_stmt FROM @aqnova_ddl;
EXECUTE aqnova_stmt;
DEALLOCATE PREPARE aqnova_stmt;

SET @aqnova_ddl = IF(
    EXISTS (SELECT 1 FROM information_schema.COLUMNS
            WHERE TABLE_SCHEMA = DATABASE()
              AND TABLE_NAME = 'work_orders'
              AND COLUMN_NAME = 'gps_accuracy_meters'),
    'SELECT 1',
    'ALTER TABLE work_orders ADD COLUMN gps_accuracy_meters DOUBLE NULL'
);
PREPARE aqnova_stmt FROM @aqnova_ddl;
EXECUTE aqnova_stmt;
DEALLOCATE PREPARE aqnova_stmt;

SET @aqnova_ddl = IF(
    EXISTS (SELECT 1 FROM information_schema.COLUMNS
            WHERE TABLE_SCHEMA = DATABASE()
              AND TABLE_NAME = 'work_orders'
              AND COLUMN_NAME = 'gps_verified_at'),
    'SELECT 1',
    'ALTER TABLE work_orders ADD COLUMN gps_verified_at DATETIME(6) NULL'
);
PREPARE aqnova_stmt FROM @aqnova_ddl;
EXECUTE aqnova_stmt;
DEALLOCATE PREPARE aqnova_stmt;

SET @aqnova_ddl = IF(
    EXISTS (SELECT 1 FROM information_schema.COLUMNS
            WHERE TABLE_SCHEMA = DATABASE()
              AND TABLE_NAME = 'work_orders'
              AND COLUMN_NAME = 'verification_decision'),
    'SELECT 1',
    'ALTER TABLE work_orders ADD COLUMN verification_decision VARCHAR(20) NULL'
);
PREPARE aqnova_stmt FROM @aqnova_ddl;
EXECUTE aqnova_stmt;
DEALLOCATE PREPARE aqnova_stmt;

SET @aqnova_ddl = IF(
    EXISTS (SELECT 1 FROM information_schema.COLUMNS
            WHERE TABLE_SCHEMA = DATABASE()
              AND TABLE_NAME = 'work_orders'
              AND COLUMN_NAME = 'verification_comments'),
    'SELECT 1',
    'ALTER TABLE work_orders ADD COLUMN verification_comments VARCHAR(1000) NULL'
);
PREPARE aqnova_stmt FROM @aqnova_ddl;
EXECUTE aqnova_stmt;
DEALLOCATE PREPARE aqnova_stmt;

SET @aqnova_ddl = IF(
    EXISTS (SELECT 1 FROM information_schema.COLUMNS
            WHERE TABLE_SCHEMA = DATABASE()
              AND TABLE_NAME = 'work_orders'
              AND COLUMN_NAME = 'verified_at'),
    'SELECT 1',
    'ALTER TABLE work_orders ADD COLUMN verified_at DATETIME(6) NULL'
);
PREPARE aqnova_stmt FROM @aqnova_ddl;
EXECUTE aqnova_stmt;
DEALLOCATE PREPARE aqnova_stmt;

SET @aqnova_ddl = IF(
    EXISTS (SELECT 1 FROM information_schema.COLUMNS
            WHERE TABLE_SCHEMA = DATABASE()
              AND TABLE_NAME = 'work_orders'
              AND COLUMN_NAME = 'verified_by'),
    'SELECT 1',
    'ALTER TABLE work_orders ADD COLUMN verified_by BIGINT NULL'
);
PREPARE aqnova_stmt FROM @aqnova_ddl;
EXECUTE aqnova_stmt;
DEALLOCATE PREPARE aqnova_stmt;

-- Existing repair notes are varchar(255); widen without changing stored data.
SET @aqnova_ddl = IF(
    (SELECT CHARACTER_MAXIMUM_LENGTH
     FROM information_schema.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE()
       AND TABLE_NAME = 'work_orders'
       AND COLUMN_NAME = 'repair_notes') < 1000,
    'ALTER TABLE work_orders MODIFY COLUMN repair_notes VARCHAR(1000) NULL',
    'SELECT 1'
);
PREPARE aqnova_stmt FROM @aqnova_ddl;
EXECUTE aqnova_stmt;
DEALLOCATE PREPARE aqnova_stmt;

-- Add foreign keys only when missing. Existing rows remain unchanged.
SET @aqnova_ddl = IF(
    EXISTS (SELECT 1 FROM information_schema.REFERENTIAL_CONSTRAINTS
            WHERE CONSTRAINT_SCHEMA = DATABASE()
              AND TABLE_NAME = 'issue_events'
              AND CONSTRAINT_NAME = 'fk_issue_events_work_order'),
    'SELECT 1',
    'ALTER TABLE issue_events ADD CONSTRAINT fk_issue_events_work_order FOREIGN KEY (work_order_id) REFERENCES work_orders (id) ON DELETE RESTRICT'
);
PREPARE aqnova_stmt FROM @aqnova_ddl;
EXECUTE aqnova_stmt;
DEALLOCATE PREPARE aqnova_stmt;

SET @aqnova_ddl = IF(
    EXISTS (SELECT 1 FROM information_schema.REFERENTIAL_CONSTRAINTS
            WHERE CONSTRAINT_SCHEMA = DATABASE()
              AND TABLE_NAME = 'work_orders'
              AND CONSTRAINT_NAME = 'fk_work_orders_verified_by'),
    'SELECT 1',
    'ALTER TABLE work_orders ADD CONSTRAINT fk_work_orders_verified_by FOREIGN KEY (verified_by) REFERENCES users (id) ON DELETE RESTRICT'
);
PREPARE aqnova_stmt FROM @aqnova_ddl;
EXECUTE aqnova_stmt;
DEALLOCATE PREPARE aqnova_stmt;

-- Both checks returned zero conflicts in the read-only schema audit. If new
-- conflicts are inserted before approval, these indexes fail safely without
-- deleting or rewriting any record.
SET @aqnova_ddl = IF(
    EXISTS (SELECT 1 FROM information_schema.STATISTICS
            WHERE TABLE_SCHEMA = DATABASE()
              AND TABLE_NAME = 'feedback'
              AND INDEX_NAME = 'uq_feedback_issue_user'),
    'SELECT 1',
    'ALTER TABLE feedback ADD UNIQUE KEY uq_feedback_issue_user (issue_id, user_id)'
);
PREPARE aqnova_stmt FROM @aqnova_ddl;
EXECUTE aqnova_stmt;
DEALLOCATE PREPARE aqnova_stmt;

SET @aqnova_ddl = IF(
    EXISTS (SELECT 1 FROM information_schema.STATISTICS
            WHERE TABLE_SCHEMA = DATABASE()
              AND TABLE_NAME = 'work_orders'
              AND INDEX_NAME = 'uq_work_orders_issue'),
    'SELECT 1',
    'ALTER TABLE work_orders ADD UNIQUE KEY uq_work_orders_issue (issue_id)'
);
PREPARE aqnova_stmt FROM @aqnova_ddl;
EXECUTE aqnova_stmt;
DEALLOCATE PREPARE aqnova_stmt;

-- IMPORTANT: SQL DDL may implicitly commit in MySQL. Keep the verified backup
-- until post-migration validation succeeds. This script has not been run.
