import { Battery, Cpu, Satellite, ShieldAlert } from 'lucide-react';
import { CallAttempt, CallStatus, GpsSourceMode, RingState } from '../types/rescue';

interface DashboardOverviewProps {
  ringState: RingState;
  callStatus: CallStatus;
  currentCallAttempt: CallAttempt;
  emergencyNumber: string;
  battery: number;
  charging: boolean;
  gpsMode: GpsSourceMode;
  gpsStatusText: string;
  lteStatusText: string;
}

export function DashboardOverview({
  ringState,
  callStatus,
  currentCallAttempt,
  emergencyNumber,
  battery,
  charging,
  gpsMode,
  gpsStatusText,
  lteStatusText,
}: DashboardOverviewProps) {
  const isActive = ringState === 'ACTIVE_ALERT';
  const isHolding = ringState === 'HOLDING';
  const isFall = ringState === 'FALL_CHECK';

  const devicePrimary = isActive
    ? 'Active · Emergency Link'
    : isHolding
      ? 'Arming SOS'
      : isFall
        ? 'Impact Check'
        : 'Connected · Standby';

  const gpsPrimary =
    gpsMode === 'REAL_BROWSER_GPS'
      ? 'Active'
      : gpsMode === 'ACQUIRING'
        ? 'Acquiring Fix…'
        : gpsMode === 'PERMISSION_DENIED'
          ? 'Inactive (Denied)'
          : gpsMode === 'UNAVAILABLE' || gpsMode === 'TIMEOUT' || gpsMode === 'UNSUPPORTED'
            ? 'Inactive (Unavailable)'
            : 'Inactive';

  const sosPrimary = isActive
    ? callStatus === 'ANSWERED_CONFIRMED'
      ? 'CONNECTED · ANSWERED'
      : 'SEQUENCE ACTIVE'
    : isHolding
      ? 'Hold 3.0s In Progress'
      : isFall
        ? 'Fall Check Active'
        : 'Armed · Ready';

  const sosSub = isActive
    ? `Call #${currentCallAttempt?.sequenceIndex || 1}: ${currentCallAttempt?.number || emergencyNumber}`
    : `1st Target: ${emergencyNumber}`;

  return (
    <section aria-label="Command Dashboard Overview" className="mb-6">
      <div className="mb-4 flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
        <div>
          <p className="font-['Space_Grotesk'] text-xs font-semibold tracking-wider text-[#68734A]">
            Autonomous Safety Hardware Command Center
          </p>
          <h1 className="mt-0.5 font-['Sora'] text-2xl font-extrabold tracking-tight text-[#292C24] sm:text-3xl">
            Rescue Net Ring · Telemetry & Sequential Dispatch
          </h1>
        </div>
        <p className="font-['Space_Grotesk'] text-xs font-medium text-[#292C24]/70">
          3.0s Hold · 3-Step Auto Escalation · AI Voice Alert
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <article className="ivory-card flex h-full flex-col justify-between rounded-2xl p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="font-['Space_Grotesk'] text-[11px] font-bold tracking-wider text-[#292C24]/70">
              DEVICE STATUS
            </span>
            <Cpu className="h-4 w-4 text-[#68734A]" aria-hidden="true" />
          </div>
          <div className="mt-3">
            <p className="font-['Sora'] text-base font-bold text-[#292C24]">{devicePrimary}</p>
            <p className="mt-1 font-['Space_Grotesk'] text-xs font-medium text-[#68734A]">
              LTE-M: {lteStatusText}
            </p>
          </div>
        </article>

        <article className="ivory-card flex h-full flex-col justify-between rounded-2xl p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="font-['Space_Grotesk'] text-[11px] font-bold tracking-wider text-[#292C24]/70">
              GPS STATUS
            </span>
            <Satellite className="h-4 w-4 text-[#68734A]" aria-hidden="true" />
          </div>
          <div className="mt-3">
            <p className="font-['Sora'] text-base font-bold text-[#292C24]">{gpsPrimary}</p>
            <p className="mt-1 font-['Space_Grotesk'] text-xs font-medium text-[#35452F]">
              GNSS: {gpsStatusText}
            </p>
          </div>
        </article>

        <article className="ivory-card flex h-full flex-col justify-between rounded-2xl p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="font-['Space_Grotesk'] text-[11px] font-bold tracking-wider text-[#292C24]/70">
              BATTERY
            </span>
            <Battery
              className={`h-4 w-4 ${battery < 20 ? 'text-[#B94B45]' : 'text-[#68734A]'}`}
              aria-hidden="true"
            />
          </div>
          <div className="mt-3">
            <p className="font-['Sora'] text-xl font-extrabold tabular-nums text-[#292C24]">
              {Math.round(battery)}%
            </p>
            <p className="mt-0.5 font-['Space_Grotesk'] text-xs font-medium text-[#68734A]">
              {charging ? 'Charging via Dock' : battery < 20 ? 'Low Power Alert' : 'Standby Optimal'}
            </p>
          </div>
        </article>

        <article
          className={`flex h-full flex-col justify-between rounded-2xl p-4 ${
            isActive ? 'ivory-card-alert' : 'ivory-card'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="font-['Space_Grotesk'] text-[11px] font-bold tracking-wider text-[#292C24]/70">
              SOS STATUS
            </span>
            <ShieldAlert
              className={`h-4 w-4 ${isActive ? 'text-[#B94B45]' : 'text-[#68734A]'}`}
              aria-hidden="true"
            />
          </div>
          <div className="mt-3">
            <p
              className={`font-['Sora'] text-base font-bold ${
                isActive && callStatus !== 'ANSWERED_CONFIRMED'
                  ? 'text-[#B94B45]'
                  : 'text-[#35452F]'
              }`}
            >
              {sosPrimary}
            </p>
            <p className="mt-1 font-['Space_Grotesk'] text-xs font-medium tabular-nums text-[#292C24]/75">
              {sosSub}
            </p>
          </div>
        </article>
      </div>
    </section>
  );
}
