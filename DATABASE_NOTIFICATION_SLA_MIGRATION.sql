-- AquaNova notification and repair-SLA migration
-- REVIEW ONLY: NOT EXECUTED. Take and verify a MySQL backup first.
-- Additive migration; it preserves existing application records.
-- Existing work orders receive no fabricated deadlines. SLA fields remain NULL
-- until a future assignment or explicit coordinator initialization.
-- MySQL DDL may implicitly commit.

USE aquanova;

-- Preflight: identify work orders that already lack assignment SLA metadata.
SELECT id, issue_id, technician_id, status, assigned_at
FROM work_orders
WHERE deadline_at IS NULL
  AND status IN ('ASSIGNED', 'IN_PROGRESS', 'PENDING_VERIFICATION');

ALTER TABLE notifications
    ADD COLUMN IF NOT EXISTS title VARCHAR(200) NOT NULL DEFAULT 'AquaNova notification',
    ADD COLUMN IF NOT EXISTS navigation_target VARCHAR(500) NULL,
    ADD COLUMN IF NOT EXISTS idempotency_key VARCHAR(160) NULL;

-- Run the following index only after confirming it does not already exist:
CREATE UNIQUE INDEX uq_notifications_idempotency
    ON notifications (idempotency_key);

ALTER TABLE work_orders
    ADD COLUMN IF NOT EXISTS priority_at_assignment VARCHAR(20) NULL,
    ADD COLUMN IF NOT EXISTS sla_duration_hours INT NULL,
    ADD COLUMN IF NOT EXISTS original_deadline_at DATETIME(6) NULL,
    ADD COLUMN IF NOT EXISTS deadline_at DATETIME(6) NULL,
    ADD COLUMN IF NOT EXISTS repair_submitted_at DATETIME(6) NULL,
    ADD COLUMN IF NOT EXISTS overdue_at DATETIME(6) NULL,
    ADD COLUMN IF NOT EXISTS sla_status VARCHAR(30) NULL,
    ADD COLUMN IF NOT EXISTS deadline_extension_count INT NULL,
    ADD COLUMN IF NOT EXISTS completed_within_deadline BOOLEAN NULL;

CREATE INDEX ix_work_orders_sla_monitor
    ON work_orders (status, deadline_at, completed_at);
CREATE INDEX ix_notifications_recipient_read_created
    ON notifications (recipient_id, read_at, created_at);

CREATE TABLE IF NOT EXISTS work_order_deadline_escalations (
    id BIGINT NOT NULL AUTO_INCREMENT,
    work_order_id BIGINT NOT NULL,
    issue_id BIGINT NOT NULL,
    escalation_type VARCHAR(40) NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'OPEN',
    current_deadline_at DATETIME(6) NOT NULL,
    overdue_at DATETIME(6) NULL,
    previous_deadline_at DATETIME(6) NULL,
    reason VARCHAR(1000) NULL,
    opened_by BIGINT NULL,
    coordinator_id BIGINT NULL,
    resolved_at DATETIME(6) NULL,
    created_at DATETIME(6) NOT NULL,
    updated_at DATETIME(6) NOT NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uq_deadline_escalation_work_order (
        work_order_id, escalation_type, status),
    KEY ix_deadline_escalation_issue_status (issue_id, status),
    CONSTRAINT fk_deadline_escalation_work_order
        FOREIGN KEY (work_order_id) REFERENCES work_orders (id)
        ON DELETE RESTRICT,
    CONSTRAINT fk_deadline_escalation_issue
        FOREIGN KEY (issue_id) REFERENCES water_issues (id)
        ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS deadline_extensions (
    id BIGINT NOT NULL AUTO_INCREMENT,
    work_order_id BIGINT NOT NULL,
    old_deadline_at DATETIME(6) NOT NULL,
    new_deadline_at DATETIME(6) NOT NULL,
    reason VARCHAR(1000) NOT NULL,
    extended_by BIGINT NOT NULL,
    created_at DATETIME(6) NOT NULL,
    PRIMARY KEY (id),
    KEY ix_deadline_extension_work_order (work_order_id, created_at),
    CONSTRAINT fk_deadline_extension_work_order
        FOREIGN KEY (work_order_id) REFERENCES work_orders (id)
        ON DELETE RESTRICT,
    CONSTRAINT fk_deadline_extension_coordinator
        FOREIGN KEY (extended_by) REFERENCES users (id)
        ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS deadline_reminder_history (
    id BIGINT NOT NULL AUTO_INCREMENT,
    work_order_id BIGINT NOT NULL,
    reminder_type VARCHAR(40) NOT NULL,
    deadline_revision DATETIME(6) NOT NULL,
    sent_at DATETIME(6) NOT NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uq_deadline_reminder_once (
        work_order_id, reminder_type, deadline_revision),
    KEY ix_deadline_reminder_deadline (deadline_revision),
    CONSTRAINT fk_deadline_reminder_work_order
        FOREIGN KEY (work_order_id) REFERENCES work_orders (id)
        ON DELETE RESTRICT
) ENGINE=InnoDB;

-- Post-migration verification
SHOW COLUMNS FROM work_orders;
SHOW COLUMNS FROM notifications;
SHOW TABLES LIKE '%deadline%';
