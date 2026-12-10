import {
  AccessiblePlace,
  CommunicationMode,
  EmployeeCommutePass,
  HospitalReferral,
  MobilityProfile,
  QuizQuestion,
  RideRequest,
  TrainingModule,
  TransportPartner,
} from '../types/nia';

export const ASSETS = {
  heroVan: '/src/assets/images/nia_accessible_van_nairobi_1796132367269.jpg',
  caregiverGrace: '/src/assets/images/avatar_caregiver_grace_1796132367816.jpg',
  driverDavid: '/src/assets/images/avatar_driver_david_1796132367549.jpg',
  riderEsther: '/src/assets/images/avatar_rider_esther_1796132368999.jpg',
  wavConvertedCar: '/src/assets/images/wav_converted_car_1796919279111.jpg',
  wavPassengerSecured: '/src/assets/images/wav_passenger_secured_1796919280282.jpg',
  wavMinibusLift: '/src/assets/images/wav_minibus_lift_1796919280666.jpg',
  wavDriverSeated: '/src/assets/images/wav_driver_seated_1796919281013.jpg',
};

export const NAIROBI_CORRIDORS = [
  { label: 'Kilimani (Argwings Kodhek Rd)', area: 'Kilimani', baseFareKes: 420, distanceKm: 6.4 },
  { label: 'Westlands (Waiyaki Way)', area: 'Westlands', baseFareKes: 540, distanceKm: 8.2 },
  { label: 'Upper Hill (Hospital Rd)', area: 'Upper Hill', baseFareKes: 480, distanceKm: 7.1 },
  { label: 'Kileleshwa (Mandera Rd)', area: 'Kileleshwa', baseFareKes: 450, distanceKm: 6.8 },
  { label: 'Nairobi CBD (Kenyatta Ave)', area: 'CBD', baseFareKes: 490, distanceKm: 7.5 },
  { label: 'Karen (Ngong Rd / Karen Rd)', area: 'Karen', baseFareKes: 780, distanceKm: 13.4 },
  { label: 'Parklands (3rd Parklands Ave)', area: 'Parklands', baseFareKes: 560, distanceKm: 8.9 },
  { label: 'Lavington (James Gichuru Rd)', area: 'Lavington', baseFareKes: 470, distanceKm: 7.0 },
];

export const INITIAL_MOBILITY_PROFILES: MobilityProfile[] = [
  {
    id: 'prof-esther',
    name: 'Mama Esther Njeri',
    age: 71,
    relationship: 'Mother · Linked to Grace Wanjiku (Caregiver)',
    avatar: ASSETS.riderEsther,
    category: 'wheelchair',
    wheelchairType: 'power_wheelchair',
    rampOrLift: 'hydraulic_lift',
    securingStraps: true,
    transferHelp: 'door_to_door_transfer',
    escortCount: 1,
    serviceAnimal: false,
    communicationMode: 'caregiver_primary',
    extraBoardingMinutes: 10,
    simplifiedFlow: true,
    wheelchairWidthCm: 68,
    wheelchairWeightKg: 175,
    notes:
      'Recovers from knee replacement and uses a compact power wheelchair. Needs calm pacing at the gate and 4-point tie-down straps secured before moving.',
  },
  {
    id: 'prof-samuel',
    name: 'Samuel Kamau',
    age: 34,
    relationship: 'Self Rider · Software Analyst, Upper Hill',
    avatar: null,
    category: 'wheelchair',
    wheelchairType: 'manual_folding',
    rampOrLift: 'folding_ramp',
    securingStraps: true,
    transferHelp: 'kerbside_steady',
    escortCount: 0,
    serviceAnimal: false,
    communicationMode: 'voice_and_text',
    extraBoardingMinutes: 5,
    simplifiedFlow: false,
    wheelchairWidthCm: 62,
    wheelchairWeightKg: 105,
    notes: 'Transfers into front passenger seat or rides secured in rear bay via folding ramp.',
  },
  {
    id: 'prof-amina',
    name: 'Amina Hassan',
    age: 28,
    relationship: 'Self Rider · Architect, Westlands',
    avatar: null,
    category: 'deaf_hard_of_hearing',
    wheelchairType: 'none',
    rampOrLift: 'none',
    securingStraps: false,
    transferHelp: 'none',
    escortCount: 0,
    serviceAnimal: false,
    communicationMode: 'text_only_no_calls',
    extraBoardingMinutes: 2,
    simplifiedFlow: false,
    wheelchairWidthCm: 0,
    wheelchairWeightKg: 0,
    notes: 'Deaf rider. Do not place voice calls — communicate strictly via in-app text or written note.',
  },
  {
    id: 'prof-brian',
    name: 'Brian Kiprop',
    age: 24,
    relationship: 'Self Rider · Law Student, CBD',
    avatar: null,
    category: 'blind_low_vision',
    wheelchairType: 'none',
    rampOrLift: 'none',
    securingStraps: false,
    transferHelp: 'door_to_door_transfer',
    escortCount: 0,
    serviceAnimal: true,
    communicationMode: 'audio_announcements',
    extraBoardingMinutes: 5,
    simplifiedFlow: false,
    wheelchairWidthCm: 0,
    wheelchairWeightKg: 0,
    notes: 'Travels with guide dog (Labrador). Driver should announce name and plate verbally and guide to building entrance.',
  },
  {
    id: 'prof-faith',
    name: 'Faith Muthoni',
    age: 19,
    relationship: 'Sister · Linked to Grace Wanjiku (Caregiver)',
    avatar: null,
    category: 'neurological_cp',
    wheelchairType: 'manual_folding',
    rampOrLift: 'folding_ramp',
    securingStraps: true,
    transferHelp: 'door_to_door_transfer',
    escortCount: 1,
    serviceAnimal: false,
    communicationMode: 'caregiver_primary',
    extraBoardingMinutes: 15,
    simplifiedFlow: false,
    wheelchairWidthCm: 64,
    wheelchairWeightKg: 100,
    notes: 'Cerebral palsy. Allow 15 minutes unhurried boarding, patient communication, and space for 1 caregiver escort.',
  },
];

