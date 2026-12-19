package com.aquanova.service;

import com.aquanova.dto.request.AdvanceWorkOrderRequest;
import com.aquanova.dto.request.UploadRepairEvidenceRequest;
import com.aquanova.dto.response.RepairEvidenceResponse;
import com.aquanova.dto.response.WorkOrderResponse;
import com.aquanova.entity.UserAccount;
import com.aquanova.enums.EvidenceType;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

public interface WorkOrderService {
    List<WorkOrderResponse> getWorkOrders(UserAccount actor);
    WorkOrderResponse getWorkOrderById(String workOrderId, UserAccount actor);
    WorkOrderResponse advanceWorkOrder(String workOrderId, AdvanceWorkOrderRequest request, UserAccount technician);
    List<RepairEvidenceResponse> getAllAccessibleEvidence(UserAccount actor);
    List<RepairEvidenceResponse> getEvidenceForWorkOrder(String workOrderId, UserAccount actor);
    List<RepairEvidenceResponse> getEvidenceForReport(String reportId, UserAccount actor);
    RepairEvidenceResponse addEvidenceFromMultipart(
            String workOrderId,
            EvidenceType evidenceType,
            MultipartFile file,
            String description,
            UserAccount technician
    );
    RepairEvidenceResponse addEvidenceFromUrl(
            String workOrderId,
            UploadRepairEvidenceRequest request,
            UserAccount technician
    );
    void removeEvidence(String evidenceId, UserAccount technician);
}
