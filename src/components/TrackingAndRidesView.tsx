import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Ban,
  Bell,
  CheckCircle2,
  Copy,
  ExternalLink,
  Eye,
  MessageCircle,
  MessageSquare,
  Navigation,
  PhoneCall,
  Plus,
  Send,
  Share2,
  ShieldAlert,
  Star,
  Trash2,
  Volume2,
  VolumeX,
  X,
  XCircle,
} from 'lucide-react';
import {
  NeedsRating,
  RideRequest,
  RideStatus,
  TripRating,
  TrustedContact,
  NiaUserAccount,
} from '../types/nia';
import {
  ASSETS,
  formatKes,
  getCommunicationLabel,
  getRampLabel,
  getRideStatusLabel,
} from '../data/mockNairobiData';
import { AccessibleModal } from './AccessibleModal';
import {
  speakWithBrowserVoice,
  stopBrowserSpeech,
} from '../utils/voiceSpeech';
import { NiaLogo } from './NiaLogo';

interface TrackingAndRidesViewProps {
  rides: RideRequest[];
  selectedRideId: string;
  onSelectRide: (id: string) => void;
  onAdvanceRideStatus: (rideId: string, nextStatus: RideStatus) => void;
  onCancelRide?: (rideId: string) => void;
  voiceCancelRequestSeq?: number;
  voiceCancelDismissSeq?: number;
  onVoiceCancelPendingChange?: (pending: boolean) => void;
  onSubmitNeedsRating: (rideId: string, rating: NeedsRating) => void;
  onSubmitTripRating: (rideId: string, rating: TripRating) => void;
  onSendRideMessage: (
    rideId: string,
    senderName: string,
    senderRole: 'Rider' | 'Caregiver' | 'Driver',
    text: string
  ) => void;
  onOpenDriverDesk: () => void;
  voiceAnnouncementsEnabled: boolean;
  screenReaderMode?: boolean;
  onToggleVoiceAnnouncements: () => void;
  onGenerateShareToken: (rideId: string) => string;
  onRevokeShareToken?: (rideId: string) => void;
  onPreviewSharedTrip: (shareToken: string) => void;
  userAccount?: NiaUserAccount | null;
  trustedContacts?: TrustedContact[];
  onAddTrustedContact?: (contact: {
    name: string;
    phone: string;
    relationship: string;
    notifyOnSos: boolean;
  }) => void;
  onToggleTrustedContactSos?: (contactId: string) => void;
  onDeleteTrustedContact?: (contactId: string) => void;
  onLogSimulatedSos?: (rideId: string, targetsLabel: string) => void;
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

const RIDE_PROGRESS_STAGES: Array<{
  status: RideStatus;
  label: string;
}> = [
  { status: 'en_route', label: 'En route' },
  { status: 'arrived_kerb', label: 'Arrived' },
  { status: 'boarding', label: 'Boarding' },
  { status: 'in_transit', label: 'In Transit' },
  { status: 'completed', label: 'Completed' },
];

const CANCELLABLE_STATUSES: RideStatus[] = [
  'pending_partner',
  'driver_assigned',
  'en_route',
  'arrived_kerb',
  'boarding',
];

const QUICK_TEXT_MESSAGES = [
  'I am waiting at the main entrance gate.',
  'Please send written updates here—no phone calls needed.',
  'We are ready for the wheelchair ramp at the kerb.',
];

export const TrackingAndRidesView: React.FC<TrackingAndRidesViewProps> = ({
  rides,
  selectedRideId,
  onSelectRide,
  onAdvanceRideStatus,
  onCancelRide,
  voiceCancelRequestSeq = 0,
  voiceCancelDismissSeq = 0,
  onVoiceCancelPendingChange,
  onSubmitNeedsRating,
  onSubmitTripRating,
  onSendRideMessage,
  onOpenDriverDesk,
  voiceAnnouncementsEnabled,
  screenReaderMode = false,
  onToggleVoiceAnnouncements,
  onGenerateShareToken,
  onRevokeShareToken,
  onPreviewSharedTrip,
  userAccount,
  trustedContacts = [],
  onAddTrustedContact,
  onToggleTrustedContactSos,
  onDeleteTrustedContact,
  onLogSimulatedSos,
}) => {
  const activeRide = rides.find((r) => r.id === selectedRideId) ?? rides[0];
  const [sosActive, setSosActive] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [kerbCardOpen, setKerbCardOpen] = useState(false);
  const [cancelConfirmOpen, setCancelConfirmOpen] = useState(false);
  const [activeShareToken, setActiveShareToken] = useState<string | null>(null);
  const [addingContact, setAddingContact] = useState(false);
  const [contactNameInput, setContactNameInput] = useState('');
  const [contactPhoneInput, setContactPhoneInput] = useState('');
  const [contactRelInput, setContactRelInput] = useState('Family Caregiver');
  const [contactNotifySos, setContactNotifySos] = useState(true);
  const [contactError, setContactError] = useState<string | null>(null);
  const lastVoiceCancelSeqRef = useRef(0);
  const lastVoiceCancelDismissSeqRef = useRef(0);
  const voiceCancelOpenedRef = useRef(false);

  useEffect(() => {
    if (
      voiceCancelRequestSeq > 0 &&
      voiceCancelRequestSeq !== lastVoiceCancelSeqRef.current
    ) {
      lastVoiceCancelSeqRef.current = voiceCancelRequestSeq;
      if (activeRide && CANCELLABLE_STATUSES.includes(activeRide.status)) {
        voiceCancelOpenedRef.current = true;
        setCancelConfirmOpen(true);
        onVoiceCancelPendingChange?.(true);
      }
    }
  }, [voiceCancelRequestSeq, activeRide, onVoiceCancelPendingChange]);

  useEffect(() => {
    if (
      voiceCancelDismissSeq > 0 &&
      voiceCancelDismissSeq !== lastVoiceCancelDismissSeqRef.current
    ) {
      lastVoiceCancelDismissSeqRef.current = voiceCancelDismissSeq;
      if (voiceCancelOpenedRef.current) {
        voiceCancelOpenedRef.current = false;
        setCancelConfirmOpen(false);
        onVoiceCancelPendingChange?.(false);
      }
    }
  }, [voiceCancelDismissSeq, onVoiceCancelPendingChange]);

  useEffect(() => {
    if (!cancelConfirmOpen && voiceCancelOpenedRef.current) {
      voiceCancelOpenedRef.current = false;
      onVoiceCancelPendingChange?.(false);
    }
  }, [cancelConfirmOpen, onVoiceCancelPendingChange]);
  const [spokenMessage, setSpokenMessage] = useState<string | null>(null);
  const [isSpeaking, setIsSpeaking] = useState(false);

  // In-app text message state (Deaf/HOH text-first communication)
  const [chatText, setChatText] = useState('');
  const [chatError, setChatError] = useState<string | null>(null);
  const [chatSenderRole, setChatSenderRole] = useState<'Rider' | 'Caregiver'>(
    userAccount?.role === 'rider' ? 'Rider' : 'Caregiver'
  );

  const prevStatusRef = useRef<{ rideId: string; status: RideStatus } | null>(
    null
  );

  // Needs-based rating form state
  const [boardingScore, setBoardingScore] = useState(5);
  const [patientScore, setPatientScore] = useState(5);
  const [equipmentReady, setEquipmentReady] = useState(true);
  const [ratingComment, setRatingComment] = useState('');

  // My Rides completed trip star rating state
  const [ratingTargetRideId, setRatingTargetRideId] = useState<string | null>(
    null
  );
  const [punctualityStars, setPunctualityStars] = useState(5);
  const [cleanlinessStars, setCleanlinessStars] = useState(5);
  const [assistanceStars, setAssistanceStars] = useState(5);
  const [tripRatingComment, setTripRatingComment] = useState('');
  const [savedRatingConfirmation, setSavedRatingConfirmation] = useState<
    string | null
  >(null);
  const [needsRatingConfirmation, setNeedsRatingConfirmation] = useState<
    string | null
  >(null);

  const boardingStarRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const patientStarRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const tripStarRefs = useRef<Record<string, (HTMLButtonElement | null)[]>>({
    punctuality: [],
    cleanliness: [],
    assistance: [],
  });

  const handleStarRadioKeyDown = (
    e: React.KeyboardEvent<HTMLButtonElement>,
    currentVal: number,
    onSelect: (val: number) => void,
    refs: (HTMLButtonElement | null)[]
  ) => {
    let nextVal: number | null = null;
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
      nextVal = currentVal === 5 ? 1 : currentVal + 1;
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
      nextVal = currentVal === 1 ? 5 : currentVal - 1;
    } else if (e.key === 'Home') {
      nextVal = 1;
    } else if (e.key === 'End') {
      nextVal = 5;
    }
    if (nextVal !== null) {
      e.preventDefault();
      onSelect(nextVal);
      refs[nextVal - 1]?.focus();
    }
  };

  const buildStatusAnnouncement = useCallback((ride: RideRequest): string => {
    const vehicle = ride.vehicleModel
      ? `${ride.vehicleModel}, plate ${ride.vehiclePlate}`
      : 'accessible vehicle';
    switch (ride.status) {
      case 'pending_partner':
        return `Ride ${ride.id} for ${ride.riderName} is awaiting driver confirmation from ${ride.partnerName}.`;
      case 'driver_assigned':
        return `Driver assigned. ${ride.driverName} in a ${vehicle} has accepted the trip for ${ride.riderName}.`;
      case 'en_route':
        return `Driver on the way. ${ride.driverName} in plate ${ride.vehiclePlate} is heading to ${ride.pickup}.`;
      case 'arrived_kerb':
        return `Driver arrived at the kerb. ${ride.driverName} is waiting outside in a ${vehicle} with ${getRampLabel(
          ride.needsSnapshot.rampOrLift
        ).toLowerCase()}.`;
      case 'boarding':
        return `Boarding in progress for ${ride.riderName}. ${ride.needsSnapshot.extraBoardingMinutes} extra boarding minutes are reserved.`;
      case 'in_transit':
        return `Trip started. En route to ${ride.destination}, drop-off at ${ride.dropOffNote}.`;
      case 'completed':
        return `Safely arrived at ${ride.destination}. Trip ${ride.id} for ${ride.riderName} is complete.`;
      case 'cancelled':
        return `Trip ${ride.id} for ${ride.riderName} was cancelled and preserved in ride history.`;
    }
  }, []);

