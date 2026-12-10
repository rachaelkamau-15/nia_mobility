export type WorkspaceView =
  | 'overview'
  | 'book'
  | 'tracking'
  | 'places'
  | 'driver'
  | 'employer'
  | 'hospital'
  | 'accessibility';

export type DisabilityCategory =
  | 'wheelchair'
  | 'blind_low_vision'
  | 'deaf_hard_of_hearing'
  | 'neurological_cp'
  | 'elderly_temporary';

export type CommunicationMode =
  | 'voice_and_text'
  | 'text_only_no_calls'
  | 'audio_announcements'
  | 'caregiver_primary';

export type TextScaleOption = 'standard' | 'large' | 'xlarge';

export interface AccessibilitySettings {
  textScale: TextScaleOption;
  highContrast: boolean;
  darkMode: boolean;
  reducedMotion: boolean;
  largeButtons: boolean;
  dyslexiaFont: boolean;
  simplifiedReading: boolean;
  increasedSpacing: boolean;
  visualCaptionsAndTextPref: boolean;
  voiceGuideEnabled: boolean;
  screenReaderMode?: boolean;
  highlightLinks?: boolean;
  hideImages?: boolean;
  largeCursor?: boolean;
  leftAlignText?: boolean;
}

export interface RideChatMessage {
  id: string;
  senderName: string;
  senderRole: 'Rider' | 'Caregiver' | 'Driver';
  text: string;
  timestamp: string;
  senderUid?: string;
}

export interface TrustedContact {
  id: string;
  ownerUid?: string;
  name: string;
  relationship: string;
  phone: string;
  notifyOnSos: boolean;
}

export interface CaregiverLink {
  inviteCode: string;
  riderUid: string;
  riderName: string;
  profileId: string;
  caregiverUid: string;
  caregiverName: string;
  relationshipLabel: string;
  status: 'pending' | 'requested' | 'approved' | 'revoked';
}

export interface MobilityProfile {
  id: string;
  ownerUid?: string;
  riderUid?: string;
  approvedCaregiverUids?: string[];
  name: string;
  age: number;
  relationship: string;
  avatar: string | null;
  category: DisabilityCategory;
  wheelchairType: 'none' | 'manual_folding' | 'power_wheelchair' | 'walker_cane';
  rampOrLift: 'none' | 'folding_ramp' | 'hydraulic_lift' | 'low_step_only';
  securingStraps: boolean;
  transferHelp: 'none' | 'kerbside_steady' | 'door_to_door_transfer';
  escortCount: number;
  serviceAnimal: boolean;
  communicationMode: CommunicationMode;
  extraBoardingMinutes: number;
  simplifiedFlow: boolean;
  wheelchairWidthCm?: number;
  wheelchairWeightKg?: number;
  notes: string;
}

export type VehicleCapabilityType =
  | 'hydraulic_lift_van'
  | 'folding_ramp_mpv'
  | 'step_free_sedan';

export interface VehicleCapabilitySpec {
  vehicleTypes: VehicleCapabilityType[];
  rampAvailable: boolean;
  hydraulicLiftAvailable: boolean;
  maxLiftKg: number;
  doorWidthCm: number;
  strapCount: number;
  maxEscortSeats: number;
  serviceAnimalOk: boolean;
  transferCertified: boolean;
}

export interface TransportPartner extends VehicleCapabilitySpec {
  id: string;
  name: string;
  neighborhood: string;
  fleetSummary: string;
  verifiedVehicles: number;
  verifiedDrivers: number;
  accessibilityPremiumRate: number;
  scheduledDiscountRate: number;
  rating: number;
  completedRides: number;
  specialty: string;
  sampleDriverName: string;
  sampleDriverPhone: string;
  sampleVehiclePlate: string;
  sampleVehicleModel: string;
}

export interface DriverProfile extends VehicleCapabilitySpec {
  uid: string;
  fullName: string;
  phone: string;
  partnerId: string;
  partnerName: string;
  licenseNumber: string;
  psvBadgeNumber: string;
  vehiclePlate: string;
  vehicleModel: string;
  vehicleColor: string;
  completedModuleIds: string[];
  quizScore: number;
  quizPassed: boolean;
  verified: boolean;
}