export const TRANSPORT_PARTNERS: TransportPartner[] = [
  {
    id: 'partner-savanna',
    name: 'Savanna Access Fleet',
    neighborhood: 'Kilimani & Upper Hill',
    fleetSummary: 'Side-entry hydraulic lift vans & 4-point Q-Straint tie-downs',
    vehicleTypes: ['hydraulic_lift_van', 'folding_ramp_mpv'],
    rampAvailable: true,
    hydraulicLiftAvailable: true,
    maxLiftKg: 260,
    doorWidthCm: 88,
    strapCount: 4,
    maxEscortSeats: 2,
    serviceAnimalOk: true,
    transferCertified: true,
    verifiedVehicles: 14,
    verifiedDrivers: 16,
    accessibilityPremiumRate: 0.28,
    scheduledDiscountRate: 0.18,
    rating: 4.9,
    completedRides: 1420,
    specialty: 'Power wheelchairs, hospital physio transfers & senior care',
    sampleDriverName: 'David Ochieng',
    sampleDriverPhone: '+254 712 448 920',
    sampleVehiclePlate: 'KBL 904X',
    sampleVehicleModel: 'White Toyota Alphard Hydraulic Lift Van',
  },
  {
    id: 'partner-kilimani',
    name: 'Kilimani Care Transport',
    neighborhood: 'Kilimani, Lavington & Karen',
    fleetSummary: 'Low-floor MPVs with non-slip folding ramps & trained escorts',
    vehicleTypes: ['folding_ramp_mpv', 'step_free_sedan'],
    rampAvailable: true,
    hydraulicLiftAvailable: false,
    maxLiftKg: 140,
    doorWidthCm: 78,
    strapCount: 4,
    maxEscortSeats: 2,
    serviceAnimalOk: true,
    transferCertified: true,
    verifiedVehicles: 9,
    verifiedDrivers: 11,
    accessibilityPremiumRate: 0.22,
    scheduledDiscountRate: 0.16,
    rating: 4.8,
    completedRides: 890,
    specialty: 'Manual wheelchairs, guide dogs & caregiver-accompanied trips',
    sampleDriverName: 'Grace Mutiso',
    sampleDriverPhone: '+254 720 884 310',
    sampleVehiclePlate: 'KDN 719L',
    sampleVehicleModel: 'Silver Toyota Sienta Step-Free MPV',
  },
  {
    id: 'partner-coop',
    name: 'Nairobi Mobility Co-op',
    neighborhood: 'Westlands, Parklands & CBD',
    fleetSummary: 'Accessible sedans, audio-equipped cabins & ramp minivans',
    vehicleTypes: ['step_free_sedan', 'folding_ramp_mpv', 'hydraulic_lift_van'],
    rampAvailable: true,
    hydraulicLiftAvailable: true,
    maxLiftKg: 240,
    doorWidthCm: 84,
    strapCount: 4,
    maxEscortSeats: 2,
    serviceAnimalOk: true,
    transferCertified: true,
    verifiedVehicles: 18,
    verifiedDrivers: 21,
    accessibilityPremiumRate: 0.2,
    scheduledDiscountRate: 0.2,
    rating: 4.7,
    completedRides: 1940,
    specialty: 'Daily employee commute passes, blind & deaf rider communication protocols',
    sampleDriverName: 'Josephat Kariuki',
    sampleDriverPhone: '+254 714 552 819',
    sampleVehiclePlate: 'KDM 482Q',
    sampleVehicleModel: 'White Toyota Noah Accessible Ramp MPV',
  },
];