  const speakText = useCallback(
    (text: string, forceManual = false) => {
      setSpokenMessage(text);
      if (!screenReaderMode && (voiceAnnouncementsEnabled || forceManual)) {
        speakWithBrowserVoice(text, {
          rate: 0.95,
          onStart: () => setIsSpeaking(true),
          onEnd: () => setIsSpeaking(false),
          onError: () => setIsSpeaking(false),
        });
      }
    },
    [screenReaderMode, voiceAnnouncementsEnabled]
  );

  const handleStopSpeech = useCallback(() => {
    stopBrowserSpeech();
    setIsSpeaking(false);
  }, []);

  useEffect(() => {
    if (!voiceAnnouncementsEnabled || screenReaderMode) {
      handleStopSpeech();
    }
  }, [voiceAnnouncementsEnabled, screenReaderMode, handleStopSpeech]);

  useEffect(() => {
    if (!activeRide) return;
    const prev = prevStatusRef.current;
    const statusChanged =
      prev !== null &&
      prev.rideId === activeRide.id &&
      prev.status !== activeRide.status;

    prevStatusRef.current = { rideId: activeRide.id, status: activeRide.status };

    if (statusChanged) {
      speakText(buildStatusAnnouncement(activeRide));
    }
  }, [activeRide, buildStatusAnnouncement, speakText]);

  useEffect(() => {
    return () => {
      stopBrowserSpeech();
    };
  }, []);

  const completedRides = rides.filter((r) => r.status === 'completed');
  const ratedCompletedRides = completedRides.filter((r) =>
    Boolean(r.tripRating)
  );
  const unratedCompletedRide = completedRides.find((r) => !r.tripRating);

  const resolvedRatingRide =
    completedRides.find((r) => r.id === ratingTargetRideId) ??
    (activeRide && activeRide.status === 'completed'
      ? activeRide
      : undefined) ??
    unratedCompletedRide ??
    completedRides[0] ??
    null;

  useEffect(() => {
    if (!resolvedRatingRide) return;
    setPunctualityStars(resolvedRatingRide.tripRating?.driverPunctuality ?? 5);
    setCleanlinessStars(resolvedRatingRide.tripRating?.vehicleCleanliness ?? 5);
    setAssistanceStars(
      resolvedRatingRide.tripRating?.qualityOfAssistance ?? 5
    );
    setTripRatingComment(resolvedRatingRide.tripRating?.comment ?? '');
  }, [resolvedRatingRide]);

  if (!activeRide) {
    return (
      <div className="nia-card rounded-2xl p-8 text-center nia-surface">
        <h1 className="font-display text-lg font-bold text-slate-900 dark:text-white">
          No rides booked yet
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
          Book an accessible ride to follow live progress, text messages, and
          caregiver alerts.
        </p>
      </div>
    );
  }

  const isCancelled = activeRide.status === 'cancelled';
  const canCancelRide =
    Boolean(onCancelRide) && CANCELLABLE_STATUSES.includes(activeRide.status);
  const currentIdx = STATUS_SEQUENCE.indexOf(activeRide.status);
  const progressPct = isCancelled
    ? 0
    : Math.max(8, Math.round((Math.max(0, currentIdx) / (STATUS_SEQUENCE.length - 1)) * 100));
  const activeStageIdx = isCancelled
    ? -1
    : RIDE_PROGRESS_STAGES.findIndex((stage) => stage.status === activeRide.status);
  const stageProgressPct = isCancelled
    ? 0
    : activeStageIdx >= 0
    ? Math.round(((activeStageIdx + 1) / RIDE_PROGRESS_STAGES.length) * 100)
    : activeRide.status === 'driver_assigned'
    ? 10
    : 0;

  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const effectiveShareToken =
    activeRide.shareRevoked ? '' : activeRide.shareToken ?? activeShareToken ?? '';
  const publicShareUrl = effectiveShareToken
    ? `${origin}/?share=${effectiveShareToken}`
    : '';
  const sosTargets = trustedContacts.filter((c) => c.notifyOnSos);

  const handleOpenShareTrip = () => {
    const token =
      !activeRide.shareRevoked && activeRide.shareToken
        ? activeRide.shareToken
        : onGenerateShareToken(activeRide.id);
    setActiveShareToken(token);
    setCopiedLink(false);
    setShareModalOpen(true);
  };

  const handleRevokeShareLink = () => {
    onRevokeShareToken?.(activeRide.id);
    setActiveShareToken(null);
    setShareModalOpen(false);
  };

  const handleToggleSos = () => {
    const next = !sosActive;
    setSosActive(next);
    if (next) {
      const targetSummary =
        sosTargets.length > 0
          ? sosTargets.map((c) => c.name).join(', ')
          : 'No saved emergency contacts';
      onLogSimulatedSos?.(activeRide.id, targetSummary);
    }
  };

