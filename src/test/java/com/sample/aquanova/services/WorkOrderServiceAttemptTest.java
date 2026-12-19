package com.sample.aquanova.services;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.Optional;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import com.sample.aquanova.models.User;
import com.sample.aquanova.models.WaterIssue;
import com.sample.aquanova.models.WorkOrder;
import com.sample.aquanova.repo.IssueEventRepository;
import com.sample.aquanova.repo.IssueRepository;
import com.sample.aquanova.repo.UserRepository;
import com.sample.aquanova.repo.WorkOrderRepository;
import com.sample.aquanova.security.CurrentUserService;

@ExtendWith(MockitoExtension.class)
class WorkOrderServiceAttemptTest {

    @Mock
    private WorkOrderRepository workOrderRepository;
    @Mock
    private IssueRepository issueRepository;
    @Mock
    private UserRepository userRepository;
    @Mock
    private CurrentUserService currentUserService;
    @Mock
    private IssueEventRepository issueEventRepository;
    @Mock
    private IncidentStatusService incidentStatusService;
    @Mock
    private RepairEvidenceService repairEvidenceService;
    @Mock
    private LocationVerificationService locationService;
    @Mock
    private DispatchDecisionService dispatchDecisionService;
    @Mock
    private ComplaintEscalationService escalationService;
    @Mock
    private NotificationService notificationService;

    @InjectMocks
    private WorkOrderService workOrderService;

    @Test
    void rejectedRepairRetryCreatesANewHistoricalAttempt() {
        User technician = new User(
                "Technician", "tech@example.invalid", "hash",
                "TECHNICIAN");
        technician.setId(7L);
        WaterIssue issue = new WaterIssue();
        issue.setId(11L);
        WorkOrder rejected = new WorkOrder();
        rejected.setId(21L);
        rejected.setIssue(issue);
        rejected.setTechnician(technician);
        rejected.setStatus("VERIFICATION_FAILED");
        rejected.setAttemptNumber(2);
        when(workOrderRepository.findById(21L))
                .thenReturn(Optional.of(rejected));
        when(currentUserService.getCurrentUser()).thenReturn(technician);
        when(workOrderRepository.save(any(WorkOrder.class)))
                .thenAnswer(invocation -> {
                    WorkOrder saved = invocation.getArgument(0);
                    saved.setId(22L);
                    return saved;
                });

        WorkOrder next = workOrderService.updateWorkStatus(
                21L, "IN_PROGRESS");

        assertEquals(22L, next.getId());
        assertEquals(3, next.getAttemptNumber());
        assertEquals("IN_PROGRESS", next.getStatus());
        assertEquals("VERIFICATION_FAILED", rejected.getStatus());
        verify(dispatchDecisionService).recordRetryAssignment(next);
    }
}