export const INITIAL_PLACES: AccessiblePlace[] = [
  {
    id: 'place-nairobi-hosp',
    name: 'The Nairobi Hospital — Rehabilitation & Physio Wing',
    category: 'Hospital & Clinic',
    neighborhood: 'Upper Hill',
    address: 'Argwings Kodhek Rd, Upper Hill, Nairobi',
    dropOffPoint: 'Physio Block Canopy Bay (step-free kerb, security ramp right at entrance)',
    verificationState: 'confirmed',
    verifiedBy: 'Nia Field Audit & Savanna Fleet',
    lastVerifiedDate: '18 Nov 2026',
    officialAuditDate: '18 Nov 2026',
    latestReportDate: '24 Nov 2026',
    reportCount: 2,
    attributes: {
      stepFreeEntrance: true,
      accessibleToilet: true,
      dropOffBay: true,
      liftAvailable: true,
      staffAssistance: true,
    },
    notes: 'Wide automatic sliding doors at Physio Wing. Dedicated accessible washroom on ground floor.',
    communityReports: [
      {
        id: 'rep-seed-nh-2',
        placeId: 'place-nairobi-hosp',
        reporterUid: 'community-seed',
        reportedDate: '24 Nov 2026',
        attributes: {
          stepFreeEntrance: true,
          accessibleToilet: true,
          dropOffBay: true,
          liftAvailable: true,
          staffAssistance: true,
        },
        dropOffNote: 'Physio Block Canopy Bay security kept the kerb clear during 09:00 morning rush.',
        comment: 'Step-free washroom beside physio reception was clean and unobstructed.',
      },
      {
        id: 'rep-seed-nh-1',
        placeId: 'place-nairobi-hosp',
        reporterUid: 'community-seed',
        reportedDate: '20 Nov 2026',
        attributes: {
          stepFreeEntrance: true,
          accessibleToilet: true,
          dropOffBay: true,
          liftAvailable: true,
          staffAssistance: true,
        },
        dropOffNote: 'Physio Block Canopy Bay',
        comment: 'Hospital porter met our hydraulic lift van within 2 minutes.',
      },
    ],
  },
  {
    id: 'place-agakhan',
    name: 'Aga Khan University Hospital — Doctors Plaza',
    category: 'Hospital & Clinic',
    neighborhood: 'Parklands',
    address: '3rd Parklands Ave, Limuru Rd, Nairobi',
    dropOffPoint: 'Outpatient Pavilion East Drop-Off Lane (level kerb, porter station 6m away)',
    verificationState: 'confirmed',
    verifiedBy: 'Nia Accessibility Audit',
    lastVerifiedDate: '12 Nov 2026',
    officialAuditDate: '12 Nov 2026',
    latestReportDate: '21 Nov 2026',
    reportCount: 1,
    attributes: {
      stepFreeEntrance: true,
      accessibleToilet: true,
      dropOffBay: true,
      liftAvailable: true,
      staffAssistance: true,
    },
    notes: 'Lifts include Braille floor plates and voice floor announcements.',
    communityReports: [
      {
        id: 'rep-seed-ak-1',
        placeId: 'place-agakhan',
        reporterUid: 'community-seed',
        reportedDate: '21 Nov 2026',
        attributes: {
          stepFreeEntrance: true,
          accessibleToilet: true,
          dropOffBay: true,
          liftAvailable: true,
          staffAssistance: true,
        },
        dropOffNote: 'Outpatient Pavilion East Drop-Off Lane',
        comment: 'Voice floor announcements and Braille lift buttons both active.',
      },
    ],
  },
  {
    id: 'place-sarit',
    name: 'Sarit Centre — Westlands',
    category: 'Shopping & Dining',
    neighborhood: 'Westlands',
    address: 'Karuna Rd, Westlands, Nairobi',
    dropOffPoint: 'Lower Ground Karuna Rd Ramp Gate (covered level entry, direct lift lobby)',
    verificationState: 'confirmed',
    verifiedBy: 'NCPWD Partner Volunteer',
    lastVerifiedDate: '04 Nov 2026',
    officialAuditDate: '04 Nov 2026',
    latestReportDate: '',
    reportCount: 0,
    attributes: {
      stepFreeEntrance: true,
      accessibleToilet: true,
      dropOffBay: true,
      liftAvailable: true,
      staffAssistance: true,
    },
    notes: 'Accessible toilets available on Ground and 2nd floor wings near main lift core.',
    communityReports: [],
  },
  {
    id: 'place-java-kilimani',
    name: 'Java House — Kilimani Junction',
    category: 'Shopping & Dining',
    neighborhood: 'Kilimani',
    address: 'Argwings Kodhek Rd, Kilimani',
    dropOffPoint: 'Front Courtyard Driveway (ask guard to clear bollard for ramp deployment)',
    verificationState: 'reported',
    verifiedBy: 'Community rider reports',
    lastVerifiedDate: '22 Nov 2026',
    officialAuditDate: '',
    latestReportDate: '22 Nov 2026',
    reportCount: 2,
    attributes: {
      stepFreeEntrance: true,
      accessibleToilet: false,
      dropOffBay: true,
      liftAvailable: null,
      staffAssistance: true,
    },
    notes: 'Riders report smooth patio ramp entry, though indoor restroom doorway is narrow for wide power chairs.',
    communityReports: [
      {
        id: 'rep-seed-jk-2',
        placeId: 'place-java-kilimani',
        reporterUid: 'community-seed',
        reportedDate: '22 Nov 2026',
        attributes: {
          stepFreeEntrance: true,
          accessibleToilet: false,
          dropOffBay: true,
          liftAvailable: null,
          staffAssistance: true,
        },
        dropOffNote: 'Front Courtyard Driveway (guard moved removable bollard promptly)',
        comment: 'Patio access is flush; indoor washroom cubicle remains too tight for power chairs.',
      },
      {
        id: 'rep-seed-jk-1',
        placeId: 'place-java-kilimani',
        reporterUid: 'community-seed',
        reportedDate: '14 Nov 2026',
        attributes: {
          stepFreeEntrance: true,
          accessibleToilet: false,
          dropOffBay: true,
          liftAvailable: null,
          staffAssistance: true,
        },
        dropOffNote: 'Front Courtyard Driveway',
        comment: 'Wait staff offered table near doorway with clear turning circle.',
      },
    ],
  },
  {
    id: 'place-im-tower',
    name: 'I&M Bank Tower — Upper Hill / CBD',
    category: 'Office & Bank',
    neighborhood: 'CBD',
    address: 'Kenyatta Ave, Nairobi CBD',
    dropOffPoint: 'Muindi Mbingu Side Bay (flush pavement cut 10m from reception ramp)',
    verificationState: 'reported',
    verifiedBy: 'Community rider reports',
    lastVerifiedDate: '29 Oct 2026',
    officialAuditDate: '',
    latestReportDate: '29 Oct 2026',
    reportCount: 2,
    attributes: {
      stepFreeEntrance: true,
      accessibleToilet: true,
      dropOffBay: false,
      liftAvailable: true,
      staffAssistance: true,
    },
    notes: 'Lift access confirmed by commuter riders; roadside drop-off space is tight during morning peak.',
    communityReports: [
      {
        id: 'rep-seed-im-2',
        placeId: 'place-im-tower',
        reporterUid: 'community-seed',
        reportedDate: '29 Oct 2026',
        attributes: {
          stepFreeEntrance: true,
          accessibleToilet: true,
          dropOffBay: false,
          liftAvailable: true,
          staffAssistance: true,
        },
        dropOffNote: 'Muindi Mbingu Side Bay (double-parked cars before 08:30 AM)',
        comment: 'Main passenger lifts and ground reception ramp worked smoothly.',
      },
      {
        id: 'rep-seed-im-1',
        placeId: 'place-im-tower',
        reporterUid: 'community-seed',
        reportedDate: '16 Oct 2026',
        attributes: {
          stepFreeEntrance: true,
          accessibleToilet: true,
          dropOffBay: false,
          liftAvailable: true,
          staffAssistance: true,
        },
        dropOffNote: 'Muindi Mbingu Side Bay',
        comment: 'Security escorted us cleanly via the lobby ramp.',
      },
    ],
  },
  {
    id: 'place-karura',
    name: 'Karura Forest — Limuru Road Gate',
    category: 'Public Space',
    neighborhood: 'Parklands',
    address: 'Limuru Rd, Nairobi',
    dropOffPoint: 'Main Visitor Gate Parking Area (gravel verge near ticket booth)',
    verificationState: 'not_confirmed',
    verifiedBy: 'Not yet verified',
    lastVerifiedDate: 'Pending check',
    officialAuditDate: '',
    latestReportDate: '',
    reportCount: 0,
    attributes: {
      stepFreeEntrance: null,
      accessibleToilet: null,
      dropOffBay: null,
      liftAvailable: null,
      staffAssistance: null,
    },
    notes: 'Surface gradients past the barrier and accessible restroom availability need field confirmation.',
    communityReports: [],
  },
];

