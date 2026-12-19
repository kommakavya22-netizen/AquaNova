import {
  CitizenFeedback,
  CreateTechnicianDTO,
  CreateWaterIssueDTO,
  DuplicateCandidate,
  EvidenceType,
  IssueStatus,
  NotificationItem,
  PriorityLevel,
  RepairEvidence,
  TechnicianProfile,
  UpdateTechnicianDTO,
  UserAccount,
  WaterIssue,
  WorkOrder,
} from '../types/aquanova';
import { API_ENDPOINTS, apiClient, JWT_STORAGE_KEY } from './apiClient';

export interface AuthLoginResponse {
  token: string;
  tokenType: string;
  expiresInMs: number;
  user: UserAccount;
}

export interface DashboardStatsDTO {
  totalReports: number;
  newReports: number;
  highPriority: number;
  mediumPriority: number;
  lowPriority: number;
  unassignedReports: number;
  activeWorkOrders: number;
  resolvedReports: number;
  estimatedLitersSaved: number;
}

export interface ServiceAnalyticsDTO {
  byCategory: { category: string; count: number }[];
  byPriority: { label: string; count: number; colorHex: string }[];
  byWard: { ward: string; open: number; resolved: number }[];
  averageCitizenRating: number;
  totalFeedbackCount: number;
}

export interface PublicTrackingDTO {
  report: WaterIssue;
  workOrder?: WorkOrder | null;
  repairEvidence: RepairEvidence[];
}

export interface FileUploadDTO {
  fileName: string;
  url: string;
  contentType: string;
  sizeBytes: number;
}

function normalizeTechnician(t: TechnicianProfile): TechnicianProfile {
  return {
    ...t,
    name: t.name || t.fullName,
    fullName: t.fullName || t.name,
    assignedArea: t.assignedArea || t.area,
    area: t.area || t.assignedArea,
    specialization: t.specialization || t.specialty,
    specialty: t.specialty || t.specialization,
    availabilityStatus: t.availabilityStatus || t.availability,
    availability: t.availability || t.availabilityStatus,
    passwordHash: t.passwordHash || '',
    active: t.active !== undefined ? t.active : true,
  };
}

