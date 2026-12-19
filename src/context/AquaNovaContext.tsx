import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  CitizenFeedback,
  CreateTechnicianDTO,
  CreateWaterIssueDTO,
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
import {
  DashboardStatsDTO,
  ServiceAnalyticsDTO,
  waterIssueService,
} from '../services/waterIssueService';
import { parseApiError } from '../services/apiClient';

export interface ToastMessage {
  id: string;
  title: string;
  message?: string;
  type: 'success' | 'error' | 'info' | 'warning';
}

interface AquaNovaContextValue {
  currentUser: UserAccount | null;
  authLoading: boolean;
  isLoading: boolean;
  reports: WaterIssue[];
  workOrders: WorkOrder[];
  technicians: TechnicianProfile[];
  repairEvidence: RepairEvidence[];
  notifications: NotificationItem[];
  dashboardStats: DashboardStatsDTO | null;
  serviceAnalytics: ServiceAnalyticsDTO | null;
  toasts: ToastMessage[];
  login: (email: string, password: string) => Promise<{ user: UserAccount | null; error?: string }>;
  logout: () => Promise<void>;
  refreshWorkspaceData: () => Promise<void>;
  addToast: (toast: Omit<ToastMessage, 'id'>) => void;
  dismissToast: (id: string) => void;
  submitReport: (dto: CreateWaterIssueDTO) => Promise<WaterIssue | null>;
  updateReportStatus: (reportId: string, status: IssueStatus, note?: string) => Promise<boolean>;
  updateReportPriority: (reportId: string, priority: PriorityLevel, reason: string) => Promise<boolean>;
  createTechnician: (
    dto: CreateTechnicianDTO
  ) => Promise<{ ok: boolean; error?: string; technician?: TechnicianProfile }>;
  updateTechnician: (
    id: string,
    dto: UpdateTechnicianDTO
  ) => Promise<{ ok: boolean; error?: string }>;
  toggleTechnicianActive: (id: string) => Promise<void>;
  assignTechnician: (
    reportId: string,
    technicianId: string,
    targetCompletionDate: string,
    note?: string
  ) => Promise<boolean>;
  linkDuplicateReport: (duplicateId: string, canonicalId: string) => Promise<boolean>;
  addRepairEvidence: (payload: {
    workOrderId: string;
    issueId: string;
    evidenceType: EvidenceType;
    file?: File;
    imageUrl?: string;
    description?: string;
  }) => Promise<RepairEvidence | null>;
  removeRepairEvidence: (evidenceId: string) => Promise<void>;
  advanceWorkOrder: (
    workOrderId: string,
    payload: {
      nextStatus: WorkOrder['status'];
      progressPercent: number;
      inspectionNotes?: string;
      repairNotes?: string;
      materialsUsed?: string;
      resolutionNotes?: string;
      completionTimestamp?: string;
      beforePhotoUrl?: string;
      afterPhotoUrl?: string;
    }
  ) => Promise<boolean>;
  submitCitizenFeedback: (reportId: string, feedback: CitizenFeedback) => Promise<boolean>;
  reopenReport: (reportId: string, reason: string) => Promise<boolean>;
  markNotificationRead: (id: string) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
  resetDemo: () => Promise<void>;
}

const AquaNovaContext = createContext<AquaNovaContextValue | undefined>(undefined);

