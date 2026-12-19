export type UserRole = 'CITIZEN' | 'COORDINATOR' | 'TECHNICIAN';

export type IssueCategory =
  | 'PIPELINE_LEAKAGE'
  | 'PUBLIC_TAP_LEAKAGE'
  | 'OVERFLOWING_WATER_TANK'
  | 'BROKEN_PIPELINE'
  | 'WATER_WASTAGE'
  | 'OTHER';

export type PriorityLevel = 'HIGH' | 'MEDIUM' | 'LOW';

export type IssueStatus =
  | 'SUBMITTED'
  | 'UNDER_REVIEW'
  | 'ASSIGNED'
  | 'ACCEPTED'
  | 'INSPECTING'
  | 'IN_PROGRESS'
  | 'RESOLVED';

export type AffectedFacility =
  | 'NONE'
  | 'HOSPITAL'
  | 'SCHOOL'
  | 'TRANSIT_HUB'
  | 'RESIDENTIAL_BLOCK'
  | 'PUBLIC_PARK';

export type ReportedSeverity = 'CRITICAL' | 'MODERATE' | 'MINOR' | 'UNSURE';

export type TechnicianAvailability = 'AVAILABLE' | 'BUSY' | 'OFF_DUTY';

export type EvidenceType = 'BEFORE_REPAIR' | 'AFTER_REPAIR';

export interface RepairEvidence {
  id: string;
  workOrderId: string;
  issueId: string;
  technicianId: string;
  technicianName?: string;
  evidenceType: EvidenceType;
  imageUrl: string;
  description?: string;
  uploadedAt: string;
}

export interface UserAccount {
  id: string;
  fullName: string;
  email: string;
  password?: string;
  role: UserRole;
  phone: string;
  area: string;
  title?: string;
  active?: boolean;
}

export interface TechnicianProfile {
  id: string;
  userId: string;
  name: string;
  fullName: string;
  email: string;
  phone: string;
  passwordHash?: string;
  assignedArea: string;
  area: string;
  specialization: string;
  specialty: string;
  availabilityStatus: TechnicianAvailability;
  availability: TechnicianAvailability;
  active: boolean;
  maxConcurrentJobs: number;
  assignedOrdersCount?: number;
  activeJobsCount?: number;
  completedJobsCount?: number;
  createdAt?: string;
}

export interface CreateTechnicianDTO {
  name: string;
  email: string;
  phone: string;
  password: string;
  assignedArea: string;
  specialization: string;
  availabilityStatus: TechnicianAvailability;
}

export interface UpdateTechnicianDTO {
  name: string;
  email: string;
  phone: string;
  password?: string;
  assignedArea: string;
  specialization: string;
  availabilityStatus: TechnicianAvailability;
  active: boolean;
}

export interface ActivityHistoryEntry {
  id: string;
  reportId: string;
  timestamp: string;
  actorId: string;
  actorName: string;
  actorRole: UserRole | 'SYSTEM';
  actionType:
    | 'REPORT_CREATED'
    | 'PRIORITY_SUGGESTED'
    | 'PRIORITY_UPDATED'
    | 'STATUS_CHANGED'
    | 'TECHNICIAN_ASSIGNED'
    | 'TECHNICIAN_REASSIGNED'
    | 'DUPLICATE_LINKED'
    | 'INSPECTION_LOGGED'
    | 'EVIDENCE_UPLOADED'
    | 'REPAIR_PROGRESS'
    | 'RESOLVED'
    | 'FEEDBACK_SUBMITTED'
    | 'REOPEN_REQUESTED';
  summary: string;
  details?: string;
  previousValue?: string;
  newValue?: string;
}

export interface AssignmentRecord {
  id: string;
  technicianId: string;
  technicianName: string;
  assignedBy: string;
  assignedAt: string;
  targetCompletionDate: string;
  note?: string;
}

export interface WorkOrder {
  id: string;
  reportId: string;
  technicianId: string;
  technicianName: string;
  assignedById: string;
  assignedByName: string;
  assignedAt: string;
  targetCompletionDate: string;
  status: 'ASSIGNED' | 'ACCEPTED' | 'INSPECTING' | 'IN_PROGRESS' | 'RESOLVED';
  progressPercent: number;
  inspectionNotes?: string;
  repairNotes?: string;
  materialsUsed?: string;
  resolutionNotes?: string;
  completionTimestamp?: string;
  beforePhotoUrl?: string;
  afterPhotoUrl?: string;
  acceptedAt?: string;
  startedAt?: string;
  completedAt?: string;
  assignmentHistory: AssignmentRecord[];
}

