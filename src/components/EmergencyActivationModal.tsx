import { motion, AnimatePresence } from 'motion/react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  ExternalLink,
  MapPin,
  MessageSquare,
  PhoneCall,
  PhoneMissed,
  Radio,
  RotateCcw,
  Share2,
  ShieldCheck,
  Volume2,
  X,
} from 'lucide-react';
import {
  CallAttempt,
  CallAttemptStatus,
  CallStatus,
  RealGpsData,
  VoiceStatus,
} from '../types/rescue';
import { SOS_VOICE_SCRIPT } from '../utils/audioHaptics';
import { InteractiveButton } from './InteractiveButton';

interface EmergencyActivationModalProps {
  open: boolean;
  callStatus: CallStatus;
  callAttempts: CallAttempt[];
  activeCallIndex: 1 | 2 | 3 | null;
  currentCallAttempt: CallAttempt;
  nextCallCountdown: number | null;
  voiceStatus: VoiceStatus;
  silentMode: boolean;
  realGps: RealGpsData | null;
  shareLink: string;
  googleMapsUrl: string;
  telHref: string;
  smsHref: string;
  onManualDialAttempt: (index: 1 | 2 | 3) => void;
  onResolveCallAttempt: (
    index: 1 | 2 | 3,
    outcome: Extract<CallAttemptStatus, 'ANSWERED_CONFIRMED' | 'REJECTED' | 'BUSY' | 'UNAVAILABLE'>,
  ) => void;
  onReplayVoice: () => void;
  onShareLiveLocation: () => void;
  onCloseOverlay: () => void;
  onCancelEmergency: () => void;
}