  const handleSaveNewContact = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = contactNameInput.trim();
    const cleanPhone = contactPhoneInput.trim();
    if (cleanName.length < 2) {
      setContactError('Enter the trusted contact name.');
      return;
    }
    if (cleanPhone.replace(/\D/g, '').length < 9) {
      setContactError('Enter a valid Kenyan or international phone number.');
      return;
    }
    setContactError(null);
    onAddTrustedContact?.({
      name: cleanName,
      phone: cleanPhone,
      relationship: contactRelInput.trim() || 'Trusted Contact',
      notifyOnSos: contactNotifySos,
    });
    setContactNameInput('');
    setContactPhoneInput('');
    setAddingContact(false);
  };

  const handleCopyShareLink = () => {
    if (!publicShareUrl) return;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(publicShareUrl).catch(() => {});
    }
    setCopiedLink(true);
    window.setTimeout(() => setCopiedLink(false), 2500);
  };

  const handleSpeakAnnouncement = () => {
    speakText(buildStatusAnnouncement(activeRide), true);
  };

  const handleRatingSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmitNeedsRating(activeRide.id, {
      boardingHandledWell: boardingScore,
      driverPatient: patientScore,
      equipmentReady,
      comment:
        ratingComment.trim() ||
        'Boarding and equipment securement handled calmly.',
    });
    setRatingComment('');
    setNeedsRatingConfirmation(
      `Accessibility rating saved for trip ${activeRide.id}.`
    );
  };

  const openTripRatingEditor = (ride: RideRequest) => {
    setRatingTargetRideId(ride.id);
    setPunctualityStars(ride.tripRating?.driverPunctuality ?? 5);
    setCleanlinessStars(ride.tripRating?.vehicleCleanliness ?? 5);
    setAssistanceStars(ride.tripRating?.qualityOfAssistance ?? 5);
    setTripRatingComment(ride.tripRating?.comment ?? '');
    setSavedRatingConfirmation(null);
  };

  const handleSaveTripRating = (e: React.FormEvent) => {
    e.preventDefault();
    if (!resolvedRatingRide) return;
    const avg = Number(
      ((punctualityStars + cleanlinessStars + assistanceStars) / 3).toFixed(1)
    );
    const ratedAt = new Date().toLocaleTimeString('en-KE', {
      hour: '2-digit',
      minute: '2-digit',
    });
    onSubmitTripRating(resolvedRatingRide.id, {
      driverPunctuality: punctualityStars,
      vehicleCleanliness: cleanlinessStars,
      qualityOfAssistance: assistanceStars,
      averageRating: avg,
      comment:
        tripRatingComment.trim() ||
        'Punctual pickup, clean cabin, and supportive boarding assistance.',
      ratedAt: `Today · ${ratedAt}`,
    });
    setSavedRatingConfirmation(
      `Saved ${avg.toFixed(1)}/5 star rating for trip ${resolvedRatingRide.id}.`
    );
  };

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = chatText.trim();
    if (!trimmed) {
      setChatError('Please write a brief message before clicking Send.');
      document.getElementById('ride-chat-input')?.focus();
      return;
    }
    setChatError(null);
    const senderName =
      chatSenderRole === 'Caregiver'
        ? activeRide.bookedByName || 'Grace Wanjiku'
        : activeRide.riderName;
    onSendRideMessage(activeRide.id, senderName, chatSenderRole, trimmed);
    setChatText('');
  };

  const portfolioAvgRating =
    ratedCompletedRides.length > 0
      ? (
          ratedCompletedRides.reduce(
            (sum, r) => sum + (r.tripRating?.averageRating ?? 0),
            0
          ) / ratedCompletedRides.length
        ).toFixed(1)
      : null;

  const rideMessages = activeRide.messages ?? [];

  return (
    <div className="space-y-6">
      {/* Header + Safety Basics Bar */}
      <section
        aria-labelledby="tracking-main-heading"
        className="nia-card rounded-2xl p-6 sm:p-7 nia-surface flex flex-col lg:flex-row lg:items-center justify-between gap-4"
      >
        <div>
          <div className="text-xs font-mono text-slate-600 dark:text-slate-300 tabular-nums">
            Trip {activeRide.id} · {activeRide.scheduledDateLabel}
          </div>
          <h1
            id="tracking-main-heading"
            className="font-display text-2xl font-bold text-slate-900 dark:text-white tracking-tight mt-0.5"
          >
            Live Tracking, Written Alerts & My Rides
          </h1>
          <p className="text-sm text-slate-700 dark:text-slate-300 nia-muted mt-1">
            {activeRide.pickup} → {activeRide.destination}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onToggleVoiceAnnouncements}
            aria-pressed={voiceAnnouncementsEnabled}
            className={`min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border text-xs font-semibold transition-colors ${
              voiceAnnouncementsEnabled
                ? 'bg-teal-50 dark:bg-teal-950/60 border-teal-500 dark:border-teal-500 text-teal-950 dark:text-teal-100'
                : 'bg-white dark:bg-slate-800 border-slate-500 dark:border-slate-500 text-slate-800 dark:text-slate-100 hover:bg-slate-50'
            }`}
          >
            {voiceAnnouncementsEnabled ? (
              <Volume2
                className="w-4 h-4 text-teal-700 dark:text-teal-300"
                aria-hidden="true"
              />
            ) : (
              <VolumeX
                className="w-4 h-4 text-slate-600 dark:text-slate-300"
                aria-hidden="true"
              />
            )}
            <span>
              {voiceAnnouncementsEnabled ? 'Auto Voice: On' : 'Auto Voice: Off'}
            </span>
          </button>

          <button
            type="button"
            onClick={isSpeaking ? handleStopSpeech : handleSpeakAnnouncement}
            className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-500 dark:border-slate-500 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-700"
          >
            <Volume2
              className="w-4 h-4 text-teal-700 dark:text-teal-400"
              aria-hidden="true"
            />
            <span>{isSpeaking ? 'Stop Speech' : 'Speak Update'}</span>
          </button>

          <button
            type="button"
            onClick={() => setKerbCardOpen(true)}
            className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-500 dark:border-slate-500 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 text-xs font-semibold hover:bg-slate-50"
          >
            <Eye
              className="w-4 h-4 text-teal-700 dark:text-teal-400"
              aria-hidden="true"
            />
            <span>Kerbside Card</span>
          </button>

          {!isCancelled && (
            <button
              type="button"
              onClick={handleOpenShareTrip}
              className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-500 dark:border-slate-500 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 text-xs font-semibold hover:bg-slate-50"
            >
              <Share2
                className="w-4 h-4 text-teal-700 dark:text-teal-400"
                aria-hidden="true"
              />
              <span>Share Trip</span>
            </button>
          )}

          {!isCancelled && effectiveShareToken && onRevokeShareToken && (
            <button
              type="button"
              onClick={handleRevokeShareLink}
              className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-amber-600 dark:border-amber-500 bg-amber-50 dark:bg-amber-950/60 text-amber-950 dark:text-amber-100 text-xs font-semibold hover:bg-amber-100"
            >
              <Ban className="w-4 h-4" aria-hidden="true" />
              <span>Revoke Share Link</span>
            </button>
          )}

          {canCancelRide && (
            <button
              type="button"
              onClick={() => setCancelConfirmOpen(true)}
              className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-red-600 dark:border-red-500 bg-white dark:bg-slate-800 text-red-800 dark:text-red-300 text-xs font-semibold hover:bg-red-50 dark:hover:bg-red-950/50"
            >
              <XCircle className="w-4 h-4" aria-hidden="true" />
              <span>Cancel Ride</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleToggleSos}
            aria-pressed={sosActive}
            className={`min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold transition-colors ${
              sosActive
                ? 'bg-red-800 text-white'
                : 'bg-red-700 text-white hover:bg-red-800'
            }`}
          >
            <ShieldAlert className="w-4 h-4" aria-hidden="true" />
            <span>
              {sosActive ? 'SOS Demo Active' : 'SOS Safety (Demo Only)'}
            </span>
          </button>
        </div>
      </section>

      {/* Written Caption Banner (Always rendered visually for Deaf/HOH; live region handled in App.tsx to avoid NVDA duplicates) */}
      <div
        aria-label="Current written ride status caption"
        className="bg-[#0F2942] text-white rounded-xl p-4 flex flex-wrap items-center justify-between gap-4 text-sm"
      >
        <div className="flex items-start gap-2.5">
          <Bell className="w-4 h-4 text-teal-300 shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <span className="font-semibold text-teal-200">
              {isSpeaking ? 'Live Caption (Speaking): ' : 'Written Status Caption: '}
            </span>
            <span>{spokenMessage ?? buildStatusAnnouncement(activeRide)}</span>
          </div>
        </div>
        {spokenMessage && (
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={handleSpeakAnnouncement}
              className="min-h-[44px] px-2 text-xs text-teal-200 hover:text-white underline font-semibold"
            >
              Repeat
            </button>
            <button
              type="button"
              onClick={() => {
                handleStopSpeech();
                setSpokenMessage(null);
              }}
              className="min-h-[44px] px-2 text-xs text-teal-200 hover:text-white underline font-semibold"
            >
              Clear
            </button>
          </div>
        )}
      </div>

      {sosActive && (
        <div
          role="alert"
          className="bg-red-50 dark:bg-red-950/60 border-2 border-red-600 dark:border-red-500 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle
              className="w-5 h-5 text-red-700 dark:text-red-300 shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <div className="space-y-1.5">
              <h2 className="font-display text-sm font-bold text-red-950 dark:text-red-100">
                Demo Safety Log Only — Does NOT Contact Real 999 / 1199 Dispatch
              </h2>
              <p className="text-xs text-red-900 dark:text-red-200 leading-relaxed">
                This button logs a simulated safety alert for trip{' '}
                <strong>{activeRide.id}</strong> (plate:{' '}
                {activeRide.vehiclePlate || 'Pending assignment'}) inside your
                account history. For real Kenya emergencies, dial 999 or 112 or
                call/text your trusted contacts directly below.
              </p>
              {sosTargets.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-1">
                  {sosTargets.map((tc) => (
                    <a
                      key={tc.id}
                      href={`tel:${tc.phone.replace(/\s+/g, '')}`}
                      className="min-h-[44px] px-3 py-1.5 rounded-lg bg-red-700 text-white text-xs font-bold inline-flex items-center gap-1.5 hover:bg-red-800"
                    >
                      <PhoneCall className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Call {tc.name}</span>
                    </a>
                  ))}
                </div>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSosActive(false)}
            className="min-h-[44px] px-4 py-2 rounded-lg bg-white dark:bg-slate-900 border border-red-600 dark:border-red-500 text-red-900 dark:text-red-200 text-xs font-semibold hover:bg-red-100 shrink-0"
          >
            End SOS Demo
          </button>
        </div>
      )}

      {/* Main 2-column Tracking Canvas + Text Messaging & Caregiver Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 space-y-5">
          {/* Nairobi Corridor SVG Live Map */}
          <section
            aria-labelledby="tracking-live-map-heading"
            className="nia-card rounded-2xl p-6 sm:p-7 nia-surface"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-200 dark:border-slate-800">
              <div>
                <div className="text-xs font-semibold text-teal-800 dark:text-teal-300">
                  Status: {getRideStatusLabel(activeRide.status)}
                </div>
                <h2
                  id="tracking-live-map-heading"
                  className="text-base font-bold text-slate-900 dark:text-white mt-0.5"
                >
                  {activeRide.riderName} · {activeRide.partnerName}
                </h2>
              </div>
              {activeRide.driverName ? (
                <div className="flex items-center gap-2.5">
                  <img
                    src={ASSETS.driverDavid}
                    alt={`Driver ${activeRide.driverName}`}
                    referrerPolicy="no-referrer"
                    className="w-10 h-10 rounded-lg object-cover bg-slate-200"
                  />
                  <div className="text-right">
                    <div className="text-xs font-semibold text-slate-900 dark:text-white">
                      {activeRide.driverName}
                    </div>
                    <div className="text-xs font-mono text-slate-700 dark:text-slate-300 tabular-nums">
                      {activeRide.vehiclePlate} · {activeRide.vehicleModel}
                    </div>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={onOpenDriverDesk}
                  className="min-h-[44px] px-3.5 py-2 rounded-lg bg-amber-50 dark:bg-amber-950/60 border border-amber-300 dark:border-amber-700 text-amber-950 dark:text-amber-100 text-xs font-semibold hover:bg-amber-100 transition-colors"
                >
                  Open Driver View to Accept →
                </button>
              )}
            </div>

            {/* Visual 5-Stage Ride Status Progress Bar */}
            <div className="mt-4 pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3
                    id="ride-progress-heading"
                    className="text-xs font-bold text-slate-900 dark:text-white"
                  >
                    Ride Status Progress ({activeRide.id})
                  </h3>
                  <div className="text-xs text-slate-600 dark:text-slate-300 font-mono tabular-nums mt-0.5">
                    {isCancelled ? (
                      <span className="text-red-700 dark:text-red-300 font-semibold">
                        Ride Cancelled — Preserved in trip history
                      </span>
                    ) : activeStageIdx >= 0 ? (
                      <span>
                        Stage {activeStageIdx + 1} of{' '}
                        {RIDE_PROGRESS_STAGES.length} ·{' '}
                        {RIDE_PROGRESS_STAGES[activeStageIdx].label} ·{' '}
                        {stageProgressPct}%
                      </span>
                    ) : activeRide.status === 'driver_assigned' ? (
                      <span>
                        Driver assigned · Preparing to start En route ·{' '}
                        {stageProgressPct}%
                      </span>
                    ) : (
                      <span>
                        Awaiting verified partner confirmation before En route ·{' '}
                        {stageProgressPct}%
                      </span>
                    )}
                  </div>
                </div>

                {!isCancelled &&
                  activeRide.status !== 'completed' &&
                  activeRide.status !== 'pending_partner' && (
                    <button
                      type="button"
                      onClick={() => {
                        const next =
                          STATUS_SEQUENCE[
                            Math.min(
                              currentIdx + 1,
                              STATUS_SEQUENCE.length - 1
                            )
                          ];
                        onAdvanceRideStatus(activeRide.id, next);
                      }}
                      className="min-h-[44px] px-4 py-2 rounded-lg bg-[#C2410C] text-white text-xs font-semibold hover:bg-[#9A3412] transition-colors whitespace-nowrap shrink-0"
                    >
                      Simulate Next Milestone →
                    </button>
                  )}
              </div>

              <div
                role="progressbar"
                aria-labelledby="ride-progress-heading"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={stageProgressPct}
                aria-valuetext={`${stageProgressPct}% — ${getRideStatusLabel(
                  activeRide.status
                )}`}
                className="nia-progress-track relative h-3 w-full rounded-full bg-slate-200 dark:bg-slate-800 border border-slate-400 dark:border-slate-600 overflow-hidden"
              >
                <div
                  className="nia-progress-fill h-full w-full origin-left bg-teal-700 dark:bg-teal-400 transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)]"
                  style={{ transform: `scaleX(${stageProgressPct / 100})` }}
                />
              </div>

              <ol
                aria-label="Trip status stages"
                className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-2"
              >
                {RIDE_PROGRESS_STAGES.map((stage, idx) => {
                  const isCompleted =
                    activeStageIdx > idx ||
                    (activeRide.status === 'completed' &&
                      idx === activeStageIdx);
                  const isCurrent =
                    activeStageIdx === idx &&
                    activeRide.status !== 'completed';
                  const stateLabel = isCompleted
                    ? 'Done'
                    : isCurrent
                    ? 'Current'
                    : 'Upcoming';

                  return (
                    <li
                      key={stage.status}
                      aria-current={activeStageIdx === idx ? 'step' : undefined}
                      className={`p-2.5 rounded-lg border text-xs transition-colors flex flex-col justify-between gap-1 ${
                        isCurrent
                          ? 'bg-[#0F2942] dark:bg-teal-700 border-[#0F2942] dark:border-teal-400 text-white font-semibold'
                          : isCompleted
                          ? 'bg-teal-50 dark:bg-teal-950/60 border-teal-500 dark:border-teal-600 text-teal-950 dark:text-teal-100 font-semibold'
                          : 'bg-slate-50 dark:bg-slate-800/70 border-slate-400 dark:border-slate-600 text-slate-800 dark:text-slate-200'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 min-w-0">
                        {isCompleted ? (
                          <CheckCircle2
                            className="w-3.5 h-3.5 text-teal-700 dark:text-teal-300 shrink-0"
                            aria-hidden="true"
                          />
                        ) : isCurrent ? (
                          <Navigation
                            className="w-3.5 h-3.5 text-teal-200 shrink-0"
                            aria-hidden="true"
                          />
                        ) : (
                          <span
                            aria-hidden="true"
                            className="font-mono text-xs font-bold tabular-nums opacity-80 shrink-0"
                          >
                            {idx + 1}.
                          </span>
                        )}
                        <span className="break-words">{stage.label}</span>
                      </div>
                      <div
                        className={`font-mono text-xs ${
                          isCurrent
                            ? 'text-teal-200'
                            : isCompleted
                            ? 'text-teal-800 dark:text-teal-300'
                            : 'text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {stateLabel}
                      </div>
                    </li>
                  );
                })}
              </ol>
            </div>

            {/* Clean Stylized Nairobi Corridor Route Map + Full Text Description */}
            <figure className="mt-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-300 dark:border-slate-700 p-4 space-y-2">
              <svg
                viewBox="0 0 640 195"
                className="w-full h-44"
                role="img"
                aria-labelledby="track-map-title"
                aria-describedby="track-map-desc"
              >
                <title id="track-map-title">
                  {`Nairobi corridor map for trip ${activeRide.id}`}
                </title>
                <desc id="track-map-desc">
                  {`Route from ${activeRide.pickup} to ${activeRide.destination}. Current progress: ${stageProgressPct} percent (${getRideStatusLabel(activeRide.status)}).`}
                </desc>

                <line
                  x1="20"
                  y1="50"
                  x2="620"
                  y2="50"
                  stroke="#94a3b8"
                  strokeOpacity="0.35"
                  strokeWidth="1"
                  className="nia-svg-grid-line"
                />
                <line
                  x1="20"
                  y1="140"
                  x2="620"
                  y2="140"
                  stroke="#94a3b8"
                  strokeOpacity="0.35"
                  strokeWidth="1"
                  className="nia-svg-grid-line"
                />
                <line
                  x1="180"
                  y1="15"
                  x2="180"
                  y2="175"
                  stroke="#94a3b8"
                  strokeOpacity="0.35"
                  strokeWidth="1"
                  className="nia-svg-grid-line"
                />
                <line
                  x1="420"
                  y1="15"
                  x2="420"
                  y2="175"
                  stroke="#94a3b8"
                  strokeOpacity="0.35"
                  strokeWidth="1"
                  className="nia-svg-grid-line"
                />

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
                  strokeDashoffset={540 - (540 * progressPct) / 100}
                  className="nia-svg-track-active"
                />

                <circle cx="70" cy="120" r="9" fill="#0F2942" className="nia-svg-marker" />
                <circle cx="70" cy="120" r="4" fill="#ffffff" className="nia-svg-marker-core" />
                <text
                  x="70"
                  y="152"
                  textAnchor="middle"
                  fontSize="12"
                  fontWeight="700"
                  className="fill-slate-900 dark:fill-white"
                >
                  Pickup
                </text>
                <text
                  x="70"
                  y="169"
                  textAnchor="middle"
                  fontSize="12"
                  className="fill-slate-700 dark:fill-slate-200"
                >
                  {activeRide.pickup.split('(')[0].trim()}
                </text>

                {(() => {
                  const t = progressPct / 100;
                  const vx = 70 + (560 - 70) * t;
                  const vy =
                    120 + (75 - 120) * t - Math.sin(t * Math.PI) * 24;
                  return (
                    <g transform={`translate(${vx}, ${vy})`}>
                      <rect
                        x="-14"
                        y="-14"
                        width="28"
                        height="28"
                        rx="7"
                        fill="#C2410C"
                        className="nia-svg-driver-marker"
                      />
                      <circle cx="0" cy="0" r="5" fill="#ffffff" className="nia-svg-marker-core" />
                      <text
                        x="0"
                        y="-20"
                        textAnchor="middle"
                        fontSize="12"
                        fontWeight="700"
                        className="fill-slate-900 dark:fill-white"
                      >
                        {activeRide.driverName ? 'Nia Van' : 'Awaiting'}
                      </text>
                    </g>
                  );
                })()}

                <circle cx="560" cy="75" r="9" fill="#0f766e" className="nia-svg-marker-active" />
                <circle cx="560" cy="75" r="4" fill="#ffffff" className="nia-svg-marker-core" />
                <text
                  x="545"
                  y="108"
                  textAnchor="end"
                  fontSize="12"
                  fontWeight="700"
                  className="fill-slate-900 dark:fill-white"
                >
                  {activeRide.destinationVerificationState === 'confirmed'
                    ? 'Confirmed Drop-Off'
                    : activeRide.destinationVerificationState === 'reported'
                    ? 'Reported Drop-Off'
                    : activeRide.destinationVerificationState === 'not_confirmed'
                    ? 'Unconfirmed Stop'
                    : 'Custom Drop-Off'}
                </text>
                <text
                  x="545"
                  y="125"
                  textAnchor="end"
                  fontSize="12"
                  className="fill-slate-700 dark:fill-slate-200"
                >
                  {activeRide.destination.slice(0, 26)}
                </text>
              </svg>

              <figcaption className="pt-2 border-t border-slate-200 dark:border-slate-700 text-xs text-slate-700 dark:text-slate-200 flex flex-wrap justify-between gap-2">
                <span>
                  <strong>Route Summary (Demo telemetry):</strong>{' '}
                  {activeRide.pickup} → {activeRide.destination}
                </span>
                <span className="font-mono tabular-nums font-semibold">
                  {stageProgressPct}% complete
                </span>
              </figcaption>
            </figure>
          </section>

          {/* Needs-Based Post-Ride Rating */}
          <section
            aria-labelledby="needs-rating-heading"
            className="nia-card rounded-2xl p-6 sm:p-7 nia-surface"
          >
            <h2
              id="needs-rating-heading"
              className="font-display text-base font-bold text-slate-900 dark:text-white"
            >
              Needs-Based Ride Rating
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-300 nia-muted mt-0.5">
              Evaluate ramp readiness, boarding pace, and respectful support.
            </p>

            {activeRide.needsRating ? (
              <div className="mt-4 p-4 rounded-lg bg-teal-50 dark:bg-teal-950/60 border border-teal-400 dark:border-teal-700 space-y-2 text-sm">
                <div
                  role="status"
                  aria-live="polite"
                  className="flex items-center gap-2 font-semibold text-teal-950 dark:text-teal-100"
                >
                  <CheckCircle2
                    className="w-4 h-4 text-teal-700 dark:text-teal-400"
                    aria-hidden="true"
                  />
                  <span>
                    {needsRatingConfirmation ?? 'Accessibility Rating Submitted'}
                  </span>
                </div>
                <div className="text-xs text-teal-900 dark:text-teal-200 grid grid-cols-1 sm:grid-cols-3 gap-2 font-mono tabular-nums">
                  <div>
                    Boarding handled well:{' '}
                    {activeRide.needsRating.boardingHandledWell}/5
                  </div>
                  <div>
                    Driver patience: {activeRide.needsRating.driverPatient}/5
                  </div>
                  <div>
                    Ramp & straps ready:{' '}
                    {activeRide.needsRating.equipmentReady ? 'Yes' : 'No'}
                  </div>
                </div>
                <div className="text-xs text-slate-700 dark:text-slate-300 pt-1">
                  “{activeRide.needsRating.comment}”
                </div>
              </div>
            ) : (
              <form onSubmit={handleRatingSubmit} className="mt-4 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <fieldset>
                    <legend
                      id="needs-boarding-legend"
                      className="text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1.5"
                    >
                      Was boarding & transfer handled well? ({boardingScore}/5)
                    </legend>
                    <div
                      role="radiogroup"
                      aria-labelledby="needs-boarding-legend"
                      className="flex flex-wrap items-center gap-1.5"
                    >
                      {[1, 2, 3, 4, 5].map((n) => {
                        const checked = n === boardingScore;
                        return (
                          <button
                            key={n}
                            ref={(el) => {
                              boardingStarRefs.current[n - 1] = el;
                            }}
                            type="button"
                            role="radio"
                            aria-checked={checked}
                            tabIndex={checked ? 0 : -1}
                            onClick={() => setBoardingScore(n)}
                            onKeyDown={(e) =>
                              handleStarRadioKeyDown(
                                e,
                                boardingScore,
                                setBoardingScore,
                                boardingStarRefs.current
                              )
                            }
                            className={`min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-lg border ${
                              n <= boardingScore
                                ? 'border-amber-600 bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300'
                                : 'border-slate-500 dark:border-slate-500 text-slate-600 dark:text-slate-300'
                            }`}
                            aria-label={`${n} of 5 stars`}
                          >
                            <Star
                              className={`w-4 h-4 ${
                                n <= boardingScore ? 'fill-current' : ''
                              }`}
                              aria-hidden="true"
                            />
                          </button>
                        );
                      })}
                    </div>
                  </fieldset>

                  <fieldset>
                    <legend
                      id="needs-patience-legend"
                      className="text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1.5"
                    >
                      Was the driver patient & respectful? ({patientScore}/5)
                    </legend>
                    <div
                      role="radiogroup"
                      aria-labelledby="needs-patience-legend"
                      className="flex flex-wrap items-center gap-1.5"
                    >
                      {[1, 2, 3, 4, 5].map((n) => {
                        const checked = n === patientScore;
                        return (
                          <button
                            key={n}
                            ref={(el) => {
                              patientStarRefs.current[n - 1] = el;
                            }}
                            type="button"
                            role="radio"
                            aria-checked={checked}
                            tabIndex={checked ? 0 : -1}
                            onClick={() => setPatientScore(n)}
                            onKeyDown={(e) =>
                              handleStarRadioKeyDown(
                                e,
                                patientScore,
                                setPatientScore,
                                patientStarRefs.current
                              )
                            }
                            className={`min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-lg border ${
                              n <= patientScore
                                ? 'border-amber-600 bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300'
                                : 'border-slate-500 dark:border-slate-500 text-slate-600 dark:text-slate-300'
                            }`}
                            aria-label={`${n} of 5 stars`}
                          >
                            <Star
                              className={`w-4 h-4 ${
                                n <= patientScore ? 'fill-current' : ''
                              }`}
                              aria-hidden="true"
                            />
                          </button>
                        );
                      })}
                    </div>
                  </fieldset>
                </div>

                <label
                  htmlFor="needs-equipment-ready"
                  className="inline-flex items-center gap-2 text-xs font-medium text-slate-800 dark:text-slate-200 cursor-pointer min-h-[44px]"
                >
                  <input
                    id="needs-equipment-ready"
                    type="checkbox"
                    checked={equipmentReady}
                    onChange={(e) => setEquipmentReady(e.target.checked)}
                    className="w-4 h-4 rounded border-slate-500 text-teal-700"
                  />
                  <span>
                    Ramp / hydraulic lift & 4-point straps were ready on arrival
                  </span>
                </label>

                <div className="flex flex-col sm:flex-row gap-2">
                  <label htmlFor="needs-rating-comment" className="sr-only">
                    Optional note on kerb drop-off or boarding care
                  </label>
                  <input
                    id="needs-rating-comment"
                    type="text"
                    value={ratingComment}
                    onChange={(e) => setRatingComment(e.target.value)}
                    placeholder="Optional note on kerb drop-off or boarding care..."
                    className="flex-1 min-h-[44px] rounded-lg border border-slate-500 dark:border-slate-500 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
                  />
                  <button
                    type="submit"
                    className="min-h-[44px] px-4 py-2 rounded-lg bg-[#0F2942] dark:bg-teal-700 text-white text-xs font-semibold hover:bg-slate-800 dark:hover:bg-teal-600 shrink-0"
                  >
                    Submit Needs Rating
                  </button>
                </div>
              </form>
            )}
          </section>
        </div>

        {/* Right Column: In-App Text Messaging + Caregiver Alerts + Needs Snapshot */}
        <div className="lg:col-span-5 space-y-5">
          {/* Text-First Driver Communication (Deaf & Hard-of-Hearing Safe) */}
          <section
            aria-labelledby="ride-messages-heading"
            className="nia-card rounded-2xl p-6 nia-surface space-y-4"
          >
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <MessageSquare
                  className="w-4 h-4 text-teal-700 dark:text-teal-400"
                  aria-hidden="true"
                />
                <h2
                  id="ride-messages-heading"
                  className="font-display text-base font-bold text-slate-900 dark:text-white"
                >
                  Written Text Messages (No Phone Calls Needed)
                </h2>
              </div>
              <span className="font-mono text-xs text-slate-600 dark:text-slate-300 tabular-nums">
                {rideMessages.length} msgs
              </span>
            </div>

            {activeRide.needsSnapshot.communicationMode ===
              'text_only_no_calls' && (
              <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-950/60 border border-amber-300 dark:border-amber-700 text-xs font-semibold text-amber-950 dark:text-amber-100">
                No-Phone-Calls Preference Active — Driver reads and replies in
                written text below.
              </div>
            )}

            <div
              role="log"
              aria-label="Written messages between rider, caregiver, and driver"
              className="space-y-2.5 max-h-56 overflow-y-auto pr-1"
            >
              {rideMessages.length === 0 ? (
                <p className="text-xs text-slate-600 dark:text-slate-300 py-2">
                  No written messages yet. Send gate instructions or boarding
                  notes to your driver here without calling.
                </p>
              ) : (
                rideMessages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`p-3 rounded-lg border text-xs space-y-1 ${
                      msg.senderRole === 'Driver'
                        ? 'bg-teal-50/70 dark:bg-teal-950/50 border-teal-200 dark:border-teal-700'
                        : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 font-semibold text-slate-900 dark:text-white">
                      <span>
                        {msg.senderName} ({msg.senderRole})
                      </span>
                      <span className="font-mono text-xs text-slate-600 dark:text-slate-300">
                        {msg.timestamp}
                      </span>
                    </div>
                    <p className="text-slate-700 dark:text-slate-200 leading-relaxed">
                      {msg.text}
                    </p>
                  </div>
                ))
              )}
            </div>

            <div className="flex flex-wrap gap-1.5">
              {QUICK_TEXT_MESSAGES.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => {
                    const senderName =
                      chatSenderRole === 'Caregiver'
                        ? activeRide.bookedByName || 'Grace Wanjiku'
                        : activeRide.riderName;
                    onSendRideMessage(
                      activeRide.id,
                      senderName,
                      chatSenderRole,
                      preset
                    );
                  }}
                  className="min-h-[44px] px-3 py-1.5 rounded-md border border-slate-500 dark:border-slate-500 bg-white dark:bg-slate-800 text-xs font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 text-left"
                >
                  + “{preset}”
                </button>
              ))}
            </div>

            <form onSubmit={handleSendMessage} noValidate className="space-y-2 pt-1">
              <div className="flex items-center gap-2 text-xs">
                <label
                  htmlFor="chat-sender-role"
                  className="font-semibold text-slate-700 dark:text-slate-300"
                >
                  Send as:
                </label>
                <select
                  id="chat-sender-role"
                  value={chatSenderRole}
                  onChange={(e) =>
                    setChatSenderRole(e.target.value as 'Rider' | 'Caregiver')
                  }
                  className="min-h-[44px] rounded-md border border-slate-500 dark:border-slate-500 bg-white dark:bg-slate-800 px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100"
                >
                  <option value="Caregiver">Caregiver</option>
                  <option value="Rider">Rider</option>
                </select>
              </div>
              <div className="flex flex-col sm:flex-row gap-2">
                <label htmlFor="ride-chat-input" className="sr-only">
                  Write a text message to your driver
                </label>
                <input
                  id="ride-chat-input"
                  type="text"
                  value={chatText}
                  aria-invalid={Boolean(chatError)}
                  aria-describedby={chatError ? 'ride-chat-error' : undefined}
                  onChange={(e) => {
                    setChatText(e.target.value);
                    if (chatError) setChatError(null);
                  }}
                  placeholder="Write gate or pickup note to driver..."
                  className="flex-1 min-h-[44px] rounded-lg border border-slate-500 dark:border-slate-500 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
                />
                <button
                  type="submit"
                  className="min-h-[44px] px-4 py-2 rounded-lg bg-[#0F2942] dark:bg-teal-700 text-white text-xs font-semibold hover:bg-slate-800 dark:hover:bg-teal-600 inline-flex items-center justify-center gap-1.5 shrink-0"
                >
                  <Send className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Send</span>
                </button>
              </div>
              {chatError && (
                <p
                  id="ride-chat-error"
                  role="alert"
                  className="text-xs font-semibold text-red-700 dark:text-red-300"
                >
                  {chatError}
                </p>
              )}
            </form>
          </section>

          <section
            aria-labelledby="caregiver-alerts-heading"
            className="nia-card rounded-2xl p-6 nia-surface"
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <Bell
                  className="w-4 h-4 text-teal-700 dark:text-teal-400"
                  aria-hidden="true"
                />
                <h2
                  id="caregiver-alerts-heading"
                  className="font-display text-base font-bold text-slate-900 dark:text-white"
                >
                  Caregiver Arrival & Drop-Off Alerts
                </h2>
              </div>
              <span className="font-mono text-xs text-slate-600 dark:text-slate-300 tabular-nums">
                {activeRide.caregiverAlerts.length} alerts
              </span>
            </div>

            {activeRide.caregiverAlerts.length === 0 ? (
              <div className="py-5 text-xs text-slate-600 dark:text-slate-300 nia-muted">
                Visual alerts appear here automatically as soon as the driver
                confirms the trip, arrives at the kerb with the ramp ready, and
                completes drop-off.
              </div>
            ) : (
              <div className="mt-4 space-y-3">
                {activeRide.caregiverAlerts.map((alert) => (
                  <div
                    key={alert.id}
                    className="p-3.5 rounded-lg bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-teal-800 dark:text-teal-300">
                        {alert.title}
                      </span>
                      <span className="font-mono text-slate-600 dark:text-slate-400 tabular-nums">
                        {alert.timestamp} · {alert.channel}
                      </span>
                    </div>
                    <p className="text-xs text-slate-700 dark:text-slate-300 nia-muted">
                      {alert.detail}
                    </p>
                  </div>
                ))}
              </div>
            )}

            <div className="mt-5 pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                  Saved Trusted Contacts ({trustedContacts.length}) · Call or{' '}
                  <abbr title="Short Message Service">SMS</abbr>
                </div>
                {onAddTrustedContact && (
                  <button
                    type="button"
                    onClick={() => {
                      setAddingContact((v) => !v);
                      setContactError(null);
                    }}
                    aria-expanded={addingContact}
                    className="min-h-[44px] inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-500 dark:border-slate-500 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-50"
                  >
                    <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{addingContact ? 'Cancel' : 'Add Contact'}</span>
                  </button>
                )}
              </div>

              {addingContact && onAddTrustedContact && (
                <form
                  onSubmit={handleSaveNewContact}
                  noValidate
                  className="p-3.5 rounded-lg bg-slate-50 dark:bg-slate-800/70 border border-slate-300 dark:border-slate-600 space-y-2.5"
                >
                  {contactError && (
                    <div
                      role="alert"
                      className="text-xs font-semibold text-red-700 dark:text-red-300"
                    >
                      {contactError}
                    </div>
                  )}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <div>
                      <label
                        htmlFor="tc-name-input"
                        className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1"
                      >
                        Contact Name
                      </label>
                      <input
                        id="tc-name-input"
                        type="text"
                        value={contactNameInput}
                        onChange={(e) => setContactNameInput(e.target.value)}
                        placeholder="e.g., Grace Wanjiku"
                        className="w-full min-h-[44px] rounded-md border border-slate-500 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="tc-phone-input"
                        className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1"
                      >
                        Phone Number
                      </label>
                      <input
                        id="tc-phone-input"
                        type="tel"
                        value={contactPhoneInput}
                        onChange={(e) => setContactPhoneInput(e.target.value)}
                        placeholder="+254 722 391 045"
                        className="w-full min-h-[44px] rounded-md border border-slate-500 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs font-mono text-slate-900 dark:text-slate-100"
                      />
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <label
                        htmlFor="tc-rel-input"
                        className="text-xs font-semibold text-slate-800 dark:text-slate-200"
                      >
                        Role:
                      </label>
                      <input
                        id="tc-rel-input"
                        type="text"
                        value={contactRelInput}
                        onChange={(e) => setContactRelInput(e.target.value)}
                        className="min-h-[44px] rounded-md border border-slate-500 bg-white dark:bg-slate-900 px-2.5 py-1 text-xs text-slate-900 dark:text-slate-100"
                      />
                    </div>
                    <label
                      htmlFor="tc-sos-check"
                      className="inline-flex items-center gap-2 text-xs font-medium text-slate-800 dark:text-slate-200 min-h-[44px]"
                    >
                      <input
                        id="tc-sos-check"
                        type="checkbox"
                        checked={contactNotifySos}
                        onChange={(e) => setContactNotifySos(e.target.checked)}
                        className="w-4 h-4 rounded border-slate-500 text-teal-700"
                      />
                      <span>Include in SOS demo alerts</span>
                    </label>
                  </div>
                  <button
                    type="submit"
                    className="min-h-[44px] w-full rounded-lg bg-[#0F2942] dark:bg-teal-700 text-white text-xs font-semibold hover:bg-slate-800"
                  >
                    Save Trusted Contact
                  </button>
                </form>
              )}

              {trustedContacts.length === 0 ? (
                <p className="text-xs text-slate-600 dark:text-slate-300 py-1">
                  No trusted contacts added to your private safety list yet.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {trustedContacts.map((c) => {
                    const rawPhone = c.phone.replace(/\s+/g, '');
                    return (
                      <div
                        key={c.id}
                        className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2 text-xs text-slate-700 dark:text-slate-300"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <div className="font-semibold text-slate-900 dark:text-white">
                              {c.name}
                            </div>
                            <div className="text-slate-600 dark:text-slate-300">
                              {c.relationship} ·{' '}
                              {c.notifyOnSos
                                ? 'Included in SOS alerts'
                                : 'SOS notifications off'}
                            </div>
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            {onToggleTrustedContactSos && (
                              <button
                                type="button"
                                onClick={() => onToggleTrustedContactSos(c.id)}
                                aria-pressed={c.notifyOnSos}
                                className="min-h-[44px] px-2.5 py-1 rounded-md border border-slate-500 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-800 dark:text-slate-100"
                              >
                                {c.notifyOnSos ? 'SOS On' : 'SOS Off'}
                              </button>
                            )}
                            {onDeleteTrustedContact && (
                              <button
                                type="button"
                                onClick={() => onDeleteTrustedContact(c.id)}
                                aria-label={`Remove ${c.name} from trusted contacts`}
                                className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-md border border-red-400 text-red-700 dark:text-red-300 hover:bg-red-50 dark:hover:bg-red-950/40"
                              >
                                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                              </button>
                            )}
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <a
                            href={`tel:${rawPhone}`}
                            className="min-h-[44px] px-2.5 py-1.5 rounded-md border border-slate-500 dark:border-slate-500 font-mono tabular-nums inline-flex items-center gap-1 text-slate-900 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800"
                          >
                            <PhoneCall
                              className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400"
                              aria-hidden="true"
                            />
                            <span>{c.phone}</span>
                          </a>
                          <a
                            href={`sms:${rawPhone}`}
                            aria-label={`Text SMS to ${c.name}`}
                            className="min-h-[44px] px-2.5 py-1.5 rounded-md border border-slate-500 dark:border-slate-500 bg-teal-50 dark:bg-teal-950/60 font-semibold inline-flex items-center gap-1 text-teal-900 dark:text-teal-200 hover:bg-teal-100 dark:hover:bg-teal-900/60"
                          >
                            <MessageSquare
                              className="w-3.5 h-3.5"
                              aria-hidden="true"
                            />
                            <span>Text SMS</span>
                          </a>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </section>

          {/* Drop-Off & Attached Needs Summary */}
          <section
            aria-labelledby="dropoff-needs-heading"
            className="nia-card rounded-2xl p-6 nia-surface space-y-3"
          >
            <h2
              id="dropoff-needs-heading"
              className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white"
            >
              <Navigation
                className="w-4 h-4 text-teal-700 dark:text-teal-400"
                aria-hidden="true"
              />
              <span>Attached Drop-Off & Mobility Needs</span>
            </h2>
            <div className="text-xs text-slate-700 dark:text-slate-300 nia-muted">
              <strong className="text-slate-900 dark:text-white">
                {activeRide.destinationVerificationState === 'confirmed'
                  ? 'Confirmed drop-off bay:'
                  : activeRide.destinationVerificationState === 'reported'
                  ? 'Reported drop-off point:'
                  : 'Unconfirmed / custom drop-off instructions:'}
              </strong>{' '}
              {activeRide.dropOffNote}
            </div>
            <div className="text-xs text-slate-700 dark:text-slate-300 nia-muted">
              <strong className="text-slate-900 dark:text-white">
                Equipment:
              </strong>{' '}
              {getRampLabel(activeRide.needsSnapshot.rampOrLift)} ·{' '}
              {activeRide.needsSnapshot.securingStraps
                ? '4-point straps'
                : 'Standard belt'}
            </div>
            <div className="text-xs text-slate-700 dark:text-slate-300 nia-muted">
              <strong className="text-slate-900 dark:text-white">
                Communication:
              </strong>{' '}
              {getCommunicationLabel(activeRide.needsSnapshot.communicationMode)}
            </div>
          </section>
        </div>
      </div>

      {/* My Rides Ledger + Completed Trip Star Rating System */}
      <section
        aria-labelledby="my-rides-heading"
        className="nia-card rounded-2xl p-6 sm:p-7 nia-surface space-y-5"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h2
              id="my-rides-heading"
              className="font-display text-lg font-bold text-slate-900 dark:text-white"
            >
              My Rides
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-300 nia-muted">
              Select any trip ID to inspect live tracking, messages, or submit
              5-star trip ratings.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-xs text-slate-700 dark:text-slate-300 font-mono tabular-nums shrink-0">
            <span>
              Completed:{' '}
              <strong className="text-slate-900 dark:text-white">
                {completedRides.length}
              </strong>
            </span>
            <span>
              Rated:{' '}
              <strong className="text-slate-900 dark:text-white">
                {ratedCompletedRides.length}
              </strong>
            </span>
            {portfolioAvgRating && (
              <span className="inline-flex items-center gap-1 text-amber-800 dark:text-amber-300 font-semibold">
                <Star
                  className="w-3.5 h-3.5 fill-amber-500 text-amber-500"
                  aria-hidden="true"
                />
                <span>{portfolioAvgRating} / 5.0 avg</span>
              </span>
            )}
          </div>
        </div>

        <div
          tabIndex={0}
          role="region"
          aria-label="My rides ledger table"
          className="overflow-x-auto rounded-lg focus:outline-3 focus:outline-[#c2410c] focus:outline-offset-2 dark:focus:outline-[#fb923c]"
        >
          <table className="w-full text-left border-collapse text-sm">
            <caption className="sr-only">
              List of upcoming and completed accessible trips with fare and
              rating controls
            </caption>
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-700 text-xs uppercase tracking-wider text-slate-600 dark:text-slate-300">
                <th scope="col" className="py-3 pr-4 font-semibold">
                  Trip
                </th>
                <th scope="col" className="py-3 px-4 font-semibold">
                  Rider
                </th>
                <th scope="col" className="py-3 px-4 font-semibold">
                  Route & Schedule
                </th>
                <th scope="col" className="py-3 px-4 font-semibold">
                  Partner / Driver
                </th>
                <th scope="col" className="py-3 px-4 font-semibold">
                  Status
                </th>
                <th scope="col" className="py-3 px-4 font-semibold">
                  Trip Rating
                </th>
                <th scope="col" className="py-3 pl-4 font-semibold text-right">
                  Fare
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {rides.map((ride) => {
                const isSelected = ride.id === activeRide.id;
                const isRatingTarget = resolvedRatingRide?.id === ride.id;
                return (
                  <tr
                    key={ride.id}
                    className={`transition-colors ${
                      isSelected
                        ? 'bg-teal-50/80 dark:bg-teal-950/40'
                        : 'hover:bg-slate-50/70 dark:hover:bg-slate-800/40'
                    }`}
                  >
                    <th
                      scope="row"
                      className="py-3 pr-4 font-mono text-xs font-semibold tabular-nums whitespace-nowrap text-left"
                    >
                      <button
                        type="button"
                        onClick={() => onSelectRide(ride.id)}
                        aria-pressed={isSelected}
                        aria-label={`Inspect trip ${ride.id} for ${ride.riderName}`}
                        className={`min-h-[44px] px-2.5 py-1.5 rounded-lg border text-left transition-colors ${
                          isSelected
                            ? 'bg-[#0F2942] dark:bg-teal-700 text-white border-[#0F2942]'
                            : 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white border-slate-300 dark:border-slate-600 hover:bg-slate-100'
                        }`}
                      >
                        {ride.id}
                      </button>
                    </th>
                    <td className="py-3 px-4 font-medium text-slate-900 dark:text-white whitespace-nowrap">
                      {ride.riderName}
                    </td>
                    <td className="py-3 px-4 text-slate-700 dark:text-slate-300 nia-muted">
                      <div className="font-medium text-slate-900 dark:text-white">
                        {ride.destination}
                      </div>
                      <div className="text-xs">{ride.scheduledDateLabel}</div>
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-700 dark:text-slate-300">
                      <div>{ride.partnerName}</div>
                      <div>
                        {ride.driverName
                          ? `${ride.driverName} (${ride.vehiclePlate})`
                          : 'Unassigned'}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-xs font-semibold whitespace-nowrap">
                      <span
                        className={
                          ride.status === 'completed'
                            ? 'text-teal-800 dark:text-teal-300'
                            : ride.status === 'cancelled'
                            ? 'text-red-700 dark:text-red-300'
                            : ride.status === 'pending_partner'
                            ? 'text-amber-800 dark:text-amber-300'
                            : 'text-slate-900 dark:text-white'
                        }
                      >
                        {getRideStatusLabel(ride.status)}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-xs whitespace-nowrap">
                      {ride.status !== 'completed' ? (
                        <span className="text-slate-600 dark:text-slate-300">
                          Available after drop-off
                        </span>
                      ) : ride.tripRating ? (
                        <div className="space-y-1">
                          <div className="flex items-center gap-1.5 font-mono font-semibold text-slate-900 dark:text-white tabular-nums">
                            <Star
                              className="w-3.5 h-3.5 fill-amber-500 text-amber-500 shrink-0"
                              aria-hidden="true"
                            />
                            <span>
                              {ride.tripRating.averageRating.toFixed(1)} / 5
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                onSelectRide(ride.id);
                                openTripRatingEditor(ride);
                              }}
                              className="ml-1 min-h-[44px] px-2.5 font-sans text-xs font-semibold text-teal-800 dark:text-teal-300 hover:underline"
                            >
                              {isRatingTarget ? 'Editing' : 'Edit'}
                            </button>
                          </div>
                          <div className="text-xs text-slate-700 dark:text-slate-300 font-mono tabular-nums">
                            <span className="sr-only">Punctuality </span>P:
                            {ride.tripRating.driverPunctuality} ·{' '}
                            <span className="sr-only">Cleanliness </span>C:
                            {ride.tripRating.vehicleCleanliness} ·{' '}
                            <span className="sr-only">Assistance </span>A:
                            {ride.tripRating.qualityOfAssistance}
                          </div>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            onSelectRide(ride.id);
                            openTripRatingEditor(ride);
                          }}
                          className={`min-h-[44px] inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-semibold transition-colors ${
                            isRatingTarget
                              ? 'bg-amber-50 dark:bg-amber-950/60 border-amber-600 text-amber-950 dark:text-amber-100'
                              : 'bg-white dark:bg-slate-800 border-slate-500 dark:border-slate-500 text-slate-800 dark:text-slate-100 hover:bg-slate-50'
                          }`}
                        >
                          <Star
                            className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400"
                            aria-hidden="true"
                          />
                          <span>Rate Completed Trip</span>
                        </button>
                      )}
                    </td>
                    <td className="py-3 pl-4 font-mono text-xs font-semibold tabular-nums text-right text-slate-900 dark:text-white whitespace-nowrap">
                      <div>{formatKes(ride.fareBreakdown.totalKes)}</div>
                      {ride.paymentInfo?.transactionRef && (
                        <div className="text-xs font-normal text-teal-800 dark:text-teal-300">
                          M-Pesa {ride.paymentInfo.transactionRef}
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Completed Trip Star Rating Panel */}
        {resolvedRatingRide ? (
          <form
            onSubmit={handleSaveTripRating}
            className="p-5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-4"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-200 dark:border-slate-700">
              <div>
                <div className="text-xs font-semibold text-teal-800 dark:text-teal-300">
                  {resolvedRatingRide.tripRating
                    ? `Stored Star Rating · ${resolvedRatingRide.id}`
                    : `Rate Completed Trip · ${resolvedRatingRide.id}`}
                </div>
                <h3 className="font-display text-base font-bold text-slate-900 dark:text-white mt-0.5">
                  {resolvedRatingRide.riderName} →{' '}
                  {resolvedRatingRide.destination}
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-300 nia-muted">
                  Driver:{' '}
                  {resolvedRatingRide.driverName ?? 'Assigned Partner Driver'} ·{' '}
                  {resolvedRatingRide.vehicleModel ??
                    resolvedRatingRide.partnerName}
                </p>
              </div>
              <div className="text-left sm:text-right font-mono tabular-nums shrink-0">
                <div className="text-xs text-slate-600 dark:text-slate-400">
                  Overall Score
                </div>
                <div className="text-lg font-bold text-slate-900 dark:text-white inline-flex items-center gap-1.5">
                  <Star
                    className="w-4 h-4 fill-amber-500 text-amber-500"
                    aria-hidden="true"
                  />
                  <span>
                    {(
                      (punctualityStars + cleanlinessStars + assistanceStars) /
                      3
                    ).toFixed(1)}{' '}
                    / 5.0
                  </span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {[
                {
                  id: 'punctuality',
                  label: 'Driver Punctuality',
                  helper: 'Arrived on time for pickup window',
                  value: punctualityStars,
                  onChange: setPunctualityStars,
                },
                {
                  id: 'cleanliness',
                  label: 'Vehicle Cleanliness',
                  helper: 'Cabin, seating & tie-down area',
                  value: cleanlinessStars,
                  onChange: setCleanlinessStars,
                },
                {
                  id: 'assistance',
                  label: 'Quality of Assistance',
                  helper: 'Boarding, ramp care & communication',
                  value: assistanceStars,
                  onChange: setAssistanceStars,
                },
              ].map((criterion) => (
                <fieldset
                  key={criterion.id}
                  className="p-3.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 space-y-2"
                >
                  <legend id={`trip-criterion-${criterion.id}`} className="sr-only">
                    {criterion.label}
                  </legend>
                  <div>
                    <div className="text-xs font-bold text-slate-900 dark:text-white">
                      {criterion.label}
                    </div>
                    <div className="text-xs text-slate-600 dark:text-slate-300 nia-muted">
                      {criterion.helper}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div
                      role="radiogroup"
                      aria-labelledby={`trip-criterion-${criterion.id}`}
                      className="flex flex-wrap items-center gap-1"
                    >
                      {[1, 2, 3, 4, 5].map((star) => {
                        const checked = star === criterion.value;
                        const criterionRefs =
                          tripStarRefs.current[criterion.id] ?? [];
                        return (
                          <button
                            key={star}
                            ref={(el) => {
                              if (!tripStarRefs.current[criterion.id]) {
                                tripStarRefs.current[criterion.id] = [];
                              }
                              tripStarRefs.current[criterion.id][star - 1] = el;
                            }}
                            type="button"
                            role="radio"
                            aria-checked={checked}
                            tabIndex={checked ? 0 : -1}
                            onClick={() => {
                              criterion.onChange(star);
                              setSavedRatingConfirmation(null);
                            }}
                            onKeyDown={(e) =>
                              handleStarRadioKeyDown(
                                e,
                                criterion.value,
                                (val) => {
                                  criterion.onChange(val);
                                  setSavedRatingConfirmation(null);
                                },
                                criterionRefs
                              )
                            }
                            aria-label={`${star} of 5 stars`}
                            className={`min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-md border transition-colors ${
                              star <= criterion.value
                                ? 'border-amber-600 bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300'
                                : 'border-slate-500 dark:border-slate-500 text-slate-600 dark:text-slate-300 hover:text-slate-800'
                            }`}
                          >
                            <Star
                              className={`w-4 h-4 ${
                                star <= criterion.value ? 'fill-amber-500' : ''
                              }`}
                              aria-hidden="true"
                            />
                          </button>
                        );
                      })}
                    </div>
                    <span className="font-mono text-xs font-semibold text-slate-800 dark:text-slate-200 tabular-nums">
                      {criterion.value}/5
                    </span>
                  </div>
                </fieldset>
              ))}
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center">
              <label htmlFor="completed-trip-feedback-input" className="sr-only">
                Completed trip rating feedback
              </label>
              <input
                id="completed-trip-feedback-input"
                type="text"
                value={tripRatingComment}
                onChange={(e) => setTripRatingComment(e.target.value)}
                placeholder="Add trip feedback on punctuality, cleanliness, or assistance..."
                className="flex-1 min-h-[44px] rounded-lg border border-slate-500 dark:border-slate-500 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
              />
              <button
                type="submit"
                className="min-h-[44px] px-4 py-2.5 rounded-lg bg-[#C2410C] text-white text-xs font-semibold hover:bg-[#9A3412] transition-colors shrink-0"
              >
                {resolvedRatingRide.tripRating
                  ? 'Update Trip Rating'
                  : 'Save Trip Rating'}
              </button>
            </div>

            {savedRatingConfirmation && (
              <div
                role="status"
                aria-live="polite"
                className="flex items-center gap-2 text-xs font-semibold text-teal-900 dark:text-teal-100 bg-teal-50 dark:bg-teal-950/60 border border-teal-300 dark:border-teal-700 rounded-lg px-3.5 py-2.5"
              >
                <CheckCircle2
                  className="w-4 h-4 text-teal-700 dark:text-teal-400 shrink-0"
                  aria-hidden="true"
                />
                <span>{savedRatingConfirmation}</span>
              </div>
            )}
          </form>
        ) : (
          <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300">
            Completed trips will appear here with a 5-star rating form for
            driver punctuality, vehicle cleanliness, and quality of assistance.
          </div>
        )}
      </section>

      {/* Accessible Share Trip Modal */}
      <AccessibleModal
        isOpen={shareModalOpen && Boolean(effectiveShareToken)}
        onClose={() => setShareModalOpen(false)}
        labelledBy="share-trip-title"
        describedBy="share-trip-desc"
      >
        <div className="p-6 sm:p-7 space-y-4">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="text-xs font-semibold text-teal-800 dark:text-teal-300">
                Privacy-Minimized Expiring Tracking Link (24 Hours)
              </div>
              <h2
                id="share-trip-title"
                className="font-display text-lg font-bold text-slate-900 dark:text-white mt-0.5"
              >
                Share Trip {activeRide.id} ({activeRide.riderName})
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setShareModalOpen(false)}
              className="p-2 min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-lg text-slate-600 dark:text-slate-300 hover:text-slate-950 hover:bg-slate-100 dark:hover:bg-slate-800"
              aria-label="Close Share Trip modal"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <p
            id="share-trip-desc"
            className="text-xs text-slate-700 dark:text-slate-300 nia-muted leading-relaxed"
          >
            This read-only link expires after 24 hours and reveals only first name,
            corridor area, driver first name, plate, and trip status. Gate notes,
            phone numbers, medical details, and written messages are never exposed.
          </p>

          <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex flex-col sm:flex-row sm:items-center gap-2">
            <label htmlFor="share-trip-url-input" className="sr-only">
              Public shared trip URL
            </label>
            <textarea
              id="share-trip-url-input"
              readOnly
              rows={2}
              value={publicShareUrl}
              className="flex-1 min-h-[44px] bg-transparent text-xs font-mono text-slate-900 dark:text-slate-100 break-all resize-none"
            />
            <button
              type="button"
              onClick={handleCopyShareLink}
              className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-md bg-[#0F2942] dark:bg-teal-700 text-white text-xs font-semibold hover:bg-slate-800 shrink-0"
            >
              <Copy className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{copiedLink ? 'Copied' : 'Copy Link'}</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => {
                setShareModalOpen(false);
                onPreviewSharedTrip(effectiveShareToken);
              }}
              className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#C2410C] text-white text-xs font-semibold hover:bg-[#9A3412]"
            >
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Open Public Tracking Page</span>
            </button>

            <a
              href={`https://wa.me/?text=${encodeURIComponent(
                `Follow ${activeRide.riderName.split(' ')[0]}'s accessible Nia ride status: ${publicShareUrl}`
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg bg-teal-700 text-white text-xs font-semibold hover:bg-teal-800"
            >
              <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
              <span>
                Send on WhatsApp
                <span className="sr-only"> (opens in new tab)</span>
              </span>
            </a>

            {onRevokeShareToken && (
              <button
                type="button"
                onClick={handleRevokeShareLink}
                className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-lg border border-red-600 text-red-800 dark:text-red-300 text-xs font-semibold hover:bg-red-50 dark:hover:bg-red-950/40"
              >
                <Ban className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Revoke Link</span>
              </button>
            )}
          </div>
        </div>
      </AccessibleModal>

      {/* High-Contrast Large-Print Kerbside Card (Deaf/HOH & Microsoft Seeing AI friendly) */}
      <AccessibleModal
        isOpen={kerbCardOpen}
        onClose={() => setKerbCardOpen(false)}
        labelledBy="kerb-card-title"
        describedBy="kerb-card-desc"
      >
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
                  High-Contrast Kerbside Identification Card
                </div>
                <h2
                  id="kerb-card-title"
                  className="font-display text-2xl font-bold text-[#15213B] dark:text-white mt-1"
                >
                  {activeRide.riderName} · Trip {activeRide.id}
                </h2>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setKerbCardOpen(false)}
              aria-label="Close kerbside identification card"
              className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>

          <p
            id="kerb-card-desc"
            className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed"
          >
            Show this high-contrast card to your driver at the kerbside, or scan
            with Microsoft Seeing AI or screen magnification tools.
          </p>

          <dl className="space-y-3 text-base">
            <div className="p-4 rounded-xl bg-[#15213B] text-white">
              <dt className="text-xs font-semibold text-teal-200 uppercase tracking-wider">
                Expected Vehicle & Plate
              </dt>
              <dd className="font-mono text-2xl font-bold mt-1 text-[#FDB913]">
                {activeRide.vehiclePlate ?? 'Pending Assignment'}
              </dd>
              <dd className="text-sm text-slate-100 mt-0.5">
                {activeRide.driverName
                  ? `${activeRide.driverName} · ${activeRide.vehicleModel}`
                  : activeRide.partnerName}
              </dd>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700">
              <dt className="text-xs font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wider">
                Equipment & Communication Protocol
              </dt>
              <dd className="text-base font-bold text-slate-900 dark:text-white mt-1">
                {getRampLabel(activeRide.needsSnapshot.rampOrLift)} · +
                {activeRide.needsSnapshot.extraBoardingMinutes} min boarding
              </dd>
              <dd className="text-sm font-semibold text-amber-900 dark:text-amber-300 mt-1">
                {getCommunicationLabel(
                  activeRide.needsSnapshot.communicationMode
                )}
              </dd>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700">
              <dt className="text-xs font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wider">
                {activeRide.destinationVerificationState === 'confirmed'
                  ? 'Confirmed Accessible Drop-Off Point'
                  : activeRide.destinationVerificationState === 'reported'
                  ? 'User-Reported Drop-Off Point'
                  : 'Drop-Off Destination (Confirm Kerb with Driver)'}
              </dt>
              <dd className="text-base font-bold text-slate-900 dark:text-white mt-1">
                {activeRide.destination}
              </dd>
              <dd className="text-sm text-slate-700 dark:text-slate-200 mt-0.5">
                {activeRide.dropOffNote}
              </dd>
            </div>
          </dl>

          <button
            type="button"
            onClick={() => setKerbCardOpen(false)}
            className="w-full min-h-[48px] rounded-xl bg-[#0F2942] dark:bg-teal-700 text-white text-sm font-bold hover:bg-slate-800"
          >
            Done
          </button>
        </div>
      </AccessibleModal>

      <AccessibleModal
        isOpen={cancelConfirmOpen}
        onClose={() => setCancelConfirmOpen(false)}
        labelledBy="cancel-ride-modal-title"
        describedBy="cancel-ride-modal-desc"
        maxWidthClass="max-w-md"
      >
        <div className="p-6 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <h2
              id="cancel-ride-modal-title"
              className="font-display text-lg font-bold text-slate-900 dark:text-white"
            >
              Cancel Ride {activeRide.id}?
            </h2>
            <button
              type="button"
              onClick={() => setCancelConfirmOpen(false)}
              aria-label="Close cancel ride confirmation"
              className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
          <p
            id="cancel-ride-modal-desc"
            className="text-xs sm:text-sm text-slate-700 dark:text-slate-200 leading-relaxed"
          >
            This will cancel the trip for <strong>{activeRide.riderName}</strong>{' '}
            ({activeRide.pickup} → {activeRide.destination}) and preserve a
            cancelled record in trip history. Please confirm explicitly below.
          </p>
          <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setCancelConfirmOpen(false)}
              className="min-h-[44px] px-4 py-2 rounded-lg border border-slate-500 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-100"
            >
              Keep Ride
            </button>
            <button
              type="button"
              onClick={() => {
                setCancelConfirmOpen(false);
                onCancelRide?.(activeRide.id);
              }}
              className="min-h-[44px] px-4 py-2 rounded-lg bg-red-700 text-white text-xs font-bold hover:bg-red-800"
            >
              Yes, Cancel Ride
            </button>
          </div>
        </div>
      </AccessibleModal>
    </div>
  );
};
