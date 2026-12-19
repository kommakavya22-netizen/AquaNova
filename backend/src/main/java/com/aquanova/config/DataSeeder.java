package com.aquanova.config;

import com.aquanova.entity.*;
import com.aquanova.enums.*;
import com.aquanova.repository.*;
import com.aquanova.util.PriorityEngine;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.time.temporal.ChronoUnit;
import java.util.List;

@Slf4j
@Component
@ConditionalOnProperty(name = "aquanova.seed.enabled", havingValue = "true", matchIfMissing = true)
@RequiredArgsConstructor
public class DataSeeder implements CommandLineRunner {

    private static final String IMG_PIPE_LEAK = "/src/assets/images/report_pipe_leak_1797567520656.jpg";
    private static final String IMG_TAP_LEAK = "/src/assets/images/report_tap_leak_1797567519566.jpg";
    private static final String IMG_REPAIRED = "/src/assets/images/report_repaired_pipe_1797567520218.jpg";

    private final UserAccountRepository userAccountRepository;
    private final TechnicianProfileRepository technicianProfileRepository;
    private final WaterIssueRepository waterIssueRepository;
    private final WorkOrderRepository workOrderRepository;
    private final RepairEvidenceRepository repairEvidenceRepository;
    private final NotificationRepository notificationRepository;
    private final PasswordEncoder passwordEncoder;
    private final PriorityEngine priorityEngine;

