package com.aquanova.service;

import com.aquanova.dto.request.CreateTechnicianRequest;
import com.aquanova.dto.request.UpdateTechnicianRequest;
import com.aquanova.dto.response.TechnicianResponse;
import com.aquanova.dto.response.WorkOrderResponse;

import java.util.List;

public interface TechnicianManagementService {
    TechnicianResponse createTechnician(CreateTechnicianRequest request);
    List<TechnicianResponse> listTechnicians(String search, Boolean activeOnly);
    TechnicianResponse getTechnicianById(String id);
    TechnicianResponse getMyTechnicianProfile(String userId);
    TechnicianResponse updateTechnician(String id, UpdateTechnicianRequest request);
    TechnicianResponse toggleTechnicianActive(String id);
    List<WorkOrderResponse> getAssignedWorkOrders(String technicianId);
}