export const INITIAL_RIDES: RideRequest[] = [
  {
    id: 'NIA-2641',
    riderProfileId: 'prof-samuel',
    riderName: 'Samuel Kamau',
    bookedByName: 'Samuel Kamau',
    bookedByRole: 'Rider',
    pickup: 'Kileleshwa (Mandera Rd)',
    destination: 'I&M Bank Tower — Upper Hill / CBD',
    dropOffNote: 'Muindi Mbingu Side Bay (flush pavement cut 10m from reception ramp)',
    destinationVerificationState: 'reported',
    driverReviewConfirmed: true,
    securementConfirmed: true,
    distanceKm: 6.8,
    scheduleType: 'recurring',
    recurringDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
    timeSlot: '07:45 AM',
    scheduledDateLabel: 'Mon–Fri · 07:45 AM (Commute Pass)',
    partnerId: 'partner-coop',
    partnerName: 'Nairobi Mobility Co-op',
    driverName: 'Josephat Kariuki',
    driverPhone: '+254 714 552 819',
    vehiclePlate: 'KDM 482Q',
    vehicleModel: 'White Toyota Noah Accessible Ramp MPV',
    status: 'completed',
    needsSnapshot: {
      category: 'wheelchair',
      wheelchairType: 'manual_folding',
      rampOrLift: 'folding_ramp',
      securingStraps: true,
      transferHelp: 'kerbside_steady',
      escortCount: 0,
      serviceAnimal: false,
      communicationMode: 'voice_and_text',
      extraBoardingMinutes: 5,
      wheelchairWidthCm: 62,
      wheelchairWeightKg: 105,
      notes: 'Transfers into front passenger seat or rides secured in rear bay via folding ramp.',
    },
    fareBreakdown: {
      baseFareKes: 450,
      accessibilityPremiumKes: 90,
      scheduleDiscountKes: 108,
      totalKes: 432,
      standardRideHailBenchmarkKes: 490,
    },
    caregiverAlerts: [
      {
        id: 'al-1',
        timestamp: '08:16 AM',
        title: 'Dropped off safely at I&M Bank Tower',
        detail: 'Driver Josephat Kariuki confirmed kerb ramp cleared and Samuel inside lobby.',
        channel: 'Simulated SMS & App (Demo)',
      },
    ],
    needsRating: {
      boardingHandledWell: 5,
      driverPatient: 5,
      equipmentReady: true,
      comment: 'Ramp deployed smoothly and David waited until security cleared the turnstile.',
    },
    tripRating: {
      driverPunctuality: 5,
      vehicleCleanliness: 5,
      qualityOfAssistance: 5,
      averageRating: 5.0,
      comment: 'Arrived 4 minutes early, spotless cabin, and calm kerbside ramp support.',
      ratedAt: 'Yesterday · 08:20 AM',
    },
    createdAt: 'Yesterday · 07:45 AM',
  },
  {
    id: 'NIA-2639',
    riderProfileId: 'prof-brian',
    riderName: 'Brian Kiprop',
    bookedByName: 'Brian Kiprop',
    bookedByRole: 'Rider',
    pickup: 'Parklands (3rd Parklands Ave)',
    destination: 'Aga Khan University Hospital — Doctors Plaza',
    dropOffNote: 'Outpatient Pavilion East Drop-Off Lane (level kerb, porter station 6m away)',
    destinationVerificationState: 'confirmed',
    driverReviewConfirmed: true,
    securementConfirmed: false,
    distanceKm: 4.6,
    scheduleType: 'one_off',
    recurringDays: [],
    timeSlot: '02:00 PM',
    scheduledDateLabel: 'Yesterday · 02:00 PM (One-off)',
    partnerId: 'partner-kilimani',
    partnerName: 'Kilimani Care Transport',
    driverName: 'Grace Mutiso',
    driverPhone: '+254 720 884 310',
    vehiclePlate: 'KDN 719L',
    vehicleModel: 'Silver Toyota Sienta Step-Free MPV',
    status: 'completed',
    needsSnapshot: {
      category: 'blind_low_vision',
      wheelchairType: 'none',
      rampOrLift: 'low_step_only',
      securingStraps: false,
      transferHelp: 'door_to_door_transfer',
      escortCount: 0,
      serviceAnimal: true,
      communicationMode: 'audio_announcements',
      extraBoardingMinutes: 5,
      wheelchairWidthCm: 0,
      wheelchairWeightKg: 0,
      notes: 'Travels with guide dog. Announce driver name, plate, and exact entrance position.',
    },
    fareBreakdown: {
      baseFareKes: 430,
      accessibilityPremiumKes: 95,
      scheduleDiscountKes: 84,
      totalKes: 441,
      standardRideHailBenchmarkKes: 460,
    },
    caregiverAlerts: [
      {
        id: 'al-2',
        timestamp: '02:24 PM',
        title: 'Safely guided to Aga Khan East Pavilion',
        detail: 'Driver announced plate KDN 719L clearly and escorted Brian with guide dog to reception.',
        channel: 'Audio & App (Demo)',
      },
    ],
    messages: [
      {
        id: 'msg-brian-1',
        senderName: 'Grace Mutiso (Driver)',
        senderRole: 'Driver',
        text: 'Parked outside Aga Khan East Pavilion. Silver Toyota Sienta KDN 719L — side door is open for you and your guide dog.',
        timestamp: '02:02 PM',
      },
    ],
    createdAt: 'Yesterday · 01:40 PM',
  },
  {
    id: 'NIA-2648',
    riderProfileId: 'prof-amina',
    riderName: 'Amina Hassan',
    bookedByName: 'Amina Hassan',
    bookedByRole: 'Rider',
    pickup: 'Westlands (Waiyaki Way)',
    destination: 'Sarit Centre — Westlands',
    dropOffNote: 'Lower Ground Karuna Rd Ramp Gate (covered level entry, direct lift lobby)',
    destinationVerificationState: 'confirmed',
    driverReviewConfirmed: false,
    securementConfirmed: false,
    distanceKm: 3.4,
    scheduleType: 'on_demand',
    recurringDays: [],
    timeSlot: '11:30 AM',
    scheduledDateLabel: 'Today · 11:30 AM (On-demand)',
    partnerId: 'partner-coop',
    partnerName: 'Nairobi Mobility Co-op',
    driverName: null,
    driverPhone: null,
    vehiclePlate: null,
    vehicleModel: null,
    status: 'pending_partner',
    needsSnapshot: {
      category: 'deaf_hard_of_hearing',
      wheelchairType: 'none',
      rampOrLift: 'none',
      securingStraps: false,
      transferHelp: 'none',
      escortCount: 0,
      serviceAnimal: false,
      communicationMode: 'text_only_no_calls',
      extraBoardingMinutes: 2,
      wheelchairWidthCm: 0,
      wheelchairWeightKg: 0,
      notes: 'TEXT ONLY — NO PHONE CALLS. Communicate via in-app messages or written card.',
    },
    fareBreakdown: {
      baseFareKes: 380,
      accessibilityPremiumKes: 76,
      scheduleDiscountKes: 0,
      totalKes: 456,
      standardRideHailBenchmarkKes: 370,
    },
    caregiverAlerts: [],
    messages: [
      {
        id: 'msg-amina-1',
        senderName: 'Amina Hassan',
        senderRole: 'Rider',
        text: 'I am waiting by the Waiyaki Way main security bench in a teal coat. Text only please — no calls.',
        timestamp: '11:13 AM',
      },
    ],
    createdAt: 'Today · 11:12 AM',
  },
];

