package com.aquanova.service;

import com.aquanova.dto.request.*;
import com.aquanova.dto.response.DuplicateCandidateResponse;
import com.aquanova.dto.response.PublicTrackingResponse;
import com.aquanova.dto.response.WaterIssueResponse;
import com.aquanova.entity.UserAccount;
import com.aquanova.enums.IssueCategory;
import com.aquanova.enums.IssueStatus;
import com.aquanova.enums.PriorityLevel;

import java.util.List;

public interface WaterIssueService {
    WaterIssueResponse createReport(CreateWaterIssueRequest request, UserAccount citizen);
    List<WaterIssueResponse> getAllReports(
            IssueCategory category,
            PriorityLevel priority,
            IssueStatus status,
            String area,
            String technicianId,
            String dateFrom,
            String dateTo,
            String search,
            UserAccount viewer
    );
    List<WaterIssueResponse> getCitizenReports(String reporterId, UserAccount viewer);
    WaterIssueResponse getReportById(String reportId, UserAccount viewer);
    WaterIssueResponse getPublicReportById(String reportId);
    PublicTrackingResponse getPublicReportTracking(String reportId);
    WaterIssueResponse updateStatus(String reportId, UpdateStatusRequest request, UserAccount coordinator);
    WaterIssueResponse updatePriority(String reportId, UpdatePriorityRequest request, UserAccount coordinator);
    List<DuplicateCandidateResponse> detectDuplicates(String reportId, UserAccount coordinator);
    WaterIssueResponse linkDuplicate(String duplicateReportId, LinkDuplicateRequest request, UserAccount coordinator);
    WaterIssueResponse assignTechnician(String reportId, AssignTechnicianRequest request, UserAccount coordinator);
    WaterIssueResponse submitFeedback(String reportId, SubmitFeedbackRequest request, UserAccount citizen);
    WaterIssueResponse reopenReport(String reportId, ReopenReportRequest request, UserAccount citizen);
}