export function EmergencyActivationModal({
  open,
  callStatus,
  callAttempts,
  activeCallIndex,
  currentCallAttempt,
  nextCallCountdown,
  voiceStatus,
  silentMode,
  realGps,
  shareLink,
  googleMapsUrl,
  telHref,
  smsHref,
  onManualDialAttempt,
  onResolveCallAttempt,
  onReplayVoice,
  onShareLiveLocation,
  onCloseOverlay,
  onCancelEmergency,
}: EmergencyActivationModalProps) {
  const isVoiceSpeaking = voiceStatus === 'SPEAKING';
  const currentIdx = currentCallAttempt?.sequenceIndex || 1;
  const canResolveCurrent =
    currentCallAttempt?.status === 'DIALER_REQUESTED' && callStatus !== 'ANSWERED_CONFIRMED';

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="activation-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#151515]/60 p-4 backdrop-blur-sm"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 10 }}
            transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
            className="ivory-card-alert relative max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl p-6 sm:p-8"
          >
            <button
              type="button"
              onClick={onCloseOverlay}
              aria-label="Minimize activation screen"
              className="btn-interactive absolute top-4 right-4 rounded-xl border border-[#292929] bg-[#F7F4EC] p-2 text-[#292C24] hover:bg-[#EDE6D8]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>

            {/* Header */}
            <div className="mb-4 flex items-center gap-4">
              <div className="relative flex h-14 w-14 shrink-0 items-center justify-center rounded-full border-2 border-[#292929] bg-[#151515] text-[#F7F4EC]">
                <span
                  aria-hidden="true"
                  className="absolute inset-0 rounded-full border-2 border-[#B94B45]/65 animate-beacon-ring"
                />
                <ShieldCheck className="h-7 w-7 text-[#68734A]" aria-hidden="true" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#68734A] animate-pulse" aria-hidden="true" />
                  <p className="font-['Space_Grotesk'] text-xs font-bold tracking-wider text-[#B94B45]">
                    {callStatus === 'ANSWERED_CONFIRMED'
                      ? 'CONFIRMED CONNECTED'
                      : `EMERGENCY CALL SEQUENCE · STEP ${activeCallIndex ?? 1} OF 3`}
                  </p>
                </div>
                <h2
                  id="activation-modal-title"
                  className="mt-0.5 font-['Sora'] text-xl font-bold text-[#292C24] sm:text-2xl"
                >
                  {currentCallAttempt?.number
                    ? `Calling ${currentCallAttempt.number}`
                    : 'Next Emergency Contact Unconfigured'}
                </h2>
              </div>
            </div>

            {/* 3-Step Sequential Progress */}
            <div className="mb-4 grid gap-2 sm:grid-cols-3">
              {callAttempts.map((attempt) => {
                const isCur = activeCallIndex === attempt.sequenceIndex;
                return (
                  <div
                    key={attempt.sequenceIndex}
                    className={`rounded-xl border p-3 text-xs ${
                      attempt.status === 'ANSWERED_CONFIRMED'
                        ? 'border-[#35452F] bg-[#68734A]/18'
                        : isCur
                          ? 'border-[#292929] bg-[#F7F4EC]'
                          : 'border-[#292929]/30 bg-[#EDE6D8]/55'
                    }`}
                  >
                    <div className="flex items-center justify-between font-['Space_Grotesk'] text-[10px] font-bold text-[#68734A]">
                      <span>CALL #{attempt.sequenceIndex}</span>
                      <span>
                        {attempt.delayBeforeSec === 0 ? '0s' : `+${attempt.delayBeforeSec}s`}
                      </span>
                    </div>
                    <div className="mt-1 font-['Sora'] text-sm font-bold tabular-nums text-[#292C24]">
                      {attempt.number || 'Not Set'}
                    </div>
                    <div className="mt-0.5 font-['Space_Grotesk'] text-[10px] font-semibold text-[#B94B45]">
                      {attempt.status}
                    </div>
                  </div>
                );
              })}
            </div>

            {nextCallCountdown !== null && (
              <div className="mb-4 flex items-center justify-between rounded-xl border border-[#292929] bg-[#EDE6D8] px-4 py-2.5 text-xs font-semibold text-[#292C24]">
                <span className="inline-flex items-center gap-2">
                  <Clock className="h-4 w-4 text-[#B94B45]" aria-hidden="true" />
                  <span>Escalating to next contact in sequence…</span>
                </span>
                <span className="font-['Space_Grotesk'] text-sm font-extrabold tabular-nums text-[#B94B45]">
                  {nextCallCountdown.toFixed(1)}s
                </span>
              </div>
            )}

            {/* Response Branch Test Controls for Current Active Call */}
            {canResolveCurrent && (
              <div className="mb-4 rounded-xl border border-[#292929] bg-[#EDE6D8]/60 p-3">
                <p className="mb-2 font-['Space_Grotesk'] text-[11px] font-bold text-[#292C24]">
                  Call #{currentIdx} ({currentCallAttempt.number}) Status Response:
                </p>
                <div className="flex flex-wrap gap-2">
                  <InteractiveButton
                    type="button"
                    onClick={() => onResolveCallAttempt(currentIdx, 'ANSWERED_CONFIRMED')}
                    className="rounded-lg border border-[#35452F] bg-[#68734A] px-3 py-1.5 text-xs font-semibold text-[#F7F4EC] hover:bg-[#35452F]"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Confirm Answered (Halt Sequence)</span>
                  </InteractiveButton>
                  <InteractiveButton
                    type="button"
                    onClick={() => onResolveCallAttempt(currentIdx, 'BUSY')}
                    className="rounded-lg border border-[#292929] bg-[#F7F4EC] px-3 py-1.5 text-xs font-semibold text-[#292C24] hover:bg-[#B94B45] hover:text-white"
                  >
                    <Radio className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Busy</span>
                  </InteractiveButton>
                  <InteractiveButton
                    type="button"
                    onClick={() => onResolveCallAttempt(currentIdx, 'REJECTED')}
                    className="rounded-lg border border-[#292929] bg-[#F7F4EC] px-3 py-1.5 text-xs font-semibold text-[#B94B45] hover:bg-[#B94B45] hover:text-white"
                  >
                    <PhoneMissed className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Rejected</span>
                  </InteractiveButton>
                </div>
              </div>
            )}

            {/* AI Emergency Voice Panel */}
            <div className="mb-4 rounded-xl border border-[#292929] bg-[#F7F4EC] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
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
                  <span className="font-['Space_Grotesk'] text-xs font-bold tracking-wide text-[#35452F]">
                    {isVoiceSpeaking
                      ? 'AI EMERGENCY VOICE ACTIVE'
                      : voiceStatus === 'MUTED_SILENT'
                        ? 'SILENT MODE · VOICE MUTED LOCALLY'
                        : 'AI EMERGENCY VOICE COMPLETE'}
                  </span>
                </div>

                {!silentMode && (
                  <InteractiveButton
                    type="button"
                    onClick={onReplayVoice}
                    className="rounded-lg border border-[#292929] bg-[#EDE6D8] px-2.5 py-1 text-[11px] font-semibold text-[#292C24] hover:bg-[#E5DDCC]"
                  >
                    <Volume2 className="h-3 w-3 text-[#68734A]" aria-hidden="true" />
                    <span>Replay Voice</span>
                  </InteractiveButton>
                )}
              </div>

              <p className="mt-2 text-xs italic leading-relaxed text-[#292C24]/85">
                &ldquo;{SOS_VOICE_SCRIPT}&rdquo;
              </p>
              <p className="mt-1 text-[11px] text-[#292C24]/70">
                Browser speech synthesis plays locally on your device speaker. Injecting voice into outgoing calls
                requires native telephony or a backend VoIP relay.
              </p>
            </div>

            {/* Honest Browser Disclosure */}
            <div className="rounded-xl border border-[#292929] bg-[#EDE6D8]/70 p-3 text-xs text-[#292C24]">
              <div className="flex items-start gap-2">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#B94B45]" aria-hidden="true" />
                <p className="leading-relaxed text-[#292C24]/80">
                  Web browsers invoke <code className="font-['Space_Grotesk'] font-semibold">tel:</code> to open the
                  device dialer and cannot silently place background calls or confirm carrier pickup automatically.
                </p>
              </div>
            </div>

            {/* Primary Dial & SMS Buttons */}
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <a
                href={telHref}
                onClick={() => onManualDialAttempt(currentIdx)}
                className="btn-interactive flex items-center justify-center gap-2 rounded-xl border border-[#292929] bg-[#B94B45] px-5 py-3 font-['Space_Grotesk'] text-sm font-bold text-white shadow-sm hover:bg-[#9E3B36] whitespace-nowrap"
              >
                <PhoneCall className="h-4 w-4" aria-hidden="true" />
                <span>Call {currentCallAttempt?.number || '8825410442'} Now</span>
              </a>

              <a
                href={smsHref}
                className="btn-interactive flex items-center justify-center gap-2 rounded-xl border border-[#292929] bg-[#68734A] px-5 py-3 font-['Space_Grotesk'] text-sm font-bold text-[#F7F4EC] shadow-sm hover:bg-[#35452F] whitespace-nowrap"
              >
                <MessageSquare className="h-4 w-4" aria-hidden="true" />
                <span>SMS Location to Contacts</span>
              </a>
            </div>

            {/* Location & Footer */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#292929]/20 pt-3 text-xs text-[#292C24]/80">
              <span className="inline-flex items-center gap-1.5 font-medium">
                <MapPin className="h-3.5 w-3.5 text-[#B94B45]" aria-hidden="true" />
                <span className="font-['Space_Grotesk'] tabular-nums">
                  {realGps
                    ? `${realGps.lat.toFixed(6)}, ${realGps.lng.toFixed(6)} (±${Math.round(realGps.acc)}m)`
                    : 'GPS coordinates unavailable — enable browser location'}
                </span>
              </span>
              <div className="flex flex-wrap items-center gap-2">
                {(shareLink || googleMapsUrl) && (
                  <a
                    href={shareLink || googleMapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-lg border border-[#292929]/40 bg-[#F7F4EC] px-2.5 py-1 font-['Space_Grotesk'] text-[11px] font-semibold text-[#35452F] hover:bg-[#EDE6D8]"
                  >
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    <span>Open in Google Maps</span>
                  </a>
                )}
                <InteractiveButton
                  type="button"
                  onClick={onShareLiveLocation}
                  className="rounded-lg border border-[#292929]/40 bg-[#F7F4EC] px-2.5 py-1 font-['Space_Grotesk'] text-[11px] font-semibold text-[#292C24] hover:bg-[#EDE6D8]"
                >
                  <Share2 className="h-3 w-3" aria-hidden="true" />
                  <span>Share Live Location</span>
                </InteractiveButton>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-end gap-3 border-t border-[#292929]/20 pt-4">
              <InteractiveButton
                type="button"
                onClick={onCloseOverlay}
                className="rounded-xl border border-[#292929] bg-[#F7F4EC] px-4 py-2 text-xs font-semibold text-[#292C24] hover:bg-[#EDE6D8] whitespace-nowrap"
              >
                View Dashboard
              </InteractiveButton>
              <InteractiveButton
                type="button"
                onClick={onCancelEmergency}
                className="rounded-xl border border-[#292929] bg-[#EDE6D8] px-4 py-2 text-xs font-semibold text-[#B94B45] hover:bg-[#B94B45] hover:text-white whitespace-nowrap"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Cancel Emergency</span>
              </InteractiveButton>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
