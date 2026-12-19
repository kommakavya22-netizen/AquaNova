package com.aquanova.service;

import com.aquanova.dto.request.AdvanceWorkOrderRequest;
import com.aquanova.dto.request.UploadRepairEvidenceRequest;
import com.aquanova.dto.response.WorkOrderResponse;
import com.aquanova.entity.TechnicianProfile;
import com.aquanova.entity.UserAccount;
import com.aquanova.entity.WaterIssue;
import com.aquanova.entity.WorkOrder;
import com.aquanova.enums.*;
import com.aquanova.exception.BusinessValidationException;
import com.aquanova.repository.TechnicianProfileRepository;
import com.aquanova.repository.UserAccountRepository;
import com.aquanova.repository.WaterIssueRepository;
import com.aquanova.repository.WorkOrderRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

@SpringBootTest
@ActiveProfiles("test")
@Transactional
class WorkOrderResolutionValidationTest {

    @Autowired
    private WorkOrderService workOrderService;
    @Autowired
    private UserAccountRepository userAccountRepository;
    @Autowired
    private TechnicianProfileRepository technicianProfileRepository;
    @Autowired
    private WaterIssueRepository waterIssueRepository;
    @Autowired
    private WorkOrderRepository workOrderRepository;

    private UserAccount techUser;
    private WorkOrder workOrder;

    @BeforeEach
    void setUp() {
        techUser = userAccountRepository.save(UserAccount.builder()
                .id("usr-tech-test")
                .fullName("Test Technician")
                .email("test.tech@aquanova.org")
                .passwordHash("$2a$10$dummyhashfortestingonly123456789012345678901234567890")
                .role(UserRole.TECHNICIAN)
                .phone("+1 206 555 0100")
                .area("Harbor District")
                .active(true)
                .build());

        TechnicianProfile techProfile = technicianProfileRepository.save(TechnicianProfile.builder()
                .id("tech-test-01")
                .user(techUser)
                .name("Test Technician")
                .email("test.tech@aquanova.org")
                .phone("+1 206 555 0100")
                .assignedArea("Harbor District")
                .specialization("Mains")
                .availabilityStatus(TechnicianAvailability.AVAILABLE)
                .active(true)
                .build());

        waterIssueRepository.save(WaterIssue.builder()
                .id("AN-TEST-001")
                .category(IssueCategory.PIPELINE_LEAKAGE)
                .description("Test main leak at curb")
                .area("Harbor District")
                .address("100 Harbor Way")
                .latitude(47.60)
                .longitude(-122.33)
                .observedDate("2026-03-01")
                .observedTime("09:00")
                .reporterId("usr-cit-test")
                .reporterName("Citizen")
                .reporterEmail("cit@aquanova.org")
                .reporterPhone("555-0000")
                .suggestedPriority(PriorityLevel.MEDIUM)
                .suggestedPriorityScore(50)
                .finalPriority(PriorityLevel.MEDIUM)
                .status(IssueStatus.ASSIGNED)
                .assignedTechnicianId(techProfile.getId())
                .assignedTechnicianName(techProfile.getName())
                .workOrderId("WO-TEST-001")
                .build());

        workOrder = workOrderRepository.save(WorkOrder.builder()
                .id("WO-TEST-001")
                .reportId("AN-TEST-001")
                .technicianId(techProfile.getId())
                .technicianName(techProfile.getName())
                .assignedById("usr-coord-test")
                .assignedByName("Coordinator")
                .targetCompletionDate("2026-03-10")
                .status(WorkOrderStatus.IN_PROGRESS)
                .progressPercent(70)
                .build());
    }

    @Test
    void rejectsResolutionWhenBeforeAfterPhotosOrNotesOrTimestampAreMissing() {
        AdvanceWorkOrderRequest request = new AdvanceWorkOrderRequest();
        request.setNextStatus(WorkOrderStatus.RESOLVED);
        request.setRepairNotes("Short");

        assertThatThrownBy(() -> workOrderService.advanceWorkOrder(workOrder.getId(), request, techUser))
                .isInstanceOf(BusinessValidationException.class)
                .hasMessageContaining("cannot be marked RESOLVED");
    }

    @Test
    void allowsResolutionWhenAllFourEvidenceChecksAreSatisfied() {
        UploadRepairEvidenceRequest beforeReq = new UploadRepairEvidenceRequest();
        beforeReq.setEvidenceType(EvidenceType.BEFORE_REPAIR);
        beforeReq.setImageUrl("/api/v1/files/before.jpg");
        beforeReq.setDescription("Pre-repair leak photo");
        workOrderService.addEvidenceFromUrl(workOrder.getId(), beforeReq, techUser);

        UploadRepairEvidenceRequest afterReq = new UploadRepairEvidenceRequest();
        afterReq.setEvidenceType(EvidenceType.AFTER_REPAIR);
        afterReq.setImageUrl("/api/v1/files/after.jpg");
        afterReq.setDescription("Post-repair sealed valve photo");
        workOrderService.addEvidenceFromUrl(workOrder.getId(), afterReq, techUser);

        AdvanceWorkOrderRequest resolveReq = new AdvanceWorkOrderRequest();
        resolveReq.setNextStatus(WorkOrderStatus.RESOLVED);
        resolveReq.setRepairNotes("Replaced damaged service clamp and pressure tested.");
        resolveReq.setResolutionNotes("Zero seepage detected; roadway restored.");
        resolveReq.setMaterialsUsed("Stainless repair clamp");
        resolveReq.setCompletionTimestamp(Instant.now());

        WorkOrderResponse resolved = workOrderService.advanceWorkOrder(workOrder.getId(), resolveReq, techUser);
        assertThat(resolved.getStatus()).isEqualTo(WorkOrderStatus.RESOLVED);
        assertThat(resolved.getProgressPercent()).isEqualTo(100);
        assertThat(resolved.getCompletionTimestamp()).isNotNull();
    }
}
