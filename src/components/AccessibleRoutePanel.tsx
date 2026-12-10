import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Compass,
  Route,
  ShieldCheck,
} from 'lucide-react';
import { RideRequest } from '../types/nia';
import { NAIROBI_CORRIDORS } from '../data/mockNairobiData';
import {
  calculateAccessibleRoute,
  NAIROBI_NODES,
  NAIROBI_ROAD_SEGMENTS,
  PavementQuality,
  RoutingPreferences,
} from '../utils/accessibleRouting';

interface AccessibleRoutePanelProps {
  rides: RideRequest[];
}

function getPavementLabel(quality: PavementQuality): string {
  switch (quality) {
    case 'smooth_asphalt':
      return 'Smooth asphalt (low vibration)';
    case 'fair_tarmac':
      return 'Fair tarmac';
    case 'rough_cobble':
      return 'Rough surface / speed bumps';
  }
}

export const AccessibleRoutePanel: React.FC<AccessibleRoutePanelProps> = ({
  rides,
}) => {
  const defaultRide =
    rides.find((r) => r.status !== 'completed') ?? rides[0] ?? null;

  const [selectedRideId, setSelectedRideId] = useState<string>(
    defaultRide?.id ?? 'custom'
  );
  const [customPickup, setCustomPickup] = useState(
    defaultRide?.pickup ?? 'Kilimani (Argwings Kodhek Rd)'
  );
  const [customDest, setCustomDest] = useState(
    defaultRide?.destination ??
      'The Nairobi Hospital — Rehabilitation & Physio Wing'
  );

  const [prefs, setPrefs] = useState<RoutingPreferences>({
    prioritizeSmoothPavement: true,
    avoidConstruction: true,
    avoidHeavyTraffic: true,
  });

  const activeRide = rides.find((r) => r.id === selectedRideId) ?? null;
  const pickupLabel = activeRide ? activeRide.pickup : customPickup;
  const destinationLabel = activeRide ? activeRide.destination : customDest;

  const routeResult = useMemo(
    () => calculateAccessibleRoute(pickupLabel, destinationLabel, prefs),
    [pickupLabel, destinationLabel, prefs]
  );

  const accessibleSegmentIds = new Set(
    routeResult.accessibleSegments.map((s) => s.id)
  );

  return (
    <section
      aria-labelledby="route-calculator-heading"
      className="nia-card rounded-2xl p-6 sm:p-7 space-y-5 nia-surface"
    >
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-teal-800 dark:text-teal-300">
            <Compass className="w-4 h-4" aria-hidden="true" />
            <span>
              Wheelchair-Accessible Vehicle Navigation (Demo corridor graph)
            </span>
          </div>
          <h2
            id="route-calculator-heading"
            className="font-display text-lg font-bold text-slate-900 dark:text-white mt-0.5"
          >
            Accessible Route Calculator (Nairobi)
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-300 nia-muted mt-0.5 leading-relaxed">
            Prioritizes smooth asphalt, wide kerb bays, and zero construction
            trenches to protect wheelchair passengers and low-clearance
            hydraulic lift vans.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label htmlFor="route-trip-select" className="sr-only">
            Select trip to route
          </label>
          <select
            id="route-trip-select"
            value={selectedRideId}
            onChange={(e) => setSelectedRideId(e.target.value)}
            className="min-h-[44px] rounded-lg border border-slate-500 dark:border-slate-500 bg-white dark:bg-slate-800 px-3 py-2 text-xs font-semibold text-slate-900 dark:text-slate-100"
          >
            {rides.map((r) => (
              <option key={r.id} value={r.id}>
                {r.id}: {r.riderName} ({r.pickup.split('(')[0].trim()} →{' '}
                {r.destination.slice(0, 22)})
              </option>
            ))}
            <option value="custom">Custom Nairobi Corridor Pair...</option>
          </select>
        </div>
      </div>

      {selectedRideId === 'custom' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
          <div>
            <label
              htmlFor="route-custom-pickup"
              className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1"
            >
              Start Corridor
            </label>
            <select
              id="route-custom-pickup"
              value={customPickup}
              onChange={(e) => setCustomPickup(e.target.value)}
              className="w-full min-h-[44px] rounded-lg border border-slate-500 dark:border-slate-500 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
            >
              {NAIROBI_CORRIDORS.map((c) => (
                <option key={c.label} value={c.label}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label
              htmlFor="route-custom-dest"
              className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1"
            >
              Destination Corridor
            </label>
            <select
              id="route-custom-dest"
              value={customDest}
              onChange={(e) => setCustomDest(e.target.value)}
              className="w-full min-h-[44px] rounded-lg border border-slate-500 dark:border-slate-500 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
            >
              {NAIROBI_CORRIDORS.map((c) => (
                <option key={c.label} value={c.label}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      )}

      {/* Routing Priority Toggles */}
      <div
        role="group"
        aria-label="Accessible routing priorities"
        className="flex flex-wrap items-center gap-3"
      >
        {[
          {
            key: 'prioritizeSmoothPavement' as const,
            label: 'Prioritize Smooth Pavement',
          },
          {
            key: 'avoidConstruction' as const,
            label: 'Avoid Construction Zones',
          },
          {
            key: 'avoidHeavyTraffic' as const,
            label: 'Avoid Heavy Traffic',
          },
        ].map((item) => {
          const active = prefs[item.key];
          return (
            <button
              key={item.key}
              type="button"
              aria-pressed={active}
              onClick={() =>
                setPrefs((prev) => ({ ...prev, [item.key]: !prev[item.key] }))
              }
              className={`min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border text-xs font-semibold transition-colors ${
                active
                  ? 'bg-teal-50 dark:bg-teal-950/60 border-teal-500 dark:border-teal-400 text-teal-950 dark:text-teal-100'
                  : 'bg-white dark:bg-slate-800 border-slate-500 dark:border-slate-500 text-slate-700 dark:text-slate-200 hover:bg-slate-50'
              }`}
            >
              <CheckCircle2
                className={`w-3.5 h-3.5 ${
                  active
                    ? 'text-teal-700 dark:text-teal-300'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
                aria-hidden="true"
              />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* Main Split: Nairobi Road Graph + Turn-by-Turn Segments */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* SVG Map */}
        <div className="lg:col-span-7 space-y-3">
          <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-300 dark:border-slate-700 p-4">
            <svg
              viewBox="0 0 600 245"
              className="w-full h-56"
              role="img"
              aria-labelledby="route-svg-title"
              aria-describedby="route-svg-desc"
            >
              <title id="route-svg-title">
                {`Accessible Nairobi route from ${routeResult.fromNode.label} to ${routeResult.toNode.label}`}
              </title>
              <desc id="route-svg-desc">
                {`${routeResult.totalDistanceKm} kilometer route taking ${routeResult.totalMinutes} minutes with ${routeResult.smoothPavementPct} percent smooth asphalt, avoiding ${routeResult.avoidedHazards.length} construction or heavy traffic hazards.`}
              </desc>

              {/* All Nairobi road segments */}
              {NAIROBI_ROAD_SEGMENTS.map((seg) => {
                const n1 = NAIROBI_NODES.find((n) => n.id === seg.from);
                const n2 = NAIROBI_NODES.find((n) => n.id === seg.to);
                if (!n1 || !n2) return null;

                const isSelected = accessibleSegmentIds.has(seg.id);
                const isHazard =
                  seg.hasConstruction || seg.trafficLevel === 'heavy';

                let strokeClass = 'stroke-slate-500 dark:stroke-slate-400 nia-svg-road-base';
                let strokeWidth = 2.5;
                let dash: string | undefined = undefined;

                if (isSelected) {
                  strokeClass = 'stroke-[#0f766e] dark:stroke-[#2dd4bf] nia-svg-road-active';
                  strokeWidth = 6;
                } else if (isHazard) {
                  strokeClass = seg.hasConstruction
                    ? 'stroke-[#dc2626] dark:stroke-[#f87171] nia-svg-road-hazard'
                    : 'stroke-[#b45309] dark:stroke-[#fbbf24] nia-svg-road-hazard';
                  strokeWidth = 3;
                  dash = seg.hasConstruction ? '7 4' : '2 5';
                }

                return (
                  <g key={seg.id}>
                    <line
                      x1={n1.x}
                      y1={n1.y}
                      x2={n2.x}
                      y2={n2.y}
                      className={strokeClass}
                      strokeWidth={strokeWidth}
                      strokeDasharray={dash}
                      strokeLinecap="round"
                    />
                    {seg.hasConstruction && !isSelected && (
                      <g
                        className="nia-svg-hazard-badge"
                        transform={`translate(${(n1.x + n2.x) / 2}, ${
                          (n1.y + n2.y) / 2
                        })`}
                      >
                        <circle r="8" fill="#dc2626" stroke="#ffffff" strokeWidth="1.5" />
                        <text
                          y="4"
                          textAnchor="middle"
                          fontSize="11"
                          fontWeight="700"
                          fill="#ffffff"
                        >
                          !
                        </text>
                      </g>
                    )}
                    {!seg.hasConstruction &&
                      seg.trafficLevel === 'heavy' &&
                      !isSelected && (
                        <g
                          className="nia-svg-hazard-badge"
                          transform={`translate(${(n1.x + n2.x) / 2}, ${
                            (n1.y + n2.y) / 2
                          })`}
                        >
                          <rect
                            x="-7"
                            y="-7"
                            width="14"
                            height="14"
                            rx="2"
                            fill="#b45309"
                            stroke="#ffffff"
                            strokeWidth="1.5"
                          />
                          <text
                            y="4"
                            textAnchor="middle"
                            fontSize="11"
                            fontWeight="700"
                            fill="#ffffff"
                          >
                            ~
                          </text>
                        </g>
                      )}
                  </g>
                );
              })}

              {/* Nairobi Nodes */}
              {NAIROBI_NODES.map((node) => {
                const isStart = node.id === routeResult.fromNode.id;
                const isEnd = node.id === routeResult.toNode.id;
                const onRoute = routeResult.accessiblePathNodes.includes(node.id);

                return (
                  <g key={node.id} transform={`translate(${node.x}, ${node.y})`}>
                    <circle
                      r={isStart || isEnd ? 8.5 : onRoute ? 6 : 4.5}
                      className={
                        isStart
                          ? 'fill-[#0F2942] dark:fill-sky-300'
                          : isEnd
                          ? 'fill-[#C2410C] dark:fill-orange-400'
                          : onRoute
                          ? 'fill-teal-700 dark:fill-teal-300'
                          : 'fill-slate-600 dark:fill-slate-300'
                      }
                      stroke="#ffffff"
                      strokeWidth="2"
                    />
                    <text
                      y={node.y < 55 ? -13 : 19}
                      textAnchor="middle"
                      fontSize="12"
                      fontWeight={isStart || isEnd ? '700' : '600'}
                      className="fill-slate-900 dark:fill-white"
                    >
                      {node.label}
                    </text>
                  </g>
                );
              })}
            </svg>

            <div className="mt-2 pt-2 border-t border-slate-200 dark:border-slate-700 flex flex-wrap items-center gap-4 text-xs text-slate-700 dark:text-slate-200">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-5 h-1.5 bg-teal-700 inline-block rounded border border-teal-900" aria-hidden="true" />
                Recommended Accessible Route (solid line)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-5 h-0.5 border-t-2 border-dashed border-red-700 inline-block" aria-hidden="true" />
                <span>Construction Avoided (dashed line + ! marker)</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-5 h-0.5 border-t-2 border-dotted border-amber-700 inline-block" aria-hidden="true" />
                <span>Heavy Traffic Avoided (dotted line + ~ marker)</span>
              </span>
            </div>
          </div>

          {/* 4 Metric Comparison */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900">
              <div className="font-mono text-lg font-bold tabular-nums text-slate-900 dark:text-white">
                {routeResult.totalDistanceKm} km
              </div>
              <div className="text-xs text-slate-600 dark:text-slate-300">
                Accessible Distance
              </div>
            </div>
            <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900">
              <div className="font-mono text-lg font-bold tabular-nums text-teal-800 dark:text-teal-300">
                {routeResult.totalMinutes} min
              </div>
              <div className="text-xs text-slate-600 dark:text-slate-300">
                Est. Drive (Direct: {routeResult.standardMinutes}m)
              </div>
            </div>
            <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900">
              <div className="font-mono text-lg font-bold tabular-nums text-teal-800 dark:text-teal-300">
                {routeResult.smoothPavementPct}%
              </div>
              <div className="text-xs text-slate-600 dark:text-slate-300">
                Smooth Asphalt
              </div>
            </div>
            <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900">
              <div className="font-mono text-lg font-bold tabular-nums text-slate-900 dark:text-white">
                {routeResult.avoidedHazards.length}
              </div>
              <div className="text-xs text-slate-600 dark:text-slate-300">
                Hazards Avoided
              </div>
            </div>
          </div>
        </div>

        {/* Turn-by-Turn Road Segments & Avoided Warnings */}
        <div className="lg:col-span-5 space-y-4">
          {routeResult.avoidedHazards.length > 0 && (
            <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/60 border border-amber-300 dark:border-amber-700 text-xs text-amber-950 dark:text-amber-100 space-y-1">
              <div className="font-semibold flex items-center gap-1.5">
                <AlertTriangle
                  className="w-4 h-4 text-amber-700 dark:text-amber-300 shrink-0"
                  aria-hidden="true"
                />
                <span>Avoided on Direct Corridor</span>
              </div>
              {routeResult.avoidedHazards.map((h) => (
                <div key={h}>· {h}</div>
              ))}
            </div>
          )}

          <div className="space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-800 dark:text-slate-200">
              <Route
                className="w-4 h-4 text-teal-700 dark:text-teal-400"
                aria-hidden="true"
              />
              <span>Turn-by-Turn Accessible Corridor</span>
            </div>

            {routeResult.accessibleSegments.length === 0 ? (
              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-700 text-xs text-slate-700 dark:text-slate-300">
                Pickup and destination are within the same Nairobi neighbourhood
                ({routeResult.fromNode.label}). Proceed directly to the
                step-free drop-off bay.
              </div>
            ) : (
              routeResult.accessibleSegments.map((seg, idx) => (
                <div
                  key={seg.id}
                  className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/60 space-y-1"
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-slate-900 dark:text-white">
                      {idx + 1}. {seg.roadName}
                    </span>
                    <span className="font-mono text-slate-700 dark:text-slate-300 tabular-nums shrink-0">
                      {seg.distanceKm} km · {seg.baseMinutes} min
                    </span>
                  </div>
                  <div className="text-xs text-slate-600 dark:text-slate-300 flex flex-wrap gap-x-2">
                    <span className="text-teal-800 dark:text-teal-300 font-semibold">
                      {getPavementLabel(seg.pavementQuality)}
                    </span>
                    <span>·</span>
                    <span>Traffic: {seg.trafficLevel}</span>
                    <span>·</span>
                    <span>
                      {seg.hasConstruction
                        ? `Construction: ${seg.constructionNote}`
                        : 'No construction'}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>

          {activeRide && (
            <div
              className={`p-3.5 rounded-xl border text-xs flex items-start gap-2 ${
                activeRide.destinationVerificationState === 'confirmed'
                  ? 'bg-teal-50 dark:bg-teal-950/60 border-teal-200 dark:border-teal-700 text-teal-950 dark:text-teal-100'
                  : 'bg-amber-50 dark:bg-amber-950/60 border-amber-300 dark:border-amber-700 text-amber-950 dark:text-amber-100'
              }`}
            >
              <ShieldCheck
                className={`w-4 h-4 shrink-0 mt-0.5 ${
                  activeRide.destinationVerificationState === 'confirmed'
                    ? 'text-teal-700 dark:text-teal-400'
                    : 'text-amber-700 dark:text-amber-300'
                }`}
                aria-hidden="true"
              />
              <div>
                <strong className="font-semibold">
                  {activeRide.destinationVerificationState === 'confirmed'
                    ? 'Confirmed Accessible Drop-Off Bay:'
                    : activeRide.destinationVerificationState === 'reported'
                    ? 'User-Reported Drop-Off Point (Verify at Kerb):'
                    : 'Unconfirmed / Custom Drop-Off Instructions:'}
                </strong>{' '}
                {activeRide.dropOffNote}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
