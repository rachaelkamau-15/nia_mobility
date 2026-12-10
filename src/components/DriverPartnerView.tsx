import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Award,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Eye,
  Lock,
  MessageSquare,
  Send,
  ShieldCheck,
  Truck,
  UserCheck,
  X,
  XCircle,
} from 'lucide-react';
import {
  DriverProfile,
  QuizQuestion,
  RideRequest,
  RideStatus,
  TrainingModule,
  VehicleCapabilityType,
} from '../types/nia';
import {
  DRIVER_QUIZ_QUESTIONS,
  formatKes,
  getCategoryLabel,
  getCommunicationLabel,
  getRampLabel,
  getRideStatusLabel,
  getTransferLabel,
  getWheelchairLabel,
  TRANSPORT_PARTNERS,
} from '../data/mockNairobiData';
import { evaluateVehicleSuitability } from '../utils/accessibilityMatching';
import { AccessibleRoutePanel } from './AccessibleRoutePanel';
import { AccessibleModal } from './AccessibleModal';
import { NiaLogo } from './NiaLogo';

interface DriverPartnerViewProps {
  rides: RideRequest[];
  driverVerified: boolean;
  driverProfile: DriverProfile;
  modules: TrainingModule[];
  onSaveDriverProfile: (updated: DriverProfile) => Promise<void> | void;
  onToggleModuleComplete: (moduleId: string) => void;
  onQuizCompleted: (score: number, passed: boolean) => void;
  onAcceptRideAsDriver: (rideId: string) => void;
  onDeclineRideAsDriver: (rideId: string, reason: string) => void;
  onAdvanceRideStatus: (rideId: string, nextStatus: RideStatus) => void;
  onConfirmSecurement: (rideId: string, confirmed: boolean) => void;
  onSendRideMessage: (
    rideId: string,
    senderName: string,
    senderRole: 'Rider' | 'Caregiver' | 'Driver',
    text: string
  ) => void;
  onSwitchToCaregiverTracking: (rideId: string) => void;
}

type DriverSubTab = 'driver_view' | 'partner_desk' | 'registration' | 'training';

