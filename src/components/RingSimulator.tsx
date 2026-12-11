import { useEffect, useRef, useState } from 'react';
import {
  Activity,
  BatteryCharging,
  RotateCcw,
  ShieldOff,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { RingState } from '../types/rescue';
import { InteractiveButton } from './InteractiveButton';

interface RingSimulatorProps {
  ringState: RingState;
  statusTitle: string;
  statusHint: string;
  holdProgress: number;
  countdownSec: number | null;
  buzzKey: number;
  silentMode: boolean;
  charging: boolean;
  tapCount: number;
  emergencyNumber: string;
  onStartHold: () => void;
  onEndHoldEarly: () => void;
  onCancelAlert: () => void;
  onSimulateFall: () => void;
  onTripleTap: () => void;
  onSilentZigZag: () => void;
  onToggleSilent: () => void;
  onToggleCharging: () => void;
  onReset: () => void;
}

const BTN_RING_CIRCUMFERENCE = 2 * Math.PI * 56; // r = 56 -> 351.86
const CROWN_CIRCUMFERENCE = 2 * Math.PI * 39; // r = 39 -> 245.04

export function RingSimulator({
  ringState,
  statusTitle,
  statusHint,
  holdProgress,
  countdownSec,
  buzzKey,
  silentMode,
  charging,
  tapCount,
  emergencyNumber,
  onStartHold,
  onEndHoldEarly,
  onCancelAlert,
  onSimulateFall,
  onTripleTap,
  onSilentZigZag,
  onToggleSilent,
  onToggleCharging,
  onReset,
}: RingSimulatorProps) {
  const [bendValue, setBendValue] = useState(0);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
  const [ledOffset, setLedOffset] = useState(0);
  const [isBuzzing, setIsBuzzing] = useState(false);

  const zigZagRef = useRef<{ dir: number; rev: number; start: number; lastX: number } | null>(null);

  useEffect(() => {
    const speed = ringState === 'ACTIVE_ALERT' || ringState === 'HOLDING' ? 11 : 4;
    const id = window.setInterval(() => {
      setLedOffset((prev) => (prev + speed) % 360);
    }, 55);
    return () => clearInterval(id);
  }, [ringState]);

  useEffect(() => {
    if (buzzKey === 0) return;
    setIsBuzzing(true);
    const id = window.setTimeout(() => setIsBuzzing(false), 880);
    return () => clearTimeout(id);
  }, [buzzKey]);

  const isHolding = ringState === 'HOLDING';
  const isFallCheck = ringState === 'FALL_CHECK';
  const isActive = ringState === 'ACTIVE_ALERT';

  const remainingHoldSec = Math.max(0, 3.0 - holdProgress * 3.0).toFixed(1);
  const btnStrokeDashoffset = BTN_RING_CIRCUMFERENCE * (1 - holdProgress);
  const crownStrokeDashoffset = CROWN_CIRCUMFERENCE * (1 - holdProgress);

  const handleRingPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ rx: -ny * 12, ry: nx * 14 });

    if (zigZagRef.current) {
      const dx = e.clientX - zigZagRef.current.lastX;
      if (Math.abs(dx) >= 24) {
        const dir = dx > 0 ? 1 : -1;
        if (zigZagRef.current.dir !== 0 && dir !== zigZagRef.current.dir) {
          zigZagRef.current.rev += 1;
        }
        zigZagRef.current.dir = dir;
        zigZagRef.current.lastX = e.clientX;
        if (zigZagRef.current.rev >= 3 && Date.now() - zigZagRef.current.start < 2500) {
          zigZagRef.current = null;
          onSilentZigZag();
        }
      }
    }
  };

  const handleRingPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('[data-sos-trigger="true"]')) return;
    zigZagRef.current = { dir: 0, rev: 0, start: Date.now(), lastX: e.clientX };
  };

  const handleRingBodyClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('[data-sos-trigger="true"]')) return;
    onTripleTap();
  };

  const ringTransform = `perspective(780px) rotateX(${tilt.rx + bendValue * 0.25}deg) rotateY(${tilt.ry + bendValue * 0.4}deg) scale(${1 - bendValue / 430})`;

  return (
    <section
      aria-label="Matte Black Smart Ring Hardware Simulator"
      className={`flex h-full flex-col justify-between rounded-2xl p-6 transition-all duration-300 ${
        isActive ? 'ivory-card-alert' : 'ivory-card'
      }`}
    >
      <div>
        {/* Card Header */}
        <div className="mb-3 flex items-center justify-between gap-4 border-b border-[#292929]/15 pb-3">
          <div>
            <p className="font-['Space_Grotesk'] text-[11px] font-bold tracking-wider text-[#68734A]">
              HARDWARE TWIN · MATTE BLACK SERIES
            </p>
            <h2 className="font-['Sora'] text-lg font-bold text-[#292C24]">
              Rescue Net Smart Ring
            </h2>
          </div>

          <div className="text-right font-['Space_Grotesk'] text-xs font-bold tabular-nums">
            {isHolding ? (
              <span className="text-[#B94B45]">HOLD {remainingHoldSec}s</span>
            ) : isFallCheck && countdownSec !== null ? (
              <span className="text-[#B94B45]">FALL CHECK {countdownSec}s</span>
            ) : isActive ? (
              <span className="inline-flex items-center gap-1.5 text-[#35452F]">
                <span className="h-2 w-2 rounded-full bg-[#68734A] animate-pulse" aria-hidden="true" />
                <span>SOS ACTIVE</span>
              </span>
            ) : (
              <span className="text-[#35452F]">ARMED · READY</span>
            )}
          </div>
        </div>

        {/* Luxury Matte-Black 3D Smart Ring Visualization */}
        <div
          onPointerMove={handleRingPointerMove}
          onPointerLeave={() => {
            setTilt({ rx: 0, ry: 0 });
            zigZagRef.current = null;
          }}
          onPointerDown={handleRingPointerDown}
          onPointerUp={() => {
            zigZagRef.current = null;
          }}
          onPointerCancel={() => {
            zigZagRef.current = null;
          }}
          onClick={handleRingBodyClick}
          className={`relative mx-auto flex h-[252px] w-full max-w-[310px] select-none items-center justify-center touch-none ${
            isBuzzing ? 'animate-ring-buzz' : ''
          }`}
        >
          {/* Soft studio aura beneath hardware */}
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute h-44 w-44 rounded-full blur-2xl transition-colors duration-500 ${
              isActive || isHolding ? 'bg-[#B94B45]/30 animate-sos-aura' : 'bg-[#292929]/12'
            }`}
          />

          {(isActive || isHolding) && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute h-44 w-44 rounded-full border border-[#B94B45]/45 animate-beacon-ring"
            />
          )}

          <svg
            viewBox="0 0 320 278"
            className="relative z-10 h-[244px] w-[286px] drop-shadow-[0_24px_28px_rgba(15,15,15,0.34)] transition-transform duration-150 ease-out"
            style={{ transform: ringTransform }}
            role="img"
            aria-label="Matte Black Metallic Smart Ring with Deep Crimson SOS Button"
          >
            <defs>
              {/* Deep Black Outer Ring Rim */}
              <linearGradient id="deepBlackOuter" x1="15%" y1="0%" x2="85%" y2="100%">
                <stop offset="0%" stopColor="#3B3B3E" />
                <stop offset="20%" stopColor="#1B1B1D" />
                <stop offset="55%" stopColor="#0C0C0D" />
                <stop offset="85%" stopColor="#222225" />
                <stop offset="100%" stopColor="#09090A" />
              </linearGradient>

              {/* Matte Black Brushed Metallic Body */}
              <linearGradient id="matteBlackBody" x1="0%" y1="15%" x2="100%" y2="85%">
                <stop offset="0%" stopColor="#2D2D30" />
                <stop offset="30%" stopColor="#151515" />
                <stop offset="65%" stopColor="#121213" />
                <stop offset="100%" stopColor="#292929" />
              </linearGradient>

              {/* Glossy Black Inner Surface */}
              <linearGradient id="glossyBlackInner" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#262629" />
                <stop offset="40%" stopColor="#080809" />
                <stop offset="70%" stopColor="#1A1A1D" />
                <stop offset="100%" stopColor="#050506" />
              </linearGradient>

              {/* Brushed Metal Fine Pattern */}
              <pattern id="brushedGrain" width="6" height="6" patternUnits="userSpaceOnUse">
                <line x1="0" y1="1.5" x2="6" y2="1.5" stroke="rgba(255,255,255,0.035)" strokeWidth="0.6" />
                <line x1="0" y1="4.5" x2="6" y2="4.5" stroke="rgba(0,0,0,0.22)" strokeWidth="0.6" />
              </pattern>

              {/* Deep Crimson Red SOS Button */}
              <radialGradient id="crimsonSosBtn" cx="42%" cy="32%" r="68%">
                <stop offset="0%" stopColor="#D6625B" />
                <stop offset="55%" stopColor="#B94B45" />
                <stop offset="100%" stopColor="#7A2622" />
              </radialGradient>

              <filter id="crimsonGlow" x="-40%" y="-40%" width="180%" height="180%">
                <feGaussianBlur stdDeviation="4" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            {/* Realistic Studio Shadow */}
            <ellipse cx="160" cy="252" rx="84" ry="12" fill="rgba(15,15,15,0.24)" />

            {/* Outer Metallic Black Outline Ring */}
            <ellipse
              cx="160"
              cy="158"
              rx="105"
              ry="85"
              fill="none"
              stroke="#292929"
              strokeWidth="38"
            />

            {/* Deep Black Outer Ring Body */}
            <ellipse
              cx="160"
              cy="158"
              rx="104"
              ry="84"
              fill="none"
              stroke="url(#deepBlackOuter)"
              strokeWidth="34"
            />

            {/* Matte Black Brushed Metallic Center Band */}
            <ellipse
              cx="160"
              cy="158"
              rx="104"
              ry="84"
              fill="none"
              stroke="url(#matteBlackBody)"
              strokeWidth="20"
            />
            <ellipse
              cx="160"
              cy="158"
              rx="104"
              ry="84"
              fill="none"
              stroke="url(#brushedGrain)"
              strokeWidth="30"
            />

            {/* Studio Rim Reflection Arc */}
            <path
              d="M 63 136 A 104 84 0 0 1 257 136"
              fill="none"
              stroke="rgba(255,255,255,0.22)"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
            <path
              d="M 88 214 A 104 84 0 0 0 232 214"
              fill="none"
              stroke="rgba(255,255,255,0.08)"
              strokeWidth="1.2"
              strokeLinecap="round"
            />

            {/* Glossy Black Inner Surface */}
            <ellipse
              cx="160"
              cy="158"
              rx="87"
              ry="67"
              fill="none"
              stroke="url(#glossyBlackInner)"
              strokeWidth="6"
            />
            <path
              d="M 80 144 A 87 67 0 0 1 240 144"
              fill="none"
              stroke="rgba(255,255,255,0.16)"
              strokeWidth="1"
              strokeLinecap="round"
            />

            {/* Small Olive-Green LED Indicators on Chassis */}
            <circle cx="88" cy="112" r="2.6" fill={isActive ? '#B94B45' : '#68734A'} />
            <circle cx="88" cy="112" r="4.5" fill="none" stroke="rgba(104,115,74,0.35)" strokeWidth="0.8" />
            <circle cx="232" cy="112" r="2.6" fill={isActive ? '#B94B45' : '#68734A'} />

            {/* Biometric Inner Sensor Array with Olive-Green Status LEDs */}
            <rect
              x="143"
              y="220"
              width="34"
              height="9"
              rx="4.5"
              fill="#0A0A0C"
              stroke="#292929"
              strokeWidth="1.2"
            />
            <circle cx="152" cy="224.5" r="2.1" fill={isActive ? '#B94B45' : '#68734A'} />
            <circle cx="160" cy="224.5" r="2.1" fill="#82915E" />
            <circle cx="168" cy="224.5" r="2.1" fill={isActive ? '#B94B45' : '#68734A'} />

            {/* Subtle Rotating Olive-Green LED Light-Guide */}
            <ellipse
              cx="160"
              cy="158"
              rx="95"
              ry="75"
              fill="none"
              stroke={isActive || isHolding ? '#B94B45' : '#68734A'}
              strokeWidth="2.4"
              strokeDasharray="42 320"
              strokeDashoffset={-ledOffset}
              strokeLinecap="round"
              opacity="0.92"
            />

            {/* Top SOS Crown Black Metallic Bezel */}
            <circle
              cx="160"
              cy="68"
              r="45"
              fill="#151515"
              stroke="#292929"
              strokeWidth="2.5"
            />
            <circle
              cx="160"
              cy="68"
              r="39"
              fill="none"
              stroke="rgba(255,255,255,0.1)"
              strokeWidth="3.5"
            />
            <circle
              cx="160"
              cy="68"
              r="39"
              fill="none"
              stroke={isActive || isHolding ? '#B94B45' : '#68734A'}
              strokeWidth="4"
              strokeLinecap="round"
              strokeDasharray={CROWN_CIRCUMFERENCE}
              strokeDashoffset={crownStrokeDashoffset}
              transform="rotate(-90 160 68)"
            />

            {/* Premium Circular Crimson SOS Button on Top of Ring */}
            <g
              data-sos-trigger="true"
              tabIndex={0}
              role="button"
              aria-label="Hold circular SOS button on ring for 3 seconds"
              className="cursor-pointer focus:outline-none"
              style={{
                transform: isHolding ? 'translateY(2px) scale(0.93)' : 'translateY(0) scale(1)',
                transformOrigin: '160px 68px',
                transition: 'transform 140ms cubic-bezier(0.16, 1, 0.3, 1)',
              }}
              onPointerDown={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onStartHold();
              }}
              onPointerUp={(e) => {
                e.stopPropagation();
                onEndHoldEarly();
              }}
              onPointerLeave={onEndHoldEarly}
              onPointerCancel={onEndHoldEarly}
              onKeyDown={(e) => {
                if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) {
                  e.preventDefault();
                  onStartHold();
                }
              }}
              onKeyUp={(e) => {
                if (e.key === ' ' || e.key === 'Enter') {
                  onEndHoldEarly();
                }
              }}
            >
              {/* Soft Red Glow */}
              <circle
                cx="160"
                cy="68"
                r="33"
                fill="rgba(185, 75, 69, 0.35)"
                filter="url(#crimsonGlow)"
              />
              {/* Black Metallic Outer Border */}
              <circle
                cx="160"
                cy="68"
                r="32"
                fill="#151515"
                stroke="#292929"
                strokeWidth="2"
              />
              {/* Deep Crimson Red Surface */}
              <circle cx="160" cy="68" r="29" fill="url(#crimsonSosBtn)" />
              {/* Thin Silver Inner Outline */}
              <circle
                cx="160"
                cy="68"
                r="26.5"
                fill="none"
                stroke="#D8DCE0"
                strokeWidth="0.9"
                opacity="0.88"
              />
              <text
                x="160"
                y="72.5"
                textAnchor="middle"
                fill="#FFFFFF"
                fontSize={isHolding ? '12.5' : '13.5'}
                fontWeight="800"
                fontFamily="Sora, sans-serif"
                letterSpacing="0.09em"
              >
                {isHolding ? `${remainingHoldSec}s` : 'SOS'}
              </text>
            </g>
          </svg>
        </div>

        {/* Dedicated Tactile Circular SOS Control Pad */}
        <div className="mt-1 flex flex-col items-center">
          <div className="relative flex h-[138px] w-[138px] items-center justify-center">
            {isActive && (
              <span
                aria-hidden="true"
                className="absolute inset-0 rounded-full border-2 border-[#68734A]/65 animate-beacon-ring"
              />
            )}

            {/* Outer Olive & Black Metallic Countdown Ring */}
            <svg
              viewBox="0 0 132 132"
              className="pointer-events-none absolute inset-0 h-full w-full -rotate-90"
              aria-hidden="true"
            >
              <circle
                cx="66"
                cy="66"
                r="56"
                fill="none"
                stroke="rgba(41, 41, 41, 0.18)"
                strokeWidth="5"
              />
              <circle
                cx="66"
                cy="66"
                r="56"
                fill="none"
                stroke={isActive || isHolding ? '#B94B45' : '#68734A'}
                strokeWidth="5.5"
                strokeLinecap="round"
                strokeDasharray={BTN_RING_CIRCUMFERENCE}
                strokeDashoffset={btnStrokeDashoffset}
              />
            </svg>

            {/* Primary Circular SOS Button: Crimson Red + Black Metallic Border + Thin Silver Inner Ring */}
            <button
              type="button"
              data-sos-trigger="true"
              disabled={ringState !== 'IDLE' && ringState !== 'HOLDING'}
              onPointerDown={(e) => {
                e.preventDefault();
                onStartHold();
              }}
              onPointerUp={onEndHoldEarly}
              onPointerLeave={onEndHoldEarly}
              onPointerCancel={onEndHoldEarly}
              onKeyDown={(e) => {
                if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) {
                  e.preventDefault();
                  onStartHold();
                }
              }}
              onKeyUp={(e) => {
                if (e.key === ' ' || e.key === 'Enter') {
                  onEndHoldEarly();
                }
              }}
              aria-label="Press and hold SOS button for 3 seconds"
              className={`relative z-10 flex h-[98px] w-[98px] select-none flex-col items-center justify-center rounded-full border-[3px] border-[#151515] font-['Sora'] transition-all duration-150 touch-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#292929] ${
                isHolding
                  ? 'scale-[0.91] bg-[#9B3630] text-white shadow-[inset_0_5px_12px_rgba(0,0,0,0.45),0_0_26px_rgba(185,75,69,0.58)]'
                  : isActive
                    ? 'bg-[#B94B45] text-white shadow-[0_0_24px_rgba(185,75,69,0.52)]'
                    : ringState === 'IDLE'
                      ? 'bg-[#B94B45] text-white shadow-[0_10px_24px_-4px_rgba(185,75,69,0.5)] hover:scale-[1.03] hover:shadow-[0_12px_28px_-2px_rgba(185,75,69,0.62)]'
                      : 'cursor-not-allowed bg-[#D8D0BE] text-[#292C24]/50'
              }`}
            >
              {/* Thin Silver Inner Outline */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-[3px] rounded-full border border-[#D8DCE0]/85"
              />
              <span className="relative z-10 text-lg font-extrabold tracking-wider">
                {isHolding ? `${remainingHoldSec}s` : 'SOS'}
              </span>
              <span className="relative z-10 mt-0.5 font-['Space_Grotesk'] text-[9.5px] font-semibold tracking-wider text-white/90">
                {isHolding
                  ? 'KEEP HOLDING'
                  : isActive
                    ? 'ACTIVE'
                    : isFallCheck
                      ? `${countdownSec ?? 0}s CHECK`
                      : 'HOLD 3.0s'}
              </span>
            </button>
          </div>

          {(isActive || isFallCheck) && (
            <InteractiveButton
              type="button"
              onClick={onCancelAlert}
              className="mt-3 rounded-xl border border-[#292929] bg-[#EDE6D8] px-5 py-2 text-xs font-semibold text-[#292C24] shadow-sm hover:bg-[#35452F] hover:text-[#F7F4EC] whitespace-nowrap"
            >
              <ShieldOff className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                {isFallCheck ? `I Am Safe · Cancel (${countdownSec ?? 0}s)` : 'Cancel Emergency'}
              </span>
            </InteractiveButton>
          )}
        </div>
      </div>

      {/* Live Status + TPU Flex + Hardware Actions (contained cleanly inside card) */}
      <div className="mt-4 space-y-3">
        <div className="rounded-xl border border-[#292929]/30 bg-[#EDE6D8]/65 px-4 py-2.5 text-center">
          <p aria-live="polite" className="font-['Space_Grotesk'] text-sm font-bold text-[#292C24]">
            {statusTitle}
          </p>
          <p className="mt-0.5 text-xs leading-relaxed text-[#292C24]/75">{statusHint}</p>
        </div>

        <div className="rounded-xl border border-[#292929]/25 bg-[#EDE6D8]/45 px-4 py-2.5">
          <div className="mb-1 flex items-center justify-between text-xs">
            <label htmlFor="tpu-bend-slider" className="font-medium text-[#292C24]">
              Flexible Chassis Bend Demo
            </label>
            <span className="font-['Space_Grotesk'] font-semibold tabular-nums text-[#35452F]">
              {bendValue < 80 ? `${bendValue}% · Elastic OK` : `${bendValue}% · Max Flex`}
            </span>
          </div>
          <input
            id="tpu-bend-slider"
            type="range"
            min={0}
            max={100}
            value={bendValue}
            onChange={(e) => setBendValue(Number(e.target.value))}
            onMouseUp={() => setBendValue(0)}
            onTouchEnd={() => setBendValue(0)}
            onBlur={() => setBendValue(0)}
            className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-[#D3C9B5] accent-[#68734A]"
          />
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2">
          <InteractiveButton
            type="button"
            onClick={onSimulateFall}
            disabled={ringState !== 'IDLE'}
            className="rounded-xl border border-[#292929] bg-[#F7F4EC] px-3 py-1.5 text-xs font-semibold text-[#292C24] hover:bg-[#EDE6D8] disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap shrink-0"
          >
            <Activity className="h-3.5 w-3.5 text-[#B94B45]" aria-hidden="true" />
            <span>Simulate Fall</span>
          </InteractiveButton>

          <InteractiveButton
            type="button"
            onClick={onTripleTap}
            disabled={ringState !== 'IDLE'}
            className="rounded-xl border border-[#292929] bg-[#F7F4EC] px-3 py-1.5 text-xs font-semibold text-[#292C24] hover:bg-[#EDE6D8] disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap shrink-0"
          >
            <Zap className="h-3.5 w-3.5 text-[#68734A]" aria-hidden="true" />
            <span className="tabular-nums">Tap ×3 ({tapCount}/3)</span>
          </InteractiveButton>

          <InteractiveButton
            type="button"
            onClick={onToggleSilent}
            className={`rounded-xl border border-[#292929] px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 ${
              silentMode
                ? 'bg-[#35452F] text-[#F7F4EC]'
                : 'bg-[#F7F4EC] text-[#292C24] hover:bg-[#EDE6D8]'
            }`}
          >
            {silentMode ? (
              <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <Volume2 className="h-3.5 w-3.5 text-[#68734A]" aria-hidden="true" />
            )}
            <span>{silentMode ? 'Silent: On' : 'Silent: Off'}</span>
          </InteractiveButton>

          <InteractiveButton
            type="button"
            onClick={onToggleCharging}
            className={`rounded-xl border border-[#292929] px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 ${
              charging
                ? 'bg-[#68734A] text-[#F7F4EC]'
                : 'bg-[#F7F4EC] text-[#292C24] hover:bg-[#EDE6D8]'
            }`}
          >
            <BatteryCharging className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{charging ? 'Charging: On' : 'Charge Dock'}</span>
          </InteractiveButton>

          <InteractiveButton
            type="button"
            onClick={onReset}
            className="rounded-xl border border-[#292929] bg-[#F7F4EC] px-3 py-1.5 text-xs font-semibold text-[#292C24] hover:border-[#B94B45] hover:text-[#B94B45] whitespace-nowrap shrink-0"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Reset</span>
          </InteractiveButton>
        </div>

        <p className="text-center text-[11px] text-[#292C24]/65">
          Emergency target <span className="font-['Space_Grotesk'] font-bold">{emergencyNumber}</span> · Triple-tap ring, zig-zag swipe for silent SOS, or hold Space.
        </p>
      </div>
    </section>
  );
}
