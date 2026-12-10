import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Navigation,
  RefreshCw,
  ShieldCheck,
  ShieldOff,
} from 'lucide-react';
import { RideRequest, RideStatus, SharedTripPublic } from '../types/nia';
import { ASSETS, getRideStatusLabel } from '../data/mockNairobiData';
import {
  extractCorridorArea,
  minimizePersonName,
} from '../utils/accessibilityMatching';
import { NiaLogo } from './NiaLogo';

interface SharedTripPublicViewProps {
  ride: RideRequest | null;
  sharedPublic?: SharedTripPublic | null;
  shareToken: string;
  reducedMotion?: boolean;
  onExitPublicView: () => void;
}

const STATUS_SEQUENCE: RideStatus[] = [
  'pending_partner',
  'driver_assigned',
  'en_route',
  'arrived_kerb',
  'boarding',
  'in_transit',
  'completed',
];

export const SharedTripPublicView: React.FC<SharedTripPublicViewProps> = ({
  ride,
  sharedPublic,
  shareToken,
  reducedMotion = false,
  onExitPublicView,
}) => {
  const [pulseOffset, setPulseOffset] = useState(0);

  // Minimize PII: build a strict minimized view projection even when falling back to local ride state
  const viewData: SharedTripPublic | null = sharedPublic
    ? sharedPublic
    : ride
      ? {
          token: shareToken,
          rideId: ride.id,
          ownerUid: ride.ownerUid ?? '',
          displayRiderName: minimizePersonName(ride.riderName),
          corridorLabel: extractCorridorArea(ride.pickup),
          destinationName: ride.destination,
          partnerName: ride.partnerName,
          driverFirstName: (ride.driverName ?? '').split(' ')[0] ?? '',
          vehicleModel: ride.vehicleModel ?? '',
          vehiclePlate: ride.vehiclePlate ?? '',
          status: ride.status,
          revoked: Boolean(ride.shareRevoked),
          expiresAtMs: ride.shareExpiresAtMs ?? Date.now() + 24 * 60 * 60 * 1000,
        }
      : null;

  const isExpiredOrRevoked = Boolean(
    viewData && (viewData.revoked || viewData.expiresAtMs <= Date.now())
  );

  useEffect(() => {
    if (!viewData || isExpiredOrRevoked || reducedMotion) return;
    if (viewData.status !== 'en_route' && viewData.status !== 'in_transit') return;
    const timer = window.setInterval(() => {
      setPulseOffset((prev) => (prev + 1) % 6);
    }, 2500);
    return () => window.clearInterval(timer);
  }, [viewData, isExpiredOrRevoked, reducedMotion]);

  if (!viewData || isExpiredOrRevoked) {
    return (
      <div className="min-h-screen bg-[#F8F6F1] dark:bg-[#0B1220] text-[#15213B] dark:text-[#F4F2EC] flex flex-col">
        <a href="#main-content" className="skip-link">
          Skip to main content
        </a>
        <header className="sticky top-0 z-20 bg-[#F8F6F1]/95 dark:bg-[#131D31]/95 backdrop-blur-md border-b border-[#15213B]/15 dark:border-[#F4F2EC]/15 px-6 py-4 flex items-center justify-between nia-surface">
          <NiaLogo
            variant="wordmark"
            className="h-7 w-auto text-[#15213B] dark:text-[#F4F2EC] shrink-0"
          />
          <button
            type="button"
            onClick={onExitPublicView}
            className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-500 dark:border-slate-500 bg-white dark:bg-slate-800 text-xs font-semibold text-[#15213B] dark:text-[#F4F2EC] hover:bg-[#F1EDE4] dark:hover:bg-slate-700"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Open Nia Workspace</span>
          </button>
        </header>
        <main
          id="main-content"
          tabIndex={-1}
          className="flex-1 flex items-center justify-center p-6"
        >
          <section
            aria-labelledby="shared-not-found-heading"
            className="max-w-md w-full nia-card rounded-2xl p-8 text-center space-y-4 nia-surface"
          >
            <div className="w-12 h-12 rounded-full bg-amber-50 dark:bg-amber-950/60 border border-amber-300 dark:border-amber-700 mx-auto flex items-center justify-center text-amber-800 dark:text-amber-300">
              <ShieldOff className="w-6 h-6" aria-hidden="true" />
            </div>
            <h1
              id="shared-not-found-heading"
              className="font-display text-xl font-bold text-slate-900 dark:text-white"
            >
              {isExpiredOrRevoked
                ? 'Shared Trip Link Revoked or Expired'
                : 'Shared Trip Link Not Found'}
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              {isExpiredOrRevoked
                ? 'The rider or caregiver revoked this public tracking link, or its 24-hour window expired.'
                : 'No active shared trip matched this secure token. Public links are unenumerable and expire automatically after 24 hours.'}
            </p>
            <button
              type="button"
              onClick={onExitPublicView}
              className="min-h-[44px] px-4 py-2.5 rounded-lg bg-[#0F2942] dark:bg-teal-700 text-white text-xs font-semibold hover:bg-slate-800 dark:hover:bg-teal-600"
            >
              Return to Nia
            </button>
          </section>
        </main>
      </div>
    );
  }

  const currentIdx = Math.max(0, STATUS_SEQUENCE.indexOf(viewData.status));
  const baseProgress =
    viewData.status === 'cancelled'
      ? 0
      : Math.max(8, Math.round((currentIdx / (STATUS_SEQUENCE.length - 1)) * 100));
  const liveProgressPct =
    viewData.status === 'en_route' || viewData.status === 'in_transit'
      ? Math.min(95, baseProgress + pulseOffset)
      : baseProgress;

  const lat = (-1.2921 - (liveProgressPct / 100) * 0.0085).toFixed(4);
  const lng = (36.7862 + (liveProgressPct / 100) * 0.0254).toFixed(4);

  return (
    <div className="min-h-screen bg-[#F8F6F1] dark:bg-[#0B1220] text-[#15213B] dark:text-[#F4F2EC] flex flex-col">
      <a href="#main-content" className="skip-link">
        Skip to live trip status
      </a>

      <header className="sticky top-0 z-20 bg-[#F8F6F1]/95 dark:bg-[#131D31]/95 backdrop-blur-md border-b border-[#15213B]/15 dark:border-[#F4F2EC]/15 px-4 sm:px-6 py-4 nia-surface">
        <div className="max-w-4xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 min-w-0">
            <NiaLogo
              variant="wordmark"
              className="h-7 w-auto text-[#15213B] dark:text-[#F4F2EC] shrink-0"
            />
            <span className="text-xs text-slate-600 dark:text-slate-300 nia-muted font-medium">
              Shared Live Trip · Minimized Privacy View (Demo telemetry)
            </span>
          </div>

          <button
            type="button"
            onClick={onExitPublicView}
            className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-500 dark:border-slate-500 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-700 shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Back to Workspace</span>
          </button>
        </div>
      </header>

      <main
        id="main-content"
        tabIndex={-1}
        className="flex-1 max-w-4xl w-full mx-auto p-4 sm:p-6 lg:p-8 space-y-6"
      >
        <section
          aria-labelledby="shared-trip-status-heading"
          className="nia-card rounded-2xl p-6 sm:p-7 space-y-5 nia-surface"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
            <div>
              <div className="text-xs font-mono text-slate-600 dark:text-slate-300 tabular-nums">
                Trip {viewData.rideId} · Expiring read-only share
              </div>
              <h1
                id="shared-trip-status-heading"
                className="font-display text-2xl font-bold text-slate-900 dark:text-white tracking-tight mt-1"
              >
                {getRideStatusLabel(viewData.status)}
              </h1>
              <p className="text-sm text-slate-700 dark:text-slate-300 mt-1">
                Following{' '}
                <strong className="text-slate-900 dark:text-white">
                  {viewData.displayRiderName}
                </strong>{' '}
                · {viewData.corridorLabel} to {viewData.destinationName}
              </p>
            </div>

            {viewData.driverFirstName ? (
              <div className="flex items-center gap-3 p-3 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shrink-0">
                <img
                  src={ASSETS.driverDavid}
                  alt={`Verified Nia driver ${viewData.driverFirstName}`}
                  referrerPolicy="no-referrer"
                  className="w-11 h-11 rounded-lg object-cover bg-slate-200"
                />
                <div>
                  <div className="text-xs font-semibold text-slate-900 dark:text-white flex items-center gap-1">
                    <ShieldCheck
                      className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400"
                      aria-hidden="true"
                    />
                    <span>Driver {viewData.driverFirstName}</span>
                  </div>
                  <div className="text-xs font-mono text-slate-700 dark:text-slate-300 tabular-nums">
                    {viewData.vehiclePlate} · {viewData.partnerName}
                  </div>
                  <div className="text-xs text-slate-600 dark:text-slate-300">
                    {viewData.vehicleModel}
                  </div>
                </div>
              </div>
            ) : (
              <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-950/60 border border-amber-300 dark:border-amber-700 text-xs font-medium text-amber-950 dark:text-amber-100">
                Awaiting partner driver confirmation
              </div>
            )}
          </div>

          <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="inline-flex items-center gap-1.5 font-semibold text-teal-800 dark:text-teal-300">
                <Navigation className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Driver Corridor Position (Simulated Demo Telemetry)</span>
              </div>
              <div className="font-mono text-slate-700 dark:text-slate-200 tabular-nums inline-flex items-center gap-1.5">
                <RefreshCw
                  className="w-3 h-3 text-teal-700 dark:text-teal-400"
                  aria-hidden="true"
                />
                <span>
                  GPS {lat}, {lng} · {liveProgressPct}% complete
                </span>
              </div>
            </div>

            <svg
              viewBox="0 0 640 190"
              className="w-full h-44"
              role="img"
              aria-labelledby="public-map-title"
              aria-describedby="public-map-desc"
            >
              <title id="public-map-title">
                {`Corridor progress from ${viewData.corridorLabel} toward ${viewData.destinationName}`}
              </title>
              <desc id="public-map-desc">
                {`${viewData.displayRiderName}'s trip is currently at status ${getRideStatusLabel(viewData.status)}, ${liveProgressPct} percent complete.`}
              </desc>

              <line x1="20" y1="50" x2="620" y2="50" stroke="#94a3b8" strokeOpacity="0.35" strokeWidth="1" className="nia-svg-grid-line" />
              <line x1="20" y1="140" x2="620" y2="140" stroke="#94a3b8" strokeOpacity="0.35" strokeWidth="1" className="nia-svg-grid-line" />
              <line x1="180" y1="15" x2="180" y2="175" stroke="#94a3b8" strokeOpacity="0.35" strokeWidth="1" className="nia-svg-grid-line" />
              <line x1="420" y1="15" x2="420" y2="175" stroke="#94a3b8" strokeOpacity="0.35" strokeWidth="1" className="nia-svg-grid-line" />

              <path
                d="M 70 120 Q 220 45 340 95 T 560 75"
                fill="none"
                stroke="#cbd5e1"
                strokeWidth="6"
                strokeLinecap="round"
                className="nia-svg-track-bg"
              />
              <path
                d="M 70 120 Q 220 45 340 95 T 560 75"
                fill="none"
                stroke="#0f766e"
                strokeWidth="6"
                strokeLinecap="round"
                strokeDasharray="540"
                strokeDashoffset={540 - (540 * liveProgressPct) / 100}
                className="nia-svg-track-active"
              />

              <circle cx="70" cy="120" r="9" fill="#0F2942" className="nia-svg-marker" />
              <circle cx="70" cy="120" r="4" fill="#ffffff" className="nia-svg-marker-core" />
              <text
                x="70"
                y="152"
                textAnchor="middle"
                fontSize="12"
                fontWeight="600"
                className="fill-slate-900 dark:fill-white"
              >
                Corridor Start
              </text>
              <text
                x="70"
                y="168"
                textAnchor="middle"
                fontSize="12"
                className="fill-slate-700 dark:fill-slate-200"
              >
                {viewData.corridorLabel}
              </text>

              {(() => {
                const t = liveProgressPct / 100;
                const vx = 70 + (560 - 70) * t;
                const vy = 120 + (75 - 120) * t - Math.sin(t * Math.PI) * 24;
                return (
                  <g transform={`translate(${vx}, ${vy})`}>
                    <rect
                      x="-15"
                      y="-15"
                      width="30"
                      height="30"
                      rx="8"
                      fill="#C2410C"
                      className="nia-svg-driver-marker"
                    />
                    <circle cx="0" cy="0" r="5" fill="#ffffff" className="nia-svg-marker-core" />
                    <text
                      x="0"
                      y="-21"
                      textAnchor="middle"
                      fontSize="12"
                      fontWeight="700"
                      className="fill-slate-900 dark:fill-white"
                    >
                      {viewData.vehiclePlate ? viewData.vehiclePlate : 'Partner'}
                    </text>
                  </g>
                );
              })()}

              <circle cx="560" cy="75" r="9" fill="#0f766e" className="nia-svg-marker-active" />
              <circle cx="560" cy="75" r="4" fill="#ffffff" className="nia-svg-marker-core" />
              <text
                x="545"
                y="106"
                textAnchor="end"
                fontSize="12"
                fontWeight="600"
                className="fill-slate-900 dark:fill-white"
              >
                Destination
              </text>
              <text
                x="545"
                y="122"
                textAnchor="end"
                fontSize="12"
                className="fill-slate-700 dark:fill-slate-200"
              >
                {viewData.destinationName.slice(0, 26)}
              </text>
            </svg>

            <div className="pt-2 border-t border-slate-200 dark:border-slate-700 text-xs text-slate-700 dark:text-slate-300 grid grid-cols-1 sm:grid-cols-3 gap-2">
              <div>
                <strong className="text-slate-900 dark:text-white">Area:</strong>{' '}
                {viewData.corridorLabel}
              </div>
              <div>
                <strong className="text-slate-900 dark:text-white">Destination:</strong>{' '}
                {viewData.destinationName}
              </div>
              <div>
                <strong className="text-slate-900 dark:text-white">Progress:</strong>{' '}
                {getRideStatusLabel(viewData.status)} ({liveProgressPct}%)
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {[
              { id: 'driver_assigned', label: 'Driver Assigned' },
              { id: 'arrived_kerb', label: 'Arrived at Kerb' },
              { id: 'in_transit', label: 'In Transit' },
              { id: 'completed', label: 'Safely Dropped Off' },
            ].map((stage) => {
              const stageIdx = STATUS_SEQUENCE.indexOf(stage.id as RideStatus);
              const reached = viewData.status !== 'cancelled' && currentIdx >= stageIdx;
              return (
                <div
                  key={stage.id}
                  className={`p-3 rounded-lg border text-xs flex items-center gap-2 ${
                    reached
                      ? 'bg-teal-50 dark:bg-teal-950/60 border-teal-400 dark:border-teal-500 text-teal-950 dark:text-teal-100 font-semibold'
                      : 'bg-white dark:bg-slate-800 border-slate-400 dark:border-slate-600 text-slate-700 dark:text-slate-200'
                  }`}
                >
                  {reached ? (
                    <CheckCircle2
                      className="w-4 h-4 text-teal-700 dark:text-teal-400 shrink-0"
                      aria-hidden="true"
                    />
                  ) : (
                    <Clock
                      className="w-4 h-4 text-slate-600 dark:text-slate-300 shrink-0"
                      aria-hidden="true"
                    />
                  )}
                  <span>
                    {stage.label} ({reached ? 'Complete' : 'Pending'})
                  </span>
                </div>
              );
            })}
          </div>

          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300">
            Privacy Protection Active: Exact gate notes, medical mobility profiles, personal phone numbers, and chat history are hidden from public share links.
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200/80 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 px-4 sm:px-6 py-4 text-xs text-slate-600 dark:text-slate-300 text-center nia-surface">
        Nia · Shared Live Trip View (Nairobi) · Read-only, revocable 24h link
      </footer>
    </div>
  );
};
