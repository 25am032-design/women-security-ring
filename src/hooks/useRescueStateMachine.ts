import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CallAttempt,
  CallAttemptStatus,
  CallLogSummary,
  CallStatus,
  ContactsState,
  GpsPoint,
  GpsSourceMode,
  IncidentRecord,
  LogEntry,
  RealGpsData,
  RingState,
  TimelineStage,
  VoiceStatus,
} from '../types/rescue';
import {
  cancelEmergencyVoice,
  playAlertChime,
  playHapticBuzz,
  playTone,
  SOS_VOICE_SCRIPT,
  speakEmergencyAnnouncement,
  warmUpVoices,
} from '../utils/audioHaptics';

const HOLD_DURATION_MS = 3000;
const FALL_WINDOW_SEC = 8;
const DEFAULT_EMERGENCY_NUMBER = '8825410442';

function formatClockTime(date = new Date()): string {
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

function sanitizeDialNumber(raw: string): string {
  return raw.replace(/[^\d+*#]/g, '');
}

export function buildGoogleMapsLink(lat: number, lng: number): string {
  return `https://www.google.com/maps?q=${lat.toFixed(6)},${lng.toFixed(6)}`;
}

function loadStoredContacts(): ContactsState {
  try {
    return {
      emergencyNumber: localStorage.getItem('rr_emergency_num') || DEFAULT_EMERGENCY_NUMBER,
      emergencyNumber2: localStorage.getItem('rr_emergency_num2') || '',
      emergencyNumber3: localStorage.getItem('rr_emergency_num3') || '',
      contact1: localStorage.getItem('rr_ph1') || '',
      contact2: localStorage.getItem('rr_ph2') || '',
      contact3: localStorage.getItem('rr_ph3') || '',
      telephonyWebhookUrl: localStorage.getItem('rr_webhook_url') || '',
    };
  } catch {
    return {
      emergencyNumber: DEFAULT_EMERGENCY_NUMBER,
      emergencyNumber2: '',
      emergencyNumber3: '',
      contact1: '',
      contact2: '',
      contact3: '',
      telephonyWebhookUrl: '',
    };
  }
}

function loadStoredIncidents(): IncidentRecord[] {
  try {
    const raw = localStorage.getItem('rr_incidents');
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function createInitialCallSequence(c: ContactsState): CallAttempt[] {
  return [
    {
      sequenceIndex: 1,
      label: 'Primary Emergency',
      number: (c.emergencyNumber || DEFAULT_EMERGENCY_NUMBER).trim(),
      status: 'PENDING',
      statusDetail: 'Immediate on SOS activation (0s)',
      initiatedAt: null,
      delayBeforeSec: 0,
    },
    {
      sequenceIndex: 2,
      label: 'Secondary Emergency',
      number: c.emergencyNumber2.trim(),
      status: 'PENDING',
      statusDetail: 'Queued 2s after Call 1',
      initiatedAt: null,
      delayBeforeSec: 2,
    },
    {
      sequenceIndex: 3,
      label: 'Tertiary Emergency',
      number: c.emergencyNumber3.trim(),
      status: 'PENDING',
      statusDetail: 'Queued 3s after Call 2',
      initiatedAt: null,
      delayBeforeSec: 3,
    },
  ];
}

export function useRescueStateMachine() {
  const [contacts, setContacts] = useState<ContactsState>(loadStoredContacts);
  const [ringState, setRingState] = useState<RingState>('IDLE');
  const [statusTitle, setStatusTitle] = useState('Standby · Ring Armed');
  const [statusHint, setStatusHint] = useState(
    'Press and hold the SOS button for 3.0 seconds to initiate the 3-step emergency call sequence.',
  );
  const [holdProgress, setHoldProgress] = useState(0);
  const [countdownSec, setCountdownSec] = useState<number | null>(null);
  const [triggerSource, setTriggerSource] = useState<string>('3-Second SOS Hold');

  // Hardware & Telemetry States
  const [battery, setBattery] = useState<number>(100);
  const [charging, setCharging] = useState<boolean>(false);
  const [silentMode, setSilentMode] = useState<boolean>(false);
  const [gpsStatusText, setGpsStatusText] = useState<string>('Inactive');
  const [gpsActive, setGpsActive] = useState<boolean>(false);
  const [lteStatusText, setLteStatusText] = useState<string>('Standby');
  const [lteActive, setLteActive] = useState<boolean>(false);
  const [micOpen, setMicOpen] = useState<boolean>(false);
  const [speakerOpen, setSpeakerOpen] = useState<boolean>(false);
  const [buzzKey, setBuzzKey] = useState<number>(0);

  // Multi-Call Sequence States
  const [callStatus, setCallStatus] = useState<CallStatus>('STANDBY');
  const [callAttempts, setCallAttempts] = useState<CallAttempt[]>(() =>
    createInitialCallSequence(loadStoredContacts()),
  );
  const [activeCallIndex, setActiveCallIndex] = useState<1 | 2 | 3 | null>(null);
  const [nextCallCountdown, setNextCallCountdown] = useState<number | null>(null);
  const [webhookStatus, setWebhookStatus] = useState<string>('');

  // AI Voice States
  const [voiceStatus, setVoiceStatus] = useState<VoiceStatus>('STANDBY');
  const [activeVoiceName, setActiveVoiceName] = useState<string>('');
  const [showActivationScreen, setShowActivationScreen] = useState<boolean>(false);
  const [shareLink, setShareLink] = useState<string>('');
  const [notifiedContacts, setNotifiedContacts] = useState<[boolean, boolean, boolean]>([
    false,
    false,
    false,
  ]);

  // Real Browser GPS & Sensors
  const [gpsMode, setGpsMode] = useState<GpsSourceMode>('INACTIVE');
  const [realGps, setRealGps] = useState<RealGpsData | null>(null);
  const [gpsMessage, setGpsMessage] = useState<string>(
    'Detecting browser GPS location permissions…',
  );
  const [locationShareFeedback, setLocationShareFeedback] = useState<string>('');
  const [motionEnabled, setMotionEnabled] = useState<boolean>(false);
  const [motionStatus, setMotionStatus] = useState<string>('Motion sensors inactive');
  const [lastGesture, setLastGesture] = useState<string>('None');
  const [tapCount, setTapCount] = useState<number>(0);

  // History & Logs
  const [incidents, setIncidents] = useState<IncidentRecord[]>(loadStoredIncidents);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [trail, setTrail] = useState<GpsPoint[]>([]);

  // Refs for timers & concurrency guards
  const stateRef = useRef<RingState>('IDLE');
  const silentRef = useRef<boolean>(false);
  const realGpsRef = useRef<RealGpsData | null>(null);
  const anchorGpsRef = useRef<{ lat: number; lng: number } | null>(null);
  const contactsRef = useRef<ContactsState>(contacts);
  const callSessionIdRef = useRef<number>(0);
  const activeIncidentIdRef = useRef<string | null>(null);
  const callAttemptsRef = useRef<CallAttempt[]>(callAttempts);
  const voiceTriggeredGuardRef = useRef<boolean>(false);
  const callCountdownTimerRef = useRef<number | null>(null);
  const callStepTimeoutRef = useRef<number | null>(null);
  const t0Ref = useRef<number>(Date.now());
  const holdStartRef = useRef<number>(0);
  const holdRafRef = useRef<number | null>(null);
  const lastHoldTickRef = useRef<number>(0);
  const timersRef = useRef<number[]>([]);
  const lowWarnedRef = useRef<boolean>(false);
  const tapsRef = useRef<number[]>([]);
  const shakesRef = useRef<number[]>([]);
  const lastFreeFallRef = useRef<number>(0);
  const geoWatchIdRef = useRef<number | null>(null);
  const lastWebhookLocationPostRef = useRef<number>(0);
  const shareFeedbackTimerRef = useRef<number | null>(null);

  useEffect(() => {
    warmUpVoices();
  }, []);

  useEffect(() => {
    stateRef.current = ringState;
  }, [ringState]);

  useEffect(() => {
    silentRef.current = silentMode;
  }, [silentMode]);

  useEffect(() => {
    realGpsRef.current = realGps;
  }, [realGps]);

  useEffect(() => {
    contactsRef.current = contacts;
    if (stateRef.current === 'IDLE') {
      const fresh = createInitialCallSequence(contacts);
      callAttemptsRef.current = fresh;
      setCallAttempts(fresh);
    }
  }, [contacts]);

  const addLog = useCallback((message: string, severity: LogEntry['severity'] = 'info') => {
    const elapsedSec = Math.round((Date.now() - t0Ref.current) / 1000);
    const entry: LogEntry = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      elapsedSec,
      timestampLabel: formatClockTime(),
      message,
      severity,
    };
    setLogs((prev) => [entry, ...prev].slice(0, 70));
  }, []);

  const persistIncidents = useCallback((list: IncidentRecord[]) => {
    try {
      localStorage.setItem('rr_incidents', JSON.stringify(list));
    } catch {
      // ignore storage quota
    }
  }, []);

  const attachLocationToActiveIncident = useCallback(
    (gps: RealGpsData) => {
      const incId = activeIncidentIdRef.current;
      if (!incId) return;
      const mapsUrl = buildGoogleMapsLink(gps.lat, gps.lng);
      const label = `${gps.lat.toFixed(6)}, ${gps.lng.toFixed(6)} (±${Math.round(gps.acc)}m)`;
      setIncidents((prev) => {
        const updated = prev.map((rec) =>
          rec.id === incId
            ? {
                ...rec,
                locationLabel: label,
                latitude: gps.lat,
                longitude: gps.lng,
                accuracyMeters: Math.round(gps.acc),
                googleMapsLink: mapsUrl,
              }
            : rec,
        );
        persistIncidents(updated);
        return updated;
      });
    },
    [persistIncidents],
  );

  const syncCallAttemptsToIncident = useCallback(
    (attempts: CallAttempt[], newOutcome?: IncidentRecord['outcome']) => {
      const incId = activeIncidentIdRef.current;
      if (!incId) return;
      const summaries: CallLogSummary[] = attempts
        .filter((a) => a.status !== 'PENDING' && a.status !== 'COUNTDOWN')
        .map((a) => ({
          sequenceIndex: a.sequenceIndex,
          number: a.number || 'Unconfigured',
          status: a.status,
          timestamp: a.initiatedAt || formatClockTime(),
        }));

      setIncidents((prev) => {
        const updated = prev.map((rec) =>
          rec.id === incId
            ? {
                ...rec,
                outcome: newOutcome ?? rec.outcome,
                callAttempts: summaries,
              }
            : rec,
        );
        persistIncidents(updated);
        return updated;
      });
    },
    [persistIncidents],
  );

  const createIncident = useCallback(
    (trigger: string, outcome: IncidentRecord['outcome']): string => {
      const gps = realGpsRef.current;
      const mapsUrl = gps ? buildGoogleMapsLink(gps.lat, gps.lng) : undefined;
      const locLabel = gps
        ? `${gps.lat.toFixed(6)}, ${gps.lng.toFixed(6)} (±${Math.round(gps.acc)}m)`
        : 'GPS unavailable at trigger time';
      const id = `INC-${Date.now().toString(36).toUpperCase()}`;
      const rec: IncidentRecord = {
        id,
        timestamp: new Date().toLocaleString([], {
          month: 'short',
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        }),
        trigger,
        outcome,
        targetNumber: contactsRef.current.emergencyNumber || DEFAULT_EMERGENCY_NUMBER,
        locationLabel: locLabel,
        latitude: gps ? gps.lat : null,
        longitude: gps ? gps.lng : null,
        accuracyMeters: gps ? Math.round(gps.acc) : null,
        googleMapsLink: mapsUrl,
        silentMode: silentRef.current,
        callAttempts: [],
      };
      activeIncidentIdRef.current = id;
      setIncidents((prev) => {
        const next = [rec, ...prev].slice(0, 30);
        persistIncidents(next);
        return next;
      });
      return id;
    },
    [persistIncidents],
  );

  const schedule = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms);
    timersRef.current.push(id);
    return id;
  }, []);

  const clearCallSequenceTimers = useCallback(() => {
    if (callCountdownTimerRef.current !== null) {
      clearInterval(callCountdownTimerRef.current);
      callCountdownTimerRef.current = null;
    }
    if (callStepTimeoutRef.current !== null) {
      clearTimeout(callStepTimeoutRef.current);
      callStepTimeoutRef.current = null;
    }
  }, []);

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((id) => clearTimeout(id));
    timersRef.current = [];
    clearCallSequenceTimers();
  }, [clearCallSequenceTimers]);

  const drainBattery = useCallback(
    (delta: number) => {
      setBattery((prev) => {
        const next = Math.max(5, Number((prev - delta).toFixed(1)));
        if (next < 20 && !lowWarnedRef.current) {
          lowWarnedRef.current = true;
          addLog('Low battery (<20%): haptic recharge alert triggered', 'warn');
        }
        return next;
      });
    },
    [addLog],
  );

  const triggerBuzz = useCallback(() => {
    playHapticBuzz(silentRef.current);
    setBuzzKey((k) => k + 1);
  }, []);

  const postLiveLocationUpdateToWebhook = useCallback(
    async (gps: RealGpsData, reason: 'emergency_stream' | 'manual_share') => {
      const url = contactsRef.current.telephonyWebhookUrl.trim();
      if (!url) return false;
      try {
        const res = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            event: reason === 'emergency_stream' ? 'LIVE_LOCATION_UPDATE' : 'SHARE_LIVE_LOCATION',
            source: 'RESCUE_NET_RING',
            emergencyActive: stateRef.current === 'ACTIVE_ALERT',
            incidentId: activeIncidentIdRef.current,
            location: {
              lat: gps.lat,
              lng: gps.lng,
              accuracyMeters: Math.round(gps.acc),
              googleMapsUrl: buildGoogleMapsLink(gps.lat, gps.lng),
              updatedAt: new Date(gps.updatedAt).toISOString(),
            },
          }),
        });
        return res.ok;
      } catch {
        return false;
      }
    },
    [],
  );

  const applyRealGpsPosition = useCallback(
    (pos: GeolocationPosition, recenterAnchor = false) => {
      const data: RealGpsData = {
        lat: pos.coords.latitude,
        lng: pos.coords.longitude,
        acc: pos.coords.accuracy,
        updatedAt: pos.timestamp || Date.now(),
        heading: pos.coords.heading,
        speed: pos.coords.speed,
      };
      realGpsRef.current = data;
      setRealGps(data);
      setGpsMode('REAL_BROWSER_GPS');
      setGpsActive(true);
      setGpsStatusText(`Active · ±${Math.round(data.acc)} m`);

      const mapsUrl = buildGoogleMapsLink(data.lat, data.lng);
      setGpsMessage(`Live GPS Active · ±${Math.round(data.acc)} m accuracy`);

      if (!anchorGpsRef.current || recenterAnchor) {
        anchorGpsRef.current = { lat: data.lat, lng: data.lng };
      }
      const anchor = anchorGpsRef.current;
      // Convert real coordinate offset into plot coordinates around (150, 78)
      // 0.001 deg (~111m) maps to ~42px for crisp local displacement display
      const dx = (data.lng - anchor.lng) * 42000;
      const dy = -(data.lat - anchor.lat) * 42000;
      const px = Math.max(16, Math.min(284, 150 + dx));
      const py = Math.max(16, Math.min(138, 78 + dy));

      setTrail((prev) => {
        const last = prev[prev.length - 1];
        if (
          last &&
          Math.abs(last.lat - data.lat) < 1e-6 &&
          Math.abs(last.lng - data.lng) < 1e-6 &&
          Date.now() - last.timestamp < 1500
        ) {
          return prev;
        }
        return [
          ...prev.slice(-24),
          {
            x: px,
            y: py,
            lat: data.lat,
            lng: data.lng,
            acc: data.acc,
            timestamp: Date.now(),
          },
        ];
      });

      if (stateRef.current === 'ACTIVE_ALERT') {
        setShareLink(mapsUrl);
        attachLocationToActiveIncident(data);
        const now = Date.now();
        if (
          contactsRef.current.telephonyWebhookUrl.trim() &&
          now - lastWebhookLocationPostRef.current >= 5000
        ) {
          lastWebhookLocationPostRef.current = now;
          void postLiveLocationUpdateToWebhook(data, 'emergency_stream');
        }
      }
    },
    [attachLocationToActiveIncident, postLiveLocationUpdateToWebhook],
  );

  const handleGeolocationError = useCallback(
    (err: GeolocationPositionError) => {
      setGpsActive(false);
      if (err.code === 1) {
        setGpsMode('PERMISSION_DENIED');
        setGpsStatusText('Denied');
        setGpsMessage('Location permission denied. Grant browser GPS access and click Locate Me.');
        addLog('Browser GPS permission denied by user or policy', 'warn');
      } else if (err.code === 2) {
        setGpsMode('UNAVAILABLE');
        setGpsStatusText('Unavailable');
        setGpsMessage('GPS position unavailable on this device or network.');
        addLog(`GPS position unavailable (${err.message})`, 'warn');
      } else {
        setGpsMode('TIMEOUT');
        setGpsStatusText('Timed Out');
        setGpsMessage('GPS fix request timed out. Click Locate Me to retry.');
        addLog('GPS location fix timed out', 'warn');
      }
    },
    [addLog],
  );

  const startOrRefreshGpsTracking = useCallback(
    (recenterAnchor = false, logRequest = true) => {
      if (typeof window !== 'undefined' && !window.isSecureContext) {
        setGpsMode('UNSUPPORTED');
        setGpsStatusText('HTTPS Required');
        setGpsMessage('Browser geolocation requires HTTPS or localhost.');
        if (logRequest) addLog('Geolocation requires a secure HTTPS/localhost context', 'warn');
        return;
      }

      if (typeof navigator === 'undefined' || !navigator.geolocation) {
        setGpsMode('UNSUPPORTED');
        setGpsStatusText('Unsupported');
        setGpsMessage('Browser Geolocation API is unavailable in this environment.');
        if (logRequest) addLog('Browser Geolocation API unavailable', 'warn');
        return;
      }

      if (!realGpsRef.current) {
        setGpsMode('ACQUIRING');
        setGpsStatusText('Acquiring…');
        setGpsMessage('Requesting device GPS coordinates…');
      }

      navigator.geolocation.getCurrentPosition(
        (pos) => {
          applyRealGpsPosition(pos, recenterAnchor);
          if (logRequest) {
            addLog(
              `GPS position locked: ${pos.coords.latitude.toFixed(6)}, ${pos.coords.longitude.toFixed(6)} (±${Math.round(pos.coords.accuracy)} m)`,
              'success',
            );
          }
        },
        (err) => {
          handleGeolocationError(err);
        },
        { enableHighAccuracy: true, maximumAge: 3000, timeout: 12000 },
      );

      if (geoWatchIdRef.current === null) {
        geoWatchIdRef.current = navigator.geolocation.watchPosition(
          (pos) => {
            applyRealGpsPosition(pos, false);
          },
          (err) => {
            if (!realGpsRef.current) {
              handleGeolocationError(err);
            }
          },
          { enableHighAccuracy: true, maximumAge: 3000, timeout: 15000 },
        );
      }
    },
    [addLog, applyRealGpsPosition, handleGeolocationError],
  );

  // Automatically request / start GPS detection on mount
  useEffect(() => {
    startOrRefreshGpsTracking(true, false);
    return () => {
      if (geoWatchIdRef.current !== null && typeof navigator !== 'undefined' && navigator.geolocation) {
        navigator.geolocation.clearWatch(geoWatchIdRef.current);
        geoWatchIdRef.current = null;
      }
    };
  }, [startOrRefreshGpsTracking]);

  const updateAttempt = useCallback(
    (index: 1 | 2 | 3, patch: Partial<CallAttempt>, newIncidentOutcome?: IncidentRecord['outcome']) => {
      const next = callAttemptsRef.current.map((item) =>
        item.sequenceIndex === index ? { ...item, ...patch } : item,
      );
      callAttemptsRef.current = next;
      setCallAttempts(next);
      syncCallAttemptsToIncident(next, newIncidentOutcome);
      return next;
    },
    [syncCallAttemptsToIncident],
  );

  const invokeDialerUri = useCallback(
    (number: string, seqIdx: 1 | 2 | 3) => {
      const clean = sanitizeDialNumber(number);
      if (!clean) {
        updateAttempt(seqIdx, {
          status: 'UNAVAILABLE',
          statusDetail: 'No phone number configured in Emergency Contacts',
          initiatedAt: formatClockTime(),
        });
        addLog(`Call #${seqIdx} skipped — no emergency number configured`, 'warn');
        return false;
      }

      const telUri = `tel:${clean}`;
      try {
        const anchor = document.createElement('a');
        anchor.href = telUri;
        anchor.style.display = 'none';
        document.body.appendChild(anchor);
        anchor.click();
        document.body.removeChild(anchor);

        updateAttempt(seqIdx, {
          status: 'DIALER_REQUESTED',
          statusDetail: `Browser invoked ${telUri} (unconfirmed by OS)`,
          initiatedAt: formatClockTime(),
        });
        addLog(
          `Call #${seqIdx} (${clean}): Browser requested ${telUri} dialer handoff`,
          'critical',
        );
        return true;
      } catch {
        updateAttempt(seqIdx, {
          status: 'UNAVAILABLE',
          statusDetail: `Automatic ${telUri} blocked — manual dial button ready`,
          initiatedAt: formatClockTime(),
        });
        addLog(`Call #${seqIdx} (${clean}): Automatic tel: blocked by browser`, 'warn');
        return false;
      }
    },
    [addLog, updateAttempt],
  );

  const sendAuthorizedWebhookIfConfigured = useCallback(
    async (sequenceNumbers: string[]) => {
      const url = contactsRef.current.telephonyWebhookUrl.trim();
      if (!url) {
        setWebhookStatus('');
        return;
      }
      setWebhookStatus('Dispatching sequential call & GPS payload to authorized backend…');
      try {
        const gps = realGpsRef.current;
        const res = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            source: 'RESCUE_NET_RING',
            sequence: sequenceNumbers,
            delaysSeconds: [0, 2, 3],
            voiceAnnouncement: SOS_VOICE_SCRIPT,
            silentMode: silentRef.current,
            location: gps
              ? {
                  lat: gps.lat,
                  lng: gps.lng,
                  accuracyMeters: Math.round(gps.acc),
                  googleMapsUrl: buildGoogleMapsLink(gps.lat, gps.lng),
                  available: true,
                }
              : { available: false },
            timestamp: new Date().toISOString(),
          }),
        });
        if (res.ok) {
          setWebhookStatus(`Backend telephony API accepted sequence & GPS (HTTP ${res.status})`);
          addLog(`Authorized backend accepted call sequence & GPS (HTTP ${res.status})`, 'success');
        } else {
          setWebhookStatus(`Backend telephony API returned HTTP ${res.status}`);
          addLog(`Telephony backend returned HTTP ${res.status}`, 'warn');
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Network error';
        setWebhookStatus(`Backend endpoint unreachable (${msg}) — browser tel: active`);
        addLog(`Telephony webhook unreachable (${msg})`, 'warn');
      }
    },
    [addLog],
  );

  // Schedule step 2 (after 2s) and step 3 (after another 3s) cleanly without overlapping
  const scheduleNextCallStep = useCallback(
    (nextIndex: 2 | 3, delaySec: number, sessionId: number) => {
      clearCallSequenceTimers();
      if (
        callSessionIdRef.current !== sessionId ||
        stateRef.current !== 'ACTIVE_ALERT'
      ) {
        return;
      }

      setActiveCallIndex(nextIndex);
      setNextCallCountdown(delaySec);
      updateAttempt(nextIndex, {
        status: 'COUNTDOWN',
        statusDetail: `Escalating in ${delaySec}s unless earlier call is answered…`,
      });

      const targetTime = Date.now() + delaySec * 1000;
      callCountdownTimerRef.current = window.setInterval(() => {
        if (callSessionIdRef.current !== sessionId || stateRef.current !== 'ACTIVE_ALERT') {
          clearCallSequenceTimers();
          return;
        }
        const rem = Math.max(0, Number(((targetTime - Date.now()) / 1000).toFixed(1)));
        setNextCallCountdown(rem);
      }, 100);

      callStepTimeoutRef.current = window.setTimeout(() => {
        clearCallSequenceTimers();
        if (callSessionIdRef.current !== sessionId || stateRef.current !== 'ACTIVE_ALERT') {
          return;
        }
        setNextCallCountdown(null);
        const attempt = callAttemptsRef.current.find((a) => a.sequenceIndex === nextIndex);
        const num = attempt?.number || '';
        invokeDialerUri(num, nextIndex);

        if (nextIndex === 2) {
          scheduleNextCallStep(3, 3, sessionId);
        } else {
          setCallStatus('SEQUENCE_COMPLETED');
          addLog('All 3 sequential emergency call steps processed', 'info');
        }
      }, delaySec * 1000);
    },
    [addLog, clearCallSequenceTimers, invokeDialerUri, updateAttempt],
  );

  const startCallSequence = useCallback(() => {
    const sessionId = ++callSessionIdRef.current;
    const freshAttempts = createInitialCallSequence(contactsRef.current);
    callAttemptsRef.current = freshAttempts;
    setCallAttempts(freshAttempts);
    setCallStatus('SEQUENCE_ACTIVE');
    setActiveCallIndex(1);
    setNextCallCountdown(null);

    const nums = freshAttempts.map((a) => sanitizeDialNumber(a.number)).filter(Boolean);
    void sendAuthorizedWebhookIfConfigured(nums);

    const firstNumber = freshAttempts[0].number || DEFAULT_EMERGENCY_NUMBER;
    invokeDialerUri(firstNumber, 1);
    scheduleNextCallStep(2, 2, sessionId);
  }, [invokeDialerUri, scheduleNextCallStep, sendAuthorizedWebhookIfConfigured]);

  const resolveCallAttempt = useCallback(
    (
      index: 1 | 2 | 3,
      outcome: Extract<CallAttemptStatus, 'ANSWERED_CONFIRMED' | 'REJECTED' | 'BUSY' | 'UNAVAILABLE'>,
    ) => {
      if (stateRef.current !== 'ACTIVE_ALERT') return;
      const sessionId = callSessionIdRef.current;
      const attempt = callAttemptsRef.current.find((a) => a.sequenceIndex === index);
      if (!attempt) return;

      if (outcome === 'ANSWERED_CONFIRMED') {
        clearCallSequenceTimers();
        setNextCallCountdown(null);
        setCallStatus('ANSWERED_CONFIRMED');

        const updated = callAttemptsRef.current.map((a) => {
          if (a.sequenceIndex === index) {
            return {
              ...a,
              status: 'ANSWERED_CONFIRMED' as const,
              statusDetail: 'Connection confirmed — active voice emergency',
              initiatedAt: a.initiatedAt || formatClockTime(),
            };
          }
          if (a.sequenceIndex > index && (a.status === 'PENDING' || a.status === 'COUNTDOWN')) {
            return {
              ...a,
              status: 'SKIPPED_ANSWERED' as const,
              statusDetail: `Skipped — Call #${index} answered`,
            };
          }
          return a;
        });
        callAttemptsRef.current = updated;
        setCallAttempts(updated);
        syncCallAttemptsToIncident(updated, 'CALL_ANSWERED');
        setStatusTitle(`Connected · Call #${index} (${attempt.number || 'Contact'}) Answered`);
        addLog(
          `Call #${index} (${attempt.number}) confirmed ANSWERED — remaining fallback calls halted`,
          'success',
        );
        return;
      }

      const detailMap = {
        REJECTED: 'Call rejected by recipient — escalating to next contact',
        BUSY: 'Line busy — escalating to next contact',
        UNAVAILABLE: 'Contact unavailable — escalating to next contact',
      };
      updateAttempt(index, {
        status: outcome,
        statusDetail: detailMap[outcome],
        initiatedAt: attempt.initiatedAt || formatClockTime(),
      });
      addLog(`Call #${index} (${attempt.number || 'Unconfigured'}) marked ${outcome}`, 'warn');

      if (index === 1) {
        scheduleNextCallStep(2, 2, sessionId);
      } else if (index === 2) {
        scheduleNextCallStep(3, 3, sessionId);
      } else {
        clearCallSequenceTimers();
        setNextCallCountdown(null);
        setCallStatus('SEQUENCE_COMPLETED');
        addLog('Sequence ended: Call #3 unresolved — SMS & live tracking remain active', 'warn');
      }
    },
    [
      addLog,
      clearCallSequenceTimers,
      scheduleNextCallStep,
      syncCallAttemptsToIncident,
      updateAttempt,
    ],
  );

  const triggerAiVoiceAnnouncement = useCallback(
    (isManualReplay = false) => {
      if (silentRef.current) {
        setVoiceStatus('MUTED_SILENT');
        addLog('Silent mode active: AI Emergency Voice muted on local speaker', 'info');
        return;
      }
      if (!isManualReplay && voiceTriggeredGuardRef.current) {
        return;
      }
      voiceTriggeredGuardRef.current = true;

      if (isManualReplay) {
        cancelEmergencyVoice();
      }

      const started = speakEmergencyAnnouncement(
        silentRef.current,
        {
          onStart: (voiceName) => {
            setVoiceStatus('SPEAKING');
            setActiveVoiceName(voiceName);
          },
          onEnd: () => {
            setVoiceStatus('COMPLETED');
          },
          onError: () => {
            setVoiceStatus('COMPLETED');
            addLog('Browser speech synthesis unavailable on this device', 'warn');
          },
        },
        isManualReplay,
      );

      if (started) {
        addLog('AI EMERGENCY VOICE ACTIVE · Playing spoken SOS alert', 'critical');
      } else {
        setVoiceStatus('COMPLETED');
      }
    },
    [addLog],
  );

  const startEmergencyTrackingLoop = useCallback(() => {
    const step = () => {
      if (stateRef.current !== 'ACTIVE_ALERT') return;
      const gps = realGpsRef.current;
      if (gps) {
        const mapsUrl = buildGoogleMapsLink(gps.lat, gps.lng);
        setShareLink(mapsUrl);
        attachLocationToActiveIncident(gps);
        addLog(
          `Emergency location tracking update: ${gps.lat.toFixed(6)}, ${gps.lng.toFixed(6)} (±${Math.round(gps.acc)} m)`,
          'info',
        );
        if (contactsRef.current.telephonyWebhookUrl.trim()) {
          lastWebhookLocationPostRef.current = Date.now();
          void postLiveLocationUpdateToWebhook(gps, 'emergency_stream');
        }
      } else {
        startOrRefreshGpsTracking(false, false);
      }
      drainBattery(0.3);
      schedule(step, 5000);
    };
    schedule(step, 5000);
  }, [
    addLog,
    attachLocationToActiveIncident,
    drainBattery,
    postLiveLocationUpdateToWebhook,
    schedule,
    startOrRefreshGpsTracking,
  ]);

  // Immediate SOS Activation after 3.0s hold (or confirmed gesture)
  const activateEmergency = useCallback(
    (sourceLabel: string) => {
      if (stateRef.current === 'ACTIVE_ALERT') return;
      clearTimers();
      setTriggerSource(sourceLabel);
      setHoldProgress(1);
      setCountdownSec(null);
      triggerBuzz();

      const targetNum = contactsRef.current.emergencyNumber || DEFAULT_EMERGENCY_NUMBER;
      stateRef.current = 'ACTIVE_ALERT';
      setRingState('ACTIVE_ALERT');
      setStatusTitle(`EMERGENCY CALL INITIATED · Calling ${targetNum}`);
      setStatusHint(
        silentRef.current
          ? 'Silent SOS active: sequential call escalation armed, live GPS link generated.'
          : '3-step sequential emergency calling, AI voice & live Google Maps link activated.',
      );

      setMicOpen(true);
      setSpeakerOpen(!silentRef.current);
      setLteStatusText('Registering');
      setLteActive(false);

      // Refresh/request real GPS right on SOS activation
      startOrRefreshGpsTracking(false, true);

      const initialGps = realGpsRef.current;
      if (initialGps) {
        const mapsUrl = buildGoogleMapsLink(initialGps.lat, initialGps.lng);
        setShareLink(mapsUrl);
        setGpsActive(true);
        setGpsStatusText(`Active · ±${Math.round(initialGps.acc)} m`);
      } else {
        setShareLink('');
        setGpsStatusText('Acquiring…');
      }

      setShowActivationScreen(true);

      createIncident(sourceLabel, 'DISPATCHED');
      playAlertChime(silentRef.current);
      triggerAiVoiceAnnouncement(false);
      startCallSequence();
      drainBattery(1.0);

      schedule(() => {
        if (stateRef.current !== 'ACTIVE_ALERT') return;
        setLteStatusText('LTE-M Online');
        setLteActive(true);

        const latestGps = realGpsRef.current;
        if (latestGps) {
          const mapsUrl = buildGoogleMapsLink(latestGps.lat, latestGps.lng);
          setShareLink(mapsUrl);
          attachLocationToActiveIncident(latestGps);
          addLog(`Google Maps SOS link attached: ${mapsUrl}`, 'success');
        } else {
          addLog('Waiting for browser GPS permission/fix to generate Google Maps link', 'warn');
        }

        [0, 1, 2].forEach((idx) => {
          schedule(() => {
            if (stateRef.current !== 'ACTIVE_ALERT') return;
            setNotifiedContacts((prev) => {
              const copy: [boolean, boolean, boolean] = [...prev] as [boolean, boolean, boolean];
              copy[idx] = true;
              return copy;
            });
            addLog(`Emergency SMS & location payload queued for Contact ${idx + 1}`, 'info');
            drainBattery(0.3);
          }, 400 * (idx + 1));
        });

        startEmergencyTrackingLoop();
      }, 950);
    },
    [
      addLog,
      attachLocationToActiveIncident,
      clearTimers,
      createIncident,
      drainBattery,
      schedule,
      startCallSequence,
      startEmergencyTrackingLoop,
      startOrRefreshGpsTracking,
      triggerAiVoiceAnnouncement,
      triggerBuzz,
    ],
  );

  // 3.0-Second Press & Hold Start
  const startHold = useCallback(() => {
    if (stateRef.current !== 'IDLE') return;
    stateRef.current = 'HOLDING';
    setRingState('HOLDING');
    holdStartRef.current = performance.now();
    lastHoldTickRef.current = 0;
    setStatusTitle('Hold Steady · Arming SOS…');
    setStatusHint('Keep pressing for 3.0 seconds. Release early to cancel.');
    playTone(480, 0.06, 0.03);

    const frame = (now: number) => {
      if (stateRef.current !== 'HOLDING') return;
      const elapsed = now - holdStartRef.current;
      const progress = Math.min(1, elapsed / HOLD_DURATION_MS);
      setHoldProgress(progress);

      const secIdx = Math.floor(elapsed / 1000);
      if (secIdx > lastHoldTickRef.current && secIdx < 3) {
        lastHoldTickRef.current = secIdx;
        playTone(480 + secIdx * 110, 0.06, 0.03);
      }

      if (progress >= 1) {
        holdRafRef.current = null;
        activateEmergency('3-Second SOS Hold');
        return;
      }
      holdRafRef.current = requestAnimationFrame(frame);
    };

    holdRafRef.current = requestAnimationFrame(frame);
  }, [activateEmergency]);

  const endHoldEarly = useCallback(() => {
    if (stateRef.current !== 'HOLDING') return;
    if (holdRafRef.current !== null) {
      cancelAnimationFrame(holdRafRef.current);
      holdRafRef.current = null;
    }
    setHoldProgress(0);
    stateRef.current = 'IDLE';
    setRingState('IDLE');
    setStatusTitle('Hold Cancelled · Standby');
    setStatusHint('Released before 3.0 seconds. No calls or alerts were initiated.');
    addLog('Hold released before 3.0s — activation cancelled safely', 'info');
  }, [addLog]);

  const simulateFall = useCallback(() => {
    if (stateRef.current !== 'IDLE') return;
    clearTimers();
    setTriggerSource('Fall & Impact Sensor');
    triggerBuzz();
    addLog('High-G fall impact detected — starting 8s wearer check', 'critical');
    stateRef.current = 'FALL_CHECK';
    setRingState('FALL_CHECK');
    setStatusTitle('Fall Detected — Are You OK?');
    setStatusHint('Tap Cancel Emergency within 8 seconds to confirm you are safe.');
    setCountdownSec(FALL_WINDOW_SEC);

    let n = FALL_WINDOW_SEC;
    const tick = () => {
      if (stateRef.current !== 'FALL_CHECK') return;
      setCountdownSec(n);
      setStatusTitle(`Fall Check (${n}s) — Are You OK?`);
      if (n === 0) {
        addLog('No wearer response to fall check — activating SOS', 'critical');
        activateEmergency('Unresponsive Fall Detection');
        return;
      }
      n -= 1;
      schedule(tick, 1000);
    };
    schedule(tick, 1000);
  }, [activateEmergency, addLog, clearTimers, schedule, triggerBuzz]);

  const cancelOrResetEmergency = useCallback(
    (reason: 'cancel' | 'reset' = 'reset') => {
      const prevState = stateRef.current;
      callSessionIdRef.current += 1;
      clearTimers();
      if (holdRafRef.current !== null) {
        cancelAnimationFrame(holdRafRef.current);
        holdRafRef.current = null;
      }
      cancelEmergencyVoice();
      voiceTriggeredGuardRef.current = false;

      if (reason === 'cancel' && prevState === 'ACTIVE_ALERT') {
        const cancelledList = callAttemptsRef.current.map((a) =>
          a.status === 'PENDING' || a.status === 'COUNTDOWN'
            ? { ...a, status: 'CANCELLED' as const, statusDetail: 'Cancelled before dialing' }
            : a,
        );
        syncCallAttemptsToIncident(cancelledList, 'CANCELLED');
      } else if (reason === 'cancel' && prevState === 'FALL_CHECK') {
        createIncident(triggerSource, 'FALL_CLEARED');
      }

      activeIncidentIdRef.current = null;
      stateRef.current = 'IDLE';
      setRingState('IDLE');
      setHoldProgress(0);
      setCountdownSec(null);
      setNextCallCountdown(null);
      setActiveCallIndex(null);
      setLteStatusText('Standby');
      setLteActive(false);
      setMicOpen(false);
      setSpeakerOpen(false);
      setCallStatus('STANDBY');
      setWebhookStatus('');
      const fresh = createInitialCallSequence(contactsRef.current);
      callAttemptsRef.current = fresh;
      setCallAttempts(fresh);
      setVoiceStatus('STANDBY');
      setActiveVoiceName('');
      setShowActivationScreen(false);
      setShareLink('');
      setNotifiedContacts([false, false, false]);

      if (realGpsRef.current) {
        setGpsActive(true);
        setGpsStatusText(`Active · ±${Math.round(realGpsRef.current.acc)} m`);
      } else {
        setGpsActive(false);
        setGpsStatusText('Inactive');
      }

      if (reason === 'cancel' && prevState === 'FALL_CHECK') {
        setStatusTitle('Fall Check Cleared · Safe');
        setStatusHint('Wearer confirmed safe. No calls or SOS alert sent.');
        addLog('Fall check cancelled by wearer — no SOS sent', 'success');
      } else if (reason === 'cancel' && prevState === 'ACTIVE_ALERT') {
        setStatusTitle('Emergency Cancelled · Standby');
        setStatusHint('Emergency calling & active SOS location streaming stopped.');
        addLog('Emergency cancelled — SOS call sequence & active location sharing stopped', 'warn');
      } else {
        setStatusTitle('Standby · Ring Armed');
        setStatusHint(
          'Press and hold the SOS button for 3.0 seconds to initiate the 3-step emergency call sequence.',
        );
        addLog('System reset to standby state', 'info');
      }
    },
    [addLog, clearTimers, createIncident, syncCallAttemptsToIncident, triggerSource],
  );

  const triggerTripleTap = useCallback(() => {
    const now = Date.now();
    tapsRef.current = tapsRef.current.filter((t) => now - t < 1500);
    tapsRef.current.push(now);
    setTapCount(tapsRef.current.length);
    playTone(680, 0.05, 0.03);

    if (tapsRef.current.length >= 3) {
      tapsRef.current = [];
      setTapCount(0);
      if (stateRef.current === 'IDLE') {
        setLastGesture('Triple Tap (x3)');
        addLog('Triple Tap gesture recognized — activating SOS', 'critical');
        activateEmergency('Triple Tap Gesture');
      }
    }
  }, [activateEmergency, addLog]);

  const triggerSilentZigZag = useCallback(() => {
    if (stateRef.current !== 'IDLE') return;
    setSilentMode(true);
    silentRef.current = true;
    setLastGesture('Zig-Zag Swipe (Silent SOS)');
    addLog('Zig-Zag Swipe recognized — Silent SOS activated (local audio muted)', 'critical');
    activateEmergency('Zig-Zag Silent Gesture');
  }, [activateEmergency, addLog]);

  const toggleSilentMode = useCallback(() => {
    setSilentMode((prev) => {
      const next = !prev;
      silentRef.current = next;
      addLog(
        next
          ? 'Silent mode enabled: speaker & local AI voice muted'
          : 'Silent mode disabled: audible alerts & AI voice enabled',
        'info',
      );
      if (stateRef.current === 'ACTIVE_ALERT') {
        setSpeakerOpen(!next);
        if (next) {
          cancelEmergencyVoice();
          setVoiceStatus('MUTED_SILENT');
        }
      }
      return next;
    });
  }, [addLog]);

  const toggleCharging = useCallback(() => {
    setCharging((prev) => {
      const next = !prev;
      addLog(next ? 'Magnetic dock connected: charging' : 'Charger disconnected', 'info');
      return next;
    });
  }, [addLog]);

  useEffect(() => {
    if (!charging) return;
    const id = window.setInterval(() => {
      setBattery((prev) => {
        if (prev >= 100) return 100;
        const next = Math.min(100, prev + 2);
        if (next > 30) lowWarnedRef.current = false;
        return next;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [charging]);

  const locateMe = useCallback(() => {
    startOrRefreshGpsTracking(true, true);
  }, [startOrRefreshGpsTracking]);

  const googleMapsUrl = useMemo(() => {
    if (!realGps) return '';
    return buildGoogleMapsLink(realGps.lat, realGps.lng);
  }, [realGps]);

  const showTemporaryShareFeedback = useCallback((msg: string) => {
    if (shareFeedbackTimerRef.current !== null) {
      clearTimeout(shareFeedbackTimerRef.current);
    }
    setLocationShareFeedback(msg);
    shareFeedbackTimerRef.current = window.setTimeout(() => {
      setLocationShareFeedback('');
      shareFeedbackTimerRef.current = null;
    }, 4000);
  }, []);

  const shareLiveLocation = useCallback(async () => {
    const gps = realGpsRef.current;
    if (!gps) {
      showTemporaryShareFeedback('GPS location is inactive — click Locate Me first.');
      startOrRefreshGpsTracking(true, true);
      return;
    }

    const url = buildGoogleMapsLink(gps.lat, gps.lng);
    const shareText = `Rescue Net Ring Live SOS Location (±${Math.round(gps.acc)}m): ${url}`;

    let handled = false;
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: 'Rescue Net Ring Live Location',
          text: shareText,
          url,
        });
        handled = true;
        showTemporaryShareFeedback('Shared live Google Maps link');
        addLog(`Shared live Google Maps link: ${url}`, 'success');
      } catch {
        // Fallback to clipboard copy if Web Share cancelled or unsupported
      }
    }

    if (!handled && typeof navigator !== 'undefined' && navigator.clipboard) {
      try {
        await navigator.clipboard.writeText(url);
        handled = true;
        showTemporaryShareFeedback('Copied Google Maps link to clipboard');
        addLog(`Copied live Google Maps link: ${url}`, 'success');
      } catch {
        // Clipboard unavailable
      }
    }

    if (contactsRef.current.telephonyWebhookUrl.trim()) {
      const ok = await postLiveLocationUpdateToWebhook(gps, 'manual_share');
      if (ok) {
        showTemporaryShareFeedback('Live location sent to configured backend & copied');
        addLog('Live location dispatched to authorized backend endpoint', 'success');
      }
    } else if (!handled) {
      showTemporaryShareFeedback('Use Open in Google Maps or SMS Location below');
    }
  }, [addLog, postLiveLocationUpdateToWebhook, showTemporaryShareFeedback, startOrRefreshGpsTracking]);

  const onDeviceMotion = useCallback(
    (e: DeviceMotionEvent) => {
      const a = e.accelerationIncludingGravity;
      if (!a) return;
      const mag = Math.sqrt((a.x || 0) ** 2 + (a.y || 0) ** 2 + (a.z || 0) ** 2);
      const now = Date.now();

      if (mag > 28) {
        shakesRef.current = shakesRef.current.filter((t) => now - t < 2000);
        if (!shakesRef.current.length || now - shakesRef.current[shakesRef.current.length - 1] > 150) {
          shakesRef.current.push(now);
        }
        if (shakesRef.current.length >= 4 && stateRef.current === 'IDLE') {
          shakesRef.current = [];
          setLastGesture('Phone Shake x4');
          addLog('Accelerometer shake x4 detected — activating SOS', 'critical');
          activateEmergency('Shake x4 Sensor');
        }
      }

      if (mag < 2.5) {
        if (!lastFreeFallRef.current) lastFreeFallRef.current = now;
      } else {
        if (
          lastFreeFallRef.current &&
          mag > 25 &&
          now - lastFreeFallRef.current > 120 &&
          now - lastFreeFallRef.current < 1500
        ) {
          lastFreeFallRef.current = 0;
          if (stateRef.current === 'IDLE') {
            setLastGesture('Free-Fall & Impact');
            simulateFall();
          }
        }
        if (mag > 8) lastFreeFallRef.current = 0;
      }
    },
    [activateEmergency, addLog, simulateFall],
  );

  const enableMotionSensors = useCallback(async () => {
    try {
      const DME = window.DeviceMotionEvent as unknown as {
        requestPermission?: () => Promise<'granted' | 'denied'>;
      };
      if (DME && typeof DME.requestPermission === 'function') {
        const res = await DME.requestPermission();
        if (res !== 'granted') {
          setMotionStatus('Motion permission denied');
          addLog('Motion sensor permission denied', 'warn');
          return;
        }
      }
      if (!window.DeviceMotionEvent) {
        setMotionStatus('Motion sensors unsupported on this device');
        return;
      }
      window.addEventListener('devicemotion', onDeviceMotion);
      setMotionEnabled(true);
      setMotionStatus('Motion sensors active (Shake x4 & Free-fall)');
      addLog('Accelerometer motion sensors active', 'success');
    } catch {
      setMotionStatus('Motion sensors unavailable');
    }
  }, [addLog, onDeviceMotion]);

  useEffect(() => {
    return () => {
      window.removeEventListener('devicemotion', onDeviceMotion);
    };
  }, [onDeviceMotion]);

  const updateContact = useCallback((field: keyof ContactsState, value: string) => {
    setContacts((prev) => {
      const next = { ...prev, [field]: value };
      try {
        if (field === 'emergencyNumber') localStorage.setItem('rr_emergency_num', value);
        if (field === 'emergencyNumber2') localStorage.setItem('rr_emergency_num2', value);
        if (field === 'emergencyNumber3') localStorage.setItem('rr_emergency_num3', value);
        if (field === 'contact1') localStorage.setItem('rr_ph1', value);
        if (field === 'contact2') localStorage.setItem('rr_ph2', value);
        if (field === 'contact3') localStorage.setItem('rr_ph3', value);
        if (field === 'telephonyWebhookUrl') localStorage.setItem('rr_webhook_url', value);
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const clearIncidentHistory = useCallback(() => {
    setIncidents([]);
    try {
      localStorage.removeItem('rr_incidents');
    } catch {
      // ignore
    }
  }, []);

  const smsHref = useMemo(() => {
    const nums = [contacts.contact1, contacts.contact2, contacts.contact3]
      .map((s) => s.trim())
      .filter(Boolean);
    const loc = googleMapsUrl
      ? `${googleMapsUrl} (Lat ${realGps?.lat.toFixed(6)}, Lng ${realGps?.lng.toFixed(6)}, ±${Math.round(realGps?.acc ?? 0)}m)`
      : 'Browser GPS unavailable (enable location permissions)';
    const body = `EMERGENCY SOS from Rescue Net Ring: I need immediate help. Live Location: ${loc}`;
    return `sms:${nums.join(',')}?&body=${encodeURIComponent(body)}`;
  }, [contacts.contact1, contacts.contact2, contacts.contact3, googleMapsUrl, realGps]);

  const gpsLastUpdatedLabel = useMemo(() => {
    if (!realGps) return 'Not yet acquired';
    return formatClockTime(new Date(realGps.updatedAt));
  }, [realGps]);

  const trackingStatusLabel = useMemo(() => {
    if (ringState === 'ACTIVE_ALERT' && gpsMode === 'REAL_BROWSER_GPS') {
      return 'Emergency Live Tracking Active';
    }
    if (ringState === 'ACTIVE_ALERT') {
      return 'Emergency Mode · Waiting for GPS';
    }
    if (gpsMode === 'REAL_BROWSER_GPS') {
      return 'Standby Live GPS Watch';
    }
    if (gpsMode === 'ACQUIRING') {
      return 'Acquiring Browser GPS…';
    }
    return 'Tracking Inactive';
  }, [gpsMode, ringState]);

  const currentCallAttempt = useMemo(() => {
    if (!activeCallIndex) return callAttempts[0];
    return callAttempts.find((a) => a.sequenceIndex === activeCallIndex) || callAttempts[0];
  }, [activeCallIndex, callAttempts]);

  const nextPendingCall = useMemo(() => {
    if (!activeCallIndex) return null;
    return callAttempts.find((a) => a.sequenceIndex > activeCallIndex && a.status === 'PENDING') || null;
  }, [activeCallIndex, callAttempts]);

  const telHref = useMemo(() => {
    const num = currentCallAttempt?.number || contacts.emergencyNumber || DEFAULT_EMERGENCY_NUMBER;
    const clean = sanitizeDialNumber(num) || DEFAULT_EMERGENCY_NUMBER;
    return `tel:${clean}`;
  }, [contacts.emergencyNumber, currentCallAttempt]);

  const timelineStages = useMemo<TimelineStage[]>(() => {
    const isActive = ringState === 'ACTIVE_ALERT';
    const isFall = ringState === 'FALL_CHECK';
    const c1 = callAttempts[0];
    const c2 = callAttempts[1];
    const c3 = callAttempts[2];

    return [
      {
        id: 'hold',
        label: '01. 3.0s SOS Trigger',
        detail:
          ringState === 'HOLDING'
            ? `Holding (${Math.round(holdProgress * 100)}%)`
            : isFall
              ? `Fall Check (${countdownSec ?? 0}s)`
              : isActive
                ? triggerSource
                : 'Hold 3.0s or gesture',
        status: ringState === 'HOLDING' || isFall ? 'active' : isActive ? 'done' : 'pending',
      },
      {
        id: 'call1',
        label: `02. Call #1 · ${c1?.number || DEFAULT_EMERGENCY_NUMBER}`,
        detail: isActive ? c1?.status || 'DIALER_REQUESTED' : 'Immediate (0s)',
        status:
          c1?.status === 'ANSWERED_CONFIRMED'
            ? 'done'
            : isActive && activeCallIndex === 1
              ? 'active'
              : isActive
                ? 'done'
                : 'pending',
      },
      {
        id: 'call2',
        label: `03. Call #2 · ${c2?.number || 'Not Set'}`,
        detail: isActive
          ? activeCallIndex === 2 && nextCallCountdown !== null
            ? `In ${nextCallCountdown.toFixed(1)}s`
            : c2?.status || 'PENDING'
          : 'After +2.0s',
        status:
          c2?.status === 'ANSWERED_CONFIRMED' || c2?.status === 'DIALER_REQUESTED'
            ? 'done'
            : activeCallIndex === 2 && isActive
              ? 'active'
              : 'pending',
      },
      {
        id: 'call3',
        label: `04. Call #3 · ${c3?.number || 'Not Set'}`,
        detail: isActive
          ? activeCallIndex === 3 && nextCallCountdown !== null
            ? `In ${nextCallCountdown.toFixed(1)}s`
            : c3?.status || 'PENDING'
          : 'After +3.0s',
        status:
          c3?.status === 'ANSWERED_CONFIRMED' || c3?.status === 'DIALER_REQUESTED'
            ? 'done'
            : activeCallIndex === 3 && isActive
              ? 'active'
              : 'pending',
      },
    ];
  }, [
    activeCallIndex,
    callAttempts,
    countdownSec,
    holdProgress,
    nextCallCountdown,
    ringState,
    triggerSource,
  ]);

  useEffect(() => {
    addLog('Rescue Net Ring initialized · 3-step call sequence & GPS watcher armed', 'info');
  }, [addLog]);

  return {
    ringState,
    statusTitle,
    statusHint,
    holdProgress,
    countdownSec,
    triggerSource,
    battery,
    charging,
    silentMode,
    gpsStatusText,
    gpsActive,
    lteStatusText,
    lteActive,
    micOpen,
    speakerOpen,
    buzzKey,
    callStatus,
    callAttempts,
    activeCallIndex,
    currentCallAttempt,
    nextPendingCall,
    nextCallCountdown,
    webhookStatus,
    voiceStatus,
    activeVoiceName,
    showActivationScreen,
    setShowActivationScreen,
    shareLink,
    googleMapsUrl,
    gpsLastUpdatedLabel,
    trackingStatusLabel,
    locationShareFeedback,
    notifiedContacts,
    gpsMode,
    realGps,
    gpsMessage,
    motionEnabled,
    motionStatus,
    lastGesture,
    tapCount,
    contacts,
    incidents,
    logs,
    trail,
    timelineStages,
    smsHref,
    telHref,
    startHold,
    endHoldEarly,
    simulateFall,
    cancelAlert: () => cancelOrResetEmergency('cancel'),
    resetAll: () => cancelOrResetEmergency('reset'),
    triggerTripleTap,
    triggerSilentZigZag,
    toggleSilentMode,
    toggleCharging,
    enableRealGps: locateMe,
    locateMe,
    shareLiveLocation,
    enableMotionSensors,
    updateContact,
    clearIncidentHistory,
    manualDialAttempt: (idx: 1 | 2 | 3) => {
      const target = callAttemptsRef.current.find((a) => a.sequenceIndex === idx);
      if (target) invokeDialerUri(target.number, idx);
    },
    resolveCallAttempt,
    replayAiVoice: () => triggerAiVoiceAnnouncement(true),
  };
}