export type PlaceVerificationState = 'confirmed' | 'reported' | 'not_confirmed';

export interface PlaceAttributes {
  stepFreeEntrance: boolean | null;
  accessibleToilet: boolean | null;
  dropOffBay: boolean | null;
  liftAvailable: boolean | null;
  staffAssistance: boolean | null;
}

export interface PlaceCommunityReport {
  id: string;
  placeId: string;
  reporterUid: string;
  reportedDate: string;
  attributes: PlaceAttributes;
  dropOffNote: string;
  comment: string;
}

export interface AccessiblePlace {
  id: string;
  name: string;
  category: 'Hospital & Clinic' | 'Office & Bank' | 'Shopping & Dining' | 'Public Space';
  neighborhood: string;
  address: string;
  dropOffPoint: string;
  verificationState: PlaceVerificationState;
  verifiedBy: string;
  lastVerifiedDate: string;
  officialAuditDate?: string;
  latestReportDate?: string;
  reportCount: number;
  attributes: PlaceAttributes;
  notes: string;
  communityReports?: PlaceCommunityReport[];
}

export type RideStatus =
  | 'pending_partner'
  | 'driver_assigned'
  | 'en_route'
  | 'arrived_kerb'
  | 'boarding'
  | 'in_transit'
  | 'completed'
  | 'cancelled';

export type ScheduleType = 'on_demand' | 'one_off' | 'recurring';

export interface CaregiverAlert {
  id: string;
  timestamp: string;
  title: string;
  detail: string;
  channel:
    | 'SMS & App'
    | 'Text Only'
    | 'Audio & App'
    | 'Simulated SMS & App (Demo)'
    | 'Text Only (In-App)'
    | 'Audio & App (Demo)'
    | 'Simulated SOS (Demo)';
}

export interface NeedsRating {
  boardingHandledWell: number;
  driverPatient: number;
  equipmentReady: boolean;
  comment: string;
}

export interface TripRating {
  driverPunctuality: number;
  vehicleCleanliness: number;
  qualityOfAssistance: number;
  averageRating: number;
  comment: string;
  ratedAt: string;
}

export interface FareBreakdown {
  baseFareKes: number;
  accessibilityPremiumKes: number;
  scheduleDiscountKes: number;
  totalKes: number;
  standardRideHailBenchmarkKes: number;
}

export interface PaymentInfo {
  method: 'mpesa' | 'corporate_invoice';
  mpesaPhone?: string;
  transactionRef?: string;
  passCodeUsed?: string;
  status: 'paid' | 'pending_invoice';
  paidAmountKes: number;
  paidAt?: string;
}

export interface RideRequest {
  id: string;
  ownerUid?: string;
  riderUid?: string;
  bookedByUid?: string;
  approvedCaregiverUids?: string[];
  assignedDriverUid?: string;
  riderProfileId: string;
  riderName: string;
  bookedByName: string;
  bookedByRole: 'Rider' | 'Caregiver' | 'Employer' | 'Hospital';
  pickup: string;
  destination: string;
  dropOffNote: string;
  destinationVerificationState?: PlaceVerificationState | 'custom';
  passCodeUsed?: string;
  referralId?: string;
  driverReviewConfirmed?: boolean;
  securementConfirmed?: boolean;
  distanceKm: number;
  scheduleType: ScheduleType;
  recurringDays: string[];
  timeSlot: string;
  scheduledDateLabel: string;
  partnerId: string;
  partnerName: string;
  driverName: string | null;
  driverPhone: string | null;
  vehiclePlate: string | null;
  vehicleModel: string | null;
  status: RideStatus;
  needsSnapshot: {
    category: DisabilityCategory;
    wheelchairType: MobilityProfile['wheelchairType'];
    rampOrLift: MobilityProfile['rampOrLift'];
    securingStraps: boolean;
    transferHelp: MobilityProfile['transferHelp'];
    escortCount: number;
    serviceAnimal: boolean;
    communicationMode: CommunicationMode;
    extraBoardingMinutes: number;
    wheelchairWidthCm?: number;
    wheelchairWeightKg?: number;
    notes: string;
  };
  fareBreakdown: FareBreakdown;
  paymentInfo?: PaymentInfo;
  caregiverAlerts: CaregiverAlert[];
  messages?: RideChatMessage[];
  needsRating?: NeedsRating;
  tripRating?: TripRating;
  shareToken?: string;
  sharedAt?: string;
  shareRevoked?: boolean;
  shareExpiresAtMs?: number;
  sosActive?: boolean;
  sosLoggedAt?: string;
  createdAt: string;
}

