import {
  CheckCircle2,
  Clock,
  PhoneCall,
  PhoneForwarded,
  PhoneMissed,
  PhoneOff,
  Radio,
  ShieldAlert,
  Volume2,
} from 'lucide-react';
import {
  CallAttempt,
  CallAttemptStatus,
  CallStatus,
  RingState,
  VoiceStatus,
} from '../types/rescue';
import { InteractiveButton } from './InteractiveButton';

interface EmergencyCallDashboardProps {
  ringState: RingState;
  callStatus: CallStatus;
  callAttempts: CallAttempt[];
  activeCallIndex: 1 | 2 | 3 | null;
  currentCallAttempt: CallAttempt;
  nextPendingCall: CallAttempt | null;
  nextCallCountdown: number | null;
  webhookStatus: string;
  voiceStatus: VoiceStatus;
  activeVoiceName: string;
  onManualDialAttempt: (index: 1 | 2 | 3) => void;
  onResolveCallAttempt: (
    index: 1 | 2 | 3,
    outcome: Extract<CallAttemptStatus, 'ANSWERED_CONFIRMED' | 'REJECTED' | 'BUSY' | 'UNAVAILABLE'>,
  ) => void;
  onReplayVoice: () => void;
  onCancelEmergency: () => void;
}

function getBadgeStyle(status: CallAttemptStatus): { label: string; cls: string } {
  switch (status) {
    case 'ANSWERED_CONFIRMED':
      return { label: 'Answered · Connected', cls: 'border-[#35452F] bg-[#68734A] text-[#F7F4EC]' };
    case 'DIALER_REQUESTED':
      return {
        label: 'Dialer Requested (tel:)',
        cls: 'border-[#292929] bg-[#B94B45]/15 text-[#B94B45]',
      };
    case 'COUNTDOWN':
      return { label: 'Escalating Next…', cls: 'border-[#68734A] bg-[#68734A]/15 text-[#35452F]' };
    case 'REJECTED':
      return { label: 'Rejected', cls: 'border-[#B94B45] bg-[#B94B45] text-white' };
    case 'BUSY':
      return { label: 'Line Busy', cls: 'border-[#B94B45]/60 bg-[#B94B45]/12 text-[#B94B45]' };
    case 'UNAVAILABLE':
      return { label: 'Unavailable / Unset', cls: 'border-[#292929]/40 bg-[#EDE6D8] text-[#292C24]/70' };
    case 'SKIPPED_ANSWERED':
      return { label: 'Skipped (Answered)', cls: 'border-[#68734A]/40 bg-[#EDE6D8] text-[#35452F]' };
    case 'CANCELLED':
      return { label: 'Cancelled', cls: 'border-[#292929]/30 bg-[#EDE6D8] text-[#292C24]/65' };
    default:
      return { label: 'Standby', cls: 'border-[#292929]/25 bg-[#EDE6D8]/70 text-[#292C24]/70' };
  }
}