export const DriverPartnerView: React.FC<DriverPartnerViewProps> = ({
  rides,
  driverVerified,
  driverProfile,
  modules,
  onSaveDriverProfile,
  onToggleModuleComplete,
  onQuizCompleted,
  onAcceptRideAsDriver,
  onDeclineRideAsDriver,
  onAdvanceRideStatus,
  onConfirmSecurement,
  onSendRideMessage,
  onSwitchToCaregiverTracking,
}) => {
  const [subTab, setSubTab] = useState<DriverSubTab>('driver_view');
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [replyErrors, setReplyErrors] = useState<Record<string, string | null>>(
    {}
  );
  const [reviewedNeeds, setReviewedNeeds] = useState<Record<string, boolean>>(
    {}
  );
  const [acceptErrors, setAcceptErrors] = useState<Record<string, string | null>>(
    {}
  );
  const [declineTargetId, setDeclineTargetId] = useState<string | null>(null);
  const [declineReason, setDeclineReason] = useState(
    'Vehicle access / kerbspace constraint — return to fleet queue'
  );
  const [kerbGreetingRide, setKerbGreetingRide] = useState<RideRequest | null>(
    null
  );
  const [moduleStatusMsg, setModuleStatusMsg] = useState<string>('');

  // Driver registration & vehicle capabilities form draft
  const [regDraft, setRegDraft] = useState<DriverProfile>(driverProfile);
  const [regSavedMsg, setRegSavedMsg] = useState<string | null>(null);
  const [regError, setRegError] = useState<string | null>(null);

  React.useEffect(() => {
    setRegDraft(driverProfile);
  }, [driverProfile]);

  const driverCourseHeadingRef = useRef<HTMLHeadingElement | null>(null);
  const regHeadingRef = useRef<HTMLHeadingElement | null>(null);
  const tabRefs = useRef<Record<DriverSubTab, HTMLButtonElement | null>>({
    driver_view: null,
    partner_desk: null,
    registration: null,
    training: null,
  });

  const driverQuickReplies = useMemo(
    () => [
      `I am 4 minutes away in ${driverProfile.vehicleModel} (${driverProfile.vehiclePlate}).`,
      'Parked at the step-free gate with the boarding equipment ready.',
    ],
    [driverProfile.vehicleModel, driverProfile.vehiclePlate]
  );

  // Scoped rides matching driver's fleet and active status
  const fleetPendingRides = useMemo(
    () =>
      rides.filter(
        (r) =>
          r.status === 'pending_partner' && r.partnerId === driverProfile.partnerId
      ),
    [rides, driverProfile.partnerId]
  );

  const otherFleetPendingCount = useMemo(
    () =>
      rides.filter(
        (r) =>
          r.status === 'pending_partner' && r.partnerId !== driverProfile.partnerId
      ).length,
    [rides, driverProfile.partnerId]
  );

  const activeDriverRides = useMemo(
    () =>
      rides.filter(
        (r) =>
          r.status !== 'pending_partner' &&
          r.status !== 'completed' &&
          r.status !== 'cancelled' &&
          (r.partnerId === driverProfile.partnerId ||
            r.assignedDriverUid === driverProfile.uid)
      ),
    [rides, driverProfile.partnerId, driverProfile.uid]
  );

  const completedModulesCount = modules.filter((m) => m.completed).length;

  const hasValidCredentials =
    driverProfile.licenseNumber.trim().length >= 4 &&
    driverProfile.psvBadgeNumber.trim().length >= 4 &&
    driverProfile.vehiclePlate.trim().length >= 5;

  const correctCount = DRIVER_QUIZ_QUESTIONS.reduce((acc, q) => {
    return acc + (quizAnswers[q.id] === q.correctIndex ? 1 : 0);
  }, 0);

  const handleSubmitQuiz = (e: React.FormEvent) => {
    e.preventDefault();
    setQuizSubmitted(true);
    const passed = correctCount === DRIVER_QUIZ_QUESTIONS.length;
    onQuizCompleted(correctCount, passed);
  };

  const handleSaveRegistration = async (e: React.FormEvent) => {
    e.preventDefault();
    if (regDraft.fullName.trim().length < 2) {
      setRegError('Enter your full legal driver name.');
      return;
    }
    if (
      regDraft.licenseNumber.trim().length < 4 ||
      regDraft.psvBadgeNumber.trim().length < 4 ||
      regDraft.vehiclePlate.trim().length < 5
    ) {
      setRegError(
        'Valid NTSA Driver License, PSV Badge number, and Vehicle Registration Plate are required for verification.'
      );
      return;
    }
    setRegError(null);
    await onSaveDriverProfile(regDraft);
    setRegSavedMsg(
      'Driver credentials and multi-attribute vehicle capabilities saved.'
    );
    window.setTimeout(() => setRegSavedMsg(null), 4000);
  };

  const getNextMilestone = (
    status: RideStatus
  ): { next: RideStatus; label: string } | null => {
    switch (status) {
      case 'driver_assigned':
        return { next: 'en_route', label: 'Start En Route to Pickup' };
      case 'en_route':
        return {
          next: 'arrived_kerb',
          label: 'Mark Arrived at Kerb (Equipment Ready)',
        };
      case 'arrived_kerb':
        return { next: 'boarding', label: 'Begin Unhurried Boarding' };
      case 'boarding':
        return { next: 'in_transit', label: 'Securement Checked · Start Trip' };
      case 'in_transit':
        return { next: 'completed', label: 'Confirm Safe Drop-Off' };
      default:
        return null;
    }
  };

  const handleSendDriverReply = (e: React.FormEvent, rideId: string) => {
    e.preventDefault();
    const text = (replyDrafts[rideId] ?? '').trim();
    if (!text) {
      setReplyErrors((prev) => ({
        ...prev,
        [rideId]: 'Please enter a written update before sending to the rider.',
      }));
      document.getElementById(`driver-msg-${rideId}`)?.focus();
      return;
    }
    setReplyErrors((prev) => ({ ...prev, [rideId]: null }));
    onSendRideMessage(rideId, driverProfile.fullName, 'Driver', text);
    setReplyDrafts((prev) => ({ ...prev, [rideId]: '' }));
  };

  const getDestinationVerificationBadge = (
    state?: RideRequest['destinationVerificationState']
  ) => {
    if (state === 'confirmed') return 'Confirmed Accessible Drop-Off';
    if (state === 'reported') return 'Reported by Users (Check Kerb)';
    if (state === 'not_confirmed')
      return 'Not Confirmed — Check Safe Stopping Spot';
    return 'Custom Address — Confirm Safe Kerb at Arrival';
  };

  const getDestinationVerificationTone = (
    state?: RideRequest['destinationVerificationState']
  ) => {
    if (state === 'confirmed') return 'text-teal-800 dark:text-teal-300';
    return 'text-amber-800 dark:text-amber-300';
  };

  const verificationMissingItems: string[] = [];
  if (!hasValidCredentials)
    verificationMissingItems.push('NTSA License, PSV Badge & Plate');
  if (completedModulesCount < modules.length)
    verificationMissingItems.push(
      `${modules.length - completedModulesCount} training module(s)`
    );
  if (!driverProfile.quizPassed)
    verificationMissingItems.push('4/4 verification quiz score');

  return (
    <div className="space-y-6">
      {/* Driver Profile, Verification & Training Status */}
      <section
        aria-labelledby="driver-portal-heading"
        className="nia-card rounded-2xl p-6 sm:p-7 nia-surface"
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-xl bg-[#0F2942] text-white flex items-center justify-center font-display font-bold text-lg shrink-0 ring-1 ring-slate-200 dark:ring-slate-700">
              {driverProfile.fullName
                .split(' ')
                .map((n) => n[0])
                .slice(0, 2)
                .join('') || 'DR'}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1
                  id="driver-portal-heading"
                  className="font-display text-xl font-bold text-slate-900 dark:text-white tracking-tight"
                >
                  {driverProfile.fullName} · {driverProfile.partnerName}
                </h1>
                <span
                  className={`inline-flex items-center gap-1 text-xs font-semibold ${
                    driverVerified
                      ? 'text-teal-800 dark:text-teal-300'
                      : 'text-amber-800 dark:text-amber-300'
                  }`}
                >
                  <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>
                    {driverVerified
                      ? 'Verified Nia Driver'
                      : 'Verification Pending'}
                  </span>
                </span>
              </div>
              <div className="text-xs text-slate-600 dark:text-slate-300 nia-muted mt-1 font-mono tabular-nums">
                Vehicle: {driverProfile.vehiclePlate || 'Not registered'} (
                {driverProfile.vehicleModel}) · Door {driverProfile.doorWidthCm}{' '}
                cm ·{' '}
                {driverProfile.hydraulicLiftAvailable
                  ? `Lift ${driverProfile.maxLiftKg} kg`
                  : driverProfile.rampAvailable
                  ? 'Folding Ramp'
                  : 'Low Step Only'}{' '}
                · {driverProfile.strapCount}-Point Straps · Training:{' '}
                {completedModulesCount}/{modules.length}
              </div>
            </div>
          </div>

          <div
            role="tablist"
            aria-label="Driver portal sections"
            onKeyDown={(e) => {
              const order: DriverSubTab[] = [
                'driver_view',
                'partner_desk',
                'registration',
                'training',
              ];
              const idx = order.indexOf(subTab);
              let next: DriverSubTab | null = null;
              if (e.key === 'ArrowRight') next = order[(idx + 1) % order.length];
              else if (e.key === 'ArrowLeft')
                next = order[(idx - 1 + order.length) % order.length];
              else if (e.key === 'Home') next = order[0];
              else if (e.key === 'End') next = order[order.length - 1];
              if (next) {
                e.preventDefault();
                setSubTab(next);
                tabRefs.current[next]?.focus();
              }
            }}
            className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 border border-slate-400 dark:border-slate-600 rounded-xl self-start"
          >
            {(
              [
                { id: 'driver_view', label: 'Driver View' },
                { id: 'partner_desk', label: 'Partner Desk' },
                { id: 'registration', label: 'Profile & Vehicle' },
                { id: 'training', label: 'Training & Quiz' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                ref={(el) => {
                  tabRefs.current[tab.id] = el;
                }}
                id={`driver-tab-${tab.id}`}
                type="button"
                role="tab"
                tabIndex={subTab === tab.id ? 0 : -1}
                aria-selected={subTab === tab.id}
                aria-controls={`driver-panel-${tab.id}`}
                onClick={() => setSubTab(tab.id)}
                className={`px-3.5 py-2 min-h-[44px] rounded-lg text-xs font-semibold transition-all ${
                  subTab === tab.id
                    ? 'bg-[#0F2942] dark:bg-teal-700 text-white shadow-xs'
                    : 'text-slate-700 dark:text-slate-200 hover:text-slate-950'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {!driverVerified && (
          <div className="mt-4 p-4 rounded-lg bg-amber-50 dark:bg-amber-950/60 border border-amber-400 dark:border-amber-600 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="text-xs text-amber-950 dark:text-amber-100">
              <strong className="font-semibold">
                Verification Gate Active (Rider PII Hidden):
              </strong>{' '}
              Complete {verificationMissingItems.join(', ')} before passenger
              identities, pickup instructions, and dispatch requests are
              unlocked.
            </div>
            <div className="flex flex-wrap gap-2 shrink-0">
              {!hasValidCredentials && (
                <button
                  type="button"
                  onClick={() => {
                    setSubTab('registration');
                    window.requestAnimationFrame(() => {
                      regHeadingRef.current?.focus();
                    });
                  }}
                  className="min-h-[44px] px-3.5 py-2 rounded-lg border border-amber-700 text-amber-950 dark:text-amber-100 text-xs font-semibold"
                >
                  Complete Credentials
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setSubTab('training');
                  window.requestAnimationFrame(() => {
                    driverCourseHeadingRef.current?.focus();
                  });
                }}
                className="min-h-[44px] px-4 py-2 rounded-lg bg-[#C2410C] text-white text-xs font-semibold hover:bg-[#9A3412]"
              >
                Open Training & Quiz
              </button>
            </div>
          </div>
        )}
      </section>

      {/* SUB-TAB 1: DRIVER VIEW */}
      {subTab === 'driver_view' && (
        <div
          id="driver-panel-driver_view"
          role="tabpanel"
          aria-labelledby="driver-tab-driver_view"
          className="space-y-6"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Incoming Requests with Needs & Vehicle Compatibility */}
            <section
              aria-labelledby="driver-incoming-heading"
              className="lg:col-span-6 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h2
                  id="driver-incoming-heading"
                  className="font-display text-lg font-bold text-slate-900 dark:text-white"
                >
                  Incoming Fleet Requests ({driverProfile.partnerName})
                </h2>
                <span className="font-mono text-xs text-slate-600 dark:text-slate-300 tabular-nums">
                  {fleetPendingRides.length} matching fleet
                  {otherFleetPendingCount > 0
                    ? ` · ${otherFleetPendingCount} other fleet`
                    : ''}
                </span>
              </div>

              {!driverVerified ? (
                <div className="nia-card rounded-2xl p-6 space-y-3 nia-surface border border-amber-300 dark:border-amber-700">
                  <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
                    <Lock className="w-4 h-4 text-amber-700 dark:text-amber-300" aria-hidden="true" />
                    <span>Passenger Details Protected Until Verified</span>
                  </div>
                  <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                    There are{' '}
                    <strong className="font-mono">
                      {fleetPendingRides.length}
                    </strong>{' '}
                    pending request(s) assigned to{' '}
                    <strong>{driverProfile.partnerName}</strong>. Rider names,
                    accessibility profiles, and pickup locations unlock once
                    your NTSA credentials, 4 training modules, and 4/4 quiz are
                    complete.
                  </p>
                  <button
                    type="button"
                    onClick={() => setSubTab('training')}
                    className="min-h-[44px] px-4 py-2 rounded-lg bg-[#C2410C] text-white text-xs font-semibold hover:bg-[#9A3412]"
                  >
                    Complete Driver Verification
                  </button>
                </div>
              ) : fleetPendingRides.length === 0 ? (
                <div className="nia-card rounded-2xl p-6 text-sm text-slate-600 dark:text-slate-300 nia-surface">
                  No unassigned requests queued for {driverProfile.partnerName}{' '}
                  right now. Book a ride for this fleet in Book & Profiles or
                  inspect other fleets on the Partner Desk tab.
                </div>
              ) : (
                fleetPendingRides.map((ride) => {
                  const suit = evaluateVehicleSuitability(
                    ride.needsSnapshot,
                    driverProfile
                  );
                  const isReviewed = Boolean(reviewedNeeds[ride.id]);
                  return (
                    <article
                      key={ride.id}
                      aria-labelledby={`incoming-ride-${ride.id}`}
                      className="nia-card rounded-2xl p-6 space-y-4 nia-surface"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="text-xs font-mono text-slate-600 dark:text-slate-300 tabular-nums">
                            {ride.id} · {ride.scheduledDateLabel}
                          </div>
                          <h3
                            id={`incoming-ride-${ride.id}`}
                            className="font-display text-lg font-bold text-slate-900 dark:text-white mt-0.5"
                          >
                            {ride.riderName}
                          </h3>
                          <div className="text-xs text-slate-600 dark:text-slate-300 nia-muted mt-0.5">
                            {getCategoryLabel(ride.needsSnapshot.category)} ·
                            Booked by {ride.bookedByRole} ({ride.bookedByName})
                          </div>
                        </div>
                        <div className="text-right font-mono font-bold text-base tabular-nums text-teal-800 dark:text-teal-300">
                          {formatKes(ride.fareBreakdown.totalKes)}
                        </div>
                      </div>

                      {/* Multi-Attribute Vehicle Suitability Verification */}
                      <div
                        className={`p-3 rounded-lg border text-xs space-y-1.5 ${
                          suit.compatible
                            ? 'bg-teal-50 dark:bg-teal-950/60 border-teal-200 dark:border-teal-700 text-teal-950 dark:text-teal-100'
                            : 'bg-red-50 dark:bg-red-950/60 border-red-400 dark:border-red-700 text-red-950 dark:text-red-100'
                        }`}
                      >
                        <div className="flex items-center gap-2 font-semibold">
                          {suit.compatible ? (
                            <CheckCircle2
                              className="w-4 h-4 text-teal-700 dark:text-teal-400 shrink-0"
                              aria-hidden="true"
                            />
                          ) : (
                            <XCircle
                              className="w-4 h-4 text-red-700 dark:text-red-400 shrink-0"
                              aria-hidden="true"
                            />
                          )}
                          <span>
                            {suit.compatible
                              ? `Vehicle Suitable (${driverProfile.vehiclePlate} · ${suit.scoreLabel})`
                              : `Vehicle Incompatible (${driverProfile.vehiclePlate}): Cannot safely carry this rider`}
                          </span>
                        </div>
                        <ul className="space-y-0.5 pl-6 text-xs">
                          {suit.checks.map((chk) => (
                            <li
                              key={chk.label}
                              className={
                                chk.passed
                                  ? 'text-teal-900 dark:text-teal-200'
                                  : 'font-bold text-red-900 dark:text-red-200'
                              }
                            >
                              {chk.passed ? '✓' : '✗'} {chk.label}: {chk.detail}
                            </li>
                          ))}
                        </ul>
                      </div>

                      {/* Explicit Communication Protocol Callout */}
                      <div
                        className={`p-3 rounded-lg border flex items-start gap-2 text-xs font-semibold ${
                          ride.needsSnapshot.communicationMode ===
                          'text_only_no_calls'
                            ? 'bg-amber-50 dark:bg-amber-950/60 border-amber-400 dark:border-amber-700 text-amber-950 dark:text-amber-100'
                            : 'bg-slate-50 dark:bg-slate-800 border-slate-300 dark:border-slate-600 text-slate-900 dark:text-slate-100'
                        }`}
                      >
                        <AlertTriangle
                          className="w-4 h-4 shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
                        <span>
                          <strong>Communication Protocol:</strong>{' '}
                          {getCommunicationLabel(
                            ride.needsSnapshot.communicationMode
                          )}
                          {ride.needsSnapshot.communicationMode ===
                            'text_only_no_calls' &&
                            ' — Do not place voice calls or honk.'}
                          {ride.needsSnapshot.communicationMode ===
                            'audio_announcements' &&
                            ' — Verbally announce your name, vehicle colour/plate & exact door side.'}
                          {ride.needsSnapshot.communicationMode ===
                            'caregiver_primary' &&
                            ' — Send updates cleanly for both rider and linked caregiver.'}
                        </span>
                      </div>

                      <div className="p-4 rounded-xl bg-[#0F2942] text-white space-y-2 text-xs">
                        <div className="font-semibold text-teal-300">
                          Attached Mobility, Transfer & Securement Requirements
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-slate-100">
                          <div>
                            · Aid:{' '}
                            {getWheelchairLabel(
                              ride.needsSnapshot.wheelchairType
                            )}
                          </div>
                          <div>
                            · Access:{' '}
                            {getRampLabel(ride.needsSnapshot.rampOrLift)}
                          </div>
                          <div>
                            · Transfer help:{' '}
                            {getTransferLabel(ride.needsSnapshot.transferHelp)}
                          </div>
                          <div>
                            · Straps:{' '}
                            {ride.needsSnapshot.securingStraps
                              ? '4-point tie-downs required'
                              : 'Standard occupant belt'}
                          </div>
                          <div>
                            · Boarding window: +
                            {ride.needsSnapshot.extraBoardingMinutes} mins
                          </div>
                          <div>
                            · Escort:{' '}
                            {ride.needsSnapshot.escortCount > 0
                              ? `${ride.needsSnapshot.escortCount} caregiver seat`
                              : 'Solo rider'}
                          </div>
                          <div>
                            · Service animal:{' '}
                            {ride.needsSnapshot.serviceAnimal
                              ? 'Guide dog aboard cabin'
                              : 'No'}
                          </div>
                          {(ride.needsSnapshot.wheelchairWidthCm ||
                            ride.needsSnapshot.wheelchairWeightKg) && (
                            <div>
                              · Chair specs:{' '}
                              {ride.needsSnapshot.wheelchairWidthCm ?? '?'} cm /{' '}
                              {ride.needsSnapshot.wheelchairWeightKg ?? '?'} kg
                            </div>
                          )}
                        </div>
                        <div className="pt-2 border-t border-slate-700 text-slate-200">
                          Care note: {ride.needsSnapshot.notes}
                        </div>
                      </div>

                      <div className="text-xs text-slate-700 dark:text-slate-300 space-y-1">
                        <div>
                          <strong className="text-slate-900 dark:text-white">
                            Pickup:
                          </strong>{' '}
                          {ride.pickup}
                        </div>
                        <div>
                          <strong className="text-slate-900 dark:text-white">
                            Destination:
                          </strong>{' '}
                          {ride.destination}{' '}
                          <span
                            className={`font-semibold ${getDestinationVerificationTone(
                              ride.destinationVerificationState
                            )}`}
                          >
                            (
                            {getDestinationVerificationBadge(
                              ride.destinationVerificationState
                            )}
                            )
                          </span>
                        </div>
                        <div>
                          <strong className="text-slate-900 dark:text-white">
                            {ride.destinationVerificationState === 'not_confirmed' ||
                            ride.destinationVerificationState === 'custom'
                              ? 'Drop-Off Instructions (Verify on Arrival):'
                              : 'Exact Drop-Off Bay:'}
                          </strong>{' '}
                          {ride.dropOffNote}
                        </div>
                      </div>

                      {suit.compatible && (
                        <label
                          htmlFor={`confirm-read-${ride.id}`}
                          className="flex items-start gap-2.5 p-3 rounded-lg border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-800/70 text-xs font-semibold text-slate-900 dark:text-slate-100 cursor-pointer min-h-[44px]"
                        >
                          <input
                            id={`confirm-read-${ride.id}`}
                            type="checkbox"
                            checked={isReviewed}
                            onChange={(e) => {
                              setReviewedNeeds((prev) => ({
                                ...prev,
                                [ride.id]: e.target.checked,
                              }));
                              setAcceptErrors((prev) => ({
                                ...prev,
                                [ride.id]: null,
                              }));
                            }}
                            className="mt-0.5 w-4 h-4 rounded border-slate-500 text-teal-700"
                          />
                          <span>
                            I have read all mobility, transfer (
                            {getTransferLabel(ride.needsSnapshot.transferHelp)}),
                            and communication requirements for {ride.riderName}.
                          </span>
                        </label>
                      )}

                      {acceptErrors[ride.id] && (
                        <div
                          role="alert"
                          className="p-2.5 rounded-lg bg-red-50 dark:bg-red-950/60 border border-red-400 text-xs font-semibold text-red-900 dark:text-red-100"
                        >
                          {acceptErrors[ride.id]}
                        </div>
                      )}

                      <button
                        type="button"
                        disabled={!suit.compatible}
                        onClick={() => {
                          if (!suit.compatible) return;
                          if (!isReviewed) {
                            setAcceptErrors((prev) => ({
                              ...prev,
                              [ride.id]:
                                'Confirm that you have reviewed the rider’s mobility, transfer, and communication needs above before accepting.',
                            }));
                            return;
                          }
                          onAcceptRideAsDriver(ride.id);
                        }}
                        className={`w-full min-h-[48px] py-2.5 px-4 rounded-lg text-sm font-semibold transition-colors flex items-center justify-center gap-2 ${
                          suit.compatible
                            ? 'bg-[#C2410C] text-white hover:bg-[#9A3412]'
                            : 'bg-slate-200 dark:bg-slate-800 text-slate-500 border border-slate-400 cursor-not-allowed'
                        }`}
                      >
                        <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                        <span>
                          {suit.compatible
                            ? 'Accept Request with Attached Needs'
                            : 'Blocked: Vehicle Specs Do Not Match Rider Needs'}
                        </span>
                      </button>
                    </article>
                  );
                })
              )}
            </section>

            {/* Active Assigned Trips + Written Rider Chat */}
            <section
              aria-labelledby="driver-active-heading"
              className="lg:col-span-6 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h2
                  id="driver-active-heading"
                  className="font-display text-lg font-bold text-slate-900 dark:text-white"
                >
                  Active Assigned Trips & Rider Messages
                </h2>
                <span className="font-mono text-xs text-slate-600 dark:text-slate-300 tabular-nums">
                  {activeDriverRides.length} active
                </span>
              </div>

              {activeDriverRides.length === 0 ? (
                <div className="nia-card rounded-2xl p-6 text-sm text-slate-600 dark:text-slate-300 nia-surface">
                  Accept a compatible request on the left to manage kerb arrival,
                  ramp/lift deployment, 4-point tie-down checks, written rider
                  messages, and caregiver alerts.
                </div>
              ) : (
                activeDriverRides.map((ride) => {
                  const milestone = getNextMilestone(ride.status);
                  const messages = ride.messages ?? [];
                  const needsSecurementCheck =
                    ride.status === 'boarding' &&
                    ride.needsSnapshot.securingStraps &&
                    !ride.securementConfirmed;
                  return (
                    <article
                      key={ride.id}
                      aria-labelledby={`active-ride-${ride.id}`}
                      className="nia-card rounded-2xl p-6 space-y-4 nia-surface"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <div className="text-xs font-semibold text-teal-800 dark:text-teal-300">
                            Progress: {getRideStatusLabel(ride.status)}
                          </div>
                          <h3
                            id={`active-ride-${ride.id}`}
                            className="font-display text-lg font-bold text-slate-900 dark:text-white mt-0.5"
                          >
                            {ride.riderName} · {ride.id}
                          </h3>
                          <div className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                            {ride.pickup} → {ride.destination}
                          </div>
                        </div>
                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => setKerbGreetingRide(ride)}
                            className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-500 dark:border-slate-500 bg-teal-50 dark:bg-teal-950/60 text-xs font-semibold text-teal-900 dark:text-teal-200 hover:bg-teal-100 dark:hover:bg-teal-900/60"
                          >
                            <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Large-Print Kerbside Card</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onSwitchToCaregiverTracking(ride.id)}
                            className="min-h-[44px] px-3.5 py-2 rounded-lg border border-slate-500 dark:border-slate-500 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-50"
                          >
                            View Alerts →
                          </button>
                        </div>
                      </div>

                      <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/70 border border-slate-300 dark:border-slate-700 text-xs text-slate-800 dark:text-slate-200 space-y-1">
                        <div>
                          <strong>Checklist:</strong>{' '}
                          {getRampLabel(ride.needsSnapshot.rampOrLift)} ·{' '}
                          {getTransferLabel(ride.needsSnapshot.transferHelp)} ·{' '}
                          {ride.needsSnapshot.securingStraps
                            ? '4-Point Straps'
                            : 'Occupant Belt'}{' '}
                          ·{' '}
                          {getCommunicationLabel(
                            ride.needsSnapshot.communicationMode
                          )}
                        </div>
                        <div>
                          <strong>Drop-off point:</strong> {ride.dropOffNote}{' '}
                          <span
                            className={`font-semibold ${getDestinationVerificationTone(
                              ride.destinationVerificationState
                            )}`}
                          >
                            (
                            {getDestinationVerificationBadge(
                              ride.destinationVerificationState
                            )}
                            )
                          </span>
                        </div>
                      </div>

                      {/* Pre-Transit 4-Point Securement Verification Check */}
                      {ride.status === 'boarding' &&
                        ride.needsSnapshot.securingStraps && (
                          <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/50 border border-amber-400 dark:border-amber-600 space-y-2">
                            <div className="text-xs font-bold text-amber-950 dark:text-amber-100">
                              Mandatory Pre-Departure Securement Check
                            </div>
                            <label
                              htmlFor={`secure-check-${ride.id}`}
                              className="flex items-start gap-2.5 text-xs font-semibold text-amber-950 dark:text-amber-100 cursor-pointer min-h-[44px]"
                            >
                              <input
                                id={`secure-check-${ride.id}`}
                                type="checkbox"
                                checked={Boolean(ride.securementConfirmed)}
                                onChange={(e) =>
                                  onConfirmSecurement(ride.id, e.target.checked)
                                }
                                className="mt-0.5 w-4 h-4 rounded border-amber-700 text-teal-700"
                              />
                              <span>
                                Confirmed: All 4 tie-down straps locked to solid
                                wheelchair frame points, brakes engaged, and
                                occupant lap/shoulder belt fastened.
                              </span>
                            </label>
                          </div>
                        )}

                      {/* Driver Written Communication Log */}
                      <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-300 dark:border-slate-700 space-y-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-slate-900 dark:text-white">
                          <span className="inline-flex items-center gap-1.5">
                            <MessageSquare
                              className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400"
                              aria-hidden="true"
                            />
                            <span>
                              Written Text Thread (
                              {ride.needsSnapshot.communicationMode ===
                              'text_only_no_calls'
                                ? 'Mandatory Text Only'
                                : 'Synced to Rider & Caregiver'}
                              )
                            </span>
                          </span>
                          <span className="font-mono text-slate-600 dark:text-slate-300">
                            {messages.length} msgs
                          </span>
                        </div>

                        {messages.length > 0 && (
                          <div className="space-y-1.5 max-h-36 overflow-y-auto">
                            {messages.map((m) => (
                              <div
                                key={m.id}
                                className="p-2 rounded-md bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs"
                              >
                                <span className="font-semibold text-slate-900 dark:text-white">
                                  {m.senderName} ({m.senderRole}):{' '}
                                </span>
                                <span className="text-slate-700 dark:text-slate-200">
                                  {m.text}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}

                        <div className="flex flex-wrap gap-1.5">
                          {driverQuickReplies.map((qr) => (
                            <button
                              key={qr}
                              type="button"
                              onClick={() =>
                                onSendRideMessage(
                                  ride.id,
                                  driverProfile.fullName,
                                  'Driver',
                                  qr
                                )
                              }
                              className="min-h-[44px] px-3 py-1.5 rounded border border-slate-500 dark:border-slate-500 bg-white dark:bg-slate-900 text-xs font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-100 text-left"
                            >
                              + “{qr}”
                            </button>
                          ))}
                        </div>

                        <form
                          onSubmit={(e) => handleSendDriverReply(e, ride.id)}
                          noValidate
                          className="space-y-1.5"
                        >
                          <div className="flex flex-col sm:flex-row gap-2">
                            <label
                              htmlFor={`driver-msg-${ride.id}`}
                              className="sr-only"
                            >
                              Send written reply to {ride.riderName}
                            </label>
                            <input
                              id={`driver-msg-${ride.id}`}
                              type="text"
                              value={replyDrafts[ride.id] ?? ''}
                              aria-invalid={Boolean(replyErrors[ride.id])}
                              aria-describedby={
                                replyErrors[ride.id]
                                  ? `driver-msg-error-${ride.id}`
                                  : undefined
                              }
                              onChange={(e) => {
                                setReplyDrafts((prev) => ({
                                  ...prev,
                                  [ride.id]: e.target.value,
                                }));
                                if (replyErrors[ride.id]) {
                                  setReplyErrors((prev) => ({
                                    ...prev,
                                    [ride.id]: null,
                                  }));
                                }
                              }}
                              placeholder="Write kerb or arrival update..."
                              className="flex-1 min-h-[44px] rounded-lg border border-slate-500 dark:border-slate-500 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
                            />
                            <button
                              type="submit"
                              className="min-h-[44px] px-3.5 py-2 rounded-lg bg-[#0F2942] dark:bg-teal-700 text-white text-xs font-semibold hover:bg-slate-800 inline-flex items-center justify-center gap-1"
                            >
                              <Send className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Send</span>
                            </button>
                          </div>
                          {replyErrors[ride.id] && (
                            <p
                              id={`driver-msg-error-${ride.id}`}
                              role="alert"
                              className="text-xs font-semibold text-red-700 dark:text-red-300"
                            >
                              {replyErrors[ride.id]}
                            </p>
                          )}
                        </form>
                      </div>

                      <div className="flex flex-col sm:flex-row gap-2">
                        {milestone && (
                          <button
                            type="button"
                            disabled={needsSecurementCheck}
                            onClick={() =>
                              onAdvanceRideStatus(ride.id, milestone.next)
                            }
                            className={`flex-1 min-h-[48px] py-2.5 px-4 rounded-lg text-sm font-semibold transition-colors ${
                              needsSecurementCheck
                                ? 'bg-slate-300 dark:bg-slate-800 text-slate-500 cursor-not-allowed'
                                : 'bg-[#C2410C] text-white hover:bg-[#9A3412]'
                            }`}
                          >
                            {needsSecurementCheck
                              ? 'Confirm 4-Point Straps Above to Start Trip'
                              : milestone.label}
                          </button>
                        )}
                        {ride.status !== 'in_transit' && (
                          <button
                            type="button"
                            onClick={() => setDeclineTargetId(ride.id)}
                            className="min-h-[48px] px-4 py-2.5 rounded-lg border border-red-500 text-red-800 dark:text-red-200 text-xs font-semibold hover:bg-red-50 dark:hover:bg-red-950/40"
                          >
                            Release Ride
                          </button>
                        )}
                      </div>
                    </article>
                  );
                })
              )}
            </section>
          </div>

          <AccessibleRoutePanel rides={rides} />
        </div>
      )}

      {/* SUB-TAB 2: PARTNER DESK */}
      {subTab === 'partner_desk' && (
        <div
          id="driver-panel-partner_desk"
          role="tabpanel"
          aria-labelledby="driver-tab-partner_desk"
          className="space-y-6"
        >
          <section
            aria-label="Verified Nairobi accessible transport partners"
            className="grid grid-cols-1 md:grid-cols-3 gap-4"
          >
            {TRANSPORT_PARTNERS.map((partner) => (
              <article
                key={partner.id}
                aria-labelledby={`partner-card-${partner.id}`}
                className="nia-card rounded-2xl p-5 sm:p-6 space-y-2 nia-surface"
              >
                <div className="flex items-center justify-between">
                  <h2
                    id={`partner-card-${partner.id}`}
                    className="font-display font-bold text-slate-900 dark:text-white"
                  >
                    {partner.name}
                  </h2>
                  <Truck
                    className="w-4 h-4 text-teal-700 dark:text-teal-400"
                    aria-hidden="true"
                  />
                </div>
                <div className="text-xs text-slate-600 dark:text-slate-300">
                  {partner.neighborhood}
                </div>
                <div className="text-xs text-slate-700 dark:text-slate-200 pt-1">
                  {partner.fleetSummary}
                </div>
                <div className="text-xs font-mono text-teal-800 dark:text-teal-300">
                  Door {partner.doorWidthCm} cm ·{' '}
                  {partner.hydraulicLiftAvailable
                    ? `Lift ${partner.maxLiftKg} kg`
                    : 'Ramp Only'}{' '}
                  · {partner.strapCount} Straps
                </div>
                <div className="pt-2 border-t border-slate-200 dark:border-slate-800 text-xs font-mono tabular-nums text-slate-600 dark:text-slate-300">
                  {partner.verifiedVehicles} vehicles · {partner.verifiedDrivers}{' '}
                  verified drivers · Lead: {partner.sampleDriverName} (
                  {partner.sampleVehiclePlate})
                </div>
              </article>
            ))}
          </section>

          <section
            aria-labelledby="partner-dispatch-heading"
            className="nia-card rounded-2xl p-6 sm:p-7 nia-surface"
          >
            <h2
              id="partner-dispatch-heading"
              className="font-display text-lg font-bold text-slate-900 dark:text-white"
            >
              Partner Dispatch Queue (Needs-Matched)
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-300 nia-muted mt-0.5">
              Requests display equipment, transfer help, communication protocol,
              and exact drop-off bay instructions before dispatch.
            </p>

            <div
              tabIndex={0}
              role="region"
              aria-label="Partner dispatch queue table"
              className="mt-4 overflow-x-auto rounded-lg focus:outline-3 focus:outline-[#c2410c] focus:outline-offset-2 dark:focus:outline-[#fb923c]"
            >
              <table className="w-full text-left border-collapse text-sm">
                <caption className="sr-only">
                  Partner dispatch queue showing rider mobility requirements and
                  driver assignment controls
                </caption>
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-700 text-xs uppercase tracking-wider text-slate-600 dark:text-slate-300">
                    <th scope="col" className="py-3 pr-4 font-semibold">
                      Trip
                    </th>
                    <th scope="col" className="py-3 px-4 font-semibold">
                      Rider & Full Needs
                    </th>
                    <th scope="col" className="py-3 px-4 font-semibold">
                      Corridor & Exact Drop-Off Bay
                    </th>
                    <th scope="col" className="py-3 px-4 font-semibold">
                      Matched Partner
                    </th>
                    <th
                      scope="col"
                      className="py-3 pl-4 font-semibold text-right"
                    >
                      Dispatch Action
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {rides.map((ride) => {
                    const suit = evaluateVehicleSuitability(
                      ride.needsSnapshot,
                      driverProfile
                    );
                    const sameFleet = ride.partnerId === driverProfile.partnerId;
                    return (
                      <tr
                        key={ride.id}
                        className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                      >
                        <th
                          scope="row"
                          className="py-3 pr-4 font-mono text-xs font-semibold tabular-nums whitespace-nowrap text-slate-900 dark:text-white text-left"
                        >
                          {ride.id}
                        </th>
                        <td className="py-3 px-4">
                          <div className="font-medium text-slate-900 dark:text-white">
                            {driverVerified ? ride.riderName : 'Verified Driver Required'}
                          </div>
                          <div className="text-xs text-slate-600 dark:text-slate-300">
                            {getRampLabel(ride.needsSnapshot.rampOrLift)} ·{' '}
                            {getTransferLabel(ride.needsSnapshot.transferHelp)}{' '}
                            ·{' '}
                            {getCommunicationLabel(
                              ride.needsSnapshot.communicationMode
                            )}
                          </div>
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-600 dark:text-slate-300">
                          <div>{ride.pickup}</div>
                          <div className="text-slate-900 dark:text-white font-medium">
                            → {ride.destination}
                          </div>
                          <div
                            className={`mt-0.5 font-medium ${getDestinationVerificationTone(
                              ride.destinationVerificationState
                            )}`}
                          >
                            Drop-off: {ride.dropOffNote} (
                            {getDestinationVerificationBadge(
                              ride.destinationVerificationState
                            )}
                            )
                          </div>
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-700 dark:text-slate-200 whitespace-nowrap">
                          {ride.partnerName}
                        </td>
                        <td className="py-3 pl-4 text-right whitespace-nowrap">
                          {ride.status === 'pending_partner' ? (
                            driverVerified && sameFleet && suit.compatible ? (
                              <button
                                type="button"
                                onClick={() => onAcceptRideAsDriver(ride.id)}
                                className="min-h-[44px] px-3.5 py-2 rounded-lg bg-[#C2410C] text-white text-xs font-semibold hover:bg-[#9A3412]"
                              >
                                Assign {driverProfile.fullName.split(' ')[0]} ·{' '}
                                {driverProfile.vehiclePlate}
                              </button>
                            ) : (
                              <span className="text-xs font-semibold text-amber-800 dark:text-amber-300">
                                {!driverVerified
                                  ? 'Verification required'
                                  : !sameFleet
                                  ? `Queued for ${ride.partnerName}`
                                  : 'Incompatible vehicle specs'}
                              </span>
                            )
                          ) : (
                            <span className="text-xs font-semibold text-teal-800 dark:text-teal-300">
                              {ride.driverName
                                ? `${ride.driverName} (${ride.vehiclePlate ?? ''})`
                                : 'Status'}{' '}
                              · {getRideStatusLabel(ride.status)}
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* SUB-TAB 3: DRIVER REGISTRATION & VEHICLE CAPABILITIES */}
      {subTab === 'registration' && (
        <form
          id="driver-panel-registration"
          role="tabpanel"
          aria-labelledby="driver-tab-registration"
          onSubmit={handleSaveRegistration}
          noValidate
          className="nia-card rounded-2xl p-6 sm:p-7 space-y-5 nia-surface"
        >
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-teal-800 dark:text-teal-300">
              <UserCheck className="w-4 h-4" aria-hidden="true" />
              <span>Driver Credentials & Accessible Vehicle Audit</span>
            </div>
            <h2
              ref={regHeadingRef}
              id="driver-reg-heading"
              tabIndex={-1}
              className="font-display text-lg font-bold text-slate-900 dark:text-white mt-0.5"
            >
              Driver Profile & Multi-Attribute Vehicle Spec
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
              Vehicle suitability is checked against actual lift weight limit,
              door width, 4-point straps, escort seats, and service-animal
              clearance — never category labels alone.
            </p>
          </div>

          {regError && (
            <div
              role="alert"
              className="p-3 rounded-lg bg-red-50 dark:bg-red-950/60 border border-red-400 text-xs font-semibold text-red-900 dark:text-red-100"
            >
              {regError}
            </div>
          )}

          {regSavedMsg && (
            <div
              role="status"
              className="p-3 rounded-lg bg-teal-50 dark:bg-teal-950/60 border border-teal-400 text-xs font-semibold text-teal-950 dark:text-teal-100"
            >
              {regSavedMsg}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label
                htmlFor="reg-driver-name"
                className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1"
              >
                Full Driver Name (required)
              </label>
              <input
                id="reg-driver-name"
                type="text"
                value={regDraft.fullName}
                onChange={(e) =>
                  setRegDraft((prev) => ({ ...prev, fullName: e.target.value }))
                }
                className="w-full min-h-[44px] rounded-lg border border-slate-500 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label
                htmlFor="reg-driver-phone"
                className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1"
              >
                Kenyan Mobile Number
              </label>
              <input
                id="reg-driver-phone"
                type="tel"
                value={regDraft.phone}
                onChange={(e) =>
                  setRegDraft((prev) => ({ ...prev, phone: e.target.value }))
                }
                className="w-full min-h-[44px] rounded-lg border border-slate-500 bg-white dark:bg-slate-800 px-3 py-2 text-sm font-mono text-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label
                htmlFor="reg-partner-select"
                className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1"
              >
                Partner Transport Fleet
              </label>
              <select
                id="reg-partner-select"
                value={regDraft.partnerId}
                onChange={(e) => {
                  const pt = TRANSPORT_PARTNERS.find(
                    (p) => p.id === e.target.value
                  );
                  if (pt) {
                    setRegDraft((prev) => ({
                      ...prev,
                      partnerId: pt.id,
                      partnerName: pt.name,
                    }));
                  }
                }}
                className="w-full min-h-[44px] rounded-lg border border-slate-500 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
              >
                {TRANSPORT_PARTNERS.map((pt) => (
                  <option key={pt.id} value={pt.id}>
                    {pt.name} ({pt.neighborhood})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="reg-license-input"
                className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1"
              >
                NTSA Driving License No. (required)
              </label>
              <input
                id="reg-license-input"
                type="text"
                value={regDraft.licenseNumber}
                onChange={(e) =>
                  setRegDraft((prev) => ({
                    ...prev,
                    licenseNumber: e.target.value,
                  }))
                }
                placeholder="e.g. DL-KE-882410"
                className="w-full min-h-[44px] rounded-lg border border-slate-500 bg-white dark:bg-slate-800 px-3 py-2 text-sm font-mono text-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label
                htmlFor="reg-psv-input"
                className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1"
              >
                NTSA PSV Badge No. (required)
              </label>
              <input
                id="reg-psv-input"
                type="text"
                value={regDraft.psvBadgeNumber}
                onChange={(e) =>
                  setRegDraft((prev) => ({
                    ...prev,
                    psvBadgeNumber: e.target.value,
                  }))
                }
                placeholder="e.g. PSV-NBO-4912"
                className="w-full min-h-[44px] rounded-lg border border-slate-500 bg-white dark:bg-slate-800 px-3 py-2 text-sm font-mono text-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label
                htmlFor="reg-plate-input"
                className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1"
              >
                Vehicle Number Plate (required)
              </label>
              <input
                id="reg-plate-input"
                type="text"
                value={regDraft.vehiclePlate}
                onChange={(e) =>
                  setRegDraft((prev) => ({
                    ...prev,
                    vehiclePlate: e.target.value.toUpperCase(),
                  }))
                }
                placeholder="e.g. KBL 904X"
                className="w-full min-h-[44px] rounded-lg border border-slate-500 bg-white dark:bg-slate-800 px-3 py-2 text-sm font-mono uppercase text-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label
                htmlFor="reg-model-input"
                className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1"
              >
                Vehicle Make, Model & Colour
              </label>
              <input
                id="reg-model-input"
                type="text"
                value={regDraft.vehicleModel}
                onChange={(e) =>
                  setRegDraft((prev) => ({
                    ...prev,
                    vehicleModel: e.target.value,
                  }))
                }
                className="w-full min-h-[44px] rounded-lg border border-slate-500 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label
                htmlFor="reg-lift-kg"
                className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1"
              >
                Hydraulic Lift Max Load (kg)
              </label>
              <input
                id="reg-lift-kg"
                type="number"
                min={0}
                max={450}
                value={regDraft.maxLiftKg}
                onChange={(e) =>
                  setRegDraft((prev) => ({
                    ...prev,
                    maxLiftKg: Number(e.target.value) || 0,
                  }))
                }
                className="w-full min-h-[44px] rounded-lg border border-slate-500 bg-white dark:bg-slate-800 px-3 py-2 text-sm font-mono text-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label
                htmlFor="reg-door-cm"
                className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1"
              >
                Usable Door / Entry Width (cm)
              </label>
              <input
                id="reg-door-cm"
                type="number"
                min={55}
                max={150}
                value={regDraft.doorWidthCm}
                onChange={(e) =>
                  setRegDraft((prev) => ({
                    ...prev,
                    doorWidthCm: Number(e.target.value) || 75,
                  }))
                }
                className="w-full min-h-[44px] rounded-lg border border-slate-500 bg-white dark:bg-slate-800 px-3 py-2 text-sm font-mono text-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label
                htmlFor="reg-straps"
                className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1"
              >
                Frame Tie-Down Straps Installed
              </label>
              <input
                id="reg-straps"
                type="number"
                min={0}
                max={6}
                value={regDraft.strapCount}
                onChange={(e) =>
                  setRegDraft((prev) => ({
                    ...prev,
                    strapCount: Number(e.target.value) || 0,
                  }))
                }
                className="w-full min-h-[44px] rounded-lg border border-slate-500 bg-white dark:bg-slate-800 px-3 py-2 text-sm font-mono text-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label
                htmlFor="reg-escort-seats"
                className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1"
              >
                Companion Escort Seats
              </label>
              <input
                id="reg-escort-seats"
                type="number"
                min={0}
                max={4}
                value={regDraft.maxEscortSeats}
                onChange={(e) =>
                  setRegDraft((prev) => ({
                    ...prev,
                    maxEscortSeats: Number(e.target.value) || 0,
                  }))
                }
                className="w-full min-h-[44px] rounded-lg border border-slate-500 bg-white dark:bg-slate-800 px-3 py-2 text-sm font-mono text-slate-900 dark:text-slate-100"
              />
            </div>

            <div className="sm:col-span-2 lg:col-span-3 flex flex-wrap gap-4 pt-1">
              {(
                [
                  { key: 'hydraulicLiftAvailable', label: 'Hydraulic wheelchair lift' },
                  { key: 'rampAvailable', label: 'Low-gradient folding ramp' },
                  { key: 'serviceAnimalOk', label: 'Service animal / guide dog cleared' },
                  { key: 'transferCertified', label: 'Door-to-door transfer certified' },
                ] as const
              ).map((toggle) => (
                <label
                  key={toggle.key}
                  className="inline-flex items-center gap-2 text-xs font-semibold text-slate-800 dark:text-slate-200 cursor-pointer min-h-[44px]"
                >
                  <input
                    type="checkbox"
                    checked={Boolean(regDraft[toggle.key])}
                    onChange={(e) => {
                      const checked = e.target.checked;
                      setRegDraft((prev) => {
                        const updated = { ...prev, [toggle.key]: checked };
                        const types: VehicleCapabilityType[] = [];
                        if (updated.hydraulicLiftAvailable)
                          types.push('hydraulic_lift_van');
                        if (updated.rampAvailable) types.push('folding_ramp_mpv');
                        if (types.length === 0) types.push('step_free_sedan');
                        return { ...updated, vehicleTypes: types };
                      });
                    }}
                    className="w-4 h-4 rounded border-slate-500 text-teal-700"
                  />
                  <span>{toggle.label}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              className="min-h-[44px] px-5 py-2.5 rounded-lg bg-[#C2410C] text-white text-xs font-semibold hover:bg-[#9A3412]"
            >
              Save Driver Credentials & Vehicle Capabilities
            </button>
          </div>
        </form>
      )}

      {/* SUB-TAB 4: DRIVER TRAINING & VERIFICATION */}
      {subTab === 'training' && (
        <div
          id="driver-panel-training"
          role="tabpanel"
          aria-labelledby="driver-tab-training"
          className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
        >
          <section
            aria-labelledby="driver-course-heading"
            className="lg:col-span-6 nia-card rounded-2xl p-6 sm:p-7 space-y-4 nia-surface"
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <BookOpen
                  className="w-4 h-4 text-teal-700 dark:text-teal-400"
                  aria-hidden="true"
                />
                <h2
                  ref={driverCourseHeadingRef}
                  id="driver-course-heading"
                  tabIndex={-1}
                  className="font-display text-lg font-bold text-slate-900 dark:text-white focus:outline-3 focus:outline-[#c2410c] focus:outline-offset-2 rounded"
                >
                  Driver Disability Etiquette & Safety Course
                </h2>
              </div>
              <span className="font-mono text-xs text-slate-600 dark:text-slate-300 tabular-nums">
                {completedModulesCount}/{modules.length} done
              </span>
            </div>

            <div className="space-y-3">
              <div role="status" aria-live="polite" className="sr-only">
                {moduleStatusMsg}
              </div>
              {modules.map((mod) => (
                <article
                  key={mod.id}
                  aria-labelledby={`training-mod-${mod.id}`}
                  className="p-4 rounded-xl border border-slate-300 dark:border-slate-700 space-y-2 bg-slate-50/70 dark:bg-slate-800/50"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="text-xs font-mono text-slate-600 dark:text-slate-300">
                        Module {mod.number} · {mod.durationHours} hrs
                      </div>
                      <h3
                        id={`training-mod-${mod.id}`}
                        className="text-sm font-bold text-slate-900 dark:text-white mt-0.5"
                      >
                        {mod.title}
                      </h3>
                    </div>
                    <button
                      type="button"
                      aria-pressed={mod.completed}
                      onClick={() => {
                        onToggleModuleComplete(mod.id);
                        setModuleStatusMsg(
                          `Module ${mod.number} (${mod.title}) marked ${
                            mod.completed ? 'incomplete' : 'completed'
                          }.`
                        );
                      }}
                      className={`min-h-[44px] px-3 py-1.5 rounded-lg text-xs font-semibold border ${
                        mod.completed
                          ? 'bg-teal-50 dark:bg-teal-950/60 border-teal-500 dark:border-teal-500 text-teal-900 dark:text-teal-200'
                          : 'bg-white dark:bg-slate-900 border-slate-500 dark:border-slate-500 text-slate-800 dark:text-slate-100 hover:bg-slate-50'
                      }`}
                    >
                      {mod.completed ? 'Completed' : 'Mark Complete'}
                    </button>
                  </div>
                  <p className="text-xs text-slate-700 dark:text-slate-300 nia-muted nia-reading-constrain">
                    {mod.summary}
                  </p>
                  <ul className="text-xs text-slate-700 dark:text-slate-200 space-y-1 pt-1 nia-reading-constrain">
                    {mod.keyTakeaways.map((t) => (
                      <li key={t}>· {t}</li>
                    ))}
                  </ul>
                </article>
              ))}
            </div>
          </section>

          <section
            aria-labelledby="driver-quiz-heading"
            className="lg:col-span-6 nia-card rounded-2xl p-6 sm:p-7 nia-surface"
          >
            <form onSubmit={handleSubmitQuiz} className="space-y-5">
              <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
                <div className="flex items-center gap-2">
                  <ClipboardCheck
                    className="w-4 h-4 text-teal-700 dark:text-teal-400"
                    aria-hidden="true"
                  />
                  <h2
                    id="driver-quiz-heading"
                    className="font-display text-lg font-bold text-slate-900 dark:text-white"
                  >
                    Driver Verification Quiz (4/4 Required)
                  </h2>
                </div>
                <div className="flex items-center gap-2">
                  {driverVerified && (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-teal-800 dark:text-teal-300">
                      <Award className="w-4 h-4" aria-hidden="true" />
                      <span>Verified</span>
                    </span>
                  )}
                </div>
              </div>

              <div className="space-y-4">
                {DRIVER_QUIZ_QUESTIONS.map((q: QuizQuestion, idx: number) => (
                  <fieldset
                    key={q.id}
                    aria-describedby={
                      quizSubmitted ? `quiz-feedback-${q.id}` : undefined
                    }
                    className="space-y-2"
                  >
                    <legend className="text-xs font-semibold text-slate-900 dark:text-white">
                      {idx + 1}. {q.question}
                    </legend>
                    <div className="space-y-1.5">
                      {q.options.map((opt, oIdx) => {
                        const chosen = quizAnswers[q.id] === oIdx;
                        const inputId = `quiz-${q.id}-${oIdx}`;
                        return (
                          <label
                            key={opt}
                            htmlFor={inputId}
                            className={`flex items-start gap-2.5 p-3 min-h-[44px] rounded-lg border text-xs cursor-pointer transition-colors ${
                              chosen
                                ? 'border-[#0F2942] dark:border-teal-400 bg-teal-50/70 dark:bg-teal-950/50 text-slate-950 dark:text-white'
                                : 'border-slate-400 dark:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200'
                            }`}
                          >
                            <input
                              id={inputId}
                              type="radio"
                              name={q.id}
                              checked={chosen}
                              onChange={() =>
                                setQuizAnswers((prev) => ({
                                  ...prev,
                                  [q.id]: oIdx,
                                }))
                              }
                              className="mt-0.5 w-4 h-4 text-teal-700"
                            />
                            <span>{opt}</span>
                          </label>
                        );
                      })}
                    </div>
                    {quizSubmitted && (
                      <div
                        id={`quiz-feedback-${q.id}`}
                        className={`text-xs font-medium ${
                          quizAnswers[q.id] === q.correctIndex
                            ? 'text-teal-800 dark:text-teal-300'
                            : 'text-red-800 dark:text-red-300'
                        }`}
                      >
                        {quizAnswers[q.id] === q.correctIndex
                          ? 'Correct: '
                          : 'Review: '}
                        {q.explanation}
                      </div>
                    )}
                  </fieldset>
                ))}
              </div>

              <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
                <button
                  type="submit"
                  className="min-h-[44px] px-4 py-2.5 rounded-lg bg-[#C2410C] text-white text-xs font-semibold hover:bg-[#9A3412] transition-colors inline-flex items-center gap-2"
                >
                  <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                  <span>Submit Quiz & Update Verification</span>
                </button>

                {quizSubmitted && (
                  <div
                    role="status"
                    aria-live="polite"
                    className="text-xs font-mono font-semibold tabular-nums text-slate-900 dark:text-white"
                  >
                    Score: {correctCount}/{DRIVER_QUIZ_QUESTIONS.length}{' '}
                    {correctCount === DRIVER_QUIZ_QUESTIONS.length
                      ? '— Quiz Passed (4/4)'
                      : '— All 4 correct required'}
                  </div>
                )}
              </div>
            </form>
          </section>
        </div>
      )}

      {/* Release / Decline Ride Modal */}
      <AccessibleModal
        isOpen={Boolean(declineTargetId)}
        onClose={() => setDeclineTargetId(null)}
        labelledBy="driver-release-title"
        describedBy="driver-release-desc"
      >
        {declineTargetId && (
          <div className="p-6 space-y-4">
            <h2
              id="driver-release-title"
              className="font-display text-lg font-bold text-slate-900 dark:text-white"
            >
              Release Ride {declineTargetId} Back to Partner Queue?
            </h2>
            <p
              id="driver-release-desc"
              className="text-xs text-slate-700 dark:text-slate-300"
            >
              Releasing before transit begins notifies the rider/caregiver and
              returns this request to {driverProfile.partnerName} so another
              verified vehicle can respond.
            </p>
            <div>
              <label
                htmlFor="release-reason-input"
                className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1"
              >
                Reason for releasing trip
              </label>
              <input
                id="release-reason-input"
                type="text"
                value={declineReason}
                onChange={(e) => setDeclineReason(e.target.value)}
                className="w-full min-h-[44px] rounded-lg border border-slate-500 bg-white dark:bg-slate-800 px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeclineTargetId(null)}
                className="min-h-[44px] px-4 py-2 rounded-lg border border-slate-500 text-xs font-semibold"
              >
                Keep Ride
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeclineRideAsDriver(declineTargetId, declineReason);
                  setDeclineTargetId(null);
                }}
                className="min-h-[44px] px-4 py-2 rounded-lg bg-red-700 text-white text-xs font-semibold hover:bg-red-800"
              >
                Confirm Release Ride
              </button>
            </div>
          </div>
        )}
      </AccessibleModal>

      {/* Driver's Dynamic Large-Print Kerbside Greeting Card */}
      <AccessibleModal
        isOpen={Boolean(kerbGreetingRide)}
        onClose={() => setKerbGreetingRide(null)}
        labelledBy="driver-kerb-card-title"
        describedBy="driver-kerb-card-desc"
      >
        {kerbGreetingRide && (
          <div className="p-6 sm:p-8 space-y-5">
            <div className="flex items-start justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
              <div className="flex items-start gap-3">
                <NiaLogo
                  variant="tile"
                  decorative
                  className="w-10 h-10 shrink-0 mt-0.5"
                />
                <div>
                  <div className="text-xs font-bold uppercase tracking-wider text-teal-800 dark:text-teal-300">
                    Driver Large-Print Kerbside Greeting Card
                  </div>
                  <h2
                    id="driver-kerb-card-title"
                    className="font-display text-2xl font-bold text-[#15213B] dark:text-white mt-1"
                  >
                    Hello {kerbGreetingRide.riderName} · Trip{' '}
                    {kerbGreetingRide.id}
                  </h2>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setKerbGreetingRide(null)}
                aria-label="Close driver kerbside greeting card"
                className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <p
              id="driver-kerb-card-desc"
              className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed"
            >
              Show this large-print card at the kerb to confirm your vehicle
              plate, welcome the rider, or place it in view of Microsoft Seeing
              AI / magnification tools.
            </p>

            {kerbGreetingRide.needsSnapshot.communicationMode ===
              'text_only_no_calls' && (
              <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/60 border-2 border-amber-500 text-amber-950 dark:text-amber-100 text-sm font-bold">
                TEXT ONLY — NO VOICE CALLS. Use this greeting card or written
                in-app chat. Speak facing rider only if requested.
              </div>
            )}

            <div className="p-5 rounded-xl bg-[#15213B] text-white space-y-3">
              <div className="text-xs font-semibold text-teal-200 uppercase tracking-wider">
                Verified Nia Driver & Exterior Vehicle
              </div>
              <div className="font-mono text-2xl font-bold tracking-wide text-[#FDB913]">
                {kerbGreetingRide.vehiclePlate ?? driverProfile.vehiclePlate}
              </div>
              <div className="text-base font-semibold text-slate-100">
                {kerbGreetingRide.driverName ?? driverProfile.fullName} ·{' '}
                {kerbGreetingRide.vehicleModel ?? driverProfile.vehicleModel}
              </div>
            </div>

            <div className="p-5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-400 dark:border-slate-600 space-y-3">
              <p className="text-lg font-bold text-slate-900 dark:text-white leading-snug">
                “Welcome aboard {kerbGreetingRide.riderName}. Your{' '}
                {getRampLabel(
                  kerbGreetingRide.needsSnapshot.rampOrLift
                ).toLowerCase()}{' '}
                is ready.”
              </p>
              <p className="text-base font-medium text-slate-800 dark:text-slate-200 leading-snug">
                “Take up to +
                {kerbGreetingRide.needsSnapshot.extraBoardingMinutes} minutes to
                board calmly
                {kerbGreetingRide.needsSnapshot.securingStraps
                  ? ' while I secure all 4-point frame straps'
                  : ''}
                .”
              </p>
              <div className="pt-2 border-t border-slate-300 dark:border-slate-600 text-sm text-slate-700 dark:text-slate-200 space-y-1">
                <div>
                  <strong>Destination & Drop-Off Gate:</strong>{' '}
                  {kerbGreetingRide.destination} — {kerbGreetingRide.dropOffNote}
                </div>
                <div
                  className={`text-xs font-bold ${getDestinationVerificationTone(
                    kerbGreetingRide.destinationVerificationState
                  )}`}
                >
                  {getDestinationVerificationBadge(
                    kerbGreetingRide.destinationVerificationState
                  )}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setKerbGreetingRide(null)}
              className="w-full min-h-[48px] rounded-xl bg-[#0F2942] dark:bg-teal-700 text-white text-sm font-bold hover:bg-slate-800"
            >
              Close Greeting Card
            </button>
          </div>
        )}
      </AccessibleModal>
    </div>
  );
};