    @Override
    @Transactional
    public void run(String... args) {
        if (userAccountRepository.count() > 0) {
            return;
        }

        log.info("Seeding AquaNova initial civic water-loss dataset...");

        Instant now = Instant.now();

        UserAccount cit01 = saveUser("usr-cit-01", "Maya Lin", "citizen@aquanova.org", "citizen123",
                UserRole.CITIZEN, "+1 (206) 555-0142", "Harbor District", "Community Resident");
        UserAccount cit02 = saveUser("usr-cit-02", "David Okafor", "david.okafor@aquanova.org", "citizen123",
                UserRole.CITIZEN, "+1 (206) 555-0188", "Northgate Ward", "Neighborhood Steward");
        saveUser("usr-coord-01", "Elena Vance", "coordinator@aquanova.org", "admin123",
                UserRole.COORDINATOR, "+1 (206) 555-0101", "Central Civic Plaza", "Senior Water Operations Coordinator");

        UserAccount techUser01 = saveUser("usr-tech-01", "Marcus Chen", "technician@aquanova.org", "tech123",
                UserRole.TECHNICIAN, "+1 (206) 555-0164", "Harbor District", "Lead Pipeline Technician");
        UserAccount techUser02 = saveUser("usr-tech-02", "Priya Nair", "priya.tech@aquanova.org", "tech123",
                UserRole.TECHNICIAN, "+1 (206) 555-0177", "Northgate Ward", "Hydraulics & Valve Specialist");
        UserAccount techUser03 = saveUser("usr-tech-03", "Carlos Rivera", "carlos.tech@aquanova.org", "tech123",
                UserRole.TECHNICIAN, "+1 (206) 555-0192", "Eastside Industrial", "Storage Tanks & Pump Stations");
        UserAccount techUser04 = saveUser("usr-tech-04", "Hannah Brooks", "hannah.tech@aquanova.org", "tech123",
                UserRole.TECHNICIAN, "+1 (206) 555-0155", "Riverside Commons", "Emergency Main Containment");

        saveTechProfile("tech-01", techUser01, "Pressurized Mains & Curb Valves", TechnicianAvailability.AVAILABLE, 4);
        saveTechProfile("tech-02", techUser02, "Public Taps & Distribution Lines", TechnicianAvailability.AVAILABLE, 4);
        saveTechProfile("tech-03", techUser03, "Storage Tanks & Pump Stations", TechnicianAvailability.BUSY, 3);
        saveTechProfile("tech-04", techUser04, "Emergency Main Containment", TechnicianAvailability.AVAILABLE, 4);

        // Seed Water Issues mirroring frontend seedData.ts
        WaterIssue r1001 = buildIssue(
                "AN-2026-1001", IssueCategory.BROKEN_PIPELINE,
                "Pressurized main seam split near the hospital emergency entrance curb. Steady water pooling across two traffic lanes and lowering building intake pressure.",
                "Central Civic Plaza", "412 Madison Ave & 8th St, Central Civic Plaza", 47.6088, -122.3279,
                AffectedFacility.HOSPITAL, ReportedSeverity.CRITICAL,
                hoursAgo(now, 6), hoursAgo(now, 4), "07:45", IMG_PIPE_LEAK,
                cit01, PriorityLevel.HIGH, false, null,
                IssueStatus.IN_PROGRESS, "Immediate containment crew dispatched; isolation valve 4B partially throttled.",
                "tech-01", "Marcus Chen", "WO-2026-301", false, null, List.of("AN-2026-1008")
        );
        r1001.addActivity(act("act-1001-1", hoursAgo(now, 6), cit01.getId(), cit01.getFullName(), "CITIZEN",
                ActionType.REPORT_CREATED, "Report submitted with photo evidence", null, null, null));
        r1001.addActivity(act("act-1001-2", hoursAgo(now, 5.5), "usr-coord-01", "Elena Vance", "COORDINATOR",
                ActionType.TECHNICIAN_ASSIGNED, "Assigned to Marcus Chen (WO-2026-301)", null, null, null));
        r1001.addActivity(act("act-1001-3", hoursAgo(now, 4), techUser01.getId(), techUser01.getFullName(), "TECHNICIAN",
                ActionType.REPAIR_PROGRESS, "Excavation completed and replacement clamp sleeve staged (65%)", null, null, null));

        WaterIssue r1002 = buildIssue(
                "AN-2026-1002", IssueCategory.PIPELINE_LEAKAGE,
                "Continuous water seepage rising through cracked asphalt beside the cast-iron water meter vault near the elementary crosswalk.",
                "Harbor District", "118 Pierview Way, Harbor District", 47.6042, -122.3395,
                AffectedFacility.SCHOOL, ReportedSeverity.CRITICAL,
                hoursAgo(now, 14), hoursAgo(now, 14), "06:20", IMG_PIPE_LEAK,
                cit02, PriorityLevel.HIGH, false, null,
                IssueStatus.SUBMITTED, null,
                null, null, null, false, null, List.of()
        );
        r1002.addActivity(act("act-1002-1", hoursAgo(now, 14), cit02.getId(), cit02.getFullName(), "CITIZEN",
                ActionType.REPORT_CREATED, "Report submitted awaiting coordinator triage", null, null, null));

        WaterIssue r1003 = buildIssue(
                "AN-2026-1003", IssueCategory.PUBLIC_TAP_LEAKAGE,
                "Brass park hydration standpipe has a worn internal washer and drips continuously onto the stone patio even when closed tightly.",
                "Riverside Commons", "720 Cedar Promenade, Riverside Commons", 47.6148, -122.3452,
                AffectedFacility.PUBLIC_PARK, ReportedSeverity.MINOR,
                hoursAgo(now, 28), hoursAgo(now, 20), "15:10", IMG_TAP_LEAK,
                cit01, PriorityLevel.LOW, false, null,
                IssueStatus.ASSIGNED, "Scheduled for standard brass cartridge swap during morning route.",
                "tech-01", "Marcus Chen", "WO-2026-302", false, null, List.of()
        );
        r1003.addActivity(act("act-1003-1", hoursAgo(now, 28), cit01.getId(), cit01.getFullName(), "CITIZEN",
                ActionType.REPORT_CREATED, "Citizen reported leaking public park tap", null, null, null));
        r1003.addActivity(act("act-1003-2", hoursAgo(now, 20), "usr-coord-01", "Elena Vance", "COORDINATOR",
                ActionType.TECHNICIAN_ASSIGNED, "Assigned to Marcus Chen (WO-2026-302)", null, null, null));

        WaterIssue r1004 = buildIssue(
                "AN-2026-1004", IssueCategory.OVERFLOWING_WATER_TANK,
                "Municipal booster reservoir tank float valve appears stuck; clear water spilling over the north spillway into storm drain for 3 hours.",
                "Northgate Ward", "940 Meridian Reservoir Rd, Northgate Ward", 47.6245, -122.3210,
                AffectedFacility.RESIDENTIAL_BLOCK, ReportedSeverity.MODERATE,
                hoursAgo(now, 52), hoursAgo(now, 10), "09:30", null,
                cit02, PriorityLevel.HIGH, true,
                "Tank serves 420 apartments; sustained overflow exceeds 1,800 L/hr.",
                IssueStatus.INSPECTING, "Priority elevated to HIGH due to reservoir volume loss.",
                "tech-02", "Priya Nair", "WO-2026-303", false, null, List.of()
        );
        r1004.addActivity(act("act-1004-1", hoursAgo(now, 52), cit02.getId(), cit02.getFullName(), "CITIZEN",
                ActionType.REPORT_CREATED, "Overflowing booster tank reported", null, null, null));
        r1004.addActivity(act("act-1004-2", hoursAgo(now, 40), "usr-coord-01", "Elena Vance", "COORDINATOR",
                ActionType.PRIORITY_UPDATED, "Priority escalated from MEDIUM to HIGH",
                "Tank serves 420 apartments; sustained overflow exceeds 1,800 L/hr.", "MEDIUM", "HIGH"));
        r1004.addActivity(act("act-1004-3", hoursAgo(now, 10), techUser02.getId(), techUser02.getFullName(), "TECHNICIAN",
                ActionType.INSPECTION_LOGGED, "On-site inspection started; checking altitude control pilot valve", null, null, null));

        WaterIssue r1005 = buildIssue(
                "AN-2026-1005", IssueCategory.PIPELINE_LEAKAGE,
                "Valve chamber collar leak repaired after asphalt cut; water loss stopped and curb box pressure restored to nominal 62 PSI.",
                "Harbor District", "285 Maritime Blvd, Harbor District", 47.6015, -122.3338,
                AffectedFacility.TRANSIT_HUB, ReportedSeverity.MODERATE,
                hoursAgo(now, 96), hoursAgo(now, 18), "11:15", IMG_PIPE_LEAK,
                cit01, PriorityLevel.MEDIUM, false, null,
                IssueStatus.RESOLVED, "Verified pressure restoration and clean surface patch.",
                "tech-01", "Marcus Chen", "WO-2026-298", false, null, List.of()
        );
        r1005.setFeedback(CitizenFeedbackEmbeddable.builder()
                .rating(5)
                .comment("Crew arrived quickly and left the crosswalk spotless. Zero water pooling now.")
                .satisfactionStatus(SatisfactionStatus.VERY_SATISFIED)
                .submittedAt(hoursAgo(now, 12))
                .build());
        r1005.addActivity(act("act-1005-1", hoursAgo(now, 96), cit01.getId(), cit01.getFullName(), "CITIZEN",
                ActionType.REPORT_CREATED, "Valve chamber leakage reported near ferry transit terminal", null, null, null));
        r1005.addActivity(act("act-1005-2", hoursAgo(now, 18), techUser01.getId(), techUser01.getFullName(), "TECHNICIAN",
                ActionType.RESOLVED, "Gasket replaced, valve tested dry, asphalt patch cured", null, null, null));
        r1005.addActivity(act("act-1005-3", hoursAgo(now, 12), cit01.getId(), cit01.getFullName(), "CITIZEN",
                ActionType.FEEDBACK_SUBMITTED, "Citizen rated repair 5/5 stars (Very Satisfied)", null, null, null));

        WaterIssue r1006 = buildIssue(
                "AN-2026-1006", IssueCategory.WATER_WASTAGE,
                "Automated municipal median irrigation zone stuck open during rainstorm, flooding bike lane gutter.",
                "Westbrook Heights", "510 Westbrook Pkwy, Westbrook Heights", 47.6189, -122.3520,
                AffectedFacility.PUBLIC_PARK, ReportedSeverity.MODERATE,
                hoursAgo(now, 19), hoursAgo(now, 16), "14:05", null,
                cit02, PriorityLevel.MEDIUM, false, null,
                IssueStatus.UNDER_REVIEW, "Reviewing irrigation zone controller logs before dispatch.",
                null, null, null, false, null, List.of()
        );
        r1006.addActivity(act("act-1006-1", hoursAgo(now, 19), cit02.getId(), cit02.getFullName(), "CITIZEN",
                ActionType.REPORT_CREATED, "Stuck median irrigation zone reported", null, null, null));
        r1006.addActivity(act("act-1006-2", hoursAgo(now, 16), "usr-coord-01", "Elena Vance", "COORDINATOR",
                ActionType.STATUS_CHANGED, "Moved to Under Review", null, null, null));

        WaterIssue r1007 = buildIssue(
                "AN-2026-1007", IssueCategory.BROKEN_PIPELINE,
                "Service lateral fracture next to freight loading dock; steady stream running down Eastside Industrial alley.",
                "Eastside Industrial", "1408 Foundry Ave S, Eastside Industrial", 47.5964, -122.3192,
                AffectedFacility.NONE, ReportedSeverity.CRITICAL,
                hoursAgo(now, 64), hoursAgo(now, 48), "08:00", IMG_PIPE_LEAK,
                cit01, PriorityLevel.HIGH, false, null,
                IssueStatus.ACCEPTED, "Priority high; work order passed target date due to utility locate clearance.",
                "tech-03", "Carlos Rivera", "WO-2026-299", false, null, List.of()
        );
        r1007.addActivity(act("act-1007-1", hoursAgo(now, 64), cit01.getId(), cit01.getFullName(), "CITIZEN",
                ActionType.REPORT_CREATED, "Broken industrial lateral reported", null, null, null));
        r1007.addActivity(act("act-1007-2", hoursAgo(now, 48), techUser03.getId(), techUser03.getFullName(), "TECHNICIAN",
                ActionType.STATUS_CHANGED, "Technician accepted work order WO-2026-299", null, null, null));

        WaterIssue r1008 = buildIssue(
                "AN-2026-1008", IssueCategory.BROKEN_PIPELINE,
                "Water bubbling from pavement seam right outside Madison Hospital ER driveway, pooling near curb.",
                "Central Civic Plaza", "418 Madison Ave, Central Civic Plaza", 47.6089, -122.3274,
                AffectedFacility.HOSPITAL, ReportedSeverity.CRITICAL,
                hoursAgo(now, 5), hoursAgo(now, 4.5), "08:30", null,
                cit02, PriorityLevel.HIGH, false, null,
                IssueStatus.IN_PROGRESS, "Linked as duplicate to canonical report AN-2026-1001; reporter kept informed.",
                "tech-01", "Marcus Chen", "WO-2026-301", true, "AN-2026-1001", List.of()
        );
        r1008.addActivity(act("act-1008-1", hoursAgo(now, 5), cit02.getId(), cit02.getFullName(), "CITIZEN",
                ActionType.REPORT_CREATED, "Report submitted near Madison Hospital ER", null, null, null));
        r1008.addActivity(act("act-1008-2", hoursAgo(now, 4.5), "usr-coord-01", "Elena Vance", "COORDINATOR",
                ActionType.DUPLICATE_LINKED, "Linked to canonical WaterIssue AN-2026-1001 (96% spatial/category match)", null, null, null));

        WaterIssue r1009 = buildIssue(
                "AN-2026-1009", IssueCategory.PIPELINE_LEAKAGE,
                "Water seeping from curb seam 40m north of Pierview crosswalk; possible companion leak or downstream runoff from AN-2026-1002.",
                "Harbor District", "132 Pierview Way, Harbor District", 47.6046, -122.3391,
                AffectedFacility.SCHOOL, ReportedSeverity.MODERATE,
                hoursAgo(now, 3), hoursAgo(now, 3), "10:15", null,
                cit01, PriorityLevel.MEDIUM, false, null,
                IssueStatus.SUBMITTED, null,
                null, null, null, false, null, List.of()
        );
        r1009.addActivity(act("act-1009-1", hoursAgo(now, 3), cit01.getId(), cit01.getFullName(), "CITIZEN",
                ActionType.REPORT_CREATED, "Submitted possible duplicate/adjacent curb leak report", null, null, null));

        WaterIssue r1010 = buildIssue(
                "AN-2026-1010", IssueCategory.PUBLIC_TAP_LEAKAGE,
                "Public plaza fountain valve handle cracked; slow continuous trickle fixed by municipal crew.",
                "Central Civic Plaza", "300 Civic Fountain Plaza, Central Civic Plaza", 47.6104, -122.3342,
                AffectedFacility.PUBLIC_PARK, ReportedSeverity.MINOR,
                hoursAgo(now, 120), hoursAgo(now, 30), "13:40", IMG_TAP_LEAK,
                cit02, PriorityLevel.LOW, false, null,
                IssueStatus.RESOLVED, "Completed and verified dry.",
                "tech-02", "Priya Nair", "WO-2026-295", false, null, List.of()
        );
        r1010.addActivity(act("act-1010-1", hoursAgo(now, 120), cit02.getId(), cit02.getFullName(), "CITIZEN",
                ActionType.REPORT_CREATED, "Fountain tap leakage submitted", null, null, null));
        r1010.addActivity(act("act-1010-2", hoursAgo(now, 30), techUser02.getId(), techUser02.getFullName(), "TECHNICIAN",
                ActionType.RESOLVED, "Replaced fountain stem valve and pressure tested", null, null, null));

        waterIssueRepository.saveAll(List.of(r1001, r1002, r1003, r1004, r1005, r1006, r1007, r1008, r1009, r1010));

        // Seed Work Orders
        WorkOrder wo301 = WorkOrder.builder()
                .id("WO-2026-301").reportId("AN-2026-1001").technicianId("tech-01").technicianName("Marcus Chen")
                .assignedById("usr-coord-01").assignedByName("Elena Vance").assignedAt(hoursAgo(now, 5.5))
                .targetCompletionDate(daysFromNow(1)).status(WorkOrderStatus.IN_PROGRESS).progressPercent(65)
                .inspectionNotes("Confirmed longitudinal split on 6-inch ductile iron branch main.")
                .repairNotes("Excavated 1.2m trench, isolated lateral, installing stainless full-circle clamp.")
                .beforePhotoUrl(IMG_PIPE_LEAK)
                .acceptedAt(hoursAgo(now, 5)).startedAt(hoursAgo(now, 4.2))
                .build();
        wo301.addAssignmentRecord(assignRec("asgn-301-1", "tech-01", "Marcus Chen", hoursAgo(now, 5.5), daysFromNow(1),
                "Priority hospital corridor main repair"));

        WorkOrder wo302 = WorkOrder.builder()
                .id("WO-2026-302").reportId("AN-2026-1003").technicianId("tech-01").technicianName("Marcus Chen")
                .assignedById("usr-coord-01").assignedByName("Elena Vance").assignedAt(hoursAgo(now, 20))
                .targetCompletionDate(daysFromNow(2)).status(WorkOrderStatus.ASSIGNED).progressPercent(0)
                .build();
        wo302.addAssignmentRecord(assignRec("asgn-302-1", "tech-01", "Marcus Chen", hoursAgo(now, 20), daysFromNow(2),
                "Standard cartridge replacement"));

        WorkOrder wo303 = WorkOrder.builder()
                .id("WO-2026-303").reportId("AN-2026-1004").technicianId("tech-02").technicianName("Priya Nair")
                .assignedById("usr-coord-01").assignedByName("Elena Vance").assignedAt(hoursAgo(now, 38))
                .targetCompletionDate(daysFromNow(1)).status(WorkOrderStatus.INSPECTING).progressPercent(30)
                .inspectionNotes("Altitude valve diaphragm fouling suspected; isolating reservoir feed.")
                .acceptedAt(hoursAgo(now, 34))
                .build();
        wo303.addAssignmentRecord(assignRec("asgn-303-1", "tech-02", "Priya Nair", hoursAgo(now, 38), daysFromNow(1),
                "Urgent tank overflow containment"));

        WorkOrder wo298 = WorkOrder.builder()
                .id("WO-2026-298").reportId("AN-2026-1005").technicianId("tech-01").technicianName("Marcus Chen")
                .assignedById("usr-coord-01").assignedByName("Elena Vance").assignedAt(hoursAgo(now, 90))
                .targetCompletionDate(daysFromNow(-1)).status(WorkOrderStatus.RESOLVED).progressPercent(100)
                .inspectionNotes("Flange gasket deterioration at valve bonnet.")
                .repairNotes("Replaced EPDM flange gasket, torqued bolts to spec, resurfaced asphalt cut.")
                .materialsUsed("6-inch EPDM flange gasket, stainless flange bolts, cold-mix asphalt patch")
                .resolutionNotes("Leak eliminated; valve chamber dry and street restored cleanly.")
                .completionTimestamp(hoursAgo(now, 18))
                .beforePhotoUrl(IMG_PIPE_LEAK).afterPhotoUrl(IMG_REPAIRED)
                .acceptedAt(hoursAgo(now, 86)).startedAt(hoursAgo(now, 60)).completedAt(hoursAgo(now, 18))
                .build();
        wo298.addAssignmentRecord(assignRec("asgn-298-1", "tech-01", "Marcus Chen", hoursAgo(now, 90), daysFromNow(-1), null));

        WorkOrder wo299 = WorkOrder.builder()
                .id("WO-2026-299").reportId("AN-2026-1007").technicianId("tech-03").technicianName("Carlos Rivera")
                .assignedById("usr-coord-01").assignedByName("Elena Vance").assignedAt(hoursAgo(now, 58))
                .targetCompletionDate(daysFromNow(-1)).status(WorkOrderStatus.ACCEPTED).progressPercent(15)
                .acceptedAt(hoursAgo(now, 48))
                .build();
        wo299.addAssignmentRecord(assignRec("asgn-299-1", "tech-03", "Carlos Rivera", hoursAgo(now, 58), daysFromNow(-1),
                "Awaiting underground utility clearance"));

        WorkOrder wo295 = WorkOrder.builder()
                .id("WO-2026-295").reportId("AN-2026-1010").technicianId("tech-02").technicianName("Priya Nair")
                .assignedById("usr-coord-01").assignedByName("Elena Vance").assignedAt(hoursAgo(now, 110))
                .targetCompletionDate(daysFromNow(-2)).status(WorkOrderStatus.RESOLVED).progressPercent(100)
                .inspectionNotes("Cracked fountain valve spindle.")
                .repairNotes("Installed new quarter-turn ceramic stem assembly.")
                .materialsUsed("1/2-inch brass ceramic cartridge stem, PTFE thread seal")
                .resolutionNotes("Public plaza fountain verified leak-free.")
                .completionTimestamp(hoursAgo(now, 30))
                .beforePhotoUrl(IMG_TAP_LEAK).afterPhotoUrl(IMG_REPAIRED)
                .acceptedAt(hoursAgo(now, 105)).startedAt(hoursAgo(now, 70)).completedAt(hoursAgo(now, 30))
                .build();
        wo295.addAssignmentRecord(assignRec("asgn-295-1", "tech-02", "Priya Nair", hoursAgo(now, 110), daysFromNow(-2), null));

        workOrderRepository.saveAll(List.of(wo301, wo302, wo303, wo298, wo299, wo295));

        // Seed Repair Evidence
        repairEvidenceRepository.saveAll(List.of(
                RepairEvidence.builder()
                        .id("ev-301-1").workOrderId("WO-2026-301").issueId("AN-2026-1001")
                        .technicianId("tech-01").technicianName("Marcus Chen")
                        .evidenceType(EvidenceType.BEFORE_REPAIR).imageUrl(IMG_PIPE_LEAK)
                        .description("Initial site inspection showing active main seam leakage along curb.")
                        .uploadedAt(hoursAgo(now, 4.8))
                        .build(),
                RepairEvidence.builder()
                        .id("ev-298-1").workOrderId("WO-2026-298").issueId("AN-2026-1005")
                        .technicianId("tech-01").technicianName("Marcus Chen")
                        .evidenceType(EvidenceType.BEFORE_REPAIR).imageUrl(IMG_PIPE_LEAK)
                        .description("Pre-repair valve chamber leakage pooling into roadway seam.")
                        .uploadedAt(hoursAgo(now, 62))
                        .build(),
                RepairEvidence.builder()
                        .id("ev-298-2").workOrderId("WO-2026-298").issueId("AN-2026-1005")
                        .technicianId("tech-01").technicianName("Marcus Chen")
                        .evidenceType(EvidenceType.AFTER_REPAIR).imageUrl(IMG_REPAIRED)
                        .description("Post-repair valve chamber sealed dry with fresh asphalt surface restoration.")
                        .uploadedAt(hoursAgo(now, 18))
                        .build(),
                RepairEvidence.builder()
                        .id("ev-295-1").workOrderId("WO-2026-295").issueId("AN-2026-1010")
                        .technicianId("tech-02").technicianName("Priya Nair")
                        .evidenceType(EvidenceType.BEFORE_REPAIR).imageUrl(IMG_TAP_LEAK)
                        .description("Pre-repair dripping fountain tap prior to stem isolation.")
                        .uploadedAt(hoursAgo(now, 72))
                        .build(),
                RepairEvidence.builder()
                        .id("ev-295-2").workOrderId("WO-2026-295").issueId("AN-2026-1010")
                        .technicianId("tech-02").technicianName("Priya Nair")
                        .evidenceType(EvidenceType.AFTER_REPAIR).imageUrl(IMG_REPAIRED)
                        .description("Post-repair plaza standpipe valve pressure tested and dry.")
                        .uploadedAt(hoursAgo(now, 30))
                        .build()
        ));

        // Seed Notifications
        notificationRepository.saveAll(List.of(
                NotificationItem.builder()
                        .id("notif-1").targetRole("COORDINATOR").reportId("AN-2026-1002")
                        .title("Unassigned High-Priority Report")
                        .message("AN-2026-1002 near Harbor District Elementary has HIGH suggested priority and awaits assignment.")
                        .createdAt(hoursAgo(now, 14)).readFlag(false).level(NotificationLevel.CRITICAL)
                        .build(),
                NotificationItem.builder()
                        .id("notif-2").targetRole("COORDINATOR").reportId("AN-2026-1009")
                        .title("Potential Duplicate Detected")
                        .message("AN-2026-1009 (132 Pierview Way) is 55m from AN-2026-1002 with matching category.")
                        .createdAt(hoursAgo(now, 3)).readFlag(false).level(NotificationLevel.WARNING)
                        .build(),
                NotificationItem.builder()
                        .id("notif-3").targetRole("CITIZEN").targetUserId("usr-cit-01").reportId("AN-2026-1001")
                        .title("Repair In Progress (65%)")
                        .message("Technician Marcus Chen has excavated and staged clamp sleeve for AN-2026-1001.")
                        .createdAt(hoursAgo(now, 4)).readFlag(false).level(NotificationLevel.INFO)
                        .build(),
                NotificationItem.builder()
                        .id("notif-4").targetRole("CITIZEN").targetUserId("usr-cit-01").reportId("AN-2026-1005")
                        .title("Issue Resolved — Feedback Recorded")
                        .message("Report AN-2026-1005 on Maritime Blvd has been resolved. Thank you for rating the service.")
                        .createdAt(hoursAgo(now, 18)).readFlag(true).level(NotificationLevel.SUCCESS)
                        .build(),
                NotificationItem.builder()
                        .id("notif-5").targetRole("TECHNICIAN").targetUserId("usr-tech-01").reportId("AN-2026-1003")
                        .title("New Work Order Assigned: WO-2026-302")
                        .message("Public tap leakage at 720 Cedar Promenade awaits your acceptance.")
                        .createdAt(hoursAgo(now, 20)).readFlag(false).level(NotificationLevel.INFO)
                        .build()
        ));

        log.info("AquaNova initial dataset seeded successfully.");
    }