export const INITIAL_TRAINING_MODULES: TrainingModule[] = [
  {
    id: 'mod-1',
    number: '01',
    title: 'Disability Etiquette & Person-First Language',
    durationHours: 12,
    summary:
      'Greeting the rider directly (even when traveling with a caregiver), asking before touching mobility aids, and pacing communication with respect.',
    keyTakeaways: [
      'Always address the rider directly before speaking to a companion or caregiver.',
      'Never lean on, fold, or move a wheelchair without asking permission first.',
      'Respect "extra boarding time" flags — never rush a rider on the kerb.',
    ],
    completed: true,
  },
  {
    id: 'mod-2',
    number: '02',
    title: 'Ramp, Hydraulic Lift & 4-Point Securement',
    durationHours: 16,
    summary:
      'Hands-on vehicle labs for Nairobi kerb positioning, hydraulic lifts, wheel locks, 4-point tie-down straps, occupant lap belts, and emergency release.',
    keyTakeaways: [
      'Check kerb clearance and engage vehicle hazard lights before lowering the ramp or lift.',
      'Attach all four floor-anchor straps to solid frame points, never removable footrests.',
      'Verify manual wheelchair wheel locks are engaged before departure.',
    ],
    completed: true,
  },
  {
    id: 'mod-3',
    number: '03',
    title: 'Boarding Assistance & Transfer Safety',
    durationHours: 16,
    summary:
      'Practical drills supporting elderly riders, riders with cerebral palsy, and riders with transfer or medical equipment needs without unsafe lifting.',
    keyTakeaways: [
      'Offer a steady forearm rather than grabbing the rider’s arm or clothing.',
      'Confirm whether the rider prefers kerbside steadiness or door-to-door escort.',
      'Allow the full scheduled 10–15 minute boarding window for neurological or fatigue needs.',
    ],
    completed: true,
  },
  {
    id: 'mod-4',
    number: '04',
    title: 'Blind, Low-Vision & Deaf Communication Protocols',
    durationHours: 16,
    summary:
      'Text-only Deaf dispatch protocols, verbal plate announcements, guide-dog cabin etiquette, and supervised practical road assessment.',
    keyTakeaways: [
      'When "Text Only — No Calls" is flagged, use in-app text or written notes exclusively.',
      'For blind riders, announce your name, vehicle color/plate, and exact door position.',
      'Never pet, feed, or distract a working guide dog during boarding.',
    ],
    completed: false,
  },
];

