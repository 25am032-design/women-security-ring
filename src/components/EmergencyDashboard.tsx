import {
  Battery,
  CheckCircle2,
  Mic,
  PhoneCall,
  Radio,
  Satellite,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  CallAttempt,
  CallStatus,
  GpsPoint,
  GpsSourceMode,
  RealGpsData,
  RingState,
  TimelineStage,
  VoiceStatus,
} from '../types/rescue';
import { InteractiveButton } from './InteractiveButton';
import { LiveLocationPanel } from './LiveLocationPanel';

interface EmergencyDashboardProps {
  ringState: RingState;
  callStatus: CallStatus;
  currentCallAttempt: CallAttempt;
  voiceStatus: VoiceStatus;
  emergencyNumber: string;
  battery: number;
  charging: boolean;
  gpsStatusText: string;
  gpsActive: boolean;
  lteStatusText: string;
  lteActive: boolean;
  micOpen: boolean;
  speakerOpen: boolean;
  silentMode: boolean;
  shareLink: string;
  googleMapsUrl: string;
  gpsLastUpdatedLabel: string;
  trackingStatusLabel: string;
  locationShareFeedback: string;
  notifiedContacts: [boolean, boolean, boolean];
  gpsMode: GpsSourceMode;
  realGps: RealGpsData | null;
  gpsMessage: string;
  motionEnabled: boolean;
  motionStatus: string;
  lastGesture: string;
  trail: GpsPoint[];
  timelineStages: TimelineStage[];
  telHref: string;
  smsHref: string;
  onLocateMe: () => void;
  onShareLiveLocation: () => void;
  onEnableMotion: () => void;
  onOpenActivationScreen: () => void;
}

