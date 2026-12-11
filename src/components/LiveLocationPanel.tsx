import { useMemo, useState } from 'react';
import {
  Compass,
  Crosshair,
  ExternalLink,
  MapPin,
  Minus,
  Plus,
  Radio,
  Share2,
  ShieldAlert,
  Smartphone,
} from 'lucide-react';
import { GpsPoint, GpsSourceMode, RealGpsData, RingState } from '../types/rescue';
import { InteractiveButton } from './InteractiveButton';

interface LiveLocationPanelProps {
  ringState: RingState;
  gpsMode: GpsSourceMode;
  realGps: RealGpsData | null;
  gpsMessage: string;
  googleMapsUrl: string;
  gpsLastUpdatedLabel: string;
  trackingStatusLabel: string;
  locationShareFeedback: string;
  motionEnabled: boolean;
  motionStatus: string;
  lastGesture: string;
  trail: GpsPoint[];
  onLocateMe: () => void;
  onShareLiveLocation: () => void;
  onEnableMotion: () => void;
}

export function LiveLocationPanel({
  ringState,
  gpsMode,
  realGps,
  gpsMessage,
  googleMapsUrl,
  gpsLastUpdatedLabel,
  trackingStatusLabel,
  locationShareFeedback,
  motionEnabled,
  motionStatus,
  lastGesture,
  trail,
  onLocateMe,
  onShareLiveLocation,
  onEnableMotion,
}: LiveLocationPanelProps) {
  const [zoomLevel, setZoomLevel] = useState<number>(16);

  const isEmergency = ringState === 'ACTIVE_ALERT';
  const isGpsActive = gpsMode === 'REAL_BROWSER_GPS' && realGps !== null;

  // Scale marker trail around center (150, 88) based on zoomLevel (12..20)
  const zoomScale = useMemo(() => Math.pow(1.32, zoomLevel - 16), [zoomLevel]);

  const scaledTrail = useMemo(() => {
    if (!realGps || trail.length === 0) return [];
    const latest = trail[trail.length - 1];
    return trail.map((pt) => {
      const dx = (pt.x - latest.x) * zoomScale;
      const dy = (pt.y - latest.y) * zoomScale;
      return {
        ...pt,
        vx: Math.max(14, Math.min(286, 150 + dx)),
        vy: Math.max(14, Math.min(162, 88 + dy)),
      };
    });
  }, [realGps, trail, zoomScale]);

  const gridStep = Math.max(14, Math.min(52, Math.round(28 * zoomScale)));
  const approxMetersSpan = Math.round(240 / zoomScale);

  const handleZoomIn = () => setZoomLevel((z) => Math.min(20, z + 1));
  const handleZoomOut = () => setZoomLevel((z) => Math.max(12, z - 1));

  return (
    <div
      id="live-location"
      className={`mt-4 rounded-xl border p-4 transition-colors ${
        isEmergency
          ? 'border-[#B94B45] bg-[#B94B45]/5'
          : 'border-[#292929] bg-[#EDE6D8]/60'
      }`}
    >
      {/* Top Bar: Title + Sensor Action Buttons */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Compass
            className={`h-4 w-4 ${isEmergency ? 'text-[#B94B45]' : 'text-[#68734A]'}`}
            aria-hidden="true"
          />
          <span className="font-['Sora'] text-xs font-bold text-[#292C24]">
            Live Location & GPS Tracking
          </span>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 font-['Space_Grotesk'] text-[10px] font-bold ${
              isGpsActive
                ? 'border-[#35452F]/35 bg-[#68734A]/15 text-[#35452F]'
                : 'border-[#B94B45]/35 bg-[#B94B45]/10 text-[#B94B45]'
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                isGpsActive ? 'bg-[#68734A] animate-pulse' : 'bg-[#B94B45]'
              }`}
              aria-hidden="true"
            />
            {isGpsActive ? 'GPS Active' : 'GPS Inactive'}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <InteractiveButton
            type="button"
            onClick={onEnableMotion}
            className={`rounded-lg border border-[#292929] px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap shrink-0 ${
              motionEnabled
                ? 'bg-[#68734A] text-[#F7F4EC]'
                : 'bg-[#F7F4EC] text-[#292C24] hover:bg-[#E5DDCC]'
            }`}
          >
            <Smartphone className="h-3 w-3" aria-hidden="true" />
            <span>{motionEnabled ? 'Motion On' : 'Enable Motion'}</span>
          </InteractiveButton>
        </div>
      </div>

      {/* Interactive Live Coordinate Viewport + Zoom Controls */}
      <div className="relative overflow-hidden rounded-xl border border-[#292929] bg-[#F7F4EC]">
        {/* Zoom Controls Overlay */}
        <div className="absolute top-2.5 right-2.5 z-10 flex flex-col overflow-hidden rounded-lg border border-[#292929] bg-[#F7F4EC]/95 shadow-sm">
          <button
            type="button"
            onClick={handleZoomIn}
            disabled={zoomLevel >= 20}
            aria-label="Zoom in map"
            title="Zoom In"
            className="flex h-7 w-7 items-center justify-center border-b border-[#292929]/20 text-[#292C24] hover:bg-[#EDE6D8] disabled:opacity-40"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <div className="border-b border-[#292929]/20 px-1 py-0.5 text-center font-['Space_Grotesk'] text-[9px] font-bold tabular-nums text-[#68734A]">
            {zoomLevel}x
          </div>
          <button
            type="button"
            onClick={handleZoomOut}
            disabled={zoomLevel <= 12}
            aria-label="Zoom out map"
            title="Zoom Out"
            className="flex h-7 w-7 items-center justify-center text-[#292C24] hover:bg-[#EDE6D8] disabled:opacity-40"
          >
            <Minus className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>

        {/* Scale & Status Pill Inside Map Frame */}
        <div className="absolute top-2.5 left-2.5 z-10 flex flex-wrap items-center gap-1.5">
          <span
            className={`inline-flex items-center gap-1.5 rounded-lg border border-[#292929]/40 px-2 py-1 font-['Space_Grotesk'] text-[10px] font-bold shadow-xs ${
              isEmergency
                ? 'bg-[#B94B45] text-white'
                : 'bg-[#F7F4EC]/95 text-[#292C24]'
            }`}
          >
            {isEmergency ? (
              <ShieldAlert className="h-3 w-3" aria-hidden="true" />
            ) : (
              <Radio className="h-3 w-3 text-[#68734A]" aria-hidden="true" />
            )}
            <span>{isEmergency ? 'SOS LIVE TRACKING' : `Scale ~${approxMetersSpan}m`}</span>
          </span>
        </div>

        {/* Coordinate Canvas */}
        <div className="relative h-48 w-full">
          <svg
            viewBox="0 0 300 176"
            className="h-full w-full"
            role="img"
            aria-label={
              isGpsActive
                ? `Live GPS marker at ${realGps.lat.toFixed(5)}, ${realGps.lng.toFixed(5)}`
                : 'GPS location viewport inactive'
            }
          >
            <defs>
              <pattern
                id="liveCoordGrid"
                width={gridStep}
                height={gridStep}
                patternUnits="userSpaceOnUse"
              >
                <path
                  d={`M ${gridStep} 0 L 0 0 0 ${gridStep}`}
                  fill="none"
                  stroke="rgba(41,41,41,0.11)"
                  strokeWidth="0.7"
                />
              </pattern>
              <radialGradient id="gpsAccuracyHalo" cx="50%" cy="50%" r="50%">
                <stop
                  offset="0%"
                  stopColor={isEmergency ? 'rgba(185,75,69,0.24)' : 'rgba(104,115,74,0.22)'}
                />
                <stop offset="100%" stopColor="rgba(104,115,74,0)" />
              </radialGradient>
            </defs>

            <rect width="300" height="176" fill="url(#liveCoordGrid)" />

            {/* Subtle compass axes */}
            <line x1="150" y1="8" x2="150" y2="168" stroke="rgba(41,41,41,0.1)" strokeDasharray="3 3" />
            <line x1="12" y1="88" x2="288" y2="88" stroke="rgba(41,41,41,0.1)" strokeDasharray="3 3" />

            {isGpsActive && (
              <>
                <circle
                  cx="150"
                  cy="88"
                  r={Math.max(24, Math.min(70, 44 * zoomScale))}
                  fill="url(#gpsAccuracyHalo)"
                  stroke={isEmergency ? 'rgba(185,75,69,0.35)' : 'rgba(104,115,74,0.38)'}
                  strokeDasharray="4 3"
                />

                {scaledTrail.length > 1 && (
                  <polyline
                    fill="none"
                    stroke={isEmergency ? '#B94B45' : '#68734A'}
                    strokeWidth="2.2"
                    strokeDasharray="4 3"
                    points={scaledTrail.map((p) => `${p.vx},${p.vy}`).join(' ')}
                  />
                )}

                {scaledTrail.map((pt, i) => {
                  const isLatest = i === scaledTrail.length - 1;
                  return (
                    <circle
                      key={`${pt.timestamp}-${i}`}
                      cx={pt.vx}
                      cy={pt.vy}
                      r={isLatest ? 5 : 2.3}
                      fill={isLatest ? (isEmergency ? '#B94B45' : '#35452F') : '#68734A'}
                      stroke={isLatest ? '#F7F4EC' : 'none'}
                      strokeWidth={isLatest ? 1.5 : 0}
                    />
                  );
                })}

                {/* Pulsing outer ring on latest real GPS marker */}
                <circle
                  cx="150"
                  cy="88"
                  r="14"
                  fill={isEmergency ? 'rgba(185,75,69,0.16)' : 'rgba(104,115,74,0.16)'}
                  stroke={isEmergency ? 'rgba(185,75,69,0.65)' : 'rgba(104,115,74,0.6)'}
                  strokeWidth="1.2"
                />
              </>
            )}
          </svg>

          {/* Honest empty / acquiring / permission-denied state overlay (no fake coordinates) */}
          {!isGpsActive && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#F7F4EC]/75 px-4 text-center backdrop-blur-[1px]">
              <MapPin className="mb-1.5 h-6 w-6 text-[#B94B45]" aria-hidden="true" />
              <p className="font-['Sora'] text-xs font-bold text-[#292C24]">
                {gpsMode === 'ACQUIRING'
                  ? 'Requesting Device GPS Fix…'
                  : gpsMode === 'PERMISSION_DENIED'
                    ? 'Browser GPS Permission Denied'
                    : 'Live GPS Coordinates Unavailable'}
              </p>
              <p className="mt-1 max-w-sm text-[11px] leading-relaxed text-[#292C24]/75">
                {gpsMessage}
              </p>
            </div>
          )}
        </div>

        {/* Bottom Map Status Strip */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#292929]/25 bg-[#EDE6D8]/75 px-3 py-1.5 font-['Space_Grotesk'] text-[11px] tabular-nums text-[#292C24]">
          <span className="truncate">{gpsMessage}</span>
          {realGps && (
            <span className="shrink-0 font-bold text-[#35452F]">
              {realGps.lat.toFixed(6)}, {realGps.lng.toFixed(6)}
            </span>
          )}
        </div>
      </div>

      {/* Required Map Action Buttons: Locate Me, Open in Google Maps, Share Live Location */}
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <InteractiveButton
          type="button"
          onClick={onLocateMe}
          className="rounded-xl border border-[#292929] bg-[#68734A] px-3 py-2 text-xs font-semibold text-[#F7F4EC] hover:bg-[#35452F] whitespace-nowrap shrink-0"
        >
          <Crosshair className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Locate Me</span>
        </InteractiveButton>

        {googleMapsUrl ? (
          <a
            href={googleMapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-interactive inline-flex items-center gap-1.5 rounded-xl border border-[#292929] bg-[#F7F4EC] px-3 py-2 text-xs font-semibold text-[#292C24] hover:bg-[#E5DDCC] whitespace-nowrap shrink-0"
          >
            <ExternalLink className="h-3.5 w-3.5 text-[#68734A]" aria-hidden="true" />
            <span>Open in Google Maps</span>
          </a>
        ) : (
          <button
            type="button"
            disabled
            title="Acquire GPS coordinates first to open in Google Maps"
            className="inline-flex cursor-not-allowed items-center gap-1.5 rounded-xl border border-[#292929]/30 bg-[#F7F4EC]/60 px-3 py-2 text-xs font-semibold text-[#292C24]/45 whitespace-nowrap shrink-0"
          >
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Open in Google Maps</span>
          </button>
        )}

        <InteractiveButton
          type="button"
          onClick={onShareLiveLocation}
          className={`rounded-xl border border-[#292929] px-3 py-2 text-xs font-semibold whitespace-nowrap shrink-0 ${
            isEmergency
              ? 'bg-[#B94B45] text-white hover:bg-[#9E3B36]'
              : 'bg-[#F7F4EC] text-[#292C24] hover:bg-[#E5DDCC]'
          }`}
        >
          <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Share Live Location</span>
        </InteractiveButton>
      </div>

      {locationShareFeedback && (
        <p className="mt-2 font-['Space_Grotesk'] text-[11px] font-semibold text-[#35452F]">
          {locationShareFeedback}
        </p>
      )}

      {/* Emergency Location Dashboard Readouts */}
      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
        <div className="rounded-lg border border-[#292929]/25 bg-[#F7F4EC] px-2.5 py-2">
          <div className="text-[10px] font-medium text-[#292C24]/65">GPS Status</div>
          <div
            className={`mt-0.5 font-['Space_Grotesk'] text-xs font-bold ${
              isGpsActive ? 'text-[#35452F]' : 'text-[#B94B45]'
            }`}
          >
            {isGpsActive ? 'Active' : 'Inactive'}
          </div>
        </div>

        <div className="rounded-lg border border-[#292929]/25 bg-[#F7F4EC] px-2.5 py-2">
          <div className="text-[10px] font-medium text-[#292C24]/65">Location Accuracy</div>
          <div className="mt-0.5 font-['Space_Grotesk'] text-xs font-bold tabular-nums text-[#292C24]">
            {realGps ? `±${Math.round(realGps.acc)} m` : 'Unavailable'}
          </div>
        </div>

        <div className="rounded-lg border border-[#292929]/25 bg-[#F7F4EC] px-2.5 py-2">
          <div className="text-[10px] font-medium text-[#292C24]/65">Tracking Status</div>
          <div
            className={`mt-0.5 truncate font-['Space_Grotesk'] text-xs font-bold ${
              isEmergency ? 'text-[#B94B45]' : isGpsActive ? 'text-[#35452F]' : 'text-[#292C24]/70'
            }`}
          >
            {trackingStatusLabel}
          </div>
        </div>

        <div className="rounded-lg border border-[#292929]/25 bg-[#F7F4EC] px-2.5 py-2">
          <div className="text-[10px] font-medium text-[#292C24]/65">Latitude</div>
          <div className="mt-0.5 font-['Space_Grotesk'] text-xs font-bold tabular-nums text-[#292C24]">
            {realGps ? realGps.lat.toFixed(6) : 'Not acquired'}
          </div>
        </div>

        <div className="rounded-lg border border-[#292929]/25 bg-[#F7F4EC] px-2.5 py-2">
          <div className="text-[10px] font-medium text-[#292C24]/65">Longitude</div>
          <div className="mt-0.5 font-['Space_Grotesk'] text-xs font-bold tabular-nums text-[#292C24]">
            {realGps ? realGps.lng.toFixed(6) : 'Not acquired'}
          </div>
        </div>

        <div className="rounded-lg border border-[#292929]/25 bg-[#F7F4EC] px-2.5 py-2">
          <div className="text-[10px] font-medium text-[#292C24]/65">Last Location Update</div>
          <div className="mt-0.5 font-['Space_Grotesk'] text-xs font-bold tabular-nums text-[#292C24]">
            {gpsLastUpdatedLabel}
          </div>
        </div>
      </div>

      {/* Google Maps Link Row */}
      <div className="mt-2.5 rounded-lg border border-[#292929]/25 bg-[#F7F4EC] px-3 py-2">
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
          <span className="font-['Space_Grotesk'] font-bold text-[#292C24]/70">
            Google Maps Link:
          </span>
          {googleMapsUrl ? (
            <a
              href={googleMapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="truncate font-['Space_Grotesk'] font-semibold text-[#35452F] underline hover:text-[#68734A]"
            >
              {googleMapsUrl}
            </a>
          ) : (
            <span className="font-['Space_Grotesk'] text-[#292C24]/55">
              Generated automatically once GPS lock is active
            </span>
          )}
        </div>
      </div>

      {/* Motion & Interactive Embedded Map Notice */}
      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#292C24]/70">
        <span>{motionStatus} · Last gesture: {lastGesture}</span>
        <span>Embedded Google Maps tiles not enabled; external Google Maps link active</span>
      </div>
    </div>
  );
}
