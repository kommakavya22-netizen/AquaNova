import axios, { AxiosError } from 'axios';

export const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api/v1'
).replace(/\/+$/, '');

export const JWT_STORAGE_KEY = 'aquanova_jwt_token';

/**
 * Resolve backend origin for relative media URLs such as `/api/v1/files/<id>.jpg`.
 * Preserves local Vite static assets (`/src/assets/...`), data URLs, and absolute URLs.
 */
export function resolveMediaUrl(url?: string): string | undefined {
  if (!url) return undefined;
  const trimmed = url.trim();
  if (!trimmed) return undefined;

  if (
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('data:') ||
    trimmed.startsWith('blob:')
  ) {
    return trimmed;
  }

  if (trimmed.startsWith('/api/')) {
    try {
      const parsed = new URL(API_BASE_URL);
      return `${parsed.origin}${trimmed}`;
    } catch {
      return trimmed;
    }
  }

  return trimmed;
}

interface SpringProblemDetail {
  title?: string;
  detail?: string;
  status?: number;
  message?: string;
  missingItems?: string[];
  fieldErrors?: Record<string, string>;
}

/**
 * Parse Spring Boot ProblemDetail, HTTP status codes, validation errors, and network failures
 * into a clean user-facing error message.
 */
export function parseApiError(error: unknown, fallback = 'Request failed. Please try again.'): string {
  if (!axios.isAxiosError(error)) {
    if (error instanceof Error && error.message) return error.message;
    return fallback;
  }

  const axiosErr = error as AxiosError<SpringProblemDetail>;

  if (!axiosErr.response) {
    if (axiosErr.code === 'ECONNABORTED') {
      return 'Request timed out while waiting for the AquaNova server.';
    }
    return 'Cannot reach the AquaNova server (http://localhost:8080). Verify the Spring Boot backend is running.';
  }

  const { status, data } = axiosErr.response;

  if (data?.missingItems && Array.isArray(data.missingItems) && data.missingItems.length > 0) {
    return `${data.detail || 'Missing required items:'} ${data.missingItems.join(' ')}`;
  }

  if (data?.fieldErrors && typeof data.fieldErrors === 'object') {
    const firstErrors = Object.entries(data.fieldErrors)
      .map(([field, msg]) => `${field}: ${msg}`)
      .slice(0, 3);
    if (firstErrors.length > 0) {
      return firstErrors.join(' · ');
    }
  }

  if (data?.detail) {
    return data.detail;
  }

  if (data?.message) {
    return data.message;
  }

  switch (status) {
    case 400:
      return 'Invalid request data. Please check your entries and try again.';
    case 401:
      return 'Your session has expired or credentials are invalid. Please sign in again.';
    case 403:
      return 'You do not have permission to perform this action.';
    case 404:
      return 'Requested record was not found.';
    case 409:
      return 'A conflicting record already exists.';
    case 413:
      return 'Uploaded photograph exceeds the 5 MB maximum file size.';
    case 500:
      return 'Server encountered an unexpected error while processing your request.';
    default:
      return fallback;
  }
}

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem(JWT_STORAGE_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    const status = error.response?.status;
    const requestUrl = error.config?.url || '';
    const isLoginRequest = requestUrl.includes('/auth/login');

    if (status === 401 && !isLoginRequest) {
      localStorage.removeItem(JWT_STORAGE_KEY);
      window.dispatchEvent(new CustomEvent('aquanova:unauthorized'));
    }

    return Promise.reject(error);
  }
);

export const API_ENDPOINTS = {
  AUTH_LOGIN: '/auth/login',
  AUTH_LOGOUT: '/auth/logout',
  AUTH_ME: '/auth/me',
  PUBLIC_STATS: '/public/stats',
  PUBLIC_REPORT: (id: string) => `/public/reports/${encodeURIComponent(id)}`,
  PUBLIC_REPORT_TRACKING: (id: string) => `/public/reports/${encodeURIComponent(id)}/tracking`,
  FILE_UPLOAD: '/files/upload',
  REPORTS: '/reports',
  MY_REPORTS: '/reports/my-reports',
  MAP_REPORTS: '/reports/map',
  REPORT_BY_ID: (id: string) => `/reports/${encodeURIComponent(id)}`,
  REPORT_STATUS: (id: string) => `/reports/${encodeURIComponent(id)}/status`,
  REPORT_PRIORITY: (id: string) => `/reports/${encodeURIComponent(id)}/priority`,
  REPORT_ASSIGN: (id: string) => `/reports/${encodeURIComponent(id)}/assign`,
  REPORT_DUPLICATES: (id: string) => `/reports/${encodeURIComponent(id)}/duplicates`,
  REPORT_FEEDBACK: (id: string) => `/reports/${encodeURIComponent(id)}/feedback`,
  REPORT_REOPEN: (id: string) => `/reports/${encodeURIComponent(id)}/reopen`,
  REPORT_EVIDENCE: (id: string) => `/reports/${encodeURIComponent(id)}/evidence`,
  WORK_ORDERS: '/work-orders',
  WORK_ORDER_BY_ID: (id: string) => `/work-orders/${encodeURIComponent(id)}`,
  WORK_ORDER_STATUS: (id: string) => `/work-orders/${encodeURIComponent(id)}/status`,
  WORK_ORDER_EVIDENCE: (id: string) => `/work-orders/${encodeURIComponent(id)}/evidence`,
  REPAIR_EVIDENCE: '/repair-evidence',
  EVIDENCE_BY_ID: (id: string) => `/repair-evidence/${encodeURIComponent(id)}`,
  TECHNICIANS: '/technicians',
  TECHNICIAN_ME: '/technicians/me',
  TECHNICIAN_BY_ID: (id: string) => `/technicians/${encodeURIComponent(id)}`,
  TECHNICIAN_TOGGLE_ACTIVE: (id: string) => `/technicians/${encodeURIComponent(id)}/toggle-active`,
  TECHNICIAN_WORK_ORDERS: (id: string) => `/technicians/${encodeURIComponent(id)}/work-orders`,
  ANALYTICS_DASHBOARD: '/analytics/dashboard',
  ANALYTICS_SERVICE: '/analytics/service',
  NOTIFICATIONS: '/notifications',
  NOTIFICATION_READ: (id: string) => `/notifications/${encodeURIComponent(id)}/read`,
  NOTIFICATIONS_READ_ALL: '/notifications/read-all',
};
