export type AlertType = 'NEED_HELP' | 'COME_HERE' | 'CALL_ME' | "I'M_OKAY";

export type AlertStatus = 'PENDING' | 'ACKNOWLEDGED' | 'RESPONDING' | 'RESOLVED';

export type AlertResponse = 'ACKNOWLEDGE' | "I'M_COMING" | 'CALLING_YOU_NOW' | "I'VE_SEEN_THIS";

export interface Alert {
  id: string;
  type: AlertType;
  message: string;
  status: AlertStatus;
  created_at: string;
  acknowledged_at: string | null;
  resolved_at: string | null;
  response: AlertResponse | null;
  response_message: string | null;
}

export interface AlertEvent {
  id: string;
  alert_id: string;
  event_type: string;
  event_message: string | null;
  created_at: string;
}

export interface DeviceStatus {
  id: string;
  device_name: string;
  last_seen_at: string;
  connection_status: 'connected' | 'reconnecting' | 'disconnected';
  updated_at: string;
}

export interface CreateAlertRequest {
  token: string;
  type: AlertType;
  message: string;
}

export interface CreateAlertResponse {
  alertId: string;
  status: string;
  message: string;
}

export interface AlertStatusResponse {
  id: string;
  type: AlertType;
  message: string;
  status: AlertStatus;
  response: AlertResponse | null;
  response_message: string | null;
  acknowledged_at: string | null;
  resolved_at: string | null;
  created_at: string;
}

export interface ApiError {
  error: string;
  message?: string;
}

export interface Greeting {
  greeting: string;
}

export type AlertTypeConfig = {
  label: string;
  message: string;
  color: string;
  icon: string;
};