export const DRIVER_QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: 'q-1',
    question:
      'A ride request carries the flag "Text Only — No Phone Calls" (Deaf rider). You arrive at a busy Westlands gate and cannot spot the rider. What should you do?',
    options: [
      'Call their phone repeatedly until someone nearby answers',
      'Send a clear in-app text message describing your exact parked spot and plate number',
      'Honk the horn twice so they look toward the van',
    ],
    correctIndex: 1,
    explanation:
      'Deaf and hard-of-hearing riders specify text-only communication so drivers never rely on voice calls or horns.',
  },
  {
    id: 'q-2',
    question: 'When securing a power wheelchair inside a hydraulic lift van, where must tie-down straps attach?',
    options: [
      'To the armrests or removable footrests for quick release',
      'To the solid welded structural frame points using all 4 straps plus occupant belt',
      'Only the two front wheels need straps if the wheelchair brakes are locked',
    ],
    correctIndex: 1,
    explanation:
      'Only solid frame anchor points withstand braking forces; all 4 straps and the passenger belt are mandatory.',
  },
  {
    id: 'q-3',
    question: 'You are picking up a rider with cerebral palsy whose profile specifies "+15 min extra boarding time" and a caregiver escort. What is the right approach?',
    options: [
      'Keep the ramp deployed, greet the rider directly, and allow unhurried boarding without starting penalty timers',
      'Ask the caregiver to lift the rider quickly because traffic is building behind you',
      'Speak only to the caregiver to save time',
    ],
    correctIndex: 0,
    explanation:
      'Extra boarding time is already built into Nia fares. Always address the rider directly and allow patient, unhurried boarding.',
  },
  {
    id: 'q-4',
    question: 'A blind rider arrives with a guide dog. How should you assist them to the vehicle?',
    options: [
      'Pull the dog’s harness gently toward the open door',
      'Announce your name and vehicle plate verbally, offer your elbow/forearm if requested, and leave the guide dog space on the floor',
      'Ask them to leave the guide dog in the rear luggage bay',
    ],
    correctIndex: 1,
    explanation:
      'Guide dogs always ride in the cabin with their handler. Never pull a harness; announce yourself clearly and offer sighted-guide support.',
  },
];