export function EmergencyDashboard({
  ringState,
  callStatus,
  currentCallAttempt,
  voiceStatus,
  emergencyNumber,
  battery,
  charging,
  gpsStatusText,
  gpsActive,
  lteStatusText,
  lteActive,
  micOpen,
  speakerOpen,
  silentMode,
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
  trail,
  timelineStages,
  telHref,
  smsHref,
  onLocateMe,
  onShareLiveLocation,
  onEnableMotion,
  onOpenActivationScreen,
}: EmergencyDashboardProps) {
  const isActive = ringState === 'ACTIVE_ALERT';
  const isVoiceSpeaking = voiceStatus === 'SPEAKING';

  const emergencyLabel =
    ringState === 'IDLE'
      ? 'Standby · Ready'
      : ringState === 'HOLDING'
        ? 'Arming (3.0s Hold)'
        : ringState === 'FALL_CHECK'
          ? 'Fall Impact Check'
          : callStatus === 'ANSWERED_CONFIRMED'
            ? 'Call Answered'
            : 'Calling Sequence Active';

  const callStatusLabel =
    callStatus === 'STANDBY'
      ? `Standby (${emergencyNumber})`
      : callStatus === 'ANSWERED_CONFIRMED'
        ? `Confirmed (${currentCallAttempt?.number || emergencyNumber})`
        : callStatus === 'SEQUENCE_COMPLETED'
          ? 'Sequence Finished'
          : `Step #${currentCallAttempt?.sequenceIndex || 1} (${currentCallAttempt?.number || emergencyNumber})`;

  return (
    <section
      id="device-monitor"
      aria-label="Device Monitor and Live Telemetry"
      className={`flex h-full flex-col justify-between rounded-2xl p-6 transition-all duration-300 ${
        isActive ? 'ivory-card-alert' : 'ivory-card'
      }`}
    >
      <div>
        {/* Card Header */}
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-[#292929]/15 pb-3">
          <div>
            <p className="font-['Space_Grotesk'] text-[11px] font-bold tracking-wider text-[#68734A]">
              DEVICE MONITOR · TELEMETRY & GPS
            </p>
            <h2 className="font-['Sora'] text-lg font-bold text-[#292C24]">
              Hardware Subsystems & Live Location
            </h2>
          </div>

          {isActive && (
            <InteractiveButton
              type="button"
              onClick={onOpenActivationScreen}
              className="rounded-xl border border-[#292929] bg-[#B94B45] px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-[#9E3B36] whitespace-nowrap shrink-0"
            >
              <PhoneCall className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Activation Overlay</span>
            </InteractiveButton>
          )}
        </div>

        {/* Primary Telemetry Strip */}
        <div className="grid grid-cols-2 gap-3 border-b border-[#292929]/15 pb-3.5 sm:grid-cols-4">
          <div>
            <div className="text-[11px] font-medium text-[#292C24]/65">System State</div>
            <div
              className={`mt-1 font-['Space_Grotesk'] text-xs font-bold sm:text-sm ${
                isActive ? 'text-[#B94B45]' : 'text-[#35452F]'
              }`}
            >
              {emergencyLabel}
            </div>
          </div>

          <div>
            <div className="text-[11px] font-medium text-[#292C24]/65">Call Sequence</div>
            <div className="mt-1 font-['Space_Grotesk'] text-xs font-bold tabular-nums text-[#292C24] sm:text-sm">
              {callStatusLabel}
            </div>
          </div>

          <div>
            <div className="text-[11px] font-medium text-[#292C24]/65">AI Voice Status</div>
            <div
              className={`mt-1 font-['Space_Grotesk'] text-xs font-bold sm:text-sm ${
                isVoiceSpeaking ? 'text-[#68734A]' : 'text-[#292C24]'
              }`}
            >
              {isVoiceSpeaking
                ? 'Speaking Locally'
                : voiceStatus === 'COMPLETED'
                  ? 'Played Locally'
                  : voiceStatus === 'MUTED_SILENT'
                    ? 'Muted (Silent)'
                    : 'Ready'}
            </div>
          </div>

          <div>
            <div className="text-[11px] font-medium text-[#292C24]/65">Ring Battery</div>
            <div className="mt-1 flex items-center gap-1.5 font-['Space_Grotesk'] text-sm font-bold tabular-nums text-[#292C24]">
              <Battery
                className={`h-4 w-4 ${battery < 20 ? 'text-[#B94B45]' : 'text-[#68734A]'}`}
                aria-hidden="true"
              />
              <span>{Math.round(battery)}%</span>
              {charging && <span className="text-xs text-[#68734A]">+</span>}
            </div>
          </div>
        </div>

        {/* Subsystem Readout Row */}
        <div className="mt-3.5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          <div className="rounded-xl border border-[#292929]/25 bg-[#EDE6D8]/50 px-3 py-2">
            <div className="flex items-center gap-1.5 text-[11px] text-[#292C24]/70">
              <Satellite className="h-3.5 w-3.5 text-[#68734A]" aria-hidden="true" />
              <span>GNSS / GPS</span>
            </div>
            <div
              className={`mt-0.5 font-['Space_Grotesk'] text-xs font-bold tabular-nums ${
                gpsActive ? 'text-[#35452F]' : 'text-[#B94B45]'
              }`}
            >
              {gpsStatusText}
            </div>
          </div>

          <div className="rounded-xl border border-[#292929]/25 bg-[#EDE6D8]/50 px-3 py-2">
            <div className="flex items-center gap-1.5 text-[11px] text-[#292C24]/70">
              <Radio className="h-3.5 w-3.5 text-[#68734A]" aria-hidden="true" />
              <span>LTE-M Link</span>
            </div>
            <div
              className={`mt-0.5 font-['Space_Grotesk'] text-xs font-bold ${
                lteActive ? 'text-[#35452F]' : 'text-[#292C24]'
              }`}
            >
              {lteStatusText}
            </div>
          </div>

          <div className="rounded-xl border border-[#292929]/25 bg-[#EDE6D8]/50 px-3 py-2">
            <div className="flex items-center justify-between text-[11px] text-[#292C24]/70">
              <span className="flex items-center gap-1.5">
                <Mic className="h-3.5 w-3.5 text-[#68734A]" aria-hidden="true" />
                <span>Ambient Mic</span>
              </span>
              <span className="flex h-3 items-end gap-0.5" aria-hidden="true">
                {[0, 1, 2, 3].map((bar) => (
                  <i
                    key={bar}
                    className={`block w-0.5 rounded-full bg-[#68734A] ${
                      micOpen ? 'h-3 eq-bar' : 'h-1 opacity-35'
                    }`}
                    style={micOpen ? { animationDelay: `${bar * 0.12}s` } : undefined}
                  />
                ))}
              </span>
            </div>
            <div
              className={`mt-0.5 font-['Space_Grotesk'] text-xs font-bold ${
                micOpen ? 'text-[#B94B45]' : 'text-[#292C24]'
              }`}
            >
              {micOpen ? 'Streaming' : 'Off'}
            </div>
          </div>

          <div className="rounded-xl border border-[#292929]/25 bg-[#EDE6D8]/50 px-3 py-2">
            <div className="flex items-center gap-1.5 text-[11px] text-[#292C24]/70">
              {silentMode ? (
                <VolumeX className="h-3.5 w-3.5 text-[#B94B45]" aria-hidden="true" />
              ) : (
                <Volume2 className="h-3.5 w-3.5 text-[#68734A]" aria-hidden="true" />
              )}
              <span>Speaker</span>
            </div>
            <div
              className={`mt-0.5 font-['Space_Grotesk'] text-xs font-bold ${
                speakerOpen ? 'text-[#35452F]' : 'text-[#292C24]'
              }`}
            >
              {speakerOpen ? 'Active' : silentMode ? 'Silent' : 'Off'}
            </div>
          </div>
        </div>

        {/* Dedicated Live GPS & Google Maps Deep-Link Panel */}
        <LiveLocationPanel
          ringState={ringState}
          gpsMode={gpsMode}
          realGps={realGps}
          gpsMessage={gpsMessage}
          googleMapsUrl={googleMapsUrl}
          gpsLastUpdatedLabel={gpsLastUpdatedLabel}
          trackingStatusLabel={trackingStatusLabel}
          locationShareFeedback={locationShareFeedback}
          motionEnabled={motionEnabled}
          motionStatus={motionStatus}
          lastGesture={lastGesture}
          trail={trail}
          onLocateMe={onLocateMe}
          onShareLiveLocation={onShareLiveLocation}
          onEnableMotion={onEnableMotion}
        />

        {/* Emergency Timeline */}
        <div className="mt-4">
          <h3 className="mb-2 font-['Space_Grotesk'] text-xs font-bold tracking-wide text-[#292C24]">
            Emergency Escalation Timeline
          </h3>
          <ol className="grid gap-2 sm:grid-cols-2">
            {timelineStages.map((stage) => (
              <li
                key={stage.id}
                className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs transition-colors ${
                  stage.status === 'active'
                    ? 'border-[#292929] bg-[#B94B45]/12 text-[#292C24]'
                    : stage.status === 'done'
                      ? 'border-[#292929] bg-[#68734A]/18 text-[#292C24]'
                      : 'border-[#292929]/25 bg-[#EDE6D8]/45 text-[#292C24]/70'
                }`}
              >
                <span className="truncate font-semibold">{stage.label}</span>
                <span className="shrink-0 font-['Space_Grotesk'] text-[11px] font-semibold tabular-nums">
                  {stage.detail}
                </span>
              </li>
            ))}
          </ol>
        </div>
      </div>

      {/* Dispatch Targets & Direct tel/sms Action Footer */}
      <div className="mt-4 border-t border-[#292929]/20 pt-3.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#292C24]/80">
            {[0, 1, 2].map((idx) => (
              <span
                key={idx}
                className={`inline-flex items-center gap-1 ${
                  notifiedContacts[idx] ? 'font-semibold text-[#35452F]' : ''
                }`}
              >
                {notifiedContacts[idx] && (
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#68734A]" aria-hidden="true" />
                )}
                <span>SMS {idx + 1}: {notifiedContacts[idx] ? 'Queued' : 'Standby'}</span>
              </span>
            ))}
          </div>

          {(shareLink || googleMapsUrl) && (
            <a
              href={shareLink || googleMapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="truncate font-['Space_Grotesk'] text-[11px] font-semibold text-[#35452F] underline hover:text-[#68734A]"
            >
              {shareLink || googleMapsUrl}
            </a>
          )}
        </div>

        {isActive && (
          <div className="mt-3 flex flex-wrap items-center gap-2.5">
            <a
              href={telHref}
              className="btn-interactive inline-flex items-center gap-2 rounded-xl border border-[#292929] bg-[#B94B45] px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-[#9E3B36] whitespace-nowrap shrink-0"
            >
              <PhoneCall className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Call {currentCallAttempt?.number || emergencyNumber} (tel:)</span>
            </a>
            <a
              href={smsHref}
              className="btn-interactive inline-flex items-center gap-2 rounded-xl border border-[#292929] bg-[#EDE6D8] px-4 py-2 text-xs font-semibold text-[#292C24] hover:bg-[#E5DDCC] whitespace-nowrap shrink-0"
            >
              <span>SMS Live Location</span>
            </a>
          </div>
        )}
      </div>
    </section>
  );
}