export const AquaNovaProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<UserAccount | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(() =>
    Boolean(waterIssueService.getStoredToken())
  );
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [reports, setReports] = useState<WaterIssue[]>([]);
  const [workOrders, setWorkOrders] = useState<WorkOrder[]>([]);
  const [technicians, setTechnicians] = useState<TechnicianProfile[]>([]);
  const [repairEvidence, setRepairEvidence] = useState<RepairEvidence[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [dashboardStats, setDashboardStats] = useState<DashboardStatsDTO | null>(null);
  const [serviceAnalytics, setServiceAnalytics] = useState<ServiceAnalyticsDTO | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addToast = useCallback(
    (toast: Omit<ToastMessage, 'id'>) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev, { ...toast, id }]);
      setTimeout(() => {
        dismissToast(id);
      }, 4500);
    },
    [dismissToast]
  );

  const clearWorkspaceState = useCallback(() => {
    setReports([]);
    setWorkOrders([]);
    setTechnicians([]);
    setRepairEvidence([]);
    setNotifications([]);
    setDashboardStats(null);
    setServiceAnalytics(null);
  }, []);

  const hydrateForUser = useCallback(
    async (user: UserAccount) => {
      setIsLoading(true);
      try {
        if (user.role === 'COORDINATOR') {
          const [reps, wos, techs, evs, notifs, stats, analytics] = await Promise.all([
            waterIssueService.getAllReports(),
            waterIssueService.getWorkOrders(),
            waterIssueService.getTechnicians(),
            waterIssueService.getAccessibleRepairEvidence(),
            waterIssueService.getNotifications(),
            waterIssueService.getDashboardStats(),
            waterIssueService.getServiceAnalytics(),
          ]);
          setReports(reps);
          setWorkOrders(wos);
          setTechnicians(techs);
          setRepairEvidence(evs);
          setNotifications(notifs);
          setDashboardStats(stats);
          setServiceAnalytics(analytics);
        } else if (user.role === 'TECHNICIAN') {
          const [myProfile, wos, mapReports, evs, notifs] = await Promise.all([
            waterIssueService.getMyTechnicianProfile(),
            waterIssueService.getWorkOrders(),
            waterIssueService.getMapReports(),
            waterIssueService.getAccessibleRepairEvidence(),
            waterIssueService.getNotifications(),
          ]);
          setTechnicians([myProfile]);
          setWorkOrders(wos);
          setReports(mapReports);
          setRepairEvidence(evs);
          setNotifications(notifs);
          setDashboardStats(null);
          setServiceAnalytics(null);
        } else {
          // CITIZEN
          const [mapReports, wos, evs, notifs] = await Promise.all([
            waterIssueService.getMapReports(),
            waterIssueService.getWorkOrders(),
            waterIssueService.getAccessibleRepairEvidence(),
            waterIssueService.getNotifications(),
          ]);
          setReports(mapReports);
          setWorkOrders(wos);
          setTechnicians([]);
          setRepairEvidence(evs);
          setNotifications(notifs);
          setDashboardStats(null);
          setServiceAnalytics(null);
        }
      } catch (err) {
        addToast({
          type: 'error',
          title: 'Failed to synchronize workspace data',
          message: parseApiError(err),
        });
      } finally {
        setIsLoading(false);
      }
    },
    [addToast]
  );

  // Restore authenticated session via GET /api/v1/auth/me on mount
  useEffect(() => {
    const token = waterIssueService.getStoredToken();
    if (!token) {
      setAuthLoading(false);
      return;
    }

    let cancelled = false;
    (async () => {
      try {
        const user = await waterIssueService.getCurrentUser();
        if (cancelled) return;
        setCurrentUser(user);
        await hydrateForUser(user);
      } catch {
        if (!cancelled) {
          waterIssueService.clearStoredToken();
          setCurrentUser(null);
          clearWorkspaceState();
        }
      } finally {
        if (!cancelled) {
          setAuthLoading(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [hydrateForUser, clearWorkspaceState]);

  // Listen for global 401 unauthorized events from Axios interceptor
  useEffect(() => {
    const onUnauthorized = () => {
      setCurrentUser(null);
      clearWorkspaceState();
      addToast({
        type: 'warning',
        title: 'Session Expired',
        message: 'Please sign in again to continue.',
      });
    };
    window.addEventListener('aquanova:unauthorized', onUnauthorized);
    return () => window.removeEventListener('aquanova:unauthorized', onUnauthorized);
  }, [clearWorkspaceState, addToast]);

  const refreshWorkspaceData = useCallback(async () => {
    if (!currentUser) return;
    await hydrateForUser(currentUser);
  }, [currentUser, hydrateForUser]);

  const login = useCallback(
    async (
      email: string,
      password: string
    ): Promise<{ user: UserAccount | null; error?: string }> => {
      try {
        const auth = await waterIssueService.login(email, password);
        setCurrentUser(auth.user);
        await hydrateForUser(auth.user);
        return { user: auth.user };
      } catch (err) {
        return { user: null, error: parseApiError(err, 'Invalid email or password.') };
      }
    },
    [hydrateForUser]
  );

  const logout = useCallback(async () => {
    try {
      await waterIssueService.logout();
    } catch {
      // Token cleared in finally block
    } finally {
      setCurrentUser(null);
      clearWorkspaceState();
    }
  }, [clearWorkspaceState]);

  const submitReport = useCallback(
    async (dto: CreateWaterIssueDTO): Promise<WaterIssue | null> => {
      try {
        const created = await waterIssueService.createReport(dto);
        setReports((prev) => [created, ...prev.filter((r) => r.id !== created.id)]);
        waterIssueService.getNotifications().then(setNotifications).catch(() => {});
        addToast({
          type: 'success',
          title: `Report ${created.id} Submitted`,
          message: `Initial status: SUBMITTED. Suggested priority: ${created.suggestedPriority}.`,
        });
        return created;
      } catch (err) {
        addToast({
          type: 'error',
          title: 'Could Not Submit Report',
          message: parseApiError(err),
        });
        return null;
      }
    },
    [addToast]
  );

  const updateReportStatus = useCallback(
    async (reportId: string, status: IssueStatus, note?: string): Promise<boolean> => {
      try {
        const updated = await waterIssueService.updateReportStatus(reportId, status, note);
        setReports((prev) => prev.map((r) => (r.id === reportId ? updated : r)));
        addToast({ type: 'success', title: `Report ${reportId} updated` });
        return true;
      } catch (err) {
        addToast({
          type: 'error',
          title: 'Status Update Failed',
          message: parseApiError(err),
        });
        return false;
      }
    },
    [addToast]
  );

  const updateReportPriority = useCallback(
    async (reportId: string, priority: PriorityLevel, reason: string): Promise<boolean> => {
      try {
        const updated = await waterIssueService.updateReportPriority(reportId, priority, reason);
        setReports((prev) => prev.map((r) => (r.id === reportId ? updated : r)));
        if (currentUser?.role === 'COORDINATOR') {
          waterIssueService.getDashboardStats().then(setDashboardStats).catch(() => {});
          waterIssueService.getServiceAnalytics().then(setServiceAnalytics).catch(() => {});
        }
        addToast({
          type: 'success',
          title: `Priority set to ${priority}`,
          message: `Live map marker and triage queue updated for ${reportId}.`,
        });
        return true;
      } catch (err) {
        addToast({
          type: 'error',
          title: 'Priority Update Failed',
          message: parseApiError(err),
        });
        return false;
      }
    },
    [currentUser, addToast]
  );

  const createTechnician = useCallback(
    async (
      dto: CreateTechnicianDTO
    ): Promise<{ ok: boolean; error?: string; technician?: TechnicianProfile }> => {
      try {
        const created = await waterIssueService.createTechnician(dto);
        setTechnicians((prev) => [created, ...prev]);
        addToast({
          type: 'success',
          title: `Technician ${created.name} Added`,
          message: `ID ${created.id} created and immediately available for Work Order assignment.`,
        });
        return { ok: true, technician: created };
      } catch (err) {
        const msg = parseApiError(err, 'Could not create technician.');
        return { ok: false, error: msg };
      }
    },
    [addToast]
  );

  const updateTechnician = useCallback(
    async (id: string, dto: UpdateTechnicianDTO): Promise<{ ok: boolean; error?: string }> => {
      try {
        const updated = await waterIssueService.updateTechnician(id, dto);
        setTechnicians((prev) => prev.map((t) => (t.id === id ? updated : t)));
        addToast({
          type: 'success',
          title: `Updated ${updated.fullName}`,
          message: 'Technician profile and credentials updated.',
        });
        return { ok: true };
      } catch (err) {
        return { ok: false, error: parseApiError(err, 'Could not update technician.') };
      }
    },
    [addToast]
  );

  const toggleTechnicianActive = useCallback(
    async (id: string) => {
      try {
        const updated = await waterIssueService.toggleTechnicianActive(id);
        setTechnicians((prev) => prev.map((t) => (t.id === id ? updated : t)));
        addToast({
          type: updated.active ? 'success' : 'warning',
          title: `${updated.fullName} ${updated.active ? 'Activated' : 'Deactivated'}`,
          message: updated.active
            ? 'Technician can now sign in and receive work orders.'
            : 'Technician login and new work order assignment suspended.',
        });
      } catch (err) {
        addToast({
          type: 'error',
          title: 'Account Update Failed',
          message: parseApiError(err),
        });
      }
    },
    [addToast]
  );

  const assignTechnician = useCallback(
    async (
      reportId: string,
      technicianId: string,
      targetCompletionDate: string,
      note?: string
    ): Promise<boolean> => {
      try {
        const updatedReport = await waterIssueService.assignTechnician(
          reportId,
          technicianId,
          targetCompletionDate,
          note
        );
        setReports((prev) => prev.map((r) => (r.id === reportId ? updatedReport : r)));
        if (currentUser) {
          await hydrateForUser(currentUser);
        }
        addToast({
          type: 'success',
          title: `${updatedReport.workOrderId || 'Work Order'} Assigned`,
          message: `${updatedReport.assignedTechnicianName || 'Technician'} assigned to ${reportId}.`,
        });
        return true;
      } catch (err) {
        addToast({
          type: 'error',
          title: 'Technician Assignment Failed',
          message: parseApiError(err),
        });
        return false;
      }
    },
    [currentUser, hydrateForUser, addToast]
  );

  const linkDuplicateReport = useCallback(
    async (duplicateId: string, canonicalId: string): Promise<boolean> => {
      try {
        await waterIssueService.linkDuplicate(duplicateId, canonicalId);
        if (currentUser) {
          await hydrateForUser(currentUser);
        }
        addToast({
          type: 'info',
          title: `Linked ${duplicateId} → ${canonicalId}`,
          message: 'Original report preserved; workflow synchronized with canonical repair.',
        });
        return true;
      } catch (err) {
        addToast({
          type: 'error',
          title: 'Duplicate Linking Failed',
          message: parseApiError(err),
        });
        return false;
      }
    },
    [currentUser, hydrateForUser, addToast]
  );

  const addRepairEvidence = useCallback(
    async (payload: {
      workOrderId: string;
      issueId: string;
      evidenceType: EvidenceType;
      file?: File;
      imageUrl?: string;
      description?: string;
    }): Promise<RepairEvidence | null> => {
      try {
        let created: RepairEvidence;
        if (payload.file) {
          created = await waterIssueService.uploadRepairEvidenceFile(
            payload.workOrderId,
            payload.evidenceType,
            payload.file,
            payload.description
          );
        } else if (payload.imageUrl) {
          created = await waterIssueService.addRepairEvidenceUrl(
            payload.workOrderId,
            payload.evidenceType,
            payload.imageUrl,
            payload.description
          );
        } else {
          throw new Error('No photograph file provided.');
        }

        setRepairEvidence((prev) => [...prev, created]);
        const [wos, mapReps] = await Promise.all([
          waterIssueService.getWorkOrders(),
          waterIssueService.getMapReports(),
        ]);
        setWorkOrders(wos);
        setReports(mapReps);

        addToast({
          type: 'success',
          title:
            payload.evidenceType === 'BEFORE_REPAIR'
              ? 'Before-Repair Photo Uploaded'
              : 'After-Repair Photo Uploaded',
          message: `Associated with ${payload.workOrderId} at ${new Date(
            created.uploadedAt
          ).toLocaleTimeString()}.`,
        });
        return created;
      } catch (err) {
        addToast({
          type: 'error',
          title: 'Evidence Upload Failed',
          message: parseApiError(err),
        });
        return null;
      }
    },
    [addToast]
  );

  const removeRepairEvidence = useCallback(
    async (evidenceId: string) => {
      try {
        await waterIssueService.removeRepairEvidence(evidenceId);
        setRepairEvidence((prev) => prev.filter((e) => e.id !== evidenceId));
        const wos = await waterIssueService.getWorkOrders();
        setWorkOrders(wos);
        addToast({ type: 'info', title: 'Photograph removed from evidence list.' });
      } catch (err) {
        addToast({
          type: 'error',
          title: 'Could Not Remove Photograph',
          message: parseApiError(err),
        });
      }
    },
    [addToast]
  );

  const advanceWorkOrder = useCallback(
    async (
      workOrderId: string,
      payload: {
        nextStatus: WorkOrder['status'];
        progressPercent: number;
        inspectionNotes?: string;
        repairNotes?: string;
        materialsUsed?: string;
        resolutionNotes?: string;
        completionTimestamp?: string;
        beforePhotoUrl?: string;
        afterPhotoUrl?: string;
      }
    ): Promise<boolean> => {
      try {
        const updatedWo = await waterIssueService.advanceWorkOrder(workOrderId, payload);
        if (currentUser) {
          await hydrateForUser(currentUser);
        } else {
          setWorkOrders((prev) => prev.map((w) => (w.id === workOrderId ? updatedWo : w)));
        }
        addToast({
          type: 'success',
          title: `${workOrderId} → ${payload.nextStatus.replace('_', ' ')}`,
          message:
            payload.nextStatus === 'RESOLVED'
              ? 'Repair evidence saved, citizen notified, and map marker updated to Resolved.'
              : 'Progress synchronized with coordinator and citizen views.',
        });
        return true;
      } catch (err) {
        addToast({
          type: 'error',
          title: 'Work Order Update Failed',
          message: parseApiError(err),
        });
        return false;
      }
    },
    [currentUser, hydrateForUser, addToast]
  );

  const submitCitizenFeedback = useCallback(
    async (reportId: string, feedback: CitizenFeedback): Promise<boolean> => {
      try {
        const updated = await waterIssueService.submitFeedback(reportId, feedback);
        setReports((prev) => prev.map((r) => (r.id === reportId ? updated : r)));
        addToast({
          type: 'success',
          title: 'Thank you for your feedback',
          message: `Rating saved for report ${reportId}.`,
        });
        return true;
      } catch (err) {
        addToast({
          type: 'error',
          title: 'Feedback Submission Failed',
          message: parseApiError(err),
        });
        return false;
      }
    },
    [addToast]
  );

  const reopenReport = useCallback(
    async (reportId: string, reason: string): Promise<boolean> => {
      try {
        const updated = await waterIssueService.reopenReport(reportId, reason);
        setReports((prev) => prev.map((r) => (r.id === reportId ? updated : r)));
        addToast({
          type: 'warning',
          title: `Report ${reportId} Reopened`,
          message: 'Status returned to Under Review and active priority marker restored on the map.',
        });
        return true;
      } catch (err) {
        addToast({
          type: 'error',
          title: 'Reopen Request Failed',
          message: parseApiError(err),
        });
        return false;
      }
    },
    [addToast]
  );

  const markNotificationRead = useCallback(async (id: string) => {
    try {
      await waterIssueService.markNotificationRead(id);
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
    } catch {
      // Ignore silent read update failure
    }
  }, []);

  const markAllNotificationsRead = useCallback(async () => {
    try {
      await waterIssueService.markAllNotificationsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    } catch {
      // Ignore silent read update failure
    }
  }, []);

  const resetDemo = useCallback(async () => {
    await refreshWorkspaceData();
    addToast({
      type: 'info',
      title: 'Server Records Synchronized',
      message: 'Reloaded latest water-loss reports, work orders, and technicians from MySQL.',
    });
  }, [refreshWorkspaceData, addToast]);

  return (
    <AquaNovaContext.Provider
      value={{
        currentUser,
        authLoading,
        isLoading,
        reports,
        workOrders,
        technicians,
        repairEvidence,
        notifications,
        dashboardStats,
        serviceAnalytics,
        toasts,
        login,
        logout,
        refreshWorkspaceData,
        addToast,
        dismissToast,
        submitReport,
        updateReportStatus,
        updateReportPriority,
        createTechnician,
        updateTechnician,
        toggleTechnicianActive,
        assignTechnician,
        linkDuplicateReport,
        addRepairEvidence,
        removeRepairEvidence,
        advanceWorkOrder,
        submitCitizenFeedback,
        reopenReport,
        markNotificationRead,
        markAllNotificationsRead,
        resetDemo,
      }}
    >
      {children}
    </AquaNovaContext.Provider>
  );
};

export function useAquaNova(): AquaNovaContextValue {
  const ctx = useContext(AquaNovaContext);
  if (!ctx) {
    throw new Error('useAquaNova must be used inside AquaNovaProvider');
  }
  return ctx;
}