export const INITIAL_EMPLOYER_PASSES: EmployeeCommutePass[] = [
  {
    id: 'emp-1',
    passCode: 'NIA-EMP-4K8P2M7Q',
    employeeName: 'Samuel Kamau',
    department: 'Data & Engineering',
    mobilityNeedSummary: 'Wheelchair / Folding Ramp Support',
    accessNeedTag: 'wheelchair_van',
    route: 'Kileleshwa → Upper Hill HQ',
    schedule: 'Mon–Fri · 07:45 AM & 05:15 PM',
    monthlyPassKes: 17280,
    spentThisMonthKes: 15552,
    tripsThisMonth: 36,
    status: 'Active',
  },
  {
    id: 'emp-2',
    passCode: 'NIA-EMP-7R3W9B5T',
    employeeName: 'Amina Hassan',
    department: 'Facilities & Design',
    mobilityNeedSummary: 'Text-Only Driver Protocol',
    accessNeedTag: 'text_only_support',
    route: 'Westlands → Upper Hill HQ',
    schedule: 'Mon–Fri · 08:15 AM & 05:30 PM',
    monthlyPassKes: 14800,
    spentThisMonthKes: 13680,
    tripsThisMonth: 38,
    status: 'Active',
  },
  {
    id: 'emp-3',
    passCode: 'NIA-EMP-2M9D4H6X',
    employeeName: 'Grace Muthoni',
    department: 'People Operations',
    mobilityNeedSummary: 'Wheelchair Lift Van Support',
    accessNeedTag: 'wheelchair_van',
    route: 'Kilimani → Upper Hill HQ',
    schedule: 'Mon–Thu · 08:00 AM & 04:45 PM',
    monthlyPassKes: 18400,
    spentThisMonthKes: 14720,
    tripsThisMonth: 28,
    status: 'Active',
  },
  {
    id: 'emp-4',
    passCode: 'NIA-EMP-6N2V8F3C',
    employeeName: 'Peter Mwangi',
    department: 'Finance & Compliance',
    mobilityNeedSummary: 'Audio Guidance & Low Step',
    accessNeedTag: 'visual_guidance',
    route: 'Parklands → Upper Hill HQ',
    schedule: 'Mon–Fri · 07:30 AM & 05:00 PM',
    monthlyPassKes: 15600,
    spentThisMonthKes: 14280,
    tripsThisMonth: 34,
    status: 'Active',
  },
];

