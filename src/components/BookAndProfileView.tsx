import React, {
  forwardRef,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Calendar,
  CheckCircle2,
  Copy,
  Edit3,
  HeartHandshake,
  KeyRound,
  Link2,
  ListChecks,
  Loader2,
  Mic,
  Plus,
  ShieldCheck,
  Smartphone,
  UserCheck,
  XCircle,
} from 'lucide-react';
import {
  AccessiblePlace,
  CaregiverLink,
  CommunicationMode,
  DisabilityCategory,
  EmployeeCommutePass,
  FareBreakdown,
  HospitalConsentGrant,
  MobilityProfile,
  NiaUserAccount,
  PaymentInfo,
  RideRequest,
  ScheduleType,
  TransportPartner,
} from '../types/nia';
import {
  formatKes,
  getCategoryLabel,
  getCommunicationLabel,
  getRampLabel,
  getTransferLabel,
  getWheelchairLabel,
  NAIROBI_CORRIDORS,
  TRANSPORT_PARTNERS,
} from '../data/mockNairobiData';
import {
  BookingProfileFocusMode,
  DictationTargetField,
  isSpeechRecognitionSupported,
} from '../utils/voiceGuide';
import { evaluateVehicleSuitability } from '../utils/accessibilityMatching';
import {
  BookingActionConfirmModal,
  BookingConfirmSummary,
  DictationReviewModal,
  PendingDictationReview,
} from './VoiceCommandModals';

export interface BookAndProfileViewHandle {
  focusBookingStep: (step: number, focusFieldId?: string) => void;
  openProfileSection: () => void;
  clearEditableField: (fieldId: string | null) => {
    cleared: boolean;
    message: string;
  };
  presentDictationReview: (
    targetField: DictationTargetField,
    spokenText: string
  ) => void;
  openConfirmBookingModal: () => void;
  openCancelBookingModal: () => void;
  dismissUnconfirmedVoiceModals: () => boolean;
}

interface BookAndProfileViewProps {
  profiles: MobilityProfile[];
  selectedProfileId: string;
  onSelectProfile: (id: string) => void;
  onUpdateProfile: (
    updated: MobilityProfile,
    options?: { silent?: boolean }
  ) => void;
  onAddProfile: (newProfile: MobilityProfile) => void;
  places: AccessiblePlace[];
  preselectedDestination: string | null;
  preselectedDropOffNote: string | null;
  onClearPreselectedPlace: () => void;
  onCreateRide: (ride: RideRequest) => void;
  defaultSchedulePreset?: {
    scheduleType: ScheduleType;
    recurringDays: string[];
    timeSlot: string;
    destination: string;
    dropOffNote: string;
    pickup: string;
    partnerId?: string;
  } | null;
  bookingStep?: number;
  onBookingStepChange?: (step: number) => void;
  onProfileFocusChange?: (mode: BookingProfileFocusMode) => void;
  onRequestFieldDictation?: (
    targetField: DictationTargetField,
    fieldLabel: string
  ) => void;
  onNotifyVoiceAction?: (message: string) => void;
  onVoiceUnconfirmedModalChange?: (open: boolean) => void;
  userAccount?: NiaUserAccount | null;
  caregiverLinks?: CaregiverLink[];
  onCreateCaregiverInvite?: (
    riderProfileId: string,
    riderName: string
  ) => Promise<CaregiverLink>;
  onClaimCaregiverInvite?: (
    code: string
  ) => Promise<{ ok: boolean; message: string }>;
  onRespondToCaregiverLink?: (
    inviteCode: string,
    decision: 'approved' | 'revoked'
  ) => void;
  hospitalConsentGrants?: HospitalConsentGrant[];
  onIssueHospitalConsent?: (
    profileId: string,
    riderName: string
  ) => Promise<HospitalConsentGrant>;
  onRevokeHospitalConsent?: (consentCode: string) => void;
  onVerifyPassCode?: (code: string) => Promise<{
    valid: boolean;
    pass?: EmployeeCommutePass;
    message: string;
  }>;
}

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const BOOKING_STEPS = [
  { id: 1, title: 'Pickup Location' },
  { id: 2, title: 'Destination' },
  { id: 3, title: 'Immediate or Scheduled' },
  { id: 4, title: 'Mobility Requirements' },
  { id: 5, title: 'Suitable Drivers & Vehicles' },
  { id: 6, title: 'Fare Estimate & Payment' },
  { id: 7, title: 'Booking Confirmation' },
] as const;

export const BookAndProfileView = forwardRef<
  BookAndProfileViewHandle,
  BookAndProfileViewProps
