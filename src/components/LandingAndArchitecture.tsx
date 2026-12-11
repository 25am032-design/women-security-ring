import { useState } from 'react';
import {
  BatteryCharging,
  Compass,
  Cpu,
  ExternalLink,
  History,
  PhoneForwarded,
  RadioTower,
  Shield,
  Sliders,
  Smartphone,
  Terminal,
  Trash2,
  UserCheck,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { ContactsState, GpsSourceMode, IncidentRecord, LogEntry } from '../types/rescue';
import { InteractiveButton } from './InteractiveButton';

interface LandingAndArchitectureProps {
  contacts: ContactsState;
  incidents: IncidentRecord[];
  logs: LogEntry[];
  silentMode: boolean;
  charging: boolean;
  gpsMode: GpsSourceMode;
  motionEnabled: boolean;
  onUpdateContact: (field: keyof ContactsState, value: string) => void;
  onClearHistory: () => void;
  onToggleSilent: () => void;
  onToggleCharging: () => void;
  onEnableRealGps: () => void;
  onEnableMotion: () => void;
}

export function LandingAndArchitecture({
  contacts,
  incidents,
  logs,
  silentMode,
  charging,
  gpsMode,
  motionEnabled,
  onUpdateContact,
  onClearHistory,
  onToggleSilent,
  onToggleCharging,
  onEnableRealGps,
  onEnableMotion,
}: LandingAndArchitectureProps) {
  const [historyFilter, setHistoryFilter] = useState<'ALL' | 'DISPATCHED' | 'CANCELLED'>('ALL');
  const [archTab, setArchTab] = useState<'hardware' | 'native' | 'browser'>('hardware');

  const filteredIncidents = incidents.filter((item) => {
    if (historyFilter === 'ALL') return true;
    if (historyFilter === 'DISPATCHED') {
      return item.outcome === 'DISPATCHED' || item.outcome === 'CALL_ANSWERED';
    }
    return item.outcome === 'CANCELLED' || item.outcome === 'FALL_CLEARED';
  });

  return (
    <div className="space-y-6">
      {/* Emergency Contacts + Incident History */}
      <section className="grid items-stretch gap-6 lg:grid-cols-12">
        {/* Editable Sequential Emergency Contacts */}
        <div
          id="emergency-contacts"
          className="ivory-card flex h-full flex-col justify-between rounded-2xl p-6 lg:col-span-5"
        >
          <div>
            <div className="mb-4 flex items-center justify-between gap-3 border-b border-[#292929]/15 pb-3">
              <div>
                <p className="font-['Space_Grotesk'] text-[11px] font-bold tracking-wider text-[#68734A]">
                  SEQUENTIAL CALLING & SMS ROUTING
                </p>
                <h2 className="font-['Sora'] text-lg font-bold text-[#292C24]">
                  Emergency Contacts
                </h2>
              </div>
              <UserCheck className="h-5 w-5 text-[#68734A]" aria-hidden="true" />
            </div>

            {/* 3 Sequential Emergency Voice Numbers */}
            <div className="space-y-3">
              <div>
                <div className="mb-1 flex items-center justify-between text-xs">
                  <label htmlFor="emergency-call-1" className="font-bold text-[#292C24]">
                    1st Call · Immediate (0s)
                  </label>
                  {contacts.emergencyNumber !== '8825410442' && (
                    <button
                      type="button"
                      onClick={() => onUpdateContact('emergencyNumber', '8825410442')}
                      className="text-[11px] font-semibold text-[#68734A] underline hover:text-[#35452F]"
                    >
                      Restore 8825410442
                    </button>
                  )}
                </div>
                <input
                  id="emergency-call-1"
                  type="tel"
                  value={contacts.emergencyNumber}
                  onChange={(e) => onUpdateContact('emergencyNumber', e.target.value)}
                  placeholder="8825410442"
                  className="w-full rounded-xl border border-[#292929] bg-[#EDE6D8]/55 px-3.5 py-2 font-['Space_Grotesk'] text-sm font-bold tabular-nums text-[#292C24] placeholder:text-[#292C24]/40 focus:border-[#68734A] focus:outline-none"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="emergency-call-2"
                    className="mb-1 block text-xs font-semibold text-[#292C24]"
                  >
                    2nd Call (+2s)
                  </label>
                  <input
                    id="emergency-call-2"
                    type="tel"
                    value={contacts.emergencyNumber2}
                    onChange={(e) => onUpdateContact('emergencyNumber2', e.target.value)}
                    placeholder="Second emergency number"
                    className="w-full rounded-xl border border-[#292929] bg-[#EDE6D8]/45 px-3 py-2 font-['Space_Grotesk'] text-xs font-semibold tabular-nums text-[#292C24] placeholder:text-[#292C24]/40 focus:border-[#68734A] focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="emergency-call-3"
                    className="mb-1 block text-xs font-semibold text-[#292C24]"
                  >
                    3rd Call (+3s)
                  </label>
                  <input
                    id="emergency-call-3"
                    type="tel"
                    value={contacts.emergencyNumber3}
                    onChange={(e) => onUpdateContact('emergencyNumber3', e.target.value)}
                    placeholder="Third emergency number"
                    className="w-full rounded-xl border border-[#292929] bg-[#EDE6D8]/45 px-3 py-2 font-['Space_Grotesk'] text-xs font-semibold tabular-nums text-[#292C24] placeholder:text-[#292C24]/40 focus:border-[#68734A] focus:outline-none"
                  />
                </div>
              </div>

              {/* Trusted SMS Contacts */}
              <div className="border-t border-[#292929]/15 pt-3">
                <p className="mb-2 font-['Space_Grotesk'] text-[11px] font-bold tracking-wider text-[#68734A]">
                  SMS LOCATION RECIPIENTS
                </p>
                <div className="grid gap-2 sm:grid-cols-3 lg:grid-cols-1">
                  <input
                    id="trusted-c1"
                    type="tel"
                    aria-label="Trusted SMS Contact 1"
                    value={contacts.contact1}
                    onChange={(e) => onUpdateContact('contact1', e.target.value)}
                    placeholder="SMS Contact 1"
                    className="w-full rounded-xl border border-[#292929]/55 bg-[#EDE6D8]/30 px-3 py-1.5 font-['Space_Grotesk'] text-xs text-[#292C24] placeholder:text-[#292C24]/40 focus:border-[#292929] focus:outline-none"
                  />
                  <input
                    id="trusted-c2"
                    type="tel"
                    aria-label="Trusted SMS Contact 2"
                    value={contacts.contact2}
                    onChange={(e) => onUpdateContact('contact2', e.target.value)}
                    placeholder="SMS Contact 2"
                    className="w-full rounded-xl border border-[#292929]/55 bg-[#EDE6D8]/30 px-3 py-1.5 font-['Space_Grotesk'] text-xs text-[#292C24] placeholder:text-[#292C24]/40 focus:border-[#292929] focus:outline-none"
                  />
                  <input
                    id="trusted-c3"
                    type="tel"
                    aria-label="Trusted SMS Contact 3"
                    value={contacts.contact3}
                    onChange={(e) => onUpdateContact('contact3', e.target.value)}
                    placeholder="SMS Contact 3"
                    className="w-full rounded-xl border border-[#292929]/55 bg-[#EDE6D8]/30 px-3 py-1.5 font-['Space_Grotesk'] text-xs text-[#292C24] placeholder:text-[#292C24]/40 focus:border-[#292929] focus:outline-none"
                  />
                </div>
              </div>

              {/* Optional Authorized Telephony Backend Endpoint */}
              <div className="border-t border-[#292929]/15 pt-3">
                <label
                  htmlFor="telephony-webhook"
                  className="mb-1 block text-xs font-semibold text-[#292C24]"
                >
                  Authorized Telephony Backend URL (Optional)
                </label>
                <input
                  id="telephony-webhook"
                  type="url"
                  value={contacts.telephonyWebhookUrl}
                  onChange={(e) => onUpdateContact('telephonyWebhookUrl', e.target.value)}
                  placeholder="https://your-backend.example/api/emergency-calls"
                  className="w-full rounded-xl border border-[#292929]/55 bg-[#EDE6D8]/30 px-3 py-1.5 font-['Space_Grotesk'] text-xs text-[#292C24] placeholder:text-[#292C24]/40 focus:border-[#68734A] focus:outline-none"
                />
              </div>
            </div>
          </div>

          <p className="mt-4 border-t border-[#292929]/15 pt-3 text-[11px] leading-relaxed text-[#292C24]/75">
            All numbers persist locally. On 3.0s SOS activation, Call #1 dials immediately, Call #2 escalates after
            2s, and Call #3 escalates after another 3s unless answered earlier.
          </p>
        </div>

        {/* Incident History & Live Firmware Event Stream */}
        <div
          id="incident-history"
          className="ivory-card flex h-full flex-col justify-between rounded-2xl p-6 lg:col-span-7"
        >
          <div>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-[#292929]/15 pb-3">
              <div>
                <p className="font-['Space_Grotesk'] text-[11px] font-bold tracking-wider text-[#68734A]">
                  AUDIT & CALL LEDGER
                </p>
                <h2 className="font-['Sora'] text-lg font-bold text-[#292C24]">
                  Incident History & Event Stream
                </h2>
              </div>

              <div className="flex items-center gap-1 rounded-xl border border-[#292929] bg-[#EDE6D8] p-1">
                {(['ALL', 'DISPATCHED', 'CANCELLED'] as const).map((tab) => (
                  <InteractiveButton
                    key={tab}
                    type="button"
                    onClick={() => setHistoryFilter(tab)}
                    className={`rounded-lg px-2.5 py-1 text-xs font-semibold whitespace-nowrap shrink-0 ${
                      historyFilter === tab
                        ? 'bg-[#68734A] text-[#F7F4EC]'
                        : 'text-[#292C24]/75 hover:text-[#292C24]'
                    }`}
                  >
                    {tab === 'ALL' ? 'All' : tab === 'DISPATCHED' ? 'Dispatched' : 'Cancelled'}
                  </InteractiveButton>
                ))}
              </div>
            </div>

            {/* Live Stream */}
            <div className="mb-4">
              <div className="mb-2 flex items-center gap-2 font-['Space_Grotesk'] text-xs font-bold text-[#292C24]">
                <Terminal className="h-3.5 w-3.5 text-[#68734A]" aria-hidden="true" />
                <span>Live Firmware & Call Sequence Stream</span>
              </div>
              <ol
                aria-label="Real-time firmware event log"
                className="max-h-40 space-y-1.5 overflow-y-auto rounded-xl border border-[#292929] bg-[#EDE6D8]/50 p-3 font-['Space_Grotesk'] text-xs"
              >
                {logs.map((item) => (
                  <li
                    key={item.id}
                    className={`flex items-start gap-3 border-b border-[#292929]/10 pb-1.5 last:border-b-0 last:pb-0 ${
                      item.severity === 'critical'
                        ? 'font-bold text-[#B94B45]'
                        : item.severity === 'warn'
                          ? 'text-[#7C5324]'
                          : item.severity === 'success'
                            ? 'font-semibold text-[#35452F]'
                            : 'text-[#292C24]/85'
                    }`}
                  >
                    <span className="w-10 shrink-0 tabular-nums text-[#68734A]">
                      +{item.elapsedSec}s
                    </span>
                    <span className="leading-relaxed">{item.message}</span>
                  </li>
                ))}
              </ol>
            </div>
          </div>

          {/* Saved History Table with Per-Call Attempts */}
          <div>
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 font-['Space_Grotesk'] text-xs font-bold text-[#292C24]">
                <History className="h-3.5 w-3.5 text-[#68734A]" aria-hidden="true" />
                <span>Recorded Incidents & Call Attempts ({filteredIncidents.length})</span>
              </span>
              {incidents.length > 0 && (
                <InteractiveButton
                  type="button"
                  onClick={onClearHistory}
                  className="rounded-lg border border-[#292929]/30 px-2.5 py-1 text-[11px] font-semibold text-[#292C24] hover:border-[#B94B45] hover:text-[#B94B45]"
                >
                  <Trash2 className="h-3 w-3" aria-hidden="true" />
                  <span>Clear</span>
                </InteractiveButton>
              )}
            </div>

            {filteredIncidents.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#292929]/35 bg-[#EDE6D8]/40 px-4 py-5 text-center text-xs text-[#292C24]/70">
                No recorded incidents match this filter yet. Complete a 3-second SOS hold to record all call attempts.
              </div>
            ) : (
              <div className="max-h-56 overflow-y-auto rounded-xl border border-[#292929] bg-[#F7F4EC]">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[#292929]/25 bg-[#EDE6D8] font-['Space_Grotesk'] text-[11px] text-[#292C24]">
                    <tr>
                      <th className="px-3 py-2 font-bold">Time</th>
                      <th className="px-3 py-2 font-bold">Trigger & Call Attempts</th>
                      <th className="px-3 py-2 text-right font-bold">Outcome</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#292929]/12 tabular-nums">
                    {filteredIncidents.map((inc) => (
                      <tr key={inc.id} className="hover:bg-[#EDE6D8]/45">
                        <td className="px-3 py-2.5 align-top font-['Space_Grotesk'] text-[11px] text-[#292C24]/80 whitespace-nowrap">
                          {inc.timestamp}
                        </td>
                        <td className="px-3 py-2.5 text-[#292C24]">
                          <div className="font-semibold">{inc.trigger}</div>
                          <div className="text-[10px] text-[#292C24]/65">{inc.locationLabel}</div>
                          {inc.googleMapsLink && (
                            <a
                              href={inc.googleMapsLink}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="mt-1 inline-flex items-center gap-1 font-['Space_Grotesk'] text-[10px] font-semibold text-[#35452F] underline hover:text-[#68734A]"
                            >
                              <ExternalLink className="h-2.5 w-2.5" aria-hidden="true" />
                              <span>{inc.googleMapsLink}</span>
                            </a>
                          )}
                          {inc.callAttempts && inc.callAttempts.length > 0 && (
                            <div className="mt-1.5 flex flex-wrap gap-1.5">
                              {inc.callAttempts.map((ca) => (
                                <span
                                  key={ca.sequenceIndex}
                                  className="rounded border border-[#292929]/30 bg-[#EDE6D8]/70 px-1.5 py-0.5 font-['Space_Grotesk'] text-[10px] font-semibold text-[#292C24]"
                                >
                                  #{ca.sequenceIndex} {ca.number}: {ca.status}
                                </span>
                              ))}
                            </div>
                          )}
                        </td>
                        <td className="px-3 py-2.5 align-top text-right whitespace-nowrap">
                          <span
                            className={`font-bold ${
                              inc.outcome === 'CALL_ANSWERED'
                                ? 'text-[#35452F]'
                                : inc.outcome === 'DISPATCHED'
                                  ? 'text-[#B94B45]'
                                  : 'text-[#68734A]'
                            }`}
                          >
                            {inc.outcome === 'CALL_ANSWERED'
                              ? 'Call Answered'
                              : inc.outcome === 'DISPATCHED'
                                ? 'Dispatched'
                                : inc.outcome === 'FALL_CLEARED'
                                  ? 'Fall Cleared'
                                  : 'Cancelled'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* System Settings & Telephony Integration Architecture */}
      <section id="system-settings" className="ivory-card rounded-2xl p-6 sm:p-8">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-[#292929]/15 pb-4">
          <div className="max-w-2xl">
            <p className="font-['Space_Grotesk'] text-[11px] font-bold tracking-wider text-[#68734A]">
              SYSTEM SETTINGS & ARCHITECTURE
            </p>
            <h2 className="mt-1 font-['Sora'] text-xl font-bold text-[#292C24] sm:text-2xl">
              Device Controls, Sequential Telephony & Voice Bridge
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-1 rounded-xl border border-[#292929] bg-[#EDE6D8] p-1">
            <InteractiveButton
              type="button"
              onClick={() => setArchTab('hardware')}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 ${
                archTab === 'hardware' ? 'bg-[#68734A] text-[#F7F4EC]' : 'text-[#292C24]/75 hover:text-[#292C24]'
              }`}
            >
              Ring Hardware
            </InteractiveButton>
            <InteractiveButton
              type="button"
              onClick={() => setArchTab('native')}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 ${
                archTab === 'native' ? 'bg-[#68734A] text-[#F7F4EC]' : 'text-[#292C24]/75 hover:text-[#292C24]'
              }`}
            >
              Native & Backend Calling
            </InteractiveButton>
            <InteractiveButton
              type="button"
              onClick={() => setArchTab('browser')}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 ${
                archTab === 'browser' ? 'bg-[#68734A] text-[#F7F4EC]' : 'text-[#292C24]/75 hover:text-[#292C24]'
              }`}
            >
              Browser Boundaries
            </InteractiveButton>
          </div>
        </div>

        {/* Interactive Hardware & Sensor Controls */}
        <div className="mb-6 rounded-xl border border-[#292929] bg-[#EDE6D8]/55 p-4">
          <div className="mb-3 flex items-center gap-2 font-['Space_Grotesk'] text-xs font-bold text-[#292C24]">
            <Sliders className="h-4 w-4 text-[#68734A]" aria-hidden="true" />
            <span>System Settings & Sensor Permissions</span>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <InteractiveButton
              type="button"
              onClick={onToggleSilent}
              className={`justify-between rounded-xl border border-[#292929] px-3.5 py-2.5 text-xs font-semibold ${
                silentMode ? 'bg-[#35452F] text-[#F7F4EC]' : 'bg-[#F7F4EC] text-[#292C24] hover:bg-[#E5DDCC]'
              }`}
            >
              {silentMode ? (
                <VolumeX className="h-4 w-4 shrink-0" aria-hidden="true" />
              ) : (
                <Volume2 className="h-4 w-4 shrink-0 text-[#68734A]" aria-hidden="true" />
              )}
              <span>{silentMode ? 'Silent Mode: On' : 'Silent Mode: Off'}</span>
            </InteractiveButton>

            <InteractiveButton
              type="button"
              onClick={onToggleCharging}
              className={`justify-between rounded-xl border border-[#292929] px-3.5 py-2.5 text-xs font-semibold ${
                charging ? 'bg-[#68734A] text-[#F7F4EC]' : 'bg-[#F7F4EC] text-[#292C24] hover:bg-[#E5DDCC]'
              }`}
            >
              <BatteryCharging className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{charging ? 'Dock Charging: On' : 'Dock Charging: Off'}</span>
            </InteractiveButton>

            <InteractiveButton
              type="button"
              onClick={onEnableRealGps}
              className={`justify-between rounded-xl border border-[#292929] px-3.5 py-2.5 text-xs font-semibold ${
                gpsMode === 'REAL_BROWSER_GPS'
                  ? 'bg-[#68734A] text-[#F7F4EC]'
                  : 'bg-[#F7F4EC] text-[#292C24] hover:bg-[#E5DDCC]'
              }`}
            >
              <Compass className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{gpsMode === 'REAL_BROWSER_GPS' ? 'GPS: Active (Locate Me)' : 'Locate Me (GPS)'}</span>
            </InteractiveButton>

            <InteractiveButton
              type="button"
              onClick={onEnableMotion}
              className={`justify-between rounded-xl border border-[#292929] px-3.5 py-2.5 text-xs font-semibold ${
                motionEnabled
                  ? 'bg-[#68734A] text-[#F7F4EC]'
                  : 'bg-[#F7F4EC] text-[#292C24] hover:bg-[#E5DDCC]'
              }`}
            >
              <Smartphone className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{motionEnabled ? 'Motion Sensors: On' : 'Enable Motion'}</span>
            </InteractiveButton>
          </div>
        </div>

        {/* Architecture Tab Panels */}
        {archTab === 'hardware' && (
          <div className="grid gap-5 md:grid-cols-3">
            <div className="rounded-xl border border-[#292929] bg-[#EDE6D8]/40 p-5">
              <Cpu className="h-5 w-5 text-[#68734A]" aria-hidden="true" />
              <h3 className="mt-3 font-['Sora'] text-base font-bold text-[#292C24]">
                Matte Black Titanium & TPU Shell
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[#292C24]/75">
                Nordic nRF9160 LTE-M/NB-IoT + GNSS SiP on a curved rigid-flex PCB inside a matte-black brushed metallic
                chassis with recessed crimson SOS actuator.
              </p>
            </div>

            <div className="rounded-xl border border-[#292929] bg-[#EDE6D8]/40 p-5">
              <RadioTower className="h-5 w-5 text-[#B94B45]" aria-hidden="true" />
              <h3 className="mt-3 font-['Sora'] text-base font-bold text-[#292C24]">
                Standalone eSIM VoLTE Stack
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[#292C24]/75">
                Embedded MFF2 eSIM autonomously escalates calls through your 3-contact list over LTE-M/VoLTE without
                needing a paired smartphone.
              </p>
            </div>

            <div className="rounded-xl border border-[#292929] bg-[#EDE6D8]/40 p-5">
              <Shield className="h-5 w-5 text-[#35452F]" aria-hidden="true" />
              <h3 className="mt-3 font-['Sora'] text-base font-bold text-[#292C24]">
                6-Axis IMU Impact Detection
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[#292C24]/75">
                Monitors free-fall (&lt;0.3G) + high-G impact (&gt;2.6G) and prompts an 8-second haptic safety check
                before escalating to sequential SOS dispatch.
              </p>
            </div>
          </div>
        )}

        {archTab === 'native' && (
          <div className="grid gap-5 md:grid-cols-2">
            <div className="rounded-xl border border-[#292929] bg-[#EDE6D8]/40 p-5">
              <PhoneForwarded className="h-5 w-5 text-[#B94B45]" aria-hidden="true" />
              <h3 className="mt-3 font-['Sora'] text-base font-bold text-[#292C24]">
                Sequential Native & Backend Telephony
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-[#292C24]/75">
                True unattended sequential dialing uses Android{' '}
                <code className="font-['Space_Grotesk'] font-bold">TelecomManager.placeCall()</code> +{' '}
                <code className="font-['Space_Grotesk'] font-bold">InCallService</code> state callbacks, or an
                authorized Twilio Programmable Voice server webhook polling{' '}
                <code className="font-['Space_Grotesk'] font-bold">CallStatus</code> (`answered` / `busy` / `no-answer`)
                to advance from Call #1 → #2 → #3 without overlap.
              </p>
            </div>

            <div className="rounded-xl border border-[#292929] bg-[#EDE6D8]/40 p-5">
              <Volume2 className="h-5 w-5 text-[#68734A]" aria-hidden="true" />
              <h3 className="mt-3 font-['Sora'] text-base font-bold text-[#292C24]">
                In-Call AI Voice Announcement
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-[#292C24]/75">
                Browser <code className="font-['Space_Grotesk'] font-bold">speechSynthesis</code> plays through local
                speakers. When bridged via Twilio TwiML (<code className="font-['Space_Grotesk'] font-bold">&lt;Say&gt;</code>)
                or hardware LTE-M VoLTE audio buffers, the spoken SOS alert transmits directly to the answered recipient.
              </p>
            </div>
          </div>
        )}

        {archTab === 'browser' && (
          <div className="grid gap-5 md:grid-cols-2">
            <div className="rounded-xl border border-[#292929] bg-[#EDE6D8]/40 p-5">
              <h3 className="font-['Sora'] text-base font-bold text-[#292C24]">
                Verified Live Browser Execution
              </h3>
              <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-[#292C24]/75">
                <li>• Exact 3.0s hold timer with circular countdown & early-release cancel.</li>
                <li>• Non-overlapping 0s → +2s → +3s sequential emergency calling engine.</li>
                <li>• Optional real POST webhook dispatch to authorized telephony backends.</li>
                <li>• Real <code className="font-['Space_Grotesk'] font-bold">navigator.geolocation</code> & <code className="font-['Space_Grotesk'] font-bold">DeviceMotionEvent</code> sensors.</li>
              </ul>
            </div>

            <div className="rounded-xl border border-[#292929] bg-[#B94B45]/10 p-5">
              <h3 className="font-['Sora'] text-base font-bold text-[#B94B45]">
                Strict Honesty & Non-Overlap Guarantee
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-[#292C24]/85">
                Browsers cannot read GSM answer/busy states, so calls show <strong>Dialer Requested (tel:)</strong>{' '}
                until explicitly confirmed. Confirming a call as Answered halts the remaining sequence immediately so
                overlapping calls never occur.
              </p>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