export const INITIAL_HOSPITAL_REFERRALS: HospitalReferral[] = [
  {
    id: 'ref-101',
    consentCode: 'NIA-MED-DEMO101',
    clinicName: 'The Nairobi Hospital — Rehab & Physio Unit',
    clinicDropOffBay: 'Physio Block Canopy Bay (step-free kerb, security ramp right at entrance)',
    pickupCorridor: 'Kilimani (Argwings Kodhek Rd)',
    clinicianName: 'Dr. Catherine Omondi (Lead Physiotherapist)',
    patientName: 'Mama Esther Njeri',
    patientProfileId: 'prof-esther',
    mobilityCategory: 'Power Wheelchair · Hydraulic Lift + Caregiver',
    partnerId: 'partner-savanna',
    partnerName: 'Savanna Access Fleet',
    destination: 'The Nairobi Hospital — Rehabilitation & Physio Wing',
    recurringSchedule: 'Tue & Thu · 09:00 AM',
    recurringDays: ['Tue', 'Thu'],
    sessionsRemaining: 10,
    sessionsCompleted: 2,
    status: 'Active',
    linkedRideIds: [],
    createdAt: '24 Nov 2026',
  },
];

export function formatKes(amount: number): string {
  return `KES ${amount.toLocaleString('en-KE')}`;
}

export function getCategoryLabel(cat: MobilityProfile['category']): string {
  switch (cat) {
    case 'wheelchair':
      return 'Wheelchair User';
    case 'blind_low_vision':
      return 'Blind or Low Vision';
    case 'deaf_hard_of_hearing':
      return 'Deaf or Hard of Hearing';
    case 'neurological_cp':
      return 'Cerebral Palsy / Neurological';
    case 'elderly_temporary':
      return 'Elderly / Temporary Mobility';
  }
}

export function getWheelchairLabel(wt: MobilityProfile['wheelchairType']): string {
  switch (wt) {
    case 'none':
      return 'No mobility chair';
    case 'manual_folding':
      return 'Manual folding wheelchair';
    case 'power_wheelchair':
      return 'Power wheelchair';
    case 'walker_cane':
      return 'Walker or walking frame';
  }
}

export function getRampLabel(rl: MobilityProfile['rampOrLift']): string {
  switch (rl) {
    case 'none':
      return 'Standard step-free entry';
    case 'folding_ramp':
      return 'Folding ramp required';
    case 'hydraulic_lift':
      return 'Hydraulic lift required';
    case 'low_step_only':
      return 'Low step & grab rail';
  }
}

export function getTransferLabel(th: MobilityProfile['transferHelp']): string {
  switch (th) {
    case 'none':
      return 'Independent boarding';
    case 'kerbside_steady':
      return 'Kerbside steady arm support';
    case 'door_to_door_transfer':
      return 'Door-to-door guided transfer';
  }
}

export function getCommunicationLabel(cm: CommunicationMode): string {
  switch (cm) {
    case 'voice_and_text':
      return 'Voice & text messages';
    case 'text_only_no_calls':
      return 'TEXT ONLY — No phone calls';
    case 'audio_announcements':
      return 'Audio driver & plate announcements';
    case 'caregiver_primary':
      return 'Notify caregiver on arrival & drop-off';
  }
}

export function getRideStatusLabel(status: RideRequest['status']): string {
  switch (status) {
    case 'pending_partner':
      return 'Awaiting Partner & Driver Confirmation';
    case 'driver_assigned':
      return 'Verified Driver Assigned';
    case 'en_route':
      return 'Driver En Route to Pickup';
    case 'arrived_kerb':
      return 'Driver Arrived at Kerb (Ramp Ready)';
    case 'boarding':
      return 'Unhurried Boarding in Progress';
    case 'in_transit':
      return 'In Transit to Destination';
    case 'completed':
      return 'Safely Dropped Off';
    case 'cancelled':
      return 'Ride Cancelled';
  }
}