export interface CitizenFeedback {
  rating: number;
  comment: string;
  satisfactionStatus: 'VERY_SATISFIED' | 'SATISFIED' | 'NEUTRAL' | 'UNSATISFIED';
  submittedAt: string;
}

export interface ReopenRequest {
  id: string;
  requestedAt: string;
  requestedBy: string;
  reason: string;
}

export interface WaterIssue {
  id: string;
  category: IssueCategory;
  description: string;
  area: string;
  address: string;
  latitude: number;
  longitude: number;
  affectedFacility: AffectedFacility;
  reportedSeverity: ReportedSeverity;
  observedDate: string;
  observedTime: string;
  photoUrl?: string;
  reporterId: string;
  reporterName: string;
  reporterEmail: string;
  reporterPhone: string;
  submittedAt: string;
  updatedAt: string;
  suggestedPriority: PriorityLevel;
  suggestedPriorityScore: number;
  suggestedPriorityReasons: string[];
  finalPriority: PriorityLevel;
  priorityOverridden: boolean;
  priorityOverrideReason?: string;
  status: IssueStatus;
  coordinatorNotes?: string;
  assignedTechnicianId?: string;
  assignedTechnicianName?: string;
  workOrderId?: string;
  isDuplicate: boolean;
  canonicalReportId?: string;
  linkedDuplicateIds: string[];
  reopenCount: number;
  reopenHistory: ReopenRequest[];
  feedback?: CitizenFeedback;
  activityHistory: ActivityHistoryEntry[];
}

export interface NotificationItem {
  id: string;
  targetRole: UserRole | 'ALL';
  targetUserId?: string;
  reportId?: string;
  title: string;
  message: string;
  createdAt: string;
  read: boolean;
  level: 'INFO' | 'WARNING' | 'CRITICAL' | 'SUCCESS';
}

export interface DuplicateCandidate {
  candidateReport: WaterIssue;
  similarityPercent: number;
  distanceMeters: number;
  matchReasons: string[];
}

export interface CreateWaterIssueDTO {
  category: IssueCategory;
  description: string;
  area: string;
  address: string;
  latitude: number;
  longitude: number;
  affectedFacility: AffectedFacility;
  reportedSeverity: ReportedSeverity;
  observedDate: string;
  observedTime: string;
  photoUrl?: string;
}

export const CATEGORY_LABELS: Record<IssueCategory, string> = {
  PIPELINE_LEAKAGE: 'Pipeline Leakage',
  PUBLIC_TAP_LEAKAGE: 'Public Tap Leakage',
  OVERFLOWING_WATER_TANK: 'Overflowing Water Tank',
  BROKEN_PIPELINE: 'Broken Pipeline',
  WATER_WASTAGE: 'Water Wastage',
  OTHER: 'Other',
};

export const STATUS_LABELS: Record<IssueStatus, string> = {
  SUBMITTED: 'Submitted',
  UNDER_REVIEW: 'Under Review',
  ASSIGNED: 'Assigned',
  ACCEPTED: 'Accepted',
  INSPECTING: 'Inspecting',
  IN_PROGRESS: 'In Progress',
  RESOLVED: 'Resolved',
};

export const FACILITY_LABELS: Record<AffectedFacility, string> = {
  NONE: 'Standard Street / General Public Area',
  HOSPITAL: 'Hospital / Medical Center',
  SCHOOL: 'School / University Campus',
  TRANSIT_HUB: 'Transit Station / Civic Hub',
  RESIDENTIAL_BLOCK: 'Dense Residential Block',
  PUBLIC_PARK: 'Public Park / Garden',
};

export const PRIORITY_COLORS: Record<PriorityLevel | 'RESOLVED', string> = {
  HIGH: '#DC2626',
  MEDIUM: '#F59E0B',
  LOW: '#16A34A',
  RESOLVED: '#2563EB',
};

export const MUNICIPAL_AREAS = [
  'Harbor District',
  'Northgate Ward',
  'Central Civic Plaza',
  'Eastside Industrial',
  'Riverside Commons',
  'Westbrook Heights',
];