export const waterIssueService = {
  getStoredToken(): string | null {
    return localStorage.getItem(JWT_STORAGE_KEY);
  },

  setStoredToken(token: string): void {
    localStorage.setItem(JWT_STORAGE_KEY, token);
  },

  clearStoredToken(): void {
    localStorage.removeItem(JWT_STORAGE_KEY);
  },

  // --- Authentication ---
  async login(email: string, password: string): Promise<AuthLoginResponse> {
    const { data } = await apiClient.post<AuthLoginResponse>(API_ENDPOINTS.AUTH_LOGIN, {
      email: email.trim(),
      password,
    });
    if (data.token) {
      this.setStoredToken(data.token);
    }
    return data;
  },

  async logout(): Promise<void> {
    try {
      if (this.getStoredToken()) {
        await apiClient.post(API_ENDPOINTS.AUTH_LOGOUT);
      }
    } finally {
      this.clearStoredToken();
    }
  },

  async getCurrentUser(): Promise<UserAccount> {
    const { data } = await apiClient.get<UserAccount>(API_ENDPOINTS.AUTH_ME);
    return data;
  },

  // --- Public Endpoints ---
  async getPublicStats(): Promise<DashboardStatsDTO> {
    const { data } = await apiClient.get<DashboardStatsDTO>(API_ENDPOINTS.PUBLIC_STATS);
    return data;
  },

  async getPublicReportTracking(reportId: string): Promise<PublicTrackingDTO> {
    const { data } = await apiClient.get<PublicTrackingDTO>(
      API_ENDPOINTS.PUBLIC_REPORT_TRACKING(reportId.trim())
    );
    return data;
  },

  // --- Multipart File Upload ---
  async uploadImage(file: File): Promise<FileUploadDTO> {
    const formData = new FormData();
    formData.append('file', file);
    const { data } = await apiClient.post<FileUploadDTO>(API_ENDPOINTS.FILE_UPLOAD, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return data;
  },

  // --- Water Issue Reports ---
  async getAllReports(params?: Record<string, string | undefined>): Promise<WaterIssue[]> {
    const { data } = await apiClient.get<WaterIssue[]>(API_ENDPOINTS.REPORTS, { params });
    return data;
  },

  async getMyReports(): Promise<WaterIssue[]> {
    const { data } = await apiClient.get<WaterIssue[]>(API_ENDPOINTS.MY_REPORTS);
    return data;
  },

  async getMapReports(params?: Record<string, string | undefined>): Promise<WaterIssue[]> {
    const { data } = await apiClient.get<WaterIssue[]>(API_ENDPOINTS.MAP_REPORTS, { params });
    return data;
  },

  async getReportById(reportId: string): Promise<WaterIssue> {
    const { data } = await apiClient.get<WaterIssue>(API_ENDPOINTS.REPORT_BY_ID(reportId));
    return data;
  },

  async createReport(dto: CreateWaterIssueDTO): Promise<WaterIssue> {
    const { data } = await apiClient.post<WaterIssue>(API_ENDPOINTS.REPORTS, dto);
    return data;
  },

  async updateReportStatus(
    reportId: string,
    status: IssueStatus,
    coordinatorNotes?: string
  ): Promise<WaterIssue> {
    const { data } = await apiClient.patch<WaterIssue>(API_ENDPOINTS.REPORT_STATUS(reportId), {
      status,
      coordinatorNotes,
    });
    return data;
  },

  async updateReportPriority(
    reportId: string,
    priority: PriorityLevel,
    reason?: string
  ): Promise<WaterIssue> {
    const { data } = await apiClient.patch<WaterIssue>(API_ENDPOINTS.REPORT_PRIORITY(reportId), {
      priority,
      reason: reason?.trim() || undefined,
    });
    return data;
  },

  async detectDuplicates(reportId: string): Promise<DuplicateCandidate[]> {
    const { data } = await apiClient.get<DuplicateCandidate[]>(
      API_ENDPOINTS.REPORT_DUPLICATES(reportId)
    );
    return data;
  },

  async linkDuplicate(duplicateReportId: string, canonicalReportId: string): Promise<WaterIssue> {
    const { data } = await apiClient.post<WaterIssue>(
      API_ENDPOINTS.REPORT_DUPLICATES(duplicateReportId),
      { canonicalReportId }
    );
    return data;
  },

  async assignTechnician(
    reportId: string,
    technicianId: string,
    targetCompletionDate: string,
    note?: string
  ): Promise<WaterIssue> {
    const { data } = await apiClient.post<WaterIssue>(API_ENDPOINTS.REPORT_ASSIGN(reportId), {
      technicianId,
      targetCompletionDate,
      note: note?.trim() || undefined,
    });
    return data;
  },

  async submitFeedback(
    reportId: string,
    feedback: Pick<CitizenFeedback, 'rating' | 'comment' | 'satisfactionStatus'>
  ): Promise<WaterIssue> {
    const { data } = await apiClient.post<WaterIssue>(API_ENDPOINTS.REPORT_FEEDBACK(reportId), {
      rating: feedback.rating,
      comment: feedback.comment.trim(),
      satisfactionStatus: feedback.satisfactionStatus,
    });
    return data;
  },

  async reopenReport(reportId: string, reason: string): Promise<WaterIssue> {
    const { data } = await apiClient.post<WaterIssue>(API_ENDPOINTS.REPORT_REOPEN(reportId), {
      reason: reason.trim(),
    });
    return data;
  },

  // --- Work Orders & Repair Evidence ---
  async getWorkOrders(): Promise<WorkOrder[]> {
    const { data } = await apiClient.get<WorkOrder[]>(API_ENDPOINTS.WORK_ORDERS);
    return data;
  },

  async advanceWorkOrder(
    workOrderId: string,
    payload: {
      nextStatus: WorkOrder['status'];
      progressPercent?: number;
      inspectionNotes?: string;
      repairNotes?: string;
      materialsUsed?: string;
      resolutionNotes?: string;
      completionTimestamp?: string;
      beforePhotoUrl?: string;
      afterPhotoUrl?: string;
    }
  ): Promise<WorkOrder> {
    const { data } = await apiClient.patch<WorkOrder>(
      API_ENDPOINTS.WORK_ORDER_STATUS(workOrderId),
      payload
    );
    return data;
  },

  async getAccessibleRepairEvidence(): Promise<RepairEvidence[]> {
    const { data } = await apiClient.get<RepairEvidence[]>(API_ENDPOINTS.REPAIR_EVIDENCE);
    return data;
  },

  async uploadRepairEvidenceFile(
    workOrderId: string,
    evidenceType: EvidenceType,
    file: File,
    description?: string
  ): Promise<RepairEvidence> {
    const formData = new FormData();
    formData.append('evidenceType', evidenceType);
    formData.append('file', file);
    if (description && description.trim()) {
      formData.append('description', description.trim());
    }
    const { data } = await apiClient.post<RepairEvidence>(
      API_ENDPOINTS.WORK_ORDER_EVIDENCE(workOrderId),
      formData,
      {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      }
    );
    return data;
  },

  async addRepairEvidenceUrl(
    workOrderId: string,
    evidenceType: EvidenceType,
    imageUrl: string,
    description?: string
  ): Promise<RepairEvidence> {
    const { data } = await apiClient.post<RepairEvidence>(
      API_ENDPOINTS.WORK_ORDER_EVIDENCE(workOrderId),
      {
        evidenceType,
        imageUrl,
        description: description?.trim() || undefined,
      }
    );
    return data;
  },

  async removeRepairEvidence(evidenceId: string): Promise<void> {
    await apiClient.delete(API_ENDPOINTS.EVIDENCE_BY_ID(evidenceId));
  },

  // --- Technician Management ---
  async getTechnicians(search?: string, activeOnly?: boolean): Promise<TechnicianProfile[]> {
    const { data } = await apiClient.get<TechnicianProfile[]>(API_ENDPOINTS.TECHNICIANS, {
      params: {
        ...(search ? { search } : {}),
        ...(activeOnly !== undefined ? { activeOnly } : {}),
      },
    });
    return data.map(normalizeTechnician);
  },

  async getMyTechnicianProfile(): Promise<TechnicianProfile> {
    const { data } = await apiClient.get<TechnicianProfile>(API_ENDPOINTS.TECHNICIAN_ME);
    return normalizeTechnician(data);
  },

  async createTechnician(dto: CreateTechnicianDTO): Promise<TechnicianProfile> {
    const { data } = await apiClient.post<TechnicianProfile>(API_ENDPOINTS.TECHNICIANS, dto);
    return normalizeTechnician(data);
  },

  async updateTechnician(id: string, dto: UpdateTechnicianDTO): Promise<TechnicianProfile> {
    const payload = {
      ...dto,
      password: dto.password && dto.password.trim().length > 0 ? dto.password : undefined,
    };
    const { data } = await apiClient.put<TechnicianProfile>(
      API_ENDPOINTS.TECHNICIAN_BY_ID(id),
      payload
    );
    return normalizeTechnician(data);
  },

  async toggleTechnicianActive(id: string): Promise<TechnicianProfile> {
    const { data } = await apiClient.patch<TechnicianProfile>(
      API_ENDPOINTS.TECHNICIAN_TOGGLE_ACTIVE(id)
    );
    return normalizeTechnician(data);
  },

  // --- Analytics ---
  async getDashboardStats(): Promise<DashboardStatsDTO> {
    const { data } = await apiClient.get<DashboardStatsDTO>(API_ENDPOINTS.ANALYTICS_DASHBOARD);
    return data;
  },

  async getServiceAnalytics(): Promise<ServiceAnalyticsDTO> {
    const { data } = await apiClient.get<ServiceAnalyticsDTO>(API_ENDPOINTS.ANALYTICS_SERVICE);
    return data;
  },

  // --- Notifications ---
  async getNotifications(): Promise<NotificationItem[]> {
    const { data } = await apiClient.get<NotificationItem[]>(API_ENDPOINTS.NOTIFICATIONS);
    return data;
  },

  async markNotificationRead(id: string): Promise<NotificationItem> {
    const { data } = await apiClient.patch<NotificationItem>(
      API_ENDPOINTS.NOTIFICATION_READ(id)
    );
    return data;
  },

  async markAllNotificationsRead(): Promise<void> {
    await apiClient.patch(API_ENDPOINTS.NOTIFICATIONS_READ_ALL);
  },
};
