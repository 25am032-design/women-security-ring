export type RingState =
  | 'IDLE'
  | 'HOLDING'
  | 'FALL_CHECK'
  | 'ACTIVE_ALERT';

export type CallStatus =
  | 'STANDBY'
  | 'SEQUENCE_ACTIVE'
  | 'ANSWERED_CONFIRMED'
  | 'SEQUENCE_COMPLETED';

export type CallAttemptStatus =
  | 'PENDING'
  | 'COUNTDOWN'
  | 'DIALER_REQUESTED'
  | 'ANSWERED_CONFIRMED'
  | 'REJECTED'
  | 'BUSY'
  | 'UNAVAILABLE'
  | 'SKIPPED_ANSWERED'
  | 'CANCELLED';

export interface CallAttempt {
  sequenceIndex: 1 | 2 | 3;
  label: string;
  number: string;
  status: CallAttemptStatus;
  statusDetail: string;
  initiatedAt: string | null;
  delayBeforeSec: number;
}

export type VoiceStatus = 'STANDBY' | 'SPEAKING' | 'COMPLETED' | 'MUTED_SILENT';

export type GpsSourceMode =
  | 'INACTIVE'
  | 'ACQUIRING'
  | 'REAL_BROWSER_GPS'
  | 'PERMISSION_DENIED'
  | 'UNAVAILABLE'
  | 'TIMEOUT'
  | 'UNSUPPORTED';

export interface GpsPoint {
  x: number;
  y: number;
  lat: number;
  lng: number;
  acc: number;
  timestamp: number;
}

export interface RealGpsData {
  lat: number;
  lng: number;
  acc: number;
  updatedAt: number;
  heading?: number | null;
  speed?: number | null;
}

export interface LogEntry {
  id: string;
  elapsedSec: number;
  timestampLabel: string;
  message: string;
  severity: 'info' | 'warn' | 'critical' | 'success';
}

export interface CallLogSummary {
  sequenceIndex: 1 | 2 | 3;
  number: string;
  status: CallAttemptStatus;
  timestamp: string;
}

export interface IncidentRecord {
  id: string;
  timestamp: string;
  trigger: string;
  outcome: 'DISPATCHED' | 'CANCELLED' | 'FALL_CLEARED' | 'CALL_ANSWERED';
  targetNumber: string;
  locationLabel: string;
  latitude?: number | null;
  longitude?: number | null;
  accuracyMeters?: number | null;
  googleMapsLink?: string;
  silentMode: boolean;
  callAttempts?: CallLogSummary[];
}

export interface TimelineStage {
  id: string;
  label: string;
  detail: string;
  status: 'pending' | 'active' | 'done';
}

export interface ContactsState {
  emergencyNumber: string; // Call 1 (default: 8825410442)
  emergencyNumber2: string; // Call 2 (2s after Call 1)
  emergencyNumber3: string; // Call 3 (3s after Call 2)
  contact1: string; // SMS Contact 1
  contact2: string; // SMS Contact 2
  contact3: string; // SMS Contact 3
  telephonyWebhookUrl: string; // Optional authorized backend telephony & live-location endpoint
}