export function EmergencyCallDashboard({
  ringState,
  callStatus,
  callAttempts,
  activeCallIndex,
  currentCallAttempt,
  nextPendingCall,
  nextCallCountdown,
  webhookStatus,
  voiceStatus,
  activeVoiceName,
  onManualDialAttempt,
  onResolveCallAttempt,
  onReplayVoice,
  onCancelEmergency,
}: EmergencyCallDashboardProps) {
  const isActive = ringState === 'ACTIVE_ALERT';
  const isVoiceSpeaking = voiceStatus === 'SPEAKING';

  const statusHeadline =
    callStatus === 'STANDBY'
      ? 'Sequential Dispatch Standby'
      : callStatus === 'ANSWERED_CONFIRMED'
        ? `Confirmed Connected · Call #${currentCallAttempt.sequenceIndex}`
        : callStatus === 'SEQUENCE_COMPLETED'
          ? '3-Step Call Sequence Completed'
          : 'Sequential Emergency Calling Active';

  return (
    <section
      aria-label="Real-Time Sequential Emergency Call Dashboard"
      className={`rounded-2xl p-6 transition-all duration-300 ${
        isActive ? 'ivory-card-alert' : 'ivory-card'
      }`}
    >
      {/* Header */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-[#292929]/15 pb-3">
        <div className="flex items-center gap-3">
          <span
            aria-hidden="true"
            className={`flex h-9 w-9 items-center justify-center rounded-xl border border-[#292929] ${
              isActive ? 'bg-[#B94B45] text-white' : 'bg-[#151515] text-[#97A670]'
            }`}
          >
            <PhoneForwarded className="h-4 w-4" />
          </span>
          <div>
            <p className="font-['Space_Grotesk'] text-[11px] font-bold tracking-wider text-[#68734A]">
              MULTIPLE AUTOMATIC EMERGENCY CALLS · 0s → +2s → +3s
            </p>
            <h2 className="font-['Sora'] text-lg font-bold text-[#292C24]">
              {statusHeadline}
            </h2>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isActive && (
            <>
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#292929] bg-[#F7F4EC] px-3 py-1.5 font-['Space_Grotesk'] text-xs font-bold text-[#35452F]">
                <span className="h-2 w-2 rounded-full bg-[#68734A] animate-pulse" aria-hidden="true" />
                <span>
                  {callStatus === 'ANSWERED_CONFIRMED'
                    ? 'CALL ANSWERED'
                    : `STEP ${activeCallIndex ?? 1} OF 3`}
                </span>
              </span>

              <InteractiveButton
                type="button"
                onClick={onCancelEmergency}
                className="rounded-xl border border-[#292929] bg-[#EDE6D8] px-3.5 py-1.5 text-xs font-semibold text-[#B94B45] hover:bg-[#B94B45] hover:text-white whitespace-nowrap"
              >
                <PhoneOff className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Cancel Sequence</span>
              </InteractiveButton>
            </>
          )}
        </div>
      </div>

      {/* Live Call Metrics Strip */}
      <div className="mb-4 grid grid-cols-2 gap-3 rounded-xl border border-[#292929] bg-[#EDE6D8]/60 p-4 sm:grid-cols-4">
        <div>
          <span className="text-[11px] font-medium text-[#292C24]/65">Current Calling Number</span>
          <p className="mt-1 font-['Space_Grotesk'] text-base font-extrabold tabular-nums text-[#292C24]">
            {currentCallAttempt?.number || 'Not Configured'}
          </p>
        </div>

        <div>
          <span className="text-[11px] font-medium text-[#292C24]/65">Call Sequence</span>
          <p className="mt-1 font-['Space_Grotesk'] text-base font-bold tabular-nums text-[#35452F]">
            {isActive ? `Call ${activeCallIndex ?? 1} of 3` : '1 → 2 → 3 Ready'}
          </p>
        </div>

        <div>
          <span className="text-[11px] font-medium text-[#292C24]/65">Escalation Timer</span>
          <p
            className={`mt-1 flex items-center gap-1.5 font-['Space_Grotesk'] text-base font-bold tabular-nums ${
              nextCallCountdown !== null ? 'text-[#B94B45]' : 'text-[#292C24]'
            }`}
          >
            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              {nextCallCountdown !== null
                ? `${nextCallCountdown.toFixed(1)}s`
                : isActive
                  ? callStatus === 'ANSWERED_CONFIRMED'
                    ? 'Halted (Answered)'
                    : 'Complete'
                  : '0s / +2s / +3s'}
            </span>
          </p>
        </div>

        <div>
          <span className="text-[11px] font-medium text-[#292C24]/65">Next Emergency Contact</span>
          <p className="mt-1 truncate font-['Space_Grotesk'] text-sm font-bold tabular-nums text-[#68734A]">
            {nextPendingCall
              ? `#${nextPendingCall.sequenceIndex}: ${nextPendingCall.number || 'Unset'}`
              : isActive
                ? 'End of Sequence'
                : callAttempts[1]?.number
                  ? `#2: ${callAttempts[1].number}`
                  : 'Configure in Contacts'}
          </p>
        </div>
      </div>

      {/* 3 Sequential Call Cards */}
      <div className="grid gap-3 md:grid-cols-3">
        {callAttempts.map((attempt) => {
          const badge = getBadgeStyle(attempt.status);
          const isCurrent = isActive && activeCallIndex === attempt.sequenceIndex;
          const isAnswered = attempt.status === 'ANSWERED_CONFIRMED';
          const canResolve =
            isActive &&
            attempt.status === 'DIALER_REQUESTED' &&
            callStatus !== 'ANSWERED_CONFIRMED';

          return (
            <div
              key={attempt.sequenceIndex}
              className={`flex flex-col justify-between rounded-xl border p-4 transition-all ${
                isAnswered
                  ? 'border-[#35452F] bg-[#68734A]/14'
                  : isCurrent
                    ? 'border-[#292929] bg-[#F7F4EC] shadow-[0_10px_24px_-12px_rgba(185,75,69,0.35)]'
                    : 'border-[#292929]/30 bg-[#EDE6D8]/40'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-['Space_Grotesk'] text-[11px] font-bold tracking-wider text-[#68734A]">
                    CALL #{attempt.sequenceIndex} ·{' '}
                    {attempt.delayBeforeSec === 0
                      ? 'IMMEDIATE'
                      : `+${attempt.delayBeforeSec}s DELAY`}
                  </span>
                  {isCurrent && attempt.status === 'DIALER_REQUESTED' && (
                    <span className="relative flex h-2.5 w-2.5" aria-hidden="true">
                      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#B94B45] opacity-75" />
                      <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-[#B94B45]" />
                    </span>
                  )}
                </div>

                <p className="mt-1.5 font-['Sora'] text-base font-extrabold tabular-nums text-[#292C24]">
                  {attempt.number || 'Not Configured'}
                </p>
                <p className="text-[11px] font-medium text-[#292C24]/65">{attempt.label}</p>

                <div className="mt-2.5">
                  <span
                    className={`inline-block rounded-lg border px-2 py-0.5 font-['Space_Grotesk'] text-[11px] font-bold ${badge.cls}`}
                  >
                    {badge.label}
                  </span>
                </div>

                <p className="mt-2 text-[11px] leading-relaxed text-[#292C24]/75">
                  {attempt.statusDetail}
                </p>
                {attempt.initiatedAt && (
                  <p className="mt-1 font-['Space_Grotesk'] text-[10px] font-semibold tabular-nums text-[#35452F]">
                    Attempted at {attempt.initiatedAt}
                  </p>
                )}
              </div>

              {/* Action & Response Branch Controls */}
              <div className="mt-3 space-y-2 border-t border-[#292929]/15 pt-2.5">
                {attempt.number && (
                  <a
                    href={`tel:${attempt.number.replace(/[^\d+*#]/g, '')}`}
                    onClick={() => isActive && onManualDialAttempt(attempt.sequenceIndex)}
                    className="btn-interactive flex w-full items-center justify-center gap-1.5 rounded-lg border border-[#292929] bg-[#F7F4EC] px-3 py-1.5 font-['Space_Grotesk'] text-[11px] font-bold text-[#292C24] hover:bg-[#E5DDCC]"
                  >
                    <PhoneCall className="h-3 w-3 text-[#B94B45]" aria-hidden="true" />
                    <span>Dial {attempt.number} (tel:)</span>
                  </a>
                )}

                {canResolve && (
                  <div className="grid grid-cols-3 gap-1">
                    <button
                      type="button"
                      onClick={() => onResolveCallAttempt(attempt.sequenceIndex, 'ANSWERED_CONFIRMED')}
                      className="btn-interactive inline-flex items-center justify-center gap-1 rounded-md border border-[#35452F] bg-[#68734A] px-1.5 py-1 text-[10px] font-bold text-[#F7F4EC] hover:bg-[#35452F]"
                      title="Confirm this call was answered (halts remaining sequence)"
                    >
                      <CheckCircle2 className="h-2.5 w-2.5" aria-hidden="true" />
                      <span>Answered</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onResolveCallAttempt(attempt.sequenceIndex, 'BUSY')}
                      className="btn-interactive inline-flex items-center justify-center gap-1 rounded-md border border-[#292929]/50 bg-[#EDE6D8] px-1.5 py-1 text-[10px] font-semibold text-[#292C24] hover:bg-[#B94B45] hover:text-white"
                      title="Simulate Busy line (escalates to next contact)"
                    >
                      <Radio className="h-2.5 w-2.5" aria-hidden="true" />
                      <span>Busy</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onResolveCallAttempt(attempt.sequenceIndex, 'REJECTED')}
                      className="btn-interactive inline-flex items-center justify-center gap-1 rounded-md border border-[#292929]/50 bg-[#EDE6D8] px-1.5 py-1 text-[10px] font-semibold text-[#B94B45] hover:bg-[#B94B45] hover:text-white"
                      title="Simulate Rejected call (escalates to next contact)"
                    >
                      <PhoneMissed className="h-2.5 w-2.5" aria-hidden="true" />
                      <span>Rejected</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* AI Voice Status + Backend Webhook Status + Honest Browser Note */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#292929]/30 bg-[#EDE6D8]/50 px-4 py-3 text-xs">
        <div className="flex items-center gap-3">
          <div className="flex h-4 items-end gap-0.5" aria-hidden="true">
            {[0, 1, 2, 3, 4].map((bar) => (
              <i
                key={bar}
                className={`block w-1 rounded-full ${
                  isVoiceSpeaking ? 'h-4 bg-[#68734A] eq-bar' : 'h-1.5 bg-[#68734A]/35'
                }`}
                style={isVoiceSpeaking ? { animationDelay: `${bar * 0.1}s` } : undefined}
              />
            ))}
          </div>
          <div>
            <span className="font-['Space_Grotesk'] font-bold text-[#35452F]">
              {isVoiceSpeaking
                ? 'AI EMERGENCY VOICE ACTIVE'
                : voiceStatus === 'MUTED_SILENT'
                  ? 'AI Voice Muted (Silent Mode)'
                  : voiceStatus === 'COMPLETED'
                    ? 'AI Emergency Voice Played Locally'
                    : 'AI Emergency Voice Armed'}
            </span>
            {activeVoiceName && (
              <span className="ml-2 text-[11px] text-[#292C24]/65">({activeVoiceName})</span>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isActive && voiceStatus !== 'MUTED_SILENT' && (
            <InteractiveButton
              type="button"
              onClick={onReplayVoice}
              className="rounded-lg border border-[#292929] bg-[#F7F4EC] px-3 py-1.5 text-[11px] font-semibold text-[#292C24] hover:bg-[#E5DDCC]"
            >
              <Volume2 className="h-3.5 w-3.5 text-[#68734A]" aria-hidden="true" />
              <span>Replay Voice</span>
            </InteractiveButton>
          )}
        </div>
      </div>

      {webhookStatus && (
        <p className="mt-2 font-['Space_Grotesk'] text-[11px] font-semibold text-[#35452F]">
          Telephony Backend: {webhookStatus}
        </p>
      )}

      <div className="mt-2.5 flex items-start gap-2 text-[11px] leading-relaxed text-[#292C24]/70">
        <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#B94B45]" aria-hidden="true" />
        <span>
          Standard browsers request the OS dialer via <code className="font-semibold">tel:</code> and cannot
          confirm GSM call pickup or run silent background calls. Configure an authorized telephony webhook in
          Emergency Contacts or deploy via native TelecomManager / CallKit for unattended sequential calling.
        </span>
      </div>
    </section>
  );
}