export interface SharedTripPublic {
  token: string;
  rideId: string;
  ownerUid: string;
  displayRiderName: string;
  corridorLabel: string;
  destinationName: string;
  partnerName: string;
  driverFirstName: string;
  vehicleModel: string;
  vehiclePlate: string;
  status: RideStatus;
  revoked: boolean;
  expiresAtMs: number;
}

export interface TrainingModule {
  id: string;
  number: string;
  title: string;
  durationHours: number;
  summary: string;
  keyTakeaways: string[];
  completed: boolean;
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export type EmployerAccessNeedTag =
  | 'wheelchair_van'
  | 'low_step_vehicle'
  | 'visual_guidance'
  | 'text_only_support'
  | 'general_access';

export interface EmployerOrganization {
  id: string;
  ownerUid: string;
  organizationName: string;
  headquartersCorridor: string;
  totalStaff: number;
  nonPassPwdHeadcount: number;
}

export interface EmployeeCommutePass {
  id: string;
  orgOwnerUid?: string;
  passCode?: string;
  employeeName: string;
  department: string;
  mobilityNeedSummary: string;
  accessNeedTag?: EmployerAccessNeedTag;
  route: string;
  schedule: string;
  monthlyPassKes: number;
  spentThisMonthKes?: number;
  tripsThisMonth: number;
  status: 'Active' | 'Paused';
}

export interface CommutePassCodeLookup {
  passCode: string;
  orgOwnerUid: string;
  organizationName: string;
  status: 'Active' | 'Paused';
  remainingKes: number;
}

export interface HospitalConsentGrant {
  consentCode: string;
  patientOwnerUid: string;
  profileId: string;
  patientDisplayName: string;
  mobilityCategory: DisabilityCategory;
  rampOrLift: MobilityProfile['rampOrLift'];
  securingStraps: boolean;
  wheelchairWidthCm: number;
  wheelchairWeightKg: number;
  status: 'active' | 'revoked';
  expiresAtMs: number;
}

export interface HospitalReferral {
  id: string;
  hospitalOwnerUid?: string;
  consentCode?: string;
  clinicName: string;
  clinicDropOffBay?: string;
  pickupCorridor?: string;
  clinicianName: string;
  patientName: string;
  patientProfileId?: string;
  mobilityCategory: string;
  partnerId?: string;
  partnerName: string;
  destination: string;
  recurringSchedule: string;
  recurringDays?: string[];
  sessionsRemaining: number;
  sessionsCompleted?: number;
  status?: 'Active' | 'Paused' | 'Completed' | 'Cancelled';
  linkedRideIds?: string[];
  createdAt: string;
}

export type UserRole = 'rider' | 'caregiver' | 'driver' | 'employer' | 'hospital';

export type MobilityFocus =
  | 'wheelchair'
  | 'blind_low_vision'
  | 'deaf_hard_of_hearing'
  | 'neurological_cp'
  | 'elderly_temporary'
  | 'general_support';

export interface NiaUserAccount {
  uid: string;
  displayName: string;
  role: UserRole;
  neighborhood: string;
  mobilityFocus: MobilityFocus;
  onboardingComplete: boolean;
  email: string;
  phone: string;
  emergencyContact: string;
  photoURL: string | null;
}