    private UserAccount saveUser(
            String id, String fullName, String email, String rawPassword,
            UserRole role, String phone, String area, String title
    ) {
        return userAccountRepository.save(UserAccount.builder()
                .id(id)
                .fullName(fullName)
                .email(email)
                .passwordHash(passwordEncoder.encode(rawPassword))
                .role(role)
                .phone(phone)
                .area(area)
                .title(title)
                .active(true)
                .build());
    }

    private void saveTechProfile(
            String id, UserAccount user, String specialization,
            TechnicianAvailability availability, int maxJobs
    ) {
        technicianProfileRepository.save(TechnicianProfile.builder()
                .id(id)
                .user(user)
                .name(user.getFullName())
                .email(user.getEmail())
                .phone(user.getPhone())
                .assignedArea(user.getArea())
                .specialization(specialization)
                .availabilityStatus(availability)
                .active(true)
                .maxConcurrentJobs(maxJobs)
                .build());
    }

    private WaterIssue buildIssue(
            String id, IssueCategory category, String description,
            String area, String address, double lat, double lon,
            AffectedFacility facility, ReportedSeverity severity,
            Instant submittedAt, Instant updatedAt, String observedTime, String photoUrl,
            UserAccount reporter, PriorityLevel finalPriority, boolean overridden, String overrideReason,
            IssueStatus status, String coordinatorNotes,
            String techId, String techName, String workOrderId,
            boolean isDup, String canonicalId, List<String> linkedDuplicates
    ) {
        PriorityEngine.PrioritySuggestionResult suggestion = priorityEngine.computePrioritySuggestion(
                category, severity, facility, submittedAt, description, photoUrl
        );

        return WaterIssue.builder()
                .id(id)
                .category(category)
                .description(description)
                .area(area)
                .address(address)
                .latitude(lat)
                .longitude(lon)
                .affectedFacility(facility)
                .reportedSeverity(severity)
                .observedDate(submittedAt.atZone(ZoneOffset.UTC).toLocalDate().toString())
                .observedTime(observedTime)
                .photoUrl(photoUrl)
                .reporterId(reporter.getId())
                .reporterName(reporter.getFullName())
                .reporterEmail(reporter.getEmail())
                .reporterPhone(reporter.getPhone())
                .submittedAt(submittedAt)
                .updatedAt(updatedAt)
                .suggestedPriority(suggestion.getSuggestedPriority())
                .suggestedPriorityScore(suggestion.getScore())
                .suggestedPriorityReasons(suggestion.getReasons())
                .finalPriority(finalPriority)
                .priorityOverridden(overridden)
                .priorityOverrideReason(overrideReason)
                .status(status)
                .coordinatorNotes(coordinatorNotes)
                .assignedTechnicianId(techId)
                .assignedTechnicianName(techName)
                .workOrderId(workOrderId)
                .isDuplicate(isDup)
                .canonicalReportId(canonicalId)
                .linkedDuplicateIds(linkedDuplicates)
                .reopenCount(0)
                .build();
    }

    private ActivityHistoryEntry act(
            String id, Instant ts, String actorId, String actorName, String actorRole,
            ActionType type, String summary, String details, String prev, String next
    ) {
        return ActivityHistoryEntry.builder()
                .id(id).timestamp(ts).actorId(actorId).actorName(actorName).actorRole(actorRole)
                .actionType(type).summary(summary).details(details).previousValue(prev).newValue(next)
                .build();
    }

    private AssignmentRecord assignRec(
            String id, String techId, String techName, Instant assignedAt, String targetDate, String note
    ) {
        return AssignmentRecord.builder()
                .id(id).technicianId(techId).technicianName(techName)
                .assignedBy("Elena Vance").assignedAt(assignedAt)
                .targetCompletionDate(targetDate).note(note)
                .build();
    }

    private Instant hoursAgo(Instant base, double hours) {
        return base.minus(Math.round(hours * 60), ChronoUnit.MINUTES);
    }

    private String daysFromNow(int days) {
        return LocalDate.now(ZoneOffset.UTC).plusDays(days).toString();
    }
}