>(
  (
    {
      profiles,
      selectedProfileId,
      onSelectProfile,
      onUpdateProfile,
      onAddProfile,
      places,
      preselectedDestination,
      preselectedDropOffNote,
      onClearPreselectedPlace,
      onCreateRide,
      defaultSchedulePreset,
      bookingStep,
      onBookingStepChange,
      onProfileFocusChange,
      onRequestFieldDictation,
      onNotifyVoiceAction,
      onVoiceUnconfirmedModalChange,
      userAccount,
      caregiverLinks = [],
      onCreateCaregiverInvite,
      onClaimCaregiverInvite,
      onRespondToCaregiverLink,
      hospitalConsentGrants = [],
      onIssueHospitalConsent,
      onRevokeHospitalConsent,
      onVerifyPassCode,
    },
    ref
  ) => {
    const activeProfile =
      profiles.find((p) => p.id === selectedProfileId) ?? profiles[0];
    const sttSupported = isSpeechRecognitionSupported();
    const [pendingDictation, setPendingDictation] =
      useState<PendingDictationReview | null>(null);
    const [bookingConfirmModal, setBookingConfirmModal] =
      useState<BookingConfirmSummary | null>(null);
    const hasUnconfirmedVoiceModalRef = useRef(false);
    hasUnconfirmedVoiceModalRef.current = Boolean(
      pendingDictation || bookingConfirmModal
    );

    React.useEffect(() => {
      onVoiceUnconfirmedModalChange?.(Boolean(pendingDictation || bookingConfirmModal));
    }, [pendingDictation, bookingConfirmModal, onVoiceUnconfirmedModalChange]);

    const [bookedByRole, setBookedByRole] = useState<'Caregiver' | 'Rider'>(
      userAccount?.role === 'caregiver'
        ? 'Caregiver'
        : userAccount?.role === 'rider'
        ? 'Rider'
        : activeProfile.relationship.includes('Caregiver')
        ? 'Caregiver'
        : 'Rider'
    );
  const [editingProfile, setEditingProfile] = useState(false);
  const [creatingProfile, setCreatingProfile] = useState(false);
  const [consentDrawerOpen, setConsentDrawerOpen] = useState(false);
  const [inviteClaimInput, setInviteClaimInput] = useState('');
  const [inviteStatusMsg, setInviteStatusMsg] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [guidedMode, setGuidedMode] = useState(false);
  const [internalStep, setInternalStep] = useState<number>(bookingStep ?? 1);
  const activeStep = bookingStep ?? internalStep;
  const setActiveStep = React.useCallback(
    (next: number) => {
      setInternalStep(next);
      onBookingStepChange?.(next);
    },
    [onBookingStepChange]
  );

  React.useEffect(() => {
    if (creatingProfile) {
      onProfileFocusChange?.('create');
    } else if (editingProfile) {
      onProfileFocusChange?.('edit');
    } else {
      onProfileFocusChange?.(null);
    }
  }, [creatingProfile, editingProfile, onProfileFocusChange]);

  React.useEffect(() => {
    if (bookingStep !== undefined && bookingStep !== internalStep) {
      setInternalStep(bookingStep);
    }
  }, [bookingStep, internalStep]);

  // New mobility profile draft
  const [newName, setNewName] = useState('');
  const [newAge, setNewAge] = useState(34);
  const [newRelationship, setNewRelationship] = useState('Self');
  const [newCategory, setNewCategory] =
    useState<DisabilityCategory>('wheelchair');
  const [newWheelchair, setNewWheelchair] =
    useState<MobilityProfile['wheelchairType']>('manual_folding');
  const [newRamp, setNewRamp] =
    useState<MobilityProfile['rampOrLift']>('folding_ramp');
  const [newTransferHelp, setNewTransferHelp] =
    useState<MobilityProfile['transferHelp']>('kerbside_steady');
  const [newEscort, setNewEscort] = useState(0);
  const [newServiceAnimal, setNewServiceAnimal] = useState(false);
  const [newStraps, setNewStraps] = useState(true);
  const [newCommMode, setNewCommMode] =
    useState<CommunicationMode>('voice_and_text');
  const [newExtraMins, setNewExtraMins] = useState(8);
  const [newWheelchairWidthCm, setNewWheelchairWidthCm] = useState(66);
  const [newWheelchairWeightKg, setNewWheelchairWeightKg] = useState(110);
  const [newNotes, setNewNotes] = useState('');
  const [newProfileError, setNewProfileError] = useState<string | null>(null);

  const [pickup, setPickup] = useState(
    defaultSchedulePreset?.pickup ?? 'Kilimani (Argwings Kodhek Rd)'
  );
  const [destination, setDestination] = useState(
    preselectedDestination ??
      defaultSchedulePreset?.destination ??
      'The Nairobi Hospital — Rehabilitation & Physio Wing'
  );
  const [dropOffNote, setDropOffNote] = useState(
    preselectedDropOffNote ??
      defaultSchedulePreset?.dropOffNote ??
      'Physio Block Canopy Bay (step-free kerb, security ramp right at entrance)'
  );

  const [scheduleType, setScheduleType] = useState<ScheduleType>(
    defaultSchedulePreset?.scheduleType ?? 'recurring'
  );
  const [recurringDays, setRecurringDays] = useState<string[]>(
    defaultSchedulePreset?.recurringDays ?? ['Tue', 'Thu']
  );
  const [timeSlot, setTimeSlot] = useState(
    defaultSchedulePreset?.timeSlot ?? '09:00 AM'
  );
  const [selectedPartnerId, setSelectedPartnerId] = useState<string>(() => {
    if (defaultSchedulePreset?.partnerId) {
      return defaultSchedulePreset.partnerId;
    }
    const firstCompatible = TRANSPORT_PARTNERS.find(
      (pt) => evaluateVehicleSuitability(activeProfile, pt).compatible
    );
    return firstCompatible?.id ?? TRANSPORT_PARTNERS[0].id;
  });

  // Payments (M-Pesa simulation & Corporate Pass Code) state
  const [paymentMethod, setPaymentMethod] = useState<
    'mpesa' | 'corporate_invoice'
  >('mpesa');
  const [mpesaPhone, setMpesaPhone] = useState('0722 391 045');
  const [passCodeInput, setPassCodeInput] = useState('');
  const [verifiedPass, setVerifiedPass] = useState<EmployeeCommutePass | null>(
    null
  );
  const [verifyingPass, setVerifyingPass] = useState(false);
  const [paymentStatus, setPaymentStatus] = useState<
    'idle' | 'processing' | 'paid'
  >('idle');
  const [paymentError, setPaymentError] = useState<string | null>(null);
  const [partnerError, setPartnerError] = useState<string | null>(null);
  const [destinationError, setDestinationError] = useState<string | null>(null);
  const [confirmedPayment, setConfirmedPayment] = useState<PaymentInfo | null>(
    null
  );
  const paymentErrorRef = useRef<HTMLDivElement | null>(null);
  const partnerErrorRef = useRef<HTMLDivElement | null>(null);
  const destinationErrorRef = useRef<HTMLDivElement | null>(null);
  const newProfileErrorRef = useRef<HTMLDivElement | null>(null);
  const stepContainerRef = useRef<HTMLDivElement | null>(null);
  const lastPlaceDropOffRef = useRef<string>('');

  // Sync preselected place if user navigated from Accessible Places
  React.useEffect(() => {
    if (preselectedDestination) {
      setDestination(preselectedDestination);
      const matched = places.find(
        (pl) =>
          pl.name.trim().toLowerCase() ===
          preselectedDestination.trim().toLowerCase()
      );
      if (matched && matched.verificationState === 'not_confirmed') {
        const nextNote =
          preselectedDropOffNote?.trim() ||
          (matched.dropOffPoint?.trim()
            ? `Unconfirmed kerbside area (confirm exact spot with driver): ${matched.dropOffPoint.trim()}`
            : 'Accessibility unconfirmed — confirm exact kerbside drop-off and ramp/entrance with your driver via chat.');
        setDropOffNote(nextNote);
        lastPlaceDropOffRef.current = nextNote;
      } else {
        const nextNote =
          preselectedDropOffNote?.trim() ||
          matched?.dropOffPoint?.trim() ||
          '';
        setDropOffNote(nextNote);
        lastPlaceDropOffRef.current = nextNote;
      }
    }
  }, [preselectedDestination, preselectedDropOffNote, places]);

  // Sync preset when stepping through Demo Flow or Quick Booking from Overview
  React.useEffect(() => {
    if (defaultSchedulePreset) {
      setPickup(defaultSchedulePreset.pickup);
      setDestination(defaultSchedulePreset.destination);
      setDropOffNote(defaultSchedulePreset.dropOffNote);
      lastPlaceDropOffRef.current = defaultSchedulePreset.dropOffNote;
      setScheduleType(defaultSchedulePreset.scheduleType);
      setRecurringDays(defaultSchedulePreset.recurringDays);
      setTimeSlot(defaultSchedulePreset.timeSlot);
      if (defaultSchedulePreset.partnerId) {
        setSelectedPartnerId(defaultSchedulePreset.partnerId);
      }
    }
  }, [defaultSchedulePreset]);

  const handleSelectProfile = (id: string) => {
    onSelectProfile(id);
    const found = profiles.find((p) => p.id === id);
    if (found) {
      setBookedByRole(
        userAccount?.role === 'caregiver'
          ? 'Caregiver'
          : userAccount?.role === 'rider'
          ? 'Rider'
          : found.relationship.includes('Caregiver')
          ? 'Caregiver'
          : 'Rider'
      );
      const compatible = TRANSPORT_PARTNERS.find(
        (pt) => evaluateVehicleSuitability(found, pt).compatible
      );
      if (compatible) {
        setSelectedPartnerId(compatible.id);
      }
      setPartnerError(null);
    }
  };

  const handleSaveNewProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (newName.trim().length < 2) {
      setNewProfileError('Please enter a full name for the rider profile.');
      window.requestAnimationFrame(() => {
        newProfileErrorRef.current?.focus();
      });
      return;
    }
    setNewProfileError(null);
    const created: MobilityProfile = {
      id: `prof-${Date.now()}`,
      name: newName.trim(),
      age: Number(newAge) || 35,
      relationship: newRelationship.trim() || 'Self',
      avatar: null,
      category: newCategory,
      wheelchairType: newWheelchair,
      rampOrLift: newRamp,
      securingStraps: newStraps,
      transferHelp: newTransferHelp,
      escortCount: Number(newEscort) || 0,
      serviceAnimal: newServiceAnimal,
      communicationMode: newCommMode,
      extraBoardingMinutes: Number(newExtraMins) || 5,
      wheelchairWidthCm:
        newWheelchair !== 'none' ? Number(newWheelchairWidthCm) || 66 : undefined,
      wheelchairWeightKg:
        newWheelchair !== 'none'
          ? Number(newWheelchairWeightKg) || 110
          : undefined,
      simplifiedFlow: newCategory === 'elderly_temporary',
      notes:
        newNotes.trim() ||
        'Standard accessible boarding instructions attached.',
    };
    onAddProfile(created);
    setCreatingProfile(false);
    setNewName('');
    setNewNotes('');
  };

  const matchedDestinationPlace = useMemo(
    () =>
      places.find(
        (pl) =>
          pl.name.trim().toLowerCase() === destination.trim().toLowerCase()
      ) ?? null,
    [places, destination]
  );

  const selectedPartner: TransportPartner =
    TRANSPORT_PARTNERS.find((pt) => pt.id === selectedPartnerId) ??
    TRANSPORT_PARTNERS[0];

  const selectedPartnerSuitability = useMemo(
    () => evaluateVehicleSuitability(activeProfile, selectedPartner),
    [activeProfile, selectedPartner]
  );

  const pickupCorridor =
    NAIROBI_CORRIDORS.find((c) => c.label === pickup) ?? NAIROBI_CORRIDORS[0];

  const fareBreakdown: FareBreakdown = useMemo(() => {
    const baseFareKes = pickupCorridor.baseFareKes;
    const accessibilityPremiumKes = Math.round(
      baseFareKes * selectedPartner.accessibilityPremiumRate
    );
    const gross = baseFareKes + accessibilityPremiumKes;
    const scheduleDiscountKes =
      scheduleType === 'on_demand'
        ? 0
        : Math.round(gross * selectedPartner.scheduledDiscountRate);
    const totalKes = gross - scheduleDiscountKes;
    return {
      baseFareKes,
      accessibilityPremiumKes,
      scheduleDiscountKes,
      totalKes,
      standardRideHailBenchmarkKes: baseFareKes + 30,
    };
  }, [pickupCorridor, selectedPartner, scheduleType]);

  const toggleDay = (day: string) => {
    setRecurringDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
    );
  };

  const handleDestinationPickFromPlace = (placeId: string) => {
    const place = places.find((pl) => pl.id === placeId);
    if (place) {
      setDestination(place.name);
      if (place.verificationState === 'not_confirmed') {
        const unverifiedNote = place.dropOffPoint?.trim()
          ? `Unconfirmed kerbside area (confirm exact spot with driver): ${place.dropOffPoint.trim()}`
          : 'Accessibility unconfirmed — confirm exact kerbside drop-off and ramp/entrance with your driver via chat.';
        setDropOffNote(unverifiedNote);
        lastPlaceDropOffRef.current = unverifiedNote;
      } else {
        const nextDropOff = place.dropOffPoint?.trim() ?? '';
        setDropOffNote(nextDropOff);
        lastPlaceDropOffRef.current = nextDropOff;
      }
      setDestinationError(null);
      onClearPreselectedPlace();
    }
  };

  const handleVerifyEmployerPass = async () => {
    const cleanCode = passCodeInput.trim().toUpperCase();
    if (!cleanCode) {
      setPaymentError('Enter your Employer Commute Pass Code (e.g. NIA-EMP-01).');
      return;
    }
    if (!onVerifyPassCode) {
      setPaymentError('Employer pass verification is not available right now.');
      return;
    }
    setVerifyingPass(true);
    setPaymentError(null);
    try {
      const res = await onVerifyPassCode(cleanCode);
      if (!res.valid || !res.pass) {
        setVerifiedPass(null);
        setPaymentError(res.message);
      } else {
        setVerifiedPass(res.pass);
        setPaymentError(null);
      }
    } finally {
      setVerifyingPass(false);
    }
  };

  React.useEffect(() => {
    if (
      confirmedPayment &&
      confirmedPayment.paidAmountKes !== fareBreakdown.totalKes
    ) {
      setPaymentStatus('idle');
      setConfirmedPayment(null);
    }
  }, [fareBreakdown.totalKes, confirmedPayment]);

  const normalizeKenyanPhone = (raw: string): string | null => {
    const digits = raw.replace(/\D/g, '');
    if (/^(07|01)\d{8}$/.test(digits))
      return `+254 ${digits.slice(1, 4)} ${digits.slice(4, 7)} ${digits.slice(7)}`;
    if (/^254(7|1)\d{8}$/.test(digits))
      return `+254 ${digits.slice(3, 6)} ${digits.slice(6, 9)} ${digits.slice(9)}`;
    return null;
  };

  const generateMpesaRef = (): string => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let ref = 'UL';
    for (let i = 0; i < 8; i += 1) {
      ref += chars[Math.floor(Math.random() * chars.length)];
    }
    return ref;
  };

  const handleSimulateMpesaPayment = () => {
    const formatted = normalizeKenyanPhone(mpesaPhone);
    if (!formatted) {
      setPaymentError(
        'Enter a valid Kenyan mobile number (e.g. 0722 391 045 or +254 722 391 045).'
      );
      return;
    }
    setPaymentError(null);
    setPaymentStatus('processing');

    window.setTimeout(() => {
      const refCode = generateMpesaRef();
      const nowTime = new Date().toLocaleTimeString('en-KE', {
        hour: '2-digit',
        minute: '2-digit',
      });
      setConfirmedPayment({
        method: 'mpesa',
        mpesaPhone: formatted,
        transactionRef: refCode,
        status: 'paid',
        paidAmountKes: fareBreakdown.totalKes,
        paidAt: nowTime,
      });
      setPaymentStatus('paid');
    }, 900);
  };

  const dispatchConfirmedBooking = () => {
    if (!destination.trim()) {
      setDestinationError(
        'Please choose an accessible Nairobi venue or enter a custom destination address before confirming your ride.'
      );
      if (guidedMode) setActiveStep(2);
      window.requestAnimationFrame(() => {
        destinationErrorRef.current?.focus();
      });
      return;
    }
    setDestinationError(null);

    if (!selectedPartnerSuitability.compatible) {
      setPartnerError(
        `${selectedPartner.name} cannot safely accommodate this rider: ${selectedPartnerSuitability.issues.join(
          ' '
        )}`
      );
      if (guidedMode) setActiveStep(5);
      window.requestAnimationFrame(() => {
        partnerErrorRef.current?.focus();
      });
      return;
    }
    setPartnerError(null);

    if (paymentMethod === 'mpesa' && paymentStatus !== 'paid') {
      setPaymentError(
        'Complete Step 6 M-Pesa authorization (Demo Simulation) or switch to Employer Pass before confirming your ride.'
      );
      if (guidedMode) setActiveStep(6);
      window.requestAnimationFrame(() => {
        paymentErrorRef.current?.focus();
      });
      return;
    }

    if (paymentMethod === 'corporate_invoice' && !verifiedPass) {
      setPaymentError(
        'Verify an Active Employer Commute Pass Code in Step 6 before billing a ride to a corporate invoice.'
      );
      if (guidedMode) setActiveStep(6);
      window.requestAnimationFrame(() => {
        paymentErrorRef.current?.focus();
      });
      return;
    }
    setPaymentError(null);

    const daysToUse =
      scheduleType === 'recurring' && recurringDays.length === 0
        ? ['Tue', 'Thu']
        : recurringDays;

    const scheduledLabel =
      scheduleType === 'on_demand'
        ? 'Now · On-demand dispatch'
        : scheduleType === 'one_off'
        ? `Tomorrow · ${timeSlot} (Scheduled)`
        : `${daysToUse.join(' & ')} · ${timeSlot} (Recurring Physio / Commute)`;

    const finalPaymentInfo: PaymentInfo =
      paymentMethod === 'corporate_invoice' && verifiedPass
        ? {
            method: 'corporate_invoice',
            status: 'pending_invoice',
            paidAmountKes: fareBreakdown.totalKes,
            passCodeUsed: verifiedPass.passCode,
          }
        : confirmedPayment ?? {
            method: 'mpesa',
            mpesaPhone: normalizeKenyanPhone(mpesaPhone) ?? mpesaPhone,
            transactionRef: generateMpesaRef(),
            status: 'paid',
            paidAmountKes: fareBreakdown.totalKes,
          };

    const resolvedDropOff =
      dropOffNote.trim() ||
      (matchedDestinationPlace
        ? matchedDestinationPlace.verificationState === 'not_confirmed'
          ? `Unconfirmed kerbside area (confirm exact spot with driver): ${matchedDestinationPlace.dropOffPoint}`
          : matchedDestinationPlace.dropOffPoint
        : 'Confirm step-free entrance at kerbside with rider/caregiver');

    const newRide: RideRequest = {
      id: `NIA-${Math.floor(2650 + Math.random() * 300)}`,
      riderProfileId: activeProfile.id,
      riderName: activeProfile.name,
      bookedByName:
        bookedByRole === 'Caregiver'
          ? userAccount?.displayName || 'Caregiver'
          : activeProfile.name,
      bookedByRole,
      pickup,
      destination,
      destinationVerificationState:
        matchedDestinationPlace?.verificationState ?? 'custom',
      passCodeUsed:
        paymentMethod === 'corporate_invoice' && verifiedPass
          ? verifiedPass.passCode
          : undefined,
      dropOffNote: resolvedDropOff,
      distanceKm: pickupCorridor.distanceKm,
      scheduleType,
      recurringDays: scheduleType === 'recurring' ? daysToUse : [],
      timeSlot: scheduleType === 'on_demand' ? 'Immediate' : timeSlot,
      scheduledDateLabel: scheduledLabel,
      partnerId: selectedPartner.id,
      partnerName: selectedPartner.name,
      driverName: null,
      driverPhone: null,
      vehiclePlate: null,
      vehicleModel: null,
      status: 'pending_partner',
      needsSnapshot: {
        category: activeProfile.category,
        wheelchairType: activeProfile.wheelchairType,
        wheelchairWidthCm: activeProfile.wheelchairWidthCm,
        wheelchairWeightKg: activeProfile.wheelchairWeightKg,
        rampOrLift: activeProfile.rampOrLift,
        securingStraps: activeProfile.securingStraps,
        transferHelp: activeProfile.transferHelp,
        escortCount: activeProfile.escortCount,
        serviceAnimal: activeProfile.serviceAnimal,
        communicationMode: activeProfile.communicationMode,
        extraBoardingMinutes: activeProfile.extraBoardingMinutes,
        notes: activeProfile.notes,
      },
      fareBreakdown,
      paymentInfo: finalPaymentInfo,
      caregiverAlerts: [],
      messages: [],
      createdAt: 'Just now',
    };

    onCreateRide(newRide);
  };

  const handleConfirmBooking = (e: React.FormEvent) => {
    e.preventDefault();
    dispatchConfirmedBooking();
  };

  const isSimplified = activeProfile.simplifiedFlow;
  const showStep = (stepNumber: number) => !guidedMode || activeStep === stepNumber;

  const handleGoToStep = (nextStep: number, focusFieldId?: string) => {
    const clamped = Math.max(1, Math.min(7, nextStep));
    setActiveStep(clamped);
    window.requestAnimationFrame(() => {
      if (focusFieldId) {
        const target = document.getElementById(focusFieldId);
        if (target instanceof HTMLElement) {
          target.focus();
          return;
        }
      }
      stepContainerRef.current?.focus();
    });
  };

  const buildConfirmSummary = (
    mode: 'confirm_submit' | 'cancel_draft'
  ): BookingConfirmSummary => {
    const daysToUse =
      scheduleType === 'recurring' && recurringDays.length === 0
        ? ['Tue', 'Thu']
        : recurringDays;
    const scheduleLabel =
      scheduleType === 'on_demand'
        ? 'On-Demand Now'
        : scheduleType === 'one_off'
        ? `Tomorrow · ${timeSlot}`
        : `${daysToUse.join(' & ')} · ${timeSlot}`;
    const paymentReady =
      (paymentMethod === 'corporate_invoice' && Boolean(verifiedPass)) ||
      (paymentMethod === 'mpesa' && paymentStatus === 'paid');
    const destinationReady = Boolean(destination.trim());

    return {
      mode,
      riderName: activeProfile.name,
      pickup,
      destination: destination.trim() || 'Not set yet',
      destinationReady,
      destinationBlockedMessage: destinationReady
        ? undefined
        : 'Step 2 destination is required before dispatching this accessible booking.',
      scheduleLabel,
      partnerName: selectedPartner.name,
      totalFareLabel: formatKes(fareBreakdown.totalKes),
      paymentReady,
      paymentBlockedMessage: paymentReady
        ? undefined
        : paymentMethod === 'corporate_invoice'
        ? 'Step 6 Employer Commute Pass code must be verified before confirming.'
        : 'Step 6 M-Pesa authorization (Demo Simulation) must be completed before sending this booking, or switch to Employer Pass.',
    };
  };

  useImperativeHandle(ref, () => ({
    focusBookingStep: (step: number, focusFieldId?: string) => {
      setCreatingProfile(false);
      setEditingProfile(false);
      if (!guidedMode) setGuidedMode(true);
      handleGoToStep(step, focusFieldId);
    },
    openProfileSection: () => {
      setCreatingProfile(false);
      setEditingProfile(true);
      window.requestAnimationFrame(() => {
        document.getElementById('edit-prof-notes')?.focus();
      });
    },
    clearEditableField: (fieldId: string | null) => {
      if (fieldId === 'booking-custom-dest') {
        setDestination('');
        onClearPreselectedPlace();
        return {
          cleared: true,
          message: 'Cleared Custom Destination Address field.',
        };
      }
      if (fieldId === 'booking-dropoff-input') {
        setDropOffNote('');
        return {
          cleared: true,
          message: 'Cleared Additional Driver Instructions field.',
        };
      }
      if (fieldId === 'edit-prof-notes') {
        onUpdateProfile({ ...activeProfile, notes: '' });
        return {
          cleared: true,
          message: 'Cleared Special Assistance Notes field.',
        };
      }
      if (fieldId === 'new-prof-notes') {
        setNewNotes('');
        return {
          cleared: true,
          message: 'Cleared New Profile Care Instructions field.',
        };
      }
      return {
        cleared: false,
        message:
          'Focus Custom Destination, Driver Instructions, or Assistance Notes first to clear it safely.',
      };
    },
    presentDictationReview: (
      targetField: DictationTargetField,
      spokenText: string
    ) => {
      if (targetField === 'assistance_notes') {
        setCreatingProfile(false);
        setEditingProfile(true);
        setPendingDictation({
          targetField,
          fieldLabel: 'Special Assistance / Driver Care Notes',
          recognizedText: spokenText,
          currentValue: activeProfile.notes,
          requiresExtraConfirm: true,
        });
        return;
      }

      if (targetField === 'pickup') {
        if (!guidedMode) setGuidedMode(true);
        handleGoToStep(1);
        setPendingDictation({
          targetField,
          fieldLabel: 'Pickup Location',
          recognizedText: spokenText,
          currentValue: pickup,
          requiresExtraConfirm: false,
        });
        return;
      }

      if (targetField === 'destination') {
        if (!guidedMode) setGuidedMode(true);
        handleGoToStep(2);
        setPendingDictation({
          targetField,
          fieldLabel: 'Custom Destination Address',
          recognizedText: spokenText,
          currentValue: destination,
          requiresExtraConfirm: false,
        });
        return;
      }

      if (!guidedMode) setGuidedMode(true);
      handleGoToStep(2);
      setPendingDictation({
        targetField: 'driver_instructions',
        fieldLabel: 'Additional Driver Instructions',
        recognizedText: spokenText,
        currentValue: dropOffNote,
        requiresExtraConfirm: Boolean(dropOffNote.trim()),
      });
    },
    openConfirmBookingModal: () => {
      setCreatingProfile(false);
      setEditingProfile(false);
      if (!guidedMode) setGuidedMode(true);
      handleGoToStep(7);
      setBookingConfirmModal(buildConfirmSummary('confirm_submit'));
    },
    openCancelBookingModal: () => {
      setBookingConfirmModal(buildConfirmSummary('cancel_draft'));
    },
    dismissUnconfirmedVoiceModals: () => {
      const hadOpen = hasUnconfirmedVoiceModalRef.current;
      setPendingDictation(null);
      setBookingConfirmModal(null);
      return hadOpen;
    },
  }));

  return (
    <div className="space-y-6">
      {/* Top Role & Saved Mobility Profile Bar */}
      <section
        aria-labelledby="book-profiles-heading"
        className="nia-card rounded-2xl p-6 sm:p-7 nia-surface"
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-slate-200 dark:border-slate-800">
          <div className="nia-reading-constrain">
            <h1
              id="book-profiles-heading"
              className="font-display text-2xl font-bold text-slate-900 dark:text-white tracking-tight"
            >
              Mobility Profile & Accessible Ride Booking
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-300 nia-muted mt-1">
              Every ride attaches the rider’s saved wheelchair, ramp or lift,
              boarding buffer, and communication preferences automatically.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 self-start">
            <div
              role="group"
              aria-label="Booking perspective"
              className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 border border-slate-400 dark:border-slate-600 rounded-xl"
            >
              <button
                type="button"
                aria-pressed={bookedByRole === 'Caregiver'}
                onClick={() => setBookedByRole('Caregiver')}
                className={`px-3.5 py-2 min-h-[44px] rounded-lg text-xs font-semibold transition-all ${
                  bookedByRole === 'Caregiver'
                    ? 'bg-[#0F2942] dark:bg-teal-700 text-white shadow-xs'
                    : 'text-slate-700 dark:text-slate-200 hover:text-slate-950'
                }`}
              >
                Booking as Caregiver
              </button>
              <button
                type="button"
                aria-pressed={bookedByRole === 'Rider'}
                onClick={() => setBookedByRole('Rider')}
                className={`px-3.5 py-2 min-h-[44px] rounded-lg text-xs font-semibold transition-all ${
                  bookedByRole === 'Rider'
                    ? 'bg-[#0F2942] dark:bg-teal-700 text-white shadow-xs'
                    : 'text-slate-700 dark:text-slate-200 hover:text-slate-950'
                }`}
              >
                Booking for Myself
              </button>
            </div>
          </div>
        </div>

        {/* Profile Selector Strip */}
        <div className="mt-5">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
            <div className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Select Saved Mobility Profile ({profiles.length} available)
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <label
                htmlFor="simplified-flow-toggle"
                className="inline-flex items-center gap-2 text-xs font-medium text-slate-800 dark:text-slate-200 cursor-pointer min-h-[44px]"
              >
                <input
                  id="simplified-flow-toggle"
                  type="checkbox"
                  checked={isSimplified}
                  onChange={(e) =>
                    onUpdateProfile({
                      ...activeProfile,
                      simplifiedFlow: e.target.checked,
                    })
                  }
                  className="w-4 h-4 rounded border-slate-500 text-teal-700"
                />
                <span>Simplified Essential Flow</span>
              </label>

              <button
                type="button"
                onClick={() => {
                  setEditingProfile((v) => !v);
                  setCreatingProfile(false);
                  setConsentDrawerOpen(false);
                }}
                aria-expanded={editingProfile}
                className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-500 dark:border-slate-500 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-700 shrink-0"
              >
                <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{editingProfile ? 'Done Editing' : 'Edit Needs'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setConsentDrawerOpen((v) => !v);
                  setEditingProfile(false);
                  setCreatingProfile(false);
                }}
                aria-expanded={consentDrawerOpen}
                className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-teal-700 dark:border-teal-500 bg-teal-50 dark:bg-teal-950/60 text-xs font-semibold text-teal-950 dark:text-teal-100 hover:bg-teal-100 shrink-0"
              >
                <Link2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Family Links & Consent</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setCreatingProfile((v) => !v);
                  setEditingProfile(false);
                  setConsentDrawerOpen(false);
                }}
                aria-expanded={creatingProfile}
                className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0F2942] dark:bg-teal-700 text-white text-xs font-semibold hover:bg-slate-800 dark:hover:bg-teal-600 shrink-0"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>
                  {creatingProfile ? 'Cancel New Profile' : 'New Profile'}
                </span>
              </button>
            </div>
          </div>

          <div
            role="group"
            aria-label="Saved rider mobility profiles"
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3"
          >
            {profiles.map((prof) => {
              const selected = prof.id === activeProfile.id;
              return (
                <button
                  key={prof.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => handleSelectProfile(prof.id)}
                  className={`p-3.5 min-h-[56px] rounded-xl border text-left transition-all ${
                    selected
                      ? 'border-[#0F2942] dark:border-teal-400 bg-teal-50/90 dark:bg-teal-950/60 ring-2 ring-[#0F2942]/20 dark:ring-teal-400/30'
                      : 'border-slate-400 dark:border-slate-600 hover:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-800 bg-white dark:bg-slate-900'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    {prof.avatar ? (
                      <img
                        src={prof.avatar}
                        alt=""
                        aria-hidden="true"
                        referrerPolicy="no-referrer"
                        className="w-9 h-9 rounded-lg object-cover shrink-0 bg-slate-200"
                      />
                    ) : (
                      <div className="w-9 h-9 rounded-lg bg-[#0F2942] text-white flex items-center justify-center font-display font-bold text-xs shrink-0">
                        {prof.name
                          .split(' ')
                          .map((n) => n[0])
                          .slice(0, 2)
                          .join('')}
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-slate-900 dark:text-white break-words">
                        {prof.name}
                      </div>
                      <div className="text-xs text-slate-600 dark:text-slate-300 break-words">
                        {getCategoryLabel(prof.category)}
                      </div>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Create New Mobility Profile Drawer */}
        {creatingProfile && (
          <form
            onSubmit={handleSaveNewProfile}
            noValidate
            className="mt-5 pt-5 border-t border-slate-200 dark:border-slate-800 space-y-4"
          >
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
              Create New Saved Mobility Profile
            </h2>

            {newProfileError && (
              <div
                ref={newProfileErrorRef}
                id="new-profile-error"
                role="alert"
                tabIndex={-1}
                className="p-3 rounded-lg bg-red-50 dark:bg-red-950/60 border border-red-400 dark:border-red-600 text-xs font-semibold text-red-900 dark:text-red-100 focus:outline-3 focus:outline-[#c2410c] focus:outline-offset-2 dark:focus:outline-[#fb923c]"
              >
                {newProfileError}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label
                  htmlFor="new-prof-name"
                  className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1"
                >
                  Rider Full Name (required)
                </label>
                <input
                  id="new-prof-name"
                  type="text"
                  required
                  aria-required="true"
                  aria-invalid={Boolean(newProfileError)}
                  aria-describedby={
                    newProfileError ? 'new-profile-error' : undefined
                  }
                  value={newName}
                  onChange={(e) => {
                    setNewName(e.target.value);
                    if (newProfileError) setNewProfileError(null);
                  }}
                  placeholder="e.g., Joseph Mutua"
                  className="w-full min-h-[44px] rounded-lg border border-slate-500 dark:border-slate-500 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
                />
              </div>

              <div>
                <label
                  htmlFor="new-prof-age"
                  className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1"
                >
                  Age
                </label>
                <input
                  id="new-prof-age"
                  type="number"
                  min={5}
                  max={110}
                  value={newAge}
                  onChange={(e) => setNewAge(Number(e.target.value) || 30)}
                  className="w-full min-h-[44px] rounded-lg border border-slate-500 dark:border-slate-500 bg-white dark:bg-slate-800 px-3 py-2 text-sm font-mono text-slate-900 dark:text-slate-100"
                />
              </div>

              <div>
                <label
                  htmlFor="new-prof-relation"
                  className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1"
                >
                  Relationship / Account Link
                </label>
                <input
                  id="new-prof-relation"
                  type="text"
                  value={newRelationship}
                  onChange={(e) => setNewRelationship(e.target.value)}
                  placeholder="Self or Mother (Caregiver linked)"
                  className="w-full min-h-[44px] rounded-lg border border-slate-500 dark:border-slate-500 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
                />
              </div>

              <div>
                <label
                  htmlFor="new-prof-category"
                  className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1"
                >
                  Accessibility Group
                </label>
                <select
                  id="new-prof-category"
                  value={newCategory}
                  onChange={(e) =>
                    setNewCategory(e.target.value as DisabilityCategory)
                  }
                  className="w-full min-h-[44px] rounded-lg border border-slate-500 dark:border-slate-500 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
                >
                  <option value="wheelchair">Wheelchair User</option>
                  <option value="blind_low_vision">Blind or Low Vision</option>
                  <option value="deaf_hard_of_hearing">
                    Deaf or Hard of Hearing
                  </option>
                  <option value="neurological_cp">
                    Cerebral Palsy / Neurological
                  </option>
                  <option value="elderly_temporary">
                    Elderly / Temporary Mobility
                  </option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="new-prof-wheelchair"
                  className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1"
                >
                  Wheelchair / Mobility Aid
                </label>
                <select
                  id="new-prof-wheelchair"
                  value={newWheelchair}
                  onChange={(e) =>
                    setNewWheelchair(
                      e.target.value as MobilityProfile['wheelchairType']
                    )
                  }
                  className="w-full min-h-[44px] rounded-lg border border-slate-500 dark:border-slate-500 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
                >
                  <option value="none">No wheelchair</option>
                  <option value="manual_folding">
                    Manual folding wheelchair
                  </option>
                  <option value="power_wheelchair">Power wheelchair</option>
                  <option value="walker_cane">Walker or cane</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="new-prof-ramp"
                  className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1"
                >
                  Ramp or Lift Requirement
                </label>
                <select
                  id="new-prof-ramp"
                  value={newRamp}
                  onChange={(e) =>
                    setNewRamp(
                      e.target.value as MobilityProfile['rampOrLift']
                    )
                  }
                  className="w-full min-h-[44px] rounded-lg border border-slate-500 dark:border-slate-500 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
                >
                  <option value="none">Standard step-free entry</option>
                  <option value="folding_ramp">Folding ramp</option>
                  <option value="hydraulic_lift">Hydraulic lift</option>
                  <option value="low_step_only">Low step & grab rail</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="new-prof-transfer"
                  className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1"
                >
                  Transfer & Boarding Assistance
                </label>
                <select
                  id="new-prof-transfer"
                  value={newTransferHelp}
                  onChange={(e) =>
                    setNewTransferHelp(
                      e.target.value as MobilityProfile['transferHelp']
                    )
                  }
                  className="w-full min-h-[44px] rounded-lg border border-slate-500 dark:border-slate-500 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
                >
                  <option value="none">Independent boarding</option>
                  <option value="kerbside_steady">
                    Driver steadies arm & door
                  </option>
                  <option value="door_to_door_transfer">
                    Full door-to-door physical transfer
                  </option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="new-prof-comm"
                  className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1"
                >
                  Communication Preference
                </label>
                <select
                  id="new-prof-comm"
                  value={newCommMode}
                  onChange={(e) =>
                    setNewCommMode(e.target.value as CommunicationMode)
                  }
                  className="w-full min-h-[44px] rounded-lg border border-slate-500 dark:border-slate-500 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
                >
                  <option value="voice_and_text">Voice & text messages</option>
                  <option value="text_only_no_calls">
                    TEXT ONLY — No phone calls
                  </option>
                  <option value="audio_announcements">
                    Audio driver & plate announcements
                  </option>
                  <option value="caregiver_primary">
                    Notify caregiver on arrival & drop-off
                  </option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="new-prof-mins"
                  className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1"
                >
                  Extra Boarding Buffer (mins)
                </label>
                <input
                  id="new-prof-mins"
                  type="number"
                  min={0}
                  max={25}
                  value={newExtraMins}
                  onChange={(e) => setNewExtraMins(Number(e.target.value) || 0)}
                  className="w-full min-h-[44px] rounded-lg border border-slate-500 dark:border-slate-500 bg-white dark:bg-slate-800 px-3 py-2 text-sm font-mono text-slate-900 dark:text-slate-100"
                />
              </div>

              <div>
                <label
                  htmlFor="new-prof-escort"
                  className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1"
                >
                  Escort / Caregiver Seats
                </label>
                <input
                  id="new-prof-escort"
                  type="number"
                  min={0}
                  max={2}
                  value={newEscort}
                  onChange={(e) => setNewEscort(Number(e.target.value) || 0)}
                  className="w-full min-h-[44px] rounded-lg border border-slate-500 dark:border-slate-500 bg-white dark:bg-slate-800 px-3 py-2 text-sm font-mono text-slate-900 dark:text-slate-100"
                />
              </div>

              <div className="flex flex-wrap items-center gap-4 pt-2">
                <label
                  htmlFor="new-prof-straps"
                  className="inline-flex items-center gap-2 text-xs font-medium text-slate-800 dark:text-slate-200 cursor-pointer min-h-[44px]"
                >
                  <input
                    id="new-prof-straps"
                    type="checkbox"
                    checked={newStraps}
                    onChange={(e) => setNewStraps(e.target.checked)}
                    className="w-4 h-4 rounded border-slate-500 text-teal-700"
                  />
                  <span>4-point securing straps</span>
                </label>
                <label
                  htmlFor="new-prof-animal"
                  className="inline-flex items-center gap-2 text-xs font-medium text-slate-800 dark:text-slate-200 cursor-pointer min-h-[44px]"
                >
                  <input
                    id="new-prof-animal"
                    type="checkbox"
                    checked={newServiceAnimal}
                    onChange={(e) => setNewServiceAnimal(e.target.checked)}
                    className="w-4 h-4 rounded border-slate-500 text-teal-700"
                  />
                  <span>Service animal</span>
                </label>
              </div>

              <div>
                <label
                  htmlFor="new-prof-width"
                  className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1"
                >
                  Wheelchair Width (cm)
                </label>
                <input
                  id="new-prof-width"
                  type="number"
                  min={45}
                  max={110}
                  value={newWheelchairWidthCm}
                  onChange={(e) =>
                    setNewWheelchairWidthCm(Number(e.target.value) || 66)
                  }
                  className="w-full min-h-[44px] rounded-lg border border-slate-500 dark:border-slate-500 bg-white dark:bg-slate-800 px-3 py-2 text-sm font-mono text-slate-900 dark:text-slate-100"
                />
              </div>

              <div>
                <label
                  htmlFor="new-prof-weight"
                  className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1"
                >
                  Chair + Rider Weight (kg)
                </label>
                <input
                  id="new-prof-weight"
                  type="number"
                  min={35}
                  max={320}
                  value={newWheelchairWeightKg}
                  onChange={(e) =>
                    setNewWheelchairWeightKg(Number(e.target.value) || 110)
                  }
                  className="w-full min-h-[44px] rounded-lg border border-slate-500 dark:border-slate-500 bg-white dark:bg-slate-800 px-3 py-2 text-sm font-mono text-slate-900 dark:text-slate-100"
                />
              </div>

              <div className="sm:col-span-2 lg:col-span-4">
                <label
                  htmlFor="new-prof-notes"
                  className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1"
                >
                  Additional Support & Driver Instructions
                </label>
                <input
                  id="new-prof-notes"
                  type="text"
                  value={newNotes}
                  onChange={(e) => setNewNotes(e.target.value)}
                  placeholder="e.g., Park near security canopy; assist gently with left armrest."
                  className="w-full min-h-[44px] rounded-lg border border-slate-500 dark:border-slate-500 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="submit"
                className="min-h-[44px] px-5 py-2.5 rounded-lg bg-[#C2410C] text-white text-xs font-semibold hover:bg-[#9A3412] transition-colors"
              >
                Save New Mobility Profile
              </button>
            </div>
          </form>
        )}

        {/* Editable Mobility Profile Drawer */}
        {editingProfile && (
          <div className="mt-5 pt-5 border-t border-slate-200 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label
                htmlFor="edit-prof-category"
                className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1"
              >
                Disability / Support Group
              </label>
              <select
                id="edit-prof-category"
                value={activeProfile.category}
                onChange={(e) =>
                  onUpdateProfile({
                    ...activeProfile,
                    category: e.target.value as DisabilityCategory,
                  })
                }
                className="w-full min-h-[44px] rounded-lg border border-slate-500 dark:border-slate-500 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
              >
                <option value="wheelchair">Wheelchair User</option>
                <option value="blind_low_vision">Blind or Low Vision</option>
                <option value="deaf_hard_of_hearing">
                  Deaf or Hard of Hearing
                </option>
                <option value="neurological_cp">
                  Cerebral Palsy / Neurological
                </option>
                <option value="elderly_temporary">
                  Elderly / Temporary Mobility
                </option>
              </select>
            </div>

            <div>
              <label
                htmlFor="edit-prof-wheelchair"
                className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1"
              >
                Wheelchair / Aid Type
              </label>
              <select
                id="edit-prof-wheelchair"
                value={activeProfile.wheelchairType}
                onChange={(e) =>
                  onUpdateProfile({
                    ...activeProfile,
                    wheelchairType: e.target
                      .value as MobilityProfile['wheelchairType'],
                  })
                }
                className="w-full min-h-[44px] rounded-lg border border-slate-500 dark:border-slate-500 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
              >
                <option value="none">No wheelchair</option>
                <option value="manual_folding">
                  Manual folding wheelchair
                </option>
                <option value="power_wheelchair">Power wheelchair</option>
                <option value="walker_cane">Walker or cane</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="edit-prof-ramp"
                className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1"
              >
                Ramp or Lift Requirement
              </label>
              <select
                id="edit-prof-ramp"
                value={activeProfile.rampOrLift}
                onChange={(e) =>
                  onUpdateProfile({
                    ...activeProfile,
                    rampOrLift: e.target.value as MobilityProfile['rampOrLift'],
                  })
                }
                className="w-full min-h-[44px] rounded-lg border border-slate-500 dark:border-slate-500 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
              >
                <option value="none">Standard step-free entry</option>
                <option value="folding_ramp">Folding ramp</option>
                <option value="hydraulic_lift">Hydraulic lift</option>
                <option value="low_step_only">Low step & grab rail</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="edit-prof-transfer"
                className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1"
              >
                Transfer Assistance
              </label>
              <select
                id="edit-prof-transfer"
                value={activeProfile.transferHelp}
                onChange={(e) =>
                  onUpdateProfile({
                    ...activeProfile,
                    transferHelp: e.target
                      .value as MobilityProfile['transferHelp'],
                  })
                }
                className="w-full min-h-[44px] rounded-lg border border-slate-500 dark:border-slate-500 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
              >
                <option value="none">Independent boarding</option>
                <option value="kerbside_steady">
                  Driver steadies arm & door
                </option>
                <option value="door_to_door_transfer">
                  Full door-to-door physical transfer
                </option>
              </select>
            </div>

            <div>
              <label
                htmlFor="edit-prof-comm"
                className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1"
              >
                Communication Protocol
              </label>
              <select
                id="edit-prof-comm"
                value={activeProfile.communicationMode}
                onChange={(e) =>
                  onUpdateProfile({
                    ...activeProfile,
                    communicationMode: e.target
                      .value as MobilityProfile['communicationMode'],
                  })
                }
                className="w-full min-h-[44px] rounded-lg border border-slate-500 dark:border-slate-500 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
              >
                <option value="caregiver_primary">
                  Notify caregiver on arrival & drop-off
                </option>
                <option value="voice_and_text">Voice & text messages</option>
                <option value="text_only_no_calls">
                  TEXT ONLY — No phone calls
                </option>
                <option value="audio_announcements">
                  Audio driver & plate announcements
                </option>
              </select>
            </div>

            <div>
              <label
                htmlFor="edit-prof-mins"
                className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1"
              >
                Extra Boarding Window (mins)
              </label>
              <input
                id="edit-prof-mins"
                type="number"
                inputMode="numeric"
                min={0}
                max={25}
                value={activeProfile.extraBoardingMinutes}
                onChange={(e) =>
                  onUpdateProfile(
                    {
                      ...activeProfile,
                      extraBoardingMinutes: Number(e.target.value) || 0,
                    },
                    { silent: true }
                  )
                }
                onBlur={() => onUpdateProfile(activeProfile)}
                className="w-full min-h-[44px] rounded-lg border border-slate-500 dark:border-slate-500 bg-white dark:bg-slate-800 px-3 py-2 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label
                htmlFor="edit-prof-escort"
                className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1"
              >
                Escort / Caregiver Seats
              </label>
              <input
                id="edit-prof-escort"
                type="number"
                inputMode="numeric"
                min={0}
                max={2}
                value={activeProfile.escortCount}
                onChange={(e) =>
                  onUpdateProfile(
                    {
                      ...activeProfile,
                      escortCount: Number(e.target.value) || 0,
                    },
                    { silent: true }
                  )
                }
                onBlur={() => onUpdateProfile(activeProfile)}
                className="w-full min-h-[44px] rounded-lg border border-slate-500 dark:border-slate-500 bg-white dark:bg-slate-800 px-3 py-2 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100"
              />
            </div>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <label
                htmlFor="edit-prof-straps"
                className="inline-flex items-center gap-2 text-xs font-medium text-slate-800 dark:text-slate-200 cursor-pointer min-h-[44px]"
              >
                <input
                  id="edit-prof-straps"
                  type="checkbox"
                  checked={activeProfile.securingStraps}
                  onChange={(e) =>
                    onUpdateProfile({
                      ...activeProfile,
                      securingStraps: e.target.checked,
                    })
                  }
                  className="w-4 h-4 rounded border-slate-500 text-teal-700"
                />
                <span>4-point securing straps</span>
              </label>
              <label
                htmlFor="edit-prof-animal"
                className="inline-flex items-center gap-2 text-xs font-medium text-slate-800 dark:text-slate-200 cursor-pointer min-h-[44px]"
              >
                <input
                  id="edit-prof-animal"
                  type="checkbox"
                  checked={activeProfile.serviceAnimal}
                  onChange={(e) =>
                    onUpdateProfile({
                      ...activeProfile,
                      serviceAnimal: e.target.checked,
                    })
                  }
                  className="w-4 h-4 rounded border-slate-500 text-teal-700"
                />
                <span>Service animal</span>
              </label>
            </div>

            <div>
              <label
                htmlFor="edit-prof-width"
                className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1"
              >
                Wheelchair Width (cm)
              </label>
              <input
                id="edit-prof-width"
                type="number"
                inputMode="numeric"
                min={45}
                max={110}
                value={activeProfile.wheelchairWidthCm ?? ''}
                placeholder="e.g. 66"
                onChange={(e) =>
                  onUpdateProfile(
                    {
                      ...activeProfile,
                      wheelchairWidthCm: e.target.value
                        ? Number(e.target.value)
                        : undefined,
                    },
                    { silent: true }
                  )
                }
                onBlur={() => onUpdateProfile(activeProfile)}
                className="w-full min-h-[44px] rounded-lg border border-slate-500 dark:border-slate-500 bg-white dark:bg-slate-800 px-3 py-2 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label
                htmlFor="edit-prof-weight"
                className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1"
              >
                Chair + Rider Weight (kg)
              </label>
              <input
                id="edit-prof-weight"
                type="number"
                inputMode="numeric"
                min={35}
                max={320}
                value={activeProfile.wheelchairWeightKg ?? ''}
                placeholder="e.g. 110"
                onChange={(e) =>
                  onUpdateProfile(
                    {
                      ...activeProfile,
                      wheelchairWeightKg: e.target.value
                        ? Number(e.target.value)
                        : undefined,
                    },
                    { silent: true }
                  )
                }
                onBlur={() => onUpdateProfile(activeProfile)}
                className="w-full min-h-[44px] rounded-lg border border-slate-500 dark:border-slate-500 bg-white dark:bg-slate-800 px-3 py-2 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100"
              />
            </div>

            <div className="sm:col-span-2 lg:col-span-4">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                <label
                  htmlFor="edit-prof-notes"
                  className="block text-xs font-semibold text-slate-800 dark:text-slate-200"
                >
                  Driver Care & Special Assistance Instructions
                </label>
                {onRequestFieldDictation && (
                  <button
                    type="button"
                    disabled={!sttSupported}
                    onClick={() =>
                      onRequestFieldDictation(
                        'assistance_notes',
                        'Special Assistance Notes'
                      )
                    }
                    className="min-h-[44px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-teal-700 dark:border-teal-500 bg-teal-50 dark:bg-teal-950/60 text-xs font-semibold text-teal-950 dark:text-teal-100 disabled:opacity-50"
                  >
                    <Mic className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Dictate Notes</span>
                  </button>
                )}
              </div>
              <input
                id="edit-prof-notes"
                type="text"
                value={activeProfile.notes}
                aria-describedby="edit-prof-notes-hint"
                onChange={(e) =>
                  onUpdateProfile(
                    { ...activeProfile, notes: e.target.value },
                    { silent: true }
                  )
                }
                onBlur={() => onUpdateProfile(activeProfile)}
                className="w-full min-h-[44px] rounded-lg border border-slate-500 dark:border-slate-500 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
              />
              <p
                id="edit-prof-notes-hint"
                className="text-xs text-slate-600 dark:text-slate-300 mt-1"
              >
                Changes attach to the active mobility profile when you move out
                of this field.
              </p>
            </div>
          </div>
        )}

        {/* Consented Caregiver Linking & Hospital Authorization Drawer */}
        {consentDrawerOpen && (
          <div className="mt-5 pt-5 border-t border-slate-200 dark:border-slate-800 grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Caregiver Links */}
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-300 dark:border-slate-700 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                    Consented Caregiver Links ({activeProfile.name})
                  </h2>
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    Caregivers can only manage rides after claiming your invite
                    code and receiving approval.
                  </p>
                </div>
                {onCreateCaregiverInvite && (
                  <button
                    type="button"
                    onClick={async () => {
                      const created = await onCreateCaregiverInvite(
                        activeProfile.id,
                        activeProfile.name
                      );
                      setInviteStatusMsg(
                        `Generated invite code ${created.inviteCode} for ${activeProfile.name}.`
                      );
                    }}
                    className="min-h-[44px] px-3 py-1.5 rounded-lg bg-[#0F2942] dark:bg-teal-700 text-white text-xs font-semibold hover:bg-slate-800"
                  >
                    Generate Caregiver Invite
                  </button>
                )}
              </div>

              {onClaimCaregiverInvite && (
                <div className="flex flex-col sm:flex-row gap-2">
                  <label htmlFor="claim-cg-code" className="sr-only">
                    Claim caregiver invite code
                  </label>
                  <input
                    id="claim-cg-code"
                    type="text"
                    value={inviteClaimInput}
                    onChange={(e) => setInviteClaimInput(e.target.value)}
                    placeholder="Enter invite code (e.g. NIA-CG-...)"
                    className="flex-1 min-h-[44px] rounded-lg border border-slate-500 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-mono text-slate-900 dark:text-slate-100"
                  />
                  <button
                    type="button"
                    onClick={async () => {
                      const res = await onClaimCaregiverInvite(
                        inviteClaimInput.trim()
                      );
                      setInviteStatusMsg(res.message);
                      if (res.ok) setInviteClaimInput('');
                    }}
                    className="min-h-[44px] px-3.5 py-2 rounded-lg border border-slate-500 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-900 dark:text-white hover:bg-slate-100"
                  >
                    Claim Invite Code
                  </button>
                </div>
              )}

              {inviteStatusMsg && (
                <div
                  role="status"
                  className="p-2.5 rounded-lg bg-teal-50 dark:bg-teal-950/60 border border-teal-300 dark:border-teal-700 text-xs font-semibold text-teal-950 dark:text-teal-100"
                >
                  {inviteStatusMsg}
                </div>
              )}

              <div className="space-y-2">
                {caregiverLinks.length === 0 ? (
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    No caregiver invitations or active links yet.
                  </p>
                ) : (
                  caregiverLinks.map((lnk) => (
                    <div
                      key={lnk.inviteCode}
                      className="p-3 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 flex flex-wrap items-center justify-between gap-2 text-xs"
                    >
                      <div>
                        <div className="font-semibold text-slate-900 dark:text-white">
                          {lnk.riderName} ·{' '}
                          {lnk.caregiverName || 'Awaiting caregiver claim'}
                        </div>
                        <div className="font-mono text-slate-600 dark:text-slate-300">
                          Code: {lnk.inviteCode} · Status: {lnk.status}
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            if (navigator.clipboard?.writeText) {
                              navigator.clipboard
                                .writeText(lnk.inviteCode)
                                .catch(() => {});
                            }
                            setCopiedCode(lnk.inviteCode);
                            window.setTimeout(() => setCopiedCode(null), 2000);
                          }}
                          className="min-h-[44px] px-2.5 py-1 rounded-md border border-slate-500 text-xs font-semibold text-slate-800 dark:text-slate-100 inline-flex items-center gap-1"
                        >
                          <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>
                            {copiedCode === lnk.inviteCode ? 'Copied' : 'Copy'}
                          </span>
                        </button>
                        {onRespondToCaregiverLink &&
                          lnk.status === 'requested' &&
                          lnk.caregiverUid && (
                            <button
                              type="button"
                              onClick={() =>
                                onRespondToCaregiverLink(
                                  lnk.inviteCode,
                                  'approved'
                                )
                              }
                              className="min-h-[44px] px-2.5 py-1 rounded-md bg-teal-700 text-white text-xs font-semibold"
                            >
                              Approve
                            </button>
                          )}
                        {onRespondToCaregiverLink &&
                          lnk.status !== 'revoked' && (
                            <button
                              type="button"
                              onClick={() =>
                                onRespondToCaregiverLink(
                                  lnk.inviteCode,
                                  'revoked'
                                )
                              }
                              className="min-h-[44px] px-2.5 py-1 rounded-md border border-red-500 text-red-700 dark:text-red-300 text-xs font-semibold"
                            >
                              Revoke
                            </button>
                          )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Hospital Consent Grants */}
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-300 dark:border-slate-700 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                    Hospital Referral Consent Codes
                  </h2>
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    Share a short-lived code with your physiotherapist or clinic
                    to attach your profile to a hospital referral.
                  </p>
                </div>
                {onIssueHospitalConsent && (
                  <button
                    type="button"
                    onClick={() =>
                      onIssueHospitalConsent(activeProfile.id, activeProfile.name)
                    }
                    className="min-h-[44px] px-3 py-1.5 rounded-lg bg-[#C2410C] text-white text-xs font-semibold hover:bg-[#9A3412] inline-flex items-center gap-1.5"
                  >
                    <KeyRound className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Issue Clinic Code</span>
                  </button>
                )}
              </div>

              <div className="space-y-2">
                {hospitalConsentGrants.length === 0 ? (
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    No active hospital consent codes issued yet.
                  </p>
                ) : (
                  hospitalConsentGrants.map((grant) => (
                    <div
                      key={grant.consentCode}
                      className="p-3 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 flex flex-wrap items-center justify-between gap-2 text-xs"
                    >
                      <div>
                        <div className="font-semibold text-slate-900 dark:text-white">
                          {grant.patientDisplayName}
                        </div>
                        <div className="font-mono text-teal-800 dark:text-teal-300 font-bold">
                          {grant.consentCode} ·{' '}
                          {grant.status === 'active' ? 'Active' : 'Revoked'}
                        </div>
                      </div>
                      {grant.status === 'active' && onRevokeHospitalConsent && (
                        <button
                          type="button"
                          onClick={() =>
                            onRevokeHospitalConsent(grant.consentCode)
                          }
                          className="min-h-[44px] px-2.5 py-1 rounded-md border border-red-500 text-red-700 dark:text-red-300 text-xs font-semibold"
                        >
                          Revoke
                        </button>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}
      </section>

      {/* 7-Step Accessible Booking Progress Bar & Mode Switch */}
      <nav
        aria-label="7-step ride booking navigation"
        className="nia-card rounded-2xl p-4 sm:p-5 nia-surface space-y-3"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#0F2942] dark:text-teal-300">
            <ListChecks className="w-4 h-4" aria-hidden="true" />
            <span>
              Simple 7-Step Booking Flow{' '}
              {guidedMode ? `(Step ${activeStep} of 7)` : '(All steps visible)'}
            </span>
          </div>
          <button
            type="button"
            aria-pressed={guidedMode}
            onClick={() => setGuidedMode((v) => !v)}
            className="min-h-[44px] px-3.5 py-2 rounded-lg border border-slate-500 dark:border-slate-500 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-700"
          >
            {guidedMode
              ? 'Show All Steps on One Page'
              : 'Use Focused Step-by-Step Mode'}
          </button>
        </div>

        <ol className="grid grid-cols-1 sm:grid-cols-4 lg:grid-cols-7 gap-2">
          {BOOKING_STEPS.map((st) => {
            const isCurrent = guidedMode && activeStep === st.id;
            return (
              <li key={st.id}>
                <button
                  type="button"
                  onClick={() => {
                    if (!guidedMode) setGuidedMode(true);
                    handleGoToStep(st.id);
                  }}
                  aria-current={isCurrent ? 'step' : undefined}
                  className={`w-full min-h-[44px] p-2 rounded-lg border text-left text-xs transition-colors ${
                    isCurrent
                      ? 'bg-[#0F2942] dark:bg-teal-700 border-[#0F2942] text-white font-semibold'
                      : 'bg-slate-50 dark:bg-slate-800/70 border-slate-400 dark:border-slate-600 text-slate-700 dark:text-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <span className="font-mono text-xs block opacity-90">
                    Step {st.id}
                  </span>
                  <span className="font-medium break-words">{st.title}</span>
                </button>
              </li>
            );
          })}
        </ol>
      </nav>

      {/* Main 2-column Booking & Attached Needs Split */}
      <form
        onSubmit={handleConfirmBooking}
        noValidate
        className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
      >
        <div
          ref={stepContainerRef}
          tabIndex={-1}
          aria-live="off"
          className="lg:col-span-12 focus:outline-3 focus:outline-[#c2410c] focus:outline-offset-4 dark:focus:outline-[#fb923c] rounded-2xl grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
        >
        {(!guidedMode || activeStep <= 5) && (
        <section
          aria-labelledby="booking-steps-heading"
          className={`${
            guidedMode && activeStep !== 4 ? 'lg:col-span-12' : 'lg:col-span-7'
          } nia-card rounded-2xl p-6 sm:p-7 space-y-6 nia-surface`}
        >
          <div>
            <h2
              id="booking-steps-heading"
              className="font-display text-lg font-bold text-slate-900 dark:text-white"
            >
              {guidedMode
                ? `Step ${activeStep} of 7: ${
                    BOOKING_STEPS.find((s) => s.id === activeStep)?.title ?? ''
                  }`
                : isSimplified
                ? 'Quick Accessible Trip Details'
                : 'Steps 1–5: Pickup, Destination, Schedule & Partner'}
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-300 nia-muted mt-0.5">
              {bookedByRole === 'Caregiver'
                ? `Booking on behalf of ${activeProfile.name}. Caregiver alerts will notify you on arrival and drop-off.`
                : `Booking for ${activeProfile.name}.`}
            </p>
          </div>

          {/* Step 1: Pickup Location */}
          {showStep(1) && (
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-300 dark:border-slate-700 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label
                  htmlFor="booking-pickup-select"
                  className="block text-xs font-bold text-slate-900 dark:text-white"
                >
                  Step 1 · Pickup Location (Nairobi Corridor)
                </label>
                {onRequestFieldDictation && (
                  <button
                    type="button"
                    disabled={!sttSupported}
                    onClick={() =>
                      onRequestFieldDictation('pickup', 'Pickup Location')
                    }
                    className="min-h-[44px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-teal-700 dark:border-teal-500 bg-teal-50 dark:bg-teal-950/60 text-xs font-semibold text-teal-950 dark:text-teal-100 disabled:opacity-50"
                  >
                    <Mic className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Dictate Pickup</span>
                  </button>
                )}
              </div>
              <select
                id="booking-pickup-select"
                value={pickup}
                onChange={(e) => setPickup(e.target.value)}
                className="w-full min-h-[44px] rounded-lg border border-slate-500 dark:border-slate-500 bg-white dark:bg-slate-900 px-3 py-2.5 text-sm text-slate-900 dark:text-slate-100"
              >
                {NAIROBI_CORRIDORS.map((c) => (
                  <option key={c.label} value={c.label}>
                    {c.label} (~{c.distanceKm} km)
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Step 2: Destination & Drop-Off Point */}
          {showStep(2) && (
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-300 dark:border-slate-700 space-y-3">
              {destinationError && (
                <div
                  ref={destinationErrorRef}
                  id="booking-dest-error"
                  role="alert"
                  tabIndex={-1}
                  className="p-3 rounded-lg bg-red-50 dark:bg-red-950/60 border border-red-400 dark:border-red-600 text-xs font-semibold text-red-900 dark:text-red-100 focus:outline-3 focus:outline-[#c2410c] focus:outline-offset-2 dark:focus:outline-[#fb923c]"
                >
                  {destinationError}
                </div>
              )}
              <div>
                <label
                  htmlFor="booking-dest-select"
                  className="block text-xs font-bold text-slate-900 dark:text-white mb-1"
                >
                  Step 2 · Destination (Audited Accessible Places — Required)
                </label>
                <select
                  id="booking-dest-select"
                  value={matchedDestinationPlace?.id ?? ''}
                  aria-describedby={destinationError ? 'booking-dest-error' : undefined}
                  onChange={(e) => {
                    if (e.target.value)
                      handleDestinationPickFromPlace(e.target.value);
                  }}
                  className="w-full min-h-[44px] rounded-lg border border-slate-500 dark:border-slate-500 bg-white dark:bg-slate-900 px-3 py-2.5 text-sm text-slate-900 dark:text-slate-100"
                >
                  <option value="">Choose an audited Nairobi place...</option>
                  {places.map((p) => {
                    const statusLabel =
                      p.verificationState === 'confirmed'
                        ? 'Confirmed'
                        : p.verificationState === 'reported'
                        ? 'Reported by users'
                        : 'Not confirmed';
                    return (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.neighborhood}) — [{statusLabel}]
                      </option>
                    );
                  })}
                </select>
                <div className="mt-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                    <label
                      htmlFor="booking-custom-dest"
                      className="block text-xs font-semibold text-slate-800 dark:text-slate-200"
                    >
                      Custom Destination Address (Required if not listed above)
                    </label>
                    {onRequestFieldDictation && (
                      <button
                        type="button"
                        disabled={!sttSupported}
                        onClick={() =>
                          onRequestFieldDictation(
                            'destination',
                            'Custom Destination Address'
                          )
                        }
                        className="min-h-[44px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-teal-700 dark:border-teal-500 bg-teal-50 dark:bg-teal-950/60 text-xs font-semibold text-teal-950 dark:text-teal-100 disabled:opacity-50"
                      >
                        <Mic className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Dictate Destination</span>
                      </button>
                    )}
                  </div>
                  <input
                    id="booking-custom-dest"
                    type="text"
                    required
                    aria-required="true"
                    aria-invalid={Boolean(destinationError)}
                    aria-describedby={destinationError ? 'booking-dest-error' : undefined}
                    value={destination}
                    onChange={(e) => {
                      const nextVal = e.target.value;
                      setDestination(nextVal);
                      if (
                        lastPlaceDropOffRef.current &&
                        dropOffNote === lastPlaceDropOffRef.current
                      ) {
                        setDropOffNote('');
                        lastPlaceDropOffRef.current = '';
                      }
                      if (destinationError) setDestinationError(null);
                      onClearPreselectedPlace();
                    }}
                    placeholder="Type any Nairobi hospital, office, or street address..."
                    className="w-full min-h-[44px] rounded-lg border border-slate-500 dark:border-slate-500 bg-white dark:bg-slate-900 px-3 py-2.5 text-sm text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                  Selected destination:{' '}
                  <strong>{destination.trim() || 'Not set yet'}</strong>
                  {matchedDestinationPlace && (
                    <span className="ml-2 font-semibold">
                      (
                      {matchedDestinationPlace.verificationState === 'confirmed'
                        ? 'Confirmed accessible'
                        : matchedDestinationPlace.verificationState === 'reported'
                        ? 'Reported by users'
                        : 'Not confirmed'}
                      )
                    </span>
                  )}
                </div>

                {matchedDestinationPlace &&
                  (matchedDestinationPlace.verificationState ===
                    'not_confirmed' ||
                    matchedDestinationPlace.attributes.dropOffBay === false) && (
                    <div
                      role="alert"
                      className="mt-2.5 p-3 rounded-lg bg-amber-50 dark:bg-amber-950/60 border border-amber-400 dark:border-amber-600 text-xs text-amber-950 dark:text-amber-100"
                    >
                      <strong>Accessibility Verification Warning:</strong>{' '}
                      {matchedDestinationPlace.verificationState ===
                      'not_confirmed'
                        ? 'This venue’s step-free entrance and drop-off bay have not been confirmed yet.'
                        : 'This venue is listed without a dedicated off-street accessible drop-off bay.'}{' '}
                      Specify exact gate or kerb instructions below so your driver
                      can assist safely.
                    </div>
                  )}
              </div>

              {(!isSimplified ||
                matchedDestinationPlace?.verificationState === 'not_confirmed' ||
                Boolean(dropOffNote.trim())) && (
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                    <label
                      htmlFor="booking-dropoff-input"
                      className="block text-xs font-semibold text-slate-800 dark:text-slate-200"
                    >
                      Additional Driver Instructions / Accessible Parking & Drop-Off Point
                    </label>
                    {onRequestFieldDictation && (
                      <button
                        type="button"
                        disabled={!sttSupported}
                        onClick={() =>
                          onRequestFieldDictation(
                            'driver_instructions',
                            'Additional Driver Instructions'
                          )
                        }
                        className="min-h-[44px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-teal-700 dark:border-teal-500 bg-teal-50 dark:bg-teal-950/60 text-xs font-semibold text-teal-950 dark:text-teal-100 disabled:opacity-50"
                      >
                        <Mic className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Dictate Instructions</span>
                      </button>
                    )}
                  </div>
                  <input
                    id="booking-dropoff-input"
                    type="text"
                    value={dropOffNote}
                    onChange={(e) => setDropOffNote(e.target.value)}
                    className="w-full min-h-[44px] rounded-lg border border-slate-500 dark:border-slate-500 bg-white dark:bg-slate-900 px-3 py-2.5 text-sm text-slate-900 dark:text-slate-100"
                    placeholder="e.g. Physio Block Canopy Bay step-free entrance"
                  />
                </div>
              )}
            </div>
          )}

          {/* Step 3: Schedule Mode */}
          {showStep(3) && (
            <fieldset className="space-y-3">
              <legend className="text-xs font-bold text-slate-900 dark:text-white">
                Step 3 · Immediate or Scheduled Ride
              </legend>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5 p-1 bg-slate-100 dark:bg-slate-800 border border-slate-400 dark:border-slate-600 rounded-xl">
                {[
                  { id: 'on_demand', label: 'On-Demand Now' },
                  { id: 'one_off', label: 'Scheduled One-Off' },
                  { id: 'recurring', label: 'Recurring Schedule' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={scheduleType === opt.id}
                    onClick={() => setScheduleType(opt.id as ScheduleType)}
                    className={`py-2.5 px-3 min-h-[44px] rounded-lg text-xs font-semibold transition-all ${
                      scheduleType === opt.id
                        ? 'bg-[#0F2942] dark:bg-teal-700 text-white shadow-xs'
                        : 'text-slate-700 dark:text-slate-200 hover:text-slate-950'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              {scheduleType !== 'on_demand' && (
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-3">
                  {scheduleType === 'recurring' && (
                    <fieldset>
                      <legend className="text-xs font-semibold text-slate-800 dark:text-slate-200 mb-2">
                        Select Recurring Days (e.g. Tue & Thu Physio or Mon–Fri
                        Commute)
                      </legend>
                      <div className="flex flex-wrap gap-2">
                        {WEEKDAYS.map((day) => {
                          const active = recurringDays.includes(day);
                          return (
                            <button
                              key={day}
                              type="button"
                              aria-pressed={active}
                              onClick={() => toggleDay(day)}
                              className={`min-h-[44px] px-3.5 py-2 rounded-lg text-xs font-semibold border transition-colors ${
                                active
                                  ? 'bg-teal-700 text-white border-teal-800'
                                  : 'bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 border-slate-500 dark:border-slate-500 hover:bg-slate-100'
                              }`}
                            >
                              {day}
                            </button>
                          );
                        })}
                      </div>
                    </fieldset>
                  )}

                  <div className="flex flex-wrap items-center gap-4">
                    <div>
                      <label
                        htmlFor="booking-timeslot"
                        className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1"
                      >
                        Pickup Time
                      </label>
                      <select
                        id="booking-timeslot"
                        value={timeSlot}
                        onChange={(e) => setTimeSlot(e.target.value)}
                        className="min-h-[44px] rounded-lg border border-slate-500 dark:border-slate-500 bg-white dark:bg-slate-900 px-3 py-2 text-sm font-mono text-slate-900 dark:text-slate-100"
                      >
                        <option value="07:30 AM">07:30 AM</option>
                        <option value="08:00 AM">08:00 AM</option>
                        <option value="09:00 AM">09:00 AM (Physio)</option>
                        <option value="10:30 AM">10:30 AM</option>
                        <option value="02:00 PM">02:00 PM</option>
                        <option value="04:30 PM">04:30 PM</option>
                      </select>
                    </div>
                    <div className="text-xs text-teal-800 dark:text-teal-300 font-semibold pt-4">
                      Includes{' '}
                      {Math.round(selectedPartner.scheduledDiscountRate * 100)}%
                      predictable schedule discount.
                    </div>
                  </div>
                </div>
              )}
            </fieldset>
          )}

          {/* Step 4 Note (points to Attached Needs Review panel on right) */}
          {showStep(4) && guidedMode && (
            <div className="p-4 rounded-xl bg-teal-50 dark:bg-teal-950/50 border border-teal-200 dark:border-teal-800 text-xs text-teal-950 dark:text-teal-100 space-y-2">
              <div className="font-bold">
                Step 4 · Review Attached Mobility Requirements for{' '}
                {activeProfile.name}
              </div>
              <p>
                Confirm the equipment, transfer help, boarding buffer, and
                communication needs shown in the Attached Requirements panel, or
                click “Edit Needs” at the top to adjust before dispatch.
              </p>
            </div>
          )}

          {/* Step 5: Verified Partner Selection */}
          {showStep(5) && !isSimplified && (
            <fieldset>
              <legend className="text-xs font-bold text-slate-900 dark:text-white mb-2">
                Step 5 · Suitable Drivers & Verified Transport Partners
              </legend>
              {partnerError && (
                <div
                  ref={partnerErrorRef}
                  role="alert"
                  tabIndex={-1}
                  className="mb-3 p-3 rounded-lg bg-red-50 dark:bg-red-950/60 border border-red-400 dark:border-red-600 text-xs font-semibold text-red-900 dark:text-red-100"
                >
                  {partnerError}
                </div>
              )}
              <div className="space-y-2.5">
                {TRANSPORT_PARTNERS.map((partner) => {
                  const isSelected = partner.id === selectedPartnerId;
                  const suit = evaluateVehicleSuitability(activeProfile, partner);
                  return (
                    <button
                      key={partner.id}
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => {
                        setSelectedPartnerId(partner.id);
                        setPartnerError(null);
                      }}
                      className={`w-full min-h-[56px] p-4 rounded-xl border text-left transition-colors ${
                        !suit.compatible
                          ? 'border-red-300 dark:border-red-800 bg-red-50/40 dark:bg-red-950/20'
                          : isSelected
                          ? 'border-[#0F2942] dark:border-teal-400 bg-teal-50/70 dark:bg-teal-950/60 ring-1 ring-[#0F2942]/20'
                          : 'border-slate-400 dark:border-slate-600 hover:border-slate-500 bg-white dark:bg-slate-900'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="text-sm font-semibold text-slate-900 dark:text-white">
                          {partner.name}
                        </div>
                        <div className="text-xs font-mono tabular-nums text-slate-700 dark:text-slate-300">
                          {partner.verifiedVehicles} vehicles ·{' '}
                          {partner.rating.toFixed(1)} ★
                        </div>
                      </div>
                      <div className="text-xs text-slate-600 dark:text-slate-300 nia-muted mt-1">
                        {partner.fleetSummary} · Door {partner.doorWidthCm} cm ·
                        Lift{' '}
                        {partner.maxLiftKg > 0
                          ? `${partner.maxLiftKg} kg`
                          : 'Ramp only'}
                      </div>
                      <div className="mt-1.5 text-xs space-y-1">
                        {suit.compatible ? (
                          <span className="text-teal-800 dark:text-teal-300 font-semibold block">
                            Full multi-attribute match ({suit.scoreLabel}): Door
                            clearance, ramp/lift, straps, and escort capacity
                            verified
                          </span>
                        ) : (
                          <span className="text-red-800 dark:text-red-300 font-semibold block">
                            Incompatible: {suit.issues.join(' ')}
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </fieldset>
          )}
        </section>
        )}

        {/* Right Summary: Step 4 Attached Needs + Step 6 Fare/Payment + Step 7 Confirmation */}
        {(!guidedMode || activeStep === 4 || activeStep >= 6) && (
        <div
          className={`${
            guidedMode && activeStep >= 6 ? 'lg:col-span-12' : 'lg:col-span-5'
          } space-y-5`}
        >
          {(!guidedMode || activeStep === 4) && (
          <section
            aria-labelledby="booking-attached-heading"
            className="bg-[#0F2942] text-white rounded-2xl p-6 sm:p-7 space-y-4 shadow-sm border border-slate-800"
          >
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-700">
              <div>
                <div className="text-xs text-teal-300 font-semibold">
                  Step 4 · Attached to Ride Request
                </div>
                <h2
                  id="booking-attached-heading"
                  className="font-display text-lg font-bold mt-0.5"
                >
                  {activeProfile.name} ({activeProfile.age} yrs)
                </h2>
              </div>
              <ShieldCheck
                className="w-5 h-5 text-teal-300 shrink-0"
                aria-hidden="true"
              />
            </div>

            {activeProfile.communicationMode === 'text_only_no_calls' && (
              <div className="p-3 rounded-lg bg-amber-500/20 border border-amber-300/60 flex items-start gap-2.5 text-amber-100 text-xs">
                <AlertCircle
                  className="w-4 h-4 shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <span>
                  <strong className="font-semibold">
                    TEXT ONLY — NO CALLS:
                  </strong>{' '}
                  Driver screen shows a prominent written-only flag. No voice
                  calls needed.
                </span>
              </div>
            )}

            <dl className="space-y-2.5 text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-slate-300">Support Profile</dt>
                <dd className="font-medium text-right">
                  {getCategoryLabel(activeProfile.category)}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-slate-300">Mobility Aid</dt>
                <dd className="font-medium text-right">
                  {getWheelchairLabel(activeProfile.wheelchairType)}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-slate-300">Vehicle Access</dt>
                <dd className="font-medium text-right">
                  {getRampLabel(activeProfile.rampOrLift)}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-slate-300">Transfer Help</dt>
                <dd className="font-medium text-right">
                  {getTransferLabel(activeProfile.transferHelp)}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-slate-300">4-Point Straps</dt>
                <dd className="font-medium text-right">
                  {activeProfile.securingStraps ? 'Required' : 'Not required'}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-slate-300">Extra Boarding Buffer</dt>
                <dd className="font-mono font-medium tabular-nums text-right">
                  +{activeProfile.extraBoardingMinutes} mins
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-slate-300">Escort / Service Animal</dt>
                <dd className="font-medium text-right">
                  {activeProfile.escortCount} escort ·{' '}
                  {activeProfile.serviceAnimal
                    ? 'Guide dog aboard'
                    : 'No service animal'}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-slate-300">Communication</dt>
                <dd className="font-medium text-right text-teal-200">
                  {getCommunicationLabel(activeProfile.communicationMode)}
                </dd>
              </div>
            </dl>

            <div className="pt-3 border-t border-slate-700 text-xs text-slate-200 leading-relaxed">
              {activeProfile.notes}
            </div>
          </section>
          )}

          {/* Step 6 & 7: Transparent Fare Breakdown & Confirmation */}
          {(!guidedMode || activeStep >= 6) && (
          <section
            aria-labelledby="booking-fare-heading"
            className="nia-card rounded-2xl p-6 sm:p-7 space-y-4 nia-surface"
          >
            <div className="flex items-center justify-between">
              <h2
                id="booking-fare-heading"
                className="font-display text-base font-bold text-slate-900 dark:text-white"
              >
                {guidedMode && activeStep === 7
                  ? 'Step 7 · Review & Confirm Booking'
                  : 'Step 6 · Fare Estimate & Payment'}
              </h2>
              <span className="font-mono text-xs text-slate-600 dark:text-slate-300 tabular-nums">
                ~{pickupCorridor.distanceKm} km
              </span>
            </div>

            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-600 dark:text-slate-300 nia-muted">
                  Base corridor fare
                </span>
                <span className="font-mono tabular-nums text-slate-900 dark:text-white">
                  {formatKes(fareBreakdown.baseFareKes)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600 dark:text-slate-300 nia-muted">
                  Accessibility premium (
                  {Math.round(selectedPartner.accessibilityPremiumRate * 100)}%)
                </span>
                <span className="font-mono tabular-nums text-slate-900 dark:text-white">
                  +{formatKes(fareBreakdown.accessibilityPremiumKes)}
                </span>
              </div>
              {fareBreakdown.scheduleDiscountKes > 0 && (
                <div className="flex justify-between text-teal-800 dark:text-teal-300">
                  <span>Scheduled / recurring savings</span>
                  <span className="font-mono tabular-nums font-semibold">
                    −{formatKes(fareBreakdown.scheduleDiscountKes)}
                  </span>
                </div>
              )}
              <div className="pt-3 border-t border-slate-200 dark:border-slate-700 flex justify-between items-baseline">
                <span className="font-semibold text-slate-900 dark:text-white">
                  Total Per Trip
                </span>
                <span className="font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
                  {formatKes(fareBreakdown.totalKes)}
                </span>
              </div>
              <div className="text-xs text-slate-600 dark:text-slate-300 nia-muted">
                Standard ride-hail benchmark:{' '}
                {formatKes(fareBreakdown.standardRideHailBenchmarkKes)}{' '}
                (untrained, no ramp).
              </div>
            </div>

            {/* Payments Section (M-Pesa Demo Simulation) */}
            <div className="pt-4 border-t border-slate-200 dark:border-slate-700 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Smartphone
                    className="w-4 h-4 text-teal-700 dark:text-teal-400"
                    aria-hidden="true"
                  />
                  <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                    Payment Method (Demo Simulation)
                  </h3>
                </div>
                <div
                  role="group"
                  aria-label="Choose payment method"
                  className="flex flex-wrap items-center gap-1 p-0.5 bg-slate-100 dark:bg-slate-800 border border-slate-400 dark:border-slate-600 rounded-lg"
                >
                  <button
                    type="button"
                    aria-pressed={paymentMethod === 'mpesa'}
                    onClick={() => {
                      setPaymentMethod('mpesa');
                      setPaymentError(null);
                    }}
                    className={`px-3 py-1.5 min-h-[44px] rounded-md text-xs font-semibold transition-colors ${
                      paymentMethod === 'mpesa'
                        ? 'bg-[#0F2942] dark:bg-teal-700 text-white'
                        : 'text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    M-Pesa
                  </button>
                  <button
                    type="button"
                    aria-pressed={paymentMethod === 'corporate_invoice'}
                    onClick={() => {
                      setPaymentMethod('corporate_invoice');
                      setPaymentError(null);
                    }}
                    className={`px-3 py-1.5 min-h-[44px] rounded-md text-xs font-semibold transition-colors ${
                      paymentMethod === 'corporate_invoice'
                        ? 'bg-[#0F2942] dark:bg-teal-700 text-white'
                        : 'text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    Employer Pass
                  </button>
                </div>
              </div>

              {paymentMethod === 'mpesa' ? (
                <div className="space-y-3">
                  <div>
                    <label
                      htmlFor="mpesa-phone-input"
                      className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1"
                    >
                      M-Pesa Phone Number (No real charge in demo)
                    </label>
                    <div className="flex flex-col sm:flex-row gap-2">
                      <input
                        id="mpesa-phone-input"
                        type="tel"
                        inputMode="tel"
                        autoComplete="tel"
                        value={mpesaPhone}
                        disabled={paymentStatus === 'processing'}
                        aria-invalid={Boolean(paymentError)}
                        aria-describedby={
                          paymentError ? 'mpesa-payment-error' : undefined
                        }
                        onChange={(e) => {
                          setMpesaPhone(e.target.value);
                          setPaymentError(null);
                          if (paymentStatus === 'paid') {
                            setPaymentStatus('idle');
                            setConfirmedPayment(null);
                          }
                        }}
                        placeholder="0722 391 045"
                        className="flex-1 min-h-[44px] rounded-lg border border-slate-500 dark:border-slate-500 bg-white dark:bg-slate-800 px-3 py-2 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100"
                      />
                      <button
                        type="button"
                        disabled={
                          paymentStatus === 'processing' ||
                          paymentStatus === 'paid'
                        }
                        onClick={handleSimulateMpesaPayment}
                        className={`min-h-[44px] px-4 py-2 rounded-lg text-xs font-semibold transition-colors shrink-0 inline-flex items-center justify-center gap-1.5 ${
                          paymentStatus === 'paid'
                            ? 'bg-teal-50 dark:bg-teal-950/60 border border-teal-400 dark:border-teal-600 text-teal-900 dark:text-teal-200'
                            : paymentStatus === 'processing'
                            ? 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 cursor-wait'
                            : 'bg-teal-700 text-white hover:bg-teal-800'
                        }`}
                      >
                        {paymentStatus === 'processing' && (
                          <Loader2
                            className="w-3.5 h-3.5 animate-spin"
                            aria-hidden="true"
                          />
                        )}
                        {paymentStatus === 'paid' && (
                          <CheckCircle2
                            className="w-3.5 h-3.5"
                            aria-hidden="true"
                          />
                        )}
                        <span>
                          {paymentStatus === 'processing'
                            ? 'Prompt Sent...'
                            : paymentStatus === 'paid'
                            ? 'Demo Paid'
                            : `Pay ${formatKes(fareBreakdown.totalKes)} (Demo)`}
                        </span>
                      </button>
                    </div>
                  </div>

                  {paymentStatus === 'processing' && (
                    <div
                      role="status"
                      className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-xs text-slate-800 dark:text-slate-200"
                    >
                      Simulating M-Pesa{' '}
                      <abbr title="SIM Toolkit">STK</abbr> prompt to{' '}
                      <span className="font-mono font-semibold">
                        {mpesaPhone}
                      </span>{' '}
                      for {formatKes(fareBreakdown.totalKes)}...
                    </div>
                  )}

                  {paymentStatus === 'paid' && confirmedPayment && (
                    <div
                      role="status"
                      className="p-3 rounded-lg bg-teal-50 dark:bg-teal-950/60 border border-teal-400 dark:border-teal-700 text-xs text-teal-950 dark:text-teal-100 space-y-1"
                    >
                      <div className="font-semibold flex items-center justify-between gap-2">
                        <span>Demo M-Pesa Authorization Recorded</span>
                        <span className="font-mono tabular-nums">
                          Ref {confirmedPayment.transactionRef}
                        </span>
                      </div>
                      <div className="font-mono tabular-nums">
                        {formatKes(confirmedPayment.paidAmountKes)} ·{' '}
                        {confirmedPayment.mpesaPhone} ·{' '}
                        {confirmedPayment.paidAt}
                      </div>
                    </div>
                  )}

                  {paymentError && (
                    <div
                      ref={paymentErrorRef}
                      id="mpesa-payment-error"
                      role="alert"
                      tabIndex={-1}
                      className="p-3 rounded-lg bg-red-50 dark:bg-red-950/60 border border-red-400 dark:border-red-600 text-xs font-semibold text-red-900 dark:text-red-100 focus:outline-3 focus:outline-[#c2410c] focus:outline-offset-2 dark:focus:outline-[#fb923c]"
                    >
                      {paymentError}
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-3">
                  <div>
                    <label
                      htmlFor="employer-pass-code-input"
                      className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1"
                    >
                      Employer Commute Pass Code (e.g. NIA-EMP-01)
                    </label>
                    <div className="flex flex-col sm:flex-row gap-2">
                      <input
                        id="employer-pass-code-input"
                        type="text"
                        value={passCodeInput}
                        onChange={(e) => {
                          setPassCodeInput(e.target.value);
                          setVerifiedPass(null);
                          setPaymentError(null);
                        }}
                        placeholder="NIA-EMP-01"
                        className="flex-1 min-h-[44px] rounded-lg border border-slate-500 dark:border-slate-500 bg-white dark:bg-slate-800 px-3 py-2 text-sm font-mono uppercase text-slate-900 dark:text-slate-100"
                      />
                      <button
                        type="button"
                        disabled={verifyingPass}
                        onClick={handleVerifyEmployerPass}
                        className="min-h-[44px] px-4 py-2 rounded-lg bg-[#0F2942] dark:bg-teal-700 text-white text-xs font-semibold hover:bg-slate-800 shrink-0"
                      >
                        {verifyingPass ? 'Checking...' : 'Verify Pass'}
                      </button>
                    </div>
                  </div>

                  {verifiedPass && (
                    <div
                      role="status"
                      className="p-3 rounded-lg bg-teal-50 dark:bg-teal-950/60 border border-teal-400 dark:border-teal-700 text-xs text-teal-950 dark:text-teal-100"
                    >
                      <strong>Pass Verified ({verifiedPass.passCode}):</strong>{' '}
                      {verifiedPass.employeeName} · {verifiedPass.department} ·
                      Monthly cap {formatKes(verifiedPass.monthlyPassKes)}
                    </div>
                  )}

                  {paymentError && (
                    <div
                      ref={paymentErrorRef}
                      id="mpesa-payment-error"
                      role="alert"
                      tabIndex={-1}
                      className="p-3 rounded-lg bg-red-50 dark:bg-red-950/60 border border-red-400 dark:border-red-600 text-xs font-semibold text-red-900 dark:text-red-100 focus:outline-3 focus:outline-[#c2410c] focus:outline-offset-2 dark:focus:outline-[#fb923c]"
                    >
                      {paymentError}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Step 7: Booking Confirmation */}
            {(!guidedMode || activeStep === 7) && (
            <div className="pt-2 space-y-2">
              <div className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Step 7 · Booking Confirmation ({pickup.split('(')[0].trim()} →{' '}
                {destination.trim() || 'Destination required'})
              </div>
              <button
                type="submit"
                className="w-full min-h-[48px] py-3 px-4 rounded-lg bg-[#C2410C] text-white text-sm font-semibold hover:bg-[#9A3412] transition-colors flex items-center justify-center gap-2"
              >
                {scheduleType === 'recurring' ? (
                  <Calendar className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                )}
                <span>
                  {scheduleType === 'recurring'
                    ? `Confirm Recurring ${
                        recurringDays.join(' & ') || 'Tue & Thu'
                      } Schedule`
                    : scheduleType === 'one_off'
                    ? 'Confirm Scheduled Accessible Ride'
                    : 'Send On-Demand Request to Partner'}
                </span>
              </button>
              <button
                type="button"
                onClick={() =>
                  setBookingConfirmModal(buildConfirmSummary('cancel_draft'))
                }
                className="w-full min-h-[44px] py-2 px-4 rounded-lg border border-slate-500 dark:border-slate-500 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors flex items-center justify-center gap-1.5"
              >
                <XCircle className="w-4 h-4 text-red-700 dark:text-red-400" aria-hidden="true" />
                <span>Cancel / Reset Booking Draft</span>
              </button>
            </div>
            )}

            <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 justify-center">
              {bookedByRole === 'Caregiver' ? (
                <>
                  <HeartHandshake
                    className="w-4 h-4 text-teal-700 dark:text-teal-400"
                    aria-hidden="true"
                  />
                  <span>
                    Caregiver visual arrival & drop-off alerts enabled
                    automatically
                  </span>
                </>
              ) : (
                <>
                  <UserCheck
                    className="w-4 h-4 text-teal-700 dark:text-teal-400"
                    aria-hidden="true"
                  />
                  <span>Profile needs attached before partner dispatch</span>
                </>
              )}
            </div>
          </section>
          )}
        </div>
        )}
        </div>

        {guidedMode && (
          <div className="lg:col-span-12 nia-card rounded-2xl p-4 sm:p-5 nia-surface flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              disabled={activeStep === 1}
              onClick={() => handleGoToStep(activeStep - 1)}
              className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-500 dark:border-slate-500 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-100 disabled:opacity-40"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Previous Step</span>
            </button>
            <span className="text-xs font-mono text-slate-700 dark:text-slate-200 tabular-nums">
              Step {activeStep} of 7
            </span>
            <button
              type="button"
              disabled={activeStep === 7}
              onClick={() => handleGoToStep(activeStep + 1)}
              className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0F2942] dark:bg-teal-700 text-white text-xs font-semibold disabled:opacity-40"
            >
              <span>Next Step</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        )}
      </form>

      <DictationReviewModal
        review={pendingDictation}
        corridorSuggestions={NAIROBI_CORRIDORS.map((c) => c.label)}
        onApply={(finalText, matchedCorridor) => {
          if (!pendingDictation) return;
          if (pendingDictation.targetField === 'pickup') {
            if (matchedCorridor) {
              setPickup(matchedCorridor);
            }
            if (
              !matchedCorridor ||
              finalText.toLowerCase() !== matchedCorridor.toLowerCase()
            ) {
              setDropOffNote((prev) =>
                prev.includes('Pickup note:')
                  ? finalText
                  : `Pickup note: ${finalText}${prev ? ` · ${prev}` : ''}`
              );
            }
            onNotifyVoiceAction?.(
              `Applied dictated pickup update (${
                matchedCorridor ?? 'pickup note'
              }).`
            );
          } else if (pendingDictation.targetField === 'destination') {
            setDestination(finalText);
            setDestinationError(null);
            onClearPreselectedPlace();
            onNotifyVoiceAction?.(`Applied destination: ${finalText}.`);
          } else if (pendingDictation.targetField === 'driver_instructions') {
            setDropOffNote(finalText);
            onNotifyVoiceAction?.('Applied dictated driver instructions.');
          } else if (pendingDictation.targetField === 'assistance_notes') {
            onUpdateProfile({ ...activeProfile, notes: finalText });
            onNotifyVoiceAction?.(
              `Saved updated special assistance notes for ${activeProfile.name}.`
            );
          }
          setPendingDictation(null);
        }}
        onRetryDictate={(targetField) => {
          const label = pendingDictation?.fieldLabel ?? 'field';
          setPendingDictation(null);
          onRequestFieldDictation?.(targetField, label);
        }}
        onClose={() => setPendingDictation(null)}
      />

      <BookingActionConfirmModal
        summary={bookingConfirmModal}
        onConfirmAction={() => {
          if (!bookingConfirmModal) return;
          const mode = bookingConfirmModal.mode;
          setBookingConfirmModal(null);
          if (mode === 'confirm_submit') {
            dispatchConfirmedBooking();
          } else {
            setPickup(
              defaultSchedulePreset?.pickup ?? 'Kilimani (Argwings Kodhek Rd)'
            );
            setDestination('');
            setDestinationError(null);
            setDropOffNote('');
            setPaymentStatus('idle');
            setConfirmedPayment(null);
            setPaymentError(null);
            onClearPreselectedPlace();
            handleGoToStep(1);
            onNotifyVoiceAction?.('Booking draft cleared back to defaults.');
          }
        }}
        onGoToDestinationStep={() => {
          setBookingConfirmModal(null);
          if (!guidedMode) setGuidedMode(true);
          handleGoToStep(2, 'booking-custom-dest');
        }}
        onGoToPaymentStep={() => {
          setBookingConfirmModal(null);
          if (!guidedMode) setGuidedMode(true);
          handleGoToStep(6, 'mpesa-phone-input');
        }}
        onClose={() => setBookingConfirmModal(null)}
      />
    </div>
  );
});

BookAndProfileView.displayName = 'BookAndProfileView';
