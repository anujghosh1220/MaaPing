const API_BASE = import.meta.env.VITE_APP_URL || '';

const HEADERS = {
  'Content-Type': 'application/json',
} as const;

export async function apiRequest<T>(
  input: RequestInfo | URL,
  init?: RequestInit
): Promise<T> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 10000);

  try {
    const response = await fetch(input, {
      ...init,
      headers: { ...HEADERS, ...init?.headers },
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      const errorBody = await response.json().catch(() => ({}));
      throw new Error(errorBody.error || `HTTP ${response.status}`);
    }

    return (await response.json()) as T;
  } finally {
    clearTimeout(timeoutId);
  }
}

export interface MomAlertRequest {
  token: string;
  type: string;
  message: string;
}

export interface MomStatusResponse {
  id: string;
  type: string;
  message: string;
  status: string;
  response: string | null;
  response_message: string | null;
  acknowledged_at: string | null;
  resolved_at: string | null;
  created_at: string;
}

export interface AlertHistoryItem {
  id: string;
  type: string;
  message: string;
  status: string;
  created_at: string;
  acknowledged_at: string | null;
  resolved_at: string | null;
  response: string | null;
  response_message: string | null;
}

export interface UpdateAlertRequest {
  response: string;
  status: string;
  response_message?: string;
}

export interface LoginRequest {
  username: string;
  password: string;
}

export interface LoginResponse {
  message: string;
}

export interface SessionResponse {
  authenticated: boolean;
  user?: string;
}

export interface HistoryResponse {
  alerts: AlertHistoryItem[];
  total: number;
  page: number;
  limit: number;
  hasMore: boolean;
}

export async function sendMomAlert(
  token: string,
  type: string,
  message: string
): Promise<{ alertId: string; status: string; message: string }> {
  return apiRequest(`${API_BASE}/api/alerts`, {
    method: 'POST',
    headers: { 'X-Mom-Token': token },
    body: JSON.stringify({ token, type, message }),
  });
}

export async function getMomAlertStatus(token: string): Promise<MomStatusResponse> {
  return apiRequest(`${API_BASE}/api/alerts/status`, {
    method: 'GET',
    headers: { 'X-Mom-Token': token },
  });
}

export async function getAlertHistory(): Promise<HistoryResponse> {
  return apiRequest(`${API_BASE}/api/alerts`, {
    method: 'GET',
    credentials: 'include',
  });
}

export async function updateAlert(
  alertId: string,
  data: UpdateAlertRequest
): Promise<void> {
  return apiRequest(`${API_BASE}/api/alerts/${alertId}`, {
    method: 'PATCH',
    body: JSON.stringify(data),
    credentials: 'include',
  });
}

export async function loginUser(
  username: string,
  password: string
): Promise<LoginResponse> {
  return apiRequest(`${API_BASE}/api/auth/login`, {
    method: 'POST',
    body: JSON.stringify({ username, password }),
    credentials: 'include',
  });
}

export async function logoutUser(): Promise<{ message: string }> {
  return apiRequest(`${API_BASE}/api/auth/logout`, {
    method: 'POST',
    credentials: 'include',
  });
}

export async function checkSession(): Promise<SessionResponse> {
  return apiRequest(`${API_BASE}/api/auth/session`, {
    method: 'GET',
    credentials: 'include',
  });
}

export async function healthCheck(): Promise<{ status: string; timestamp: string; redis: string }> {
  return apiRequest(`${API_BASE}/api/health`, {
    method: 'GET',
  });
}
