import React, { useEffect, useMemo, useState } from 'react';
import {
  Accessibility,
  AlertTriangle,
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  FileText,
  Mail,
  Maximize2,
  Minimize2,
  Pause,
  Phone,
  Play,
  Send,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  ASSETS,
  formatKes,
  getCommunicationLabel,
  getRampLabel,
  getWheelchairLabel,
  INITIAL_MOBILITY_PROFILES,
  INITIAL_PLACES,
  INITIAL_TRAINING_MODULES,
  NAIROBI_CORRIDORS,
  TRANSPORT_PARTNERS,
} from '../data/mockNairobiData';
import { PlaceVerificationState, TransportPartner } from '../types/nia';
import { evaluateVehicleSuitability } from '../utils/accessibilityMatching';
import { NiaLogo } from './NiaLogo';

interface OverviewViewProps {
  contactModeIntent?: {
    tab: 'quote' | 'contact';
    seq: number;
  };
}

const SERVICES_GRID: Array<{
  num: string;
  title: string;
  summary: string;
  profileId?: string;
}> = [
  {
    num: '01',
    title: 'Wheelchair & Lift Rides',
    summary:
      'Rear hydraulic lifts (up to 260 kg), folding ramps, 4-point tie-downs, and extra unhurried boarding minutes.',
    profileId: 'prof-esther',
  },
  {
    num: '02',
    title: 'Blind & Low-Vision Support',
    summary:
      'Spoken Voice Guide & plate announcements, high-contrast tools, sighted-guide support, and guide dog cabin space.',
    profileId: 'prof-brian',
  },
  {
    num: '03',
    title: 'Deaf & Text-Only Trips',
    summary:
      'Zero phone calls required—strict text-only communication flags, visual captions, and kerbside greeting notes.',
    profileId: 'prof-amina',
  },
  {
    num: '04',
    title: 'Employer 5% Quota Commutes',
    summary:
      'Accessible staff commute passes, monthly ride cost tracking, and Kenya Persons with Disabilities Act 2025 compliance.',
  },
  {
    num: '05',
    title: 'Hospital & Physio Transfers',
    summary:
      'Non-emergency clinic transfers, recurring Tue/Thu physiotherapy runs, and verified canopy bay drop-offs.',
    profileId: 'prof-esther',
  },
  {
    num: '06',
    title: 'Caregiver & Escort Trips',
    summary:
      'Reserved companion seating at no extra fee, live kerb arrival updates, and calm boarding pacing.',
    profileId: 'prof-faith',
  },
];

const PARTNERSHIP_CARDS: Array<{
  title: string;
  tag: string;
  summary: string;
}> = [
  {
    title: 'Hospitals & Clinics',
    tag: 'B2B',
    summary:
      'Patient discharge transport, recurring physiotherapy referrals, and step-free hospital entrance drop-off coordination.',
  },
  {
    title: 'Corporates & Employers',
    tag: 'B2B',
    summary:
      'PWD employee commute passes supporting Kenya’s 5% Persons with Disabilities Act 2025 quota and consolidated billing.',
  },
  {
    title: 'Fleet & Driver Partners',
    tag: 'B2B2C',
    summary:
      'Hardware-verified WAV dispatch standards, disability-etiquette training, and pre-pickup accessibility checklists.',
  },
  {
    title: 'Caregivers & Families',
    tag: 'B2B2C',
    summary:
      'Saved mobility & communication needs attached upfront plus live kerbside arrival & drop-off confirmation.',
  },
  {
    title: 'Accessible Places & Venues',
    tag: 'B2B2C',
    summary:
      'Honest three-state venue checks (Confirmed accessible, Reported by users, or Not confirmed) with step-free bay notes.',
  },
  {
    title: 'NGOs & Inclusive Transit',
    tag: 'B2B',
    summary:
      'Sponsored accessible trips for community clinics, rehabilitation centers, and workplace inclusion programs.',
  },
];

const HERO_SLIDES = [
  {
    id: 'slide-van-secured',
    shortLabel: 'Van · Secured',
    image: ASSETS.wavPassengerSecured,
    alt: 'Passenger seated safely in a motorized wheelchair secured by 4-point tie-downs inside a converted accessible van',
    badge: 'Converted Accessible Van',
    caption: 'Lowered anti-slip floor · 4-point tie-downs · Travel seated safely',
  },
  {
    id: 'slide-car-ramp',
    shortLabel: 'Car · Ramp',
    image: ASSETS.wavConvertedCar,
    alt: 'Nia uniformed driver guiding a passenger in a wheelchair up the rear folding ramp of a converted accessible MPV car',
    badge: 'Converted MPV Car',
    caption: 'Non-slip rear folding ramp · Effortless kerbside boarding',
  },
  {
    id: 'slide-minibus-lift',
    shortLabel: 'Minibus · Lift',
    image: ASSETS.wavMinibusLift,
    alt: 'Converted wheelchair-accessible minibus shuttle with side hydraulic lift at a Nairobi hospital drop-off canopy',
    badge: 'Accessible Minibus',
    caption: 'Side hydraulic platform lift · Up to 260 kg · Canopy drop-off',
  },
  {
    id: 'slide-driver-seated',
    shortLabel: 'Self-Drive',
    image: ASSETS.wavDriverSeated,
    alt: 'Driver remaining seated in their locked wheelchair behind the steering wheel with hand controls inside a converted vehicle',
    badge: 'Drive From Your Wheelchair',
    caption: 'Floor-lock docking station & ergonomic hand controls',
  },
];

const WAV_SHOWCASE_ITEMS = [
  {
    title: 'Converted Accessible Car / MPV',
    tag: 'Rear Folding Ramp',
    image: ASSETS.wavConvertedCar,
    alt: 'Converted silver accessible MPV car with deployed rear aluminum ramp and driver assisting passenger in a wheelchair',
    summary:
      'Lowered-floor MPVs and family cars fitted with lightweight non-slip folding ramps for effortless kerbside boarding.',
  },
  {
    title: 'Converted Van · Travel Seated',
    tag: '4-Point Securement',
    image: ASSETS.wavPassengerSecured,
    alt: 'Wheelchair passenger smiling inside a converted van secured with 4-point tie-down straps and seatbelt',
    summary:
      'Spacious vans with flat floors, crash-tested 4-point tie-downs, and lap-shoulder belts so riders travel safely in their chair.',
  },
  {
    title: 'Converted Accessible Minibus',
    tag: 'Hydraulic Platform Lift',
    image: ASSETS.wavMinibusLift,
    alt: 'White accessible minibus shuttle parked under a hospital canopy with side hydraulic wheelchair lift lowered',
    summary:
      'Commercial & medical shuttles equipped with hydraulic platform lifts for hospitals, clinics, and group commutes.',
  },
  {
    title: 'Drive From Your Wheelchair',
    tag: 'Adapted Cockpit',
    image: ASSETS.wavDriverSeated,
    alt: 'Driver remaining seated in a wheelchair locked into the driving position behind the steering wheel with hand controls',
    summary:
      'Specially adapted front cabins with floor-lock stations and hand controls so wheelchair users can drive while staying seated.',
  },
];

const QUICK_TIME_SLOTS = [
  '07:30 AM',
  '09:00 AM',
  '11:00 AM',
  '02:00 PM',
  '04:30 PM',
  '06:00 PM',
];

function getPlaceStateTag(state: PlaceVerificationState): string {
  if (state === 'confirmed') return 'Confirmed accessible';
  if (state === 'reported') return 'Reported by users';
  return 'Not confirmed';
}

function getDefaultDateIso(): string {
  const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000);
  return tomorrow.toISOString().split('T')[0];
}

const AppStoreButtons: React.FC<{
  onRequestMobileApp: () => void;
  compact?: boolean;
  tone?: 'dark' | 'light' | 'auto';
}> = ({ onRequestMobileApp, compact = false, tone = 'auto' }) => (
  <div className="flex flex-wrap items-center gap-3">
    <button
      type="button"
      onClick={onRequestMobileApp}
      aria-label="Get Nia Mobile App on Google Play — Coming soon, tap to join early access"
      className={`inline-flex items-center gap-2.5 rounded-lg transition-colors border ${
        tone === 'light'
          ? 'bg-[#15213B] hover:bg-[#1E2E52] text-white border-[#15213B]'
          : tone === 'dark'
            ? 'bg-white/10 hover:bg-white/18 text-white border-white/25'
            : 'bg-[#15213B] hover:bg-[#1E2E52] border-[#15213B] dark:bg-white/10 dark:hover:bg-white/18 dark:border-white/25 text-white'
      } ${compact ? 'px-3.5 py-2 min-h-[44px]' : 'px-4 py-2.5 min-h-[46px]'}`}
    >
      <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0" aria-hidden="true">
        <path
          fill="#00D2FF"
          d="M3.6 2.3c-.4.4-.6 1-.6 1.8v15.8c0 .8.2 1.4.6 1.8l.1.1 8.9-8.9v-.2L3.7 2.2l-.1.1z"
        />
        <path
          fill="#00F076"
          d="M15.6 14.9l-3-3v-.2l3-3 .1.1 3.5 2c1 .6 1 1.5 0 2.1l-3.5 2-.1 0z"
        />
        <path
          fill="#FF3A44"
          d="M15.7 14.8l-3.1-3.1-8.9 8.9c.3.3.9.4 1.5 0l10.5-5.8z"
        />
        <path
          fill="#FFD800"
          d="M15.7 8.8L5.2 3C4.6 2.6 4 2.7 3.7 3l8.9 8.9 3.1-3.1z"
        />
      </svg>
      <span className="text-left leading-tight">
        <span className="block text-[10px] font-medium tracking-wide text-slate-300">
          GET IT ON
        </span>
        <span className="block text-xs sm:text-sm font-bold text-white whitespace-nowrap">
          Google Play
        </span>
      </span>
    </button>

    <button
      type="button"
      onClick={onRequestMobileApp}
      aria-label="Available on the App Store — Nia Mobile App coming soon, tap to join early access"
      className={`inline-flex items-center gap-2.5 rounded-lg transition-colors border ${
        tone === 'light'
          ? 'bg-white hover:bg-[#EDF3F2] text-[#15213B] border-[#15213B]/20'
          : tone === 'dark'
            ? 'bg-white hover:bg-slate-100 text-[#15213B] border-white'
            : 'bg-white hover:bg-[#EDF3F2] dark:hover:bg-slate-100 text-[#15213B] border-[#15213B]/20 dark:border-white'
      } ${compact ? 'px-3.5 py-2 min-h-[44px]' : 'px-4 py-2.5 min-h-[46px]'}`}
    >
      <svg
        viewBox="0 0 24 24"
        className="w-5 h-5 shrink-0 fill-current"
        aria-hidden="true"
      >
        <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.96 6.32c.68-.83 1.14-1.98 1.01-3.13-.98.04-2.17.65-2.87 1.47-.63.72-1.18 1.89-1.03 3.01 1.1.09 2.22-.55 2.89-1.35" />
      </svg>
      <span className="text-left leading-tight">
        <span className="block text-[10px] font-medium text-slate-600">
          Available on the
        </span>
        <span className="block text-xs sm:text-sm font-bold text-[#15213B] whitespace-nowrap">
          App Store
        </span>
      </span>
    </button>
  </div>
);

export const OverviewView: React.FC<OverviewViewProps> = ({
  contactModeIntent,
}) => {
  // Hero Carousel State
  const [slideIndex, setSlideIndex] = useState(0);
  const [carouselPaused, setCarouselPaused] = useState(false);
  const [carouselExpanded, setCarouselExpanded] = useState(false);
  const [failedSlides, setFailedSlides] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (carouselPaused) return;
    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }
    const timer = window.setInterval(() => {
      setSlideIndex((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 6500);
    return () => window.clearInterval(timer);
  }, [carouselPaused]);

  const currentSlide = HERO_SLIDES[slideIndex];

  // Form Tab ('quote' for Ride Quote, 'contact' for Partner / Contact Inquiry)
  const [formTab, setFormTab] = useState<'quote' | 'contact'>('quote');

  useEffect(() => {
    if (contactModeIntent && contactModeIntent.seq > 0) {
      setFormTab(contactModeIntent.tab);
      setSubmittedRef(null);
      setFormError(null);
    }
  }, [contactModeIntent]);

  // Quote Form State
  const [profileId, setProfileId] = useState(INITIAL_MOBILITY_PROFILES[0].id);
  const activeProfile = useMemo(
    () =>
      INITIAL_MOBILITY_PROFILES.find((p) => p.id === profileId) ??
      INITIAL_MOBILITY_PROFILES[0],
    [profileId]
  );
  const [timingMode, setTimingMode] = useState<'on_demand' | 'scheduled'>(
    'on_demand'
  );
  const [pickupDate, setPickupDate] = useState(getDefaultDateIso);
  const [pickupTime, setPickupTime] = useState('09:00 AM');
  const [pickupCorridorLabel, setPickupCorridorLabel] = useState(
    NAIROBI_CORRIDORS[0].label
  );
  const [selectedPlaceId, setSelectedPlaceId] = useState(INITIAL_PLACES[0].id);
  const [customDestination, setCustomDestination] = useState('');
  const [selectedPartnerId, setSelectedPartnerId] = useState(
    TRANSPORT_PARTNERS[0].id
  );
  const [contactName, setContactName] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [supportNotes, setSupportNotes] = useState('');

  // Partner / Contact Inquiry Form State
  const [inquiryName, setInquiryName] = useState('');
  const [inquiryEmail, setInquiryEmail] = useState('');
  const [inquiryPhone, setInquiryPhone] = useState('');
  const [inquiryTopic, setInquiryTopic] = useState('Hospital & Physio Referrals');
  const [inquiryMessage, setInquiryMessage] = useState('');

  const [formError, setFormError] = useState<string | null>(null);
  const [submittedRef, setSubmittedRef] = useState<{
    refCode: string;
    summary: string;
  } | null>(null);

  // Total Driver Training Duration (Hours) & Syllabus Modal
  const totalCourseHours = useMemo(
    () =>
      INITIAL_TRAINING_MODULES.reduce(
        (sum, mod) => sum + mod.durationHours,
        0
      ),
    []
  );
  const [isSyllabusOpen, setIsSyllabusOpen] = useState(false);

  useEffect(() => {
    if (!isSyllabusOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsSyllabusOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isSyllabusOpen]);

  const selectedPartner: TransportPartner = useMemo(
    () =>
      TRANSPORT_PARTNERS.find((pt) => pt.id === selectedPartnerId) ??
      TRANSPORT_PARTNERS[0],
    [selectedPartnerId]
  );

  const partnerSuitability = useMemo(
    () => evaluateVehicleSuitability(activeProfile, selectedPartner),
    [activeProfile, selectedPartner]
  );

  const pickupCorridor = useMemo(
    () =>
      NAIROBI_CORRIDORS.find((c) => c.label === pickupCorridorLabel) ??
      NAIROBI_CORRIDORS[0],
    [pickupCorridorLabel]
  );

  const matchedPlace = useMemo(
    () =>
      selectedPlaceId === 'custom'
        ? null
        : INITIAL_PLACES.find((pl) => pl.id === selectedPlaceId) ?? null,
    [selectedPlaceId]
  );

  const estimatedTotalKes = useMemo(() => {
    const base = pickupCorridor.baseFareKes;
    const premium = Math.round(base * selectedPartner.accessibilityPremiumRate);
    const gross = base + premium;
    const discount =
      timingMode === 'scheduled'
        ? Math.round(gross * selectedPartner.scheduledDiscountRate)
        : 0;
    return gross - discount;
  }, [pickupCorridor, selectedPartner, timingMode]);

  const scrollToSection = (id: string) => {
    document
      .getElementById(id)
      ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const openContactTopic = (topic: string) => {
    setFormTab('contact');
    setInquiryTopic(topic);
    setSubmittedRef(null);
    setFormError(null);
    scrollToSection('contact-section');
  };

  const handleSubmitQuote = (e: React.FormEvent) => {
    e.preventDefault();
    const dest = matchedPlace ? matchedPlace.name : customDestination.trim();
    if (!dest) {
      setFormError('Select a Nairobi destination or enter your destination.');
      return;
    }
    if (!contactName.trim() || !contactPhone.trim()) {
      setFormError('Enter your name and phone number so Nia dispatch can reach you.');
      return;
    }
    if (!partnerSuitability.compatible) {
      setFormError(
        `${selectedPartner.name} does not fit ${activeProfile.name}: ${partnerSuitability.issues.join(
          ' '
        )}`
      );
      return;
    }
    setFormError(null);
    const code = `NIA-Q-${Math.floor(1000 + Math.random() * 8999)}`;
    setSubmittedRef({
      refCode: code,
      summary: `${contactName.trim()} (${contactPhone.trim()}) · ${pickupCorridor.label} → ${dest} via ${selectedPartner.name} (${formatKes(
        estimatedTotalKes
      )} est. · ${
        timingMode === 'scheduled' ? `${pickupDate} at ${pickupTime}` : 'On-demand'
      })`,
    });
  };

  const handleSubmitInquiry = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inquiryName.trim() || (!inquiryEmail.trim() && !inquiryPhone.trim())) {
      setFormError('Please provide your name and an email or phone number.');
      return;
    }
    if (!inquiryMessage.trim()) {
      setFormError('Please enter a short message about how Nia can help.');
      return;
    }
    setFormError(null);
    const code = `NIA-INQ-${Math.floor(1000 + Math.random() * 8999)}`;
    setSubmittedRef({
      refCode: code,
      summary: `${inquiryTopic} inquiry from ${inquiryName.trim()} (${
        inquiryPhone.trim() || inquiryEmail.trim()
      }).`,
    });
  };

  return (
    <div id="top" className="bg-[#F6F8F7] dark:bg-[#0B1220] text-[#15213B] dark:text-[#F3F5F4] transition-colors">
      {/* 1. UNIFORM HERO — Seamlessly Matches Light (#F6F8F7) & Dark (#0B1220) Modes */}
      <section
        aria-labelledby="overview-hero-heading"
        className="bg-[#F6F8F7] dark:bg-[#0B1220]"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 py-10 sm:py-14 lg:py-16 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left Column */}
          <div className="lg:col-span-6 space-y-6">
            <h1
              id="overview-hero-heading"
              className="font-display text-4xl sm:text-5xl lg:text-[3.5rem] font-extrabold tracking-tight text-[#15213B] dark:text-white leading-[1.08] [text-wrap:balance]"
            >
              Every ride carries your access needs{' '}
              <span className="text-[#0E7C74] dark:text-teal-300 underline decoration-[#FDB913] decoration-4 underline-offset-8">
                before pickup.
              </span>
            </h1>

            <p className="text-base sm:text-lg text-[#15213B]/75 dark:text-slate-300 leading-relaxed max-w-xl">
              Nia matches wheelchair users, blind and deaf riders, hospitals, and
              employers with converted accessible vehicles and disability-trained
              drivers across Nairobi.
            </p>

            <div className="pt-4 space-y-2">
              <AppStoreButtons
                tone="auto"
                onRequestMobileApp={() => openContactTopic('Nia Mobile App Early Access')}
              />
              <p className="text-xs text-[#15213B]/60 dark:text-slate-400">
                Nia Mobile App for Android &amp; iOS — join early access
              </p>
            </div>
          </div>

          {/* Right Column: Framed Editorial WAV Showcase with Glass Controls & Selector Strip */}
          <div className="lg:col-span-6 space-y-3">
            <div
              aria-label="Nia verified accessible vehicles showcase"
              className={`relative rounded-2xl overflow-hidden border border-[#15213B]/12 dark:border-white/12 bg-[#15213B] dark:bg-[#0F172A] ${
                carouselExpanded ? 'ring-2 ring-[#0E7C74]' : ''
              }`}
            >
              <div
                className={`relative w-full bg-[#15213B] dark:bg-[#0F172A] ${
                  carouselExpanded ? 'h-80 sm:h-[27rem]' : 'h-72 sm:h-[23rem]'
                }`}
              >
                {!failedSlides[currentSlide.id] ? (
                  <img
                    src={currentSlide.image}
                    alt={currentSlide.alt}
                    referrerPolicy="no-referrer"
                    onError={() =>
                      setFailedSlides((prev) => ({
                        ...prev,
                        [currentSlide.id]: true,
                      }))
                    }
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center p-6 text-slate-200 bg-[#15213B] dark:bg-[#0F172A]">
                    <Accessibility
                      className="w-12 h-12 text-[#FDB913] mb-2"
                      aria-hidden="true"
                    />
                    <div className="font-display font-bold text-base">
                      {currentSlide.badge}
                    </div>
                  </div>
                )}

                {/* Measured Dark Gradient Scrim for Legible Caption */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-[#0B1220]/90 via-[#0B1220]/45 to-transparent"
                />

                {/* Top-Right Compact Glass Controls */}
                <div className="absolute top-3 right-3 flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setCarouselPaused((p) => !p)}
                    aria-label={carouselPaused ? 'Play slideshow' : 'Pause slideshow'}
                    className="w-10 h-10 min-w-[40px] min-h-[40px] rounded-lg bg-[#0B1220]/65 hover:bg-[#0B1220]/85 backdrop-blur-sm text-white border border-white/20 flex items-center justify-center transition-colors"
                  >
                    {carouselPaused ? (
                      <Play className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      <Pause className="w-4 h-4" aria-hidden="true" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => setCarouselExpanded((e) => !e)}
                    aria-label={carouselExpanded ? 'Shrink image' : 'Expand image'}
                    className="w-10 h-10 min-w-[40px] min-h-[40px] rounded-lg bg-[#0B1220]/65 hover:bg-[#0B1220]/85 backdrop-blur-sm text-white border border-white/20 flex items-center justify-center transition-colors"
                  >
                    {carouselExpanded ? (
                      <Minimize2 className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      <Maximize2 className="w-4 h-4" aria-hidden="true" />
                    )}
                  </button>
                </div>

                {/* Bottom Caption & Stepper Controls */}
                <div className="absolute inset-x-0 bottom-0 p-4 sm:p-5 flex items-end justify-between gap-4">
                  <div className="space-y-1 min-w-0">
                    <div className="text-xs font-bold tracking-wide text-[#FDB913]">
                      {currentSlide.badge}
                    </div>
                    <p className="text-xs sm:text-sm text-white/95 leading-snug">
                      {currentSlide.caption}
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        setSlideIndex(
                          (prev) =>
                            (prev - 1 + HERO_SLIDES.length) % HERO_SLIDES.length
                        )
                      }
                      aria-label="Previous vehicle slide"
                      className="w-10 h-10 min-w-[40px] min-h-[40px] rounded-lg bg-white/15 hover:bg-white/25 backdrop-blur-sm text-white border border-white/25 flex items-center justify-center transition-colors"
                    >
                      <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setSlideIndex((prev) => (prev + 1) % HERO_SLIDES.length)
                      }
                      aria-label="Next vehicle slide"
                      className="w-10 h-10 min-w-[40px] min-h-[40px] rounded-lg bg-white/15 hover:bg-white/25 backdrop-blur-sm text-white border border-white/25 flex items-center justify-center transition-colors"
                    >
                      <ChevronRight className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Interactive Slide Selector Rail */}
            <div
              className="grid grid-cols-2 sm:grid-cols-4 gap-2"
              role="tablist"
              aria-label="Select accessible vehicle view"
            >
              {HERO_SLIDES.map((slide, idx) => {
                const active = idx === slideIndex;
                return (
                  <button
                    key={slide.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setSlideIndex(idx)}
                    className={`min-h-[42px] px-3 py-2 rounded-lg text-xs font-semibold text-left border transition-colors whitespace-nowrap truncate ${
                      active
                        ? 'bg-[#0E7C74] text-white border-[#0E7C74]'
                        : 'bg-white dark:bg-[#0F172A] text-[#15213B]/80 dark:text-slate-300 border-[#15213B]/12 dark:border-white/12 hover:border-[#0E7C74]'
                    }`}
                  >
                    <span className="font-mono text-[11px] mr-1.5 opacity-75">
                      0{idx + 1}
                    </span>
                    {slide.shortLabel}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* 2. WHAT IS NIA? — Connected-Node Timeline */}
      <section
        id="what-is-nia-section"
        aria-labelledby="what-is-nia-heading"
        className="bg-[#F6F8F7] dark:bg-[#0B1220] py-14 sm:py-20 nia-surface"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
          {/* Left Editorial Statement */}
          <div className="lg:col-span-5 space-y-4">
            <div className="text-xs font-bold tracking-wider uppercase text-[#0E7C74] dark:text-teal-300">
              What is NIA?
            </div>
            <h2
              id="what-is-nia-heading"
              className="font-display text-2xl sm:text-4xl font-extrabold text-[#15213B] dark:text-white leading-tight [text-wrap:balance]"
            >
              Inclusive transport built around Wheelchair-Accessible Vehicles
            </h2>
            <p className="text-sm sm:text-base text-[#15213B]/75 dark:text-slate-300 leading-relaxed">
              A Wheelchair-Accessible Vehicle (WAV) is a car, van, or minibus
              specially converted with ramps, hydraulic lifts, and floor securement
              so riders can travel safely—or drive while staying seated in their
              wheelchair.
            </p>
          </div>

          {/* Right Connected Path Pillars (Echoes the Nia Origin → Beacon Logo Path) */}
          <ol className="lg:col-span-7 relative space-y-0">
            {[
              {
                title: 'Access to wheelchair-accessible vehicles',
                body: 'NIA empowers riders who use wheelchairs or scooters to request accessible rides directly—connecting them with hardware-verified cars, vans, and minibuses equipped with folding ramps or hydraulic lifts.',
                isEnd: false,
              },
              {
                title: 'Partnering with the community',
                body: 'We expand on city and national accessibility efforts across Kenya by connecting riders directly to certified WAV fleets—delivering reliable, on-demand and scheduled mobility for everyone.',
                isEnd: false,
              },
              {
                title: 'Getting the most out of your WAV',
                body: 'Operate a commercial WAV or independent accessible van? Keep your regularly scheduled trips running and accept NIA WAV bookings in between to maximize vehicle uptime.',
                isEnd: true,
              },
            ].map((pillar, idx) => (
              <li key={pillar.title} className="flex gap-5 pb-8 last:pb-0 relative">
                {/* Connected Vertical Rail + Origin / Beacon Node */}
                <div className="flex flex-col items-center shrink-0 pt-1">
                  <span
                    aria-hidden="true"
                    className={`w-4 h-4 rounded-full border-2 ${
                      pillar.isEnd
                        ? 'bg-[#FDB913] border-[#15213B] dark:border-white'
                        : idx === 0
                          ? 'bg-[#F6F8F7] dark:bg-[#0B1220] border-[#0E7C74]'
                          : 'bg-[#0E7C74] border-[#0E7C74]'
                    }`}
                  />
                  {!pillar.isEnd && (
                    <span
                      aria-hidden="true"
                      className="w-px flex-1 bg-[#15213B]/20 dark:bg-white/20 mt-2"
                    />
                  )}
                </div>

                <div className="flex-1 pb-8 last:pb-0 space-y-1.5">
                  <h3 className="font-display text-lg font-bold text-[#15213B] dark:text-white">
                    {pillar.title}
                  </h3>
                  <p className="text-sm text-[#15213B]/75 dark:text-slate-300 leading-relaxed max-w-xl">
                    {pillar.body}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* 2B. WHY RIDE WITH NIA — Three Rider Commitments */}
      <section
        id="why-ride-section"
        aria-labelledby="why-ride-heading"
        className="bg-[#F6F8F7] dark:bg-[#0B1220] py-14 sm:py-16 nia-surface"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 space-y-10">
          <div className="max-w-2xl space-y-2">
            <div className="text-xs font-bold tracking-wider uppercase text-[#0E7C74] dark:text-teal-300">
              Why ride with NIA
            </div>
            <h2
              id="why-ride-heading"
              className="font-display text-2xl sm:text-3xl font-extrabold text-[#15213B] dark:text-white [text-wrap:balance]"
            >
              Built around your schedule, budget, and comfort
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 pt-2">
            <article className="space-y-2.5">
              <div className="flex items-center gap-2.5 text-[#0E7C74] dark:text-teal-300">
                <Clock className="w-5 h-5 shrink-0" aria-hidden="true" />
                <span className="font-mono text-xs font-bold tabular-nums">01</span>
              </div>
              <h3 className="font-display text-lg font-bold text-[#15213B] dark:text-white">
                Fast, flexible rides
              </h3>
              <p className="text-sm text-[#15213B]/75 dark:text-slate-300 leading-relaxed">
                When and where NIA is available, request a ride on demand that
                works around your life—not the other way around.
              </p>
            </article>

            <article className="space-y-2.5">
              <div className="flex items-center gap-2.5 text-[#0E7C74] dark:text-teal-300">
                <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden="true" />
                <span className="font-mono text-xs font-bold tabular-nums">02</span>
              </div>
              <h3 className="font-display text-lg font-bold text-[#15213B] dark:text-white">
                Trips that fit your budget
              </h3>
              <p className="text-sm text-[#15213B]/75 dark:text-slate-300 leading-relaxed">
                NIA rides are affordably priced and comparable to other everyday
                ride options.
              </p>
            </article>

            <article className="space-y-2.5">
              <div className="flex items-center gap-2.5 text-[#0E7C74] dark:text-teal-300">
                <Award className="w-5 h-5 shrink-0" aria-hidden="true" />
                <span className="font-mono text-xs font-bold tabular-nums">03</span>
              </div>
              <h3 className="font-display text-lg font-bold text-[#15213B] dark:text-white">
                Specialized drivers to assist you
              </h3>
              <p className="text-sm text-[#15213B]/75 dark:text-slate-300 leading-relaxed">
                Every person driving with NIA has completed a certification
                course offered by a third party to help you enter and exit the
                vehicle.
              </p>
            </article>
          </div>
        </div>
      </section>

      {/* 3. SERVICES — Uniform 3x2 Grid */}
      <section
        id="services-section"
        aria-labelledby="services-heading"
        className="bg-[#F6F8F7] dark:bg-[#0B1220] py-16 sm:py-20 nia-surface"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 space-y-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-2 max-w-2xl">
              <div className="text-xs font-bold tracking-wider uppercase text-[#0E7C74] dark:text-teal-300">
                Services
              </div>
              <h2
                id="services-heading"
                className="font-display text-2xl sm:text-4xl font-extrabold text-[#15213B] dark:text-white [text-wrap:balance]"
              >
                A ride for every need
              </h2>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {SERVICES_GRID.map((svc) => (
              <article
                key={svc.num}
                className="nia-card rounded-2xl p-6 flex flex-col gap-2.5 border border-[#15213B]/12 dark:border-white/12 hover:border-[#0E7C74] transition-colors h-full"
              >
                <span className="font-mono text-sm font-bold text-[#0E7C74] dark:text-teal-300 tabular-nums">
                  {svc.num}
                </span>
                <h3 className="font-display text-lg font-bold text-[#15213B] dark:text-white">
                  {svc.title}
                </h3>
                <p className="text-sm text-[#15213B]/75 dark:text-slate-300 leading-relaxed">
                  {svc.summary}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 4. PARTNERS — Clean Split Directory */}
      <section
        id="partners-section"
        aria-labelledby="partnership-portal-heading"
        className="bg-[#F6F8F7] dark:bg-[#0B1220] py-16 sm:py-20 nia-surface"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
          {/* Left Sticky Editorial Intro */}
          <div className="lg:col-span-4 space-y-5 lg:sticky lg:top-24">
            <div className="text-xs font-bold tracking-wider uppercase text-[#0E7C74] dark:text-teal-300">
              Partnership
            </div>
            <h2
              id="partnership-portal-heading"
              className="font-display text-2xl sm:text-3xl font-extrabold text-[#15213B] dark:text-white leading-tight [text-wrap:balance]"
            >
              Built for enterprise, healthcare &amp; institutional partners
            </h2>
            <p className="text-sm text-[#15213B]/75 dark:text-slate-300 leading-relaxed">
              Coordinate recurring patient transfers, employer 5% quota commutes,
              or accessible fleet operations with clear accessibility standards.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => {
                  setFormTab('contact');
                  scrollToSection('contact-section');
                }}
                className="min-h-[46px] px-6 py-2.5 rounded-lg bg-[#0E7C74] hover:bg-[#095953] text-white text-sm font-bold inline-flex items-center gap-2 transition-colors whitespace-nowrap"
              >
                <span>Partner With Nia</span>
              </button>
            </div>
          </div>

          {/* Right Directory Rows */}
          <div className="lg:col-span-8 space-y-2">
            {PARTNERSHIP_CARDS.map((card, idx) => (
              <article
                key={card.title}
                className="py-5 sm:py-6 flex flex-col sm:flex-row sm:items-start gap-2 sm:gap-6"
              >
                <div className="flex items-center gap-3 sm:w-56 shrink-0">
                  <span className="font-mono text-xs font-semibold text-[#15213B]/45 dark:text-slate-500 tabular-nums">
                    0{idx + 1}
                  </span>
                  <h3 className="font-display text-base font-bold text-[#15213B] dark:text-white">
                    {card.title}
                  </h3>
                </div>
                <div className="flex-1 space-y-1">
                  <p className="text-sm text-[#15213B]/75 dark:text-slate-300 leading-relaxed">
                    {card.summary}
                  </p>
                </div>
                <span className="font-mono text-xs font-bold text-[#0E7C74] dark:text-teal-300 shrink-0 sm:w-14 sm:text-right">
                  {card.tag}
                </span>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 5. VEHICLES & DRIVE WITH NIA — 4-Photo WAV Gallery + 4-Step Onboarding */}
      <section
        id="vehicles-section"
        aria-labelledby="drive-with-nia-heading"
        className="bg-[#F6F8F7] dark:bg-[#0B1220] py-16 sm:py-20 nia-surface"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 space-y-14">
          {/* Header */}
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="space-y-2 max-w-3xl">
              <div className="text-xs font-bold tracking-wider uppercase text-[#0E7C74] dark:text-teal-300">
                Vehicles &amp; Drive with NIA
              </div>
              <h2
                id="drive-with-nia-heading"
                className="font-display text-2xl sm:text-4xl font-extrabold text-[#15213B] dark:text-white leading-tight [text-wrap:balance]"
              >
                Wheelchair-Accessible Vehicles built for passengers &amp; seated drivers
              </h2>
              <p className="text-sm sm:text-base text-[#15213B]/75 dark:text-slate-300 leading-relaxed">
                Cars, vans, and minibuses specially converted so wheelchair users
                can travel safely as passengers or drive while remaining seated in
                their wheelchair.
              </p>
            </div>
          </div>

          {/* 4-Card WAV Visual Showcase (Clean Unboxed Scrim Captions) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {WAV_SHOWCASE_ITEMS.map((item) => (
              <article
                key={item.title}
                className="nia-card rounded-2xl border border-[#15213B]/12 dark:border-white/12 overflow-hidden flex flex-col hover:border-[#0E7C74] transition-colors"
              >
                <div className="aspect-[4/3] w-full bg-[#15213B] dark:bg-[#0F172A] relative overflow-hidden">
                  <img
                    src={item.image}
                    alt={item.alt}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#0B1220]/85 to-transparent"
                  />
                  <span className="absolute bottom-2.5 left-3 text-[11px] font-bold tracking-wide text-[#FDB913]">
                    {item.tag}
                  </span>
                </div>
                <div className="p-4 flex-1 flex flex-col gap-1.5">
                  <h3 className="font-display text-sm sm:text-base font-bold text-[#15213B] dark:text-white">
                    {item.title}
                  </h3>
                  <p className="text-xs text-[#15213B]/75 dark:text-slate-300 leading-relaxed">
                    {item.summary}
                  </p>
                </div>
              </article>
            ))}
          </div>

          {/* How to Start Driving with a WAV (4 Connected Steps) */}
          <div className="space-y-6">
            <h3 className="font-display text-xl sm:text-2xl font-bold text-[#15213B] dark:text-white">
              How to start driving with a WAV
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {/* Step 01 — Certification Course */}
              <article className="nia-card rounded-2xl border border-[#15213B]/12 dark:border-white/12 p-6 flex flex-col gap-2.5">
                <div className="flex items-center gap-2 text-xs font-mono font-bold text-[#0E7C74] dark:text-teal-300">
                  <span
                    aria-hidden="true"
                    className="w-2.5 h-2.5 rounded-full border-2 border-[#0E7C74]"
                  />
                  <span>Step 01</span>
                </div>
                <h4 className="font-display text-base font-bold text-[#15213B] dark:text-white">
                  Complete certification
                </h4>
                <p className="text-xs sm:text-sm text-[#15213B]/75 dark:text-slate-300 leading-relaxed">
                  Completed a certification course offered by a third party
                  to help passengers safely enter and exit the vehicle.
                </p>
              </article>

              {/* Step 02 — Get a WAV */}
              <article className="nia-card rounded-2xl border border-[#15213B]/12 dark:border-white/12 p-6 flex flex-col gap-2.5">
                <div className="flex items-center gap-2 text-xs font-mono font-bold text-[#0E7C74] dark:text-teal-300">
                  <span
                    aria-hidden="true"
                    className="w-2.5 h-2.5 rounded-full bg-[#0E7C74]/40 border-2 border-[#0E7C74]"
                  />
                  <span>Step 02</span>
                </div>
                <h4 className="font-display text-base font-bold text-[#15213B] dark:text-white">
                  Get a wheelchair-accessible vehicle
                </h4>
                <p className="text-xs sm:text-sm text-[#15213B]/75 dark:text-slate-300 leading-relaxed">
                  Use your own ramp- or lift-equipped WAV (car, van, or
                  minibus), or acquire an accessible vehicle through a verified
                  third-party fleet partner.
                </p>
              </article>

              {/* Step 03 — Opt In */}
              <article className="nia-card rounded-2xl border border-[#15213B]/12 dark:border-white/12 p-6 flex flex-col gap-2.5">
                <div className="flex items-center gap-2 text-xs font-mono font-bold text-[#0E7C74] dark:text-teal-300">
                  <span
                    aria-hidden="true"
                    className="w-2.5 h-2.5 rounded-full bg-[#0E7C74]"
                  />
                  <span>Step 03</span>
                </div>
                <h4 className="font-display text-base font-bold text-[#15213B] dark:text-white">
                  Opt in to receive WAV trips
                </h4>
                <p className="text-xs sm:text-sm text-[#15213B]/75 dark:text-slate-300 leading-relaxed">
                  Let us know your vehicle is ramp- or lift-equipped and
                  complete Nia&apos;s disability training so you can start
                  receiving WAV trip requests, recurring clinic runs, and
                  partner promotions.
                </p>
              </article>

              {/* Step 04 — Hit the road */}
              <article className="nia-card rounded-2xl border border-[#15213B]/12 dark:border-white/12 p-6 flex flex-col gap-2.5">
                <div className="flex items-center gap-2 text-xs font-mono font-bold text-[#0E7C74] dark:text-teal-300">
                  <span
                    aria-hidden="true"
                    className="w-2.5 h-2.5 rounded-full bg-[#FDB913] border border-[#15213B] dark:border-white"
                  />
                  <span>Step 04</span>
                </div>
                <h4 className="font-display text-base font-bold text-[#15213B] dark:text-white">
                  Hit the road with NIA
                </h4>
                <p className="text-xs sm:text-sm text-[#15213B]/75 dark:text-slate-300 leading-relaxed">
                  Go online on NIA and immediately start receiving WAV ride
                  requests—with rider wheelchair specs, ramp needs, and verified
                  drop-off bays attached upfront before pickup.
                </p>
              </article>
            </div>
          </div>
        </div>
      </section>

      {/* 6. DRIVER TRAINING — Two-Column Editorial Program Layout */}
      <section
        id="driver-training-section"
        aria-labelledby="driver-training-heading"
        className="bg-[#F6F8F7] dark:bg-[#0B1220] py-16 sm:py-20 nia-surface"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          {/* Left 7 Cols: Course Overview & Why Apply */}
          <div className="lg:col-span-7 space-y-9">
            <div className="space-y-3">
              <div className="text-xs font-bold tracking-wider uppercase text-[#0E7C74] dark:text-teal-300">
                Driver Training
              </div>
              <h2
                id="driver-training-heading"
                className="font-display text-2xl sm:text-4xl font-extrabold text-[#15213B] dark:text-white leading-tight [text-wrap:balance]"
              >
                Nia Disability &amp; Inclusive Mobility Course
              </h2>
              <p className="text-sm sm:text-base text-[#15213B]/75 dark:text-slate-300 leading-relaxed max-w-2xl">
                Gain the practical skills and knowledge needed to safely,
                respectfully and confidently transport passengers with
                disabilities and mobility needs.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-2">
              <div className="space-y-2">
                <h3 className="font-display text-lg font-bold text-[#15213B] dark:text-white flex items-center gap-2">
                  <BookOpen
                    className="w-5 h-5 text-[#0E7C74] dark:text-teal-300 shrink-0"
                    aria-hidden="true"
                  />
                  <span>What the Course Is About</span>
                </h3>
                <p className="text-sm text-[#15213B]/75 dark:text-slate-300 leading-relaxed">
                  The course equips drivers with practical skills in disability
                  awareness, respectful communication, wheelchair handling, safe
                  boarding and transfer assistance, and supporting passengers
                  with visual, hearing and physical disabilities.
                </p>
              </div>

              <div className="space-y-2">
                <h3 className="font-display text-lg font-bold text-[#15213B] dark:text-white flex items-center gap-2">
                  <ShieldCheck
                    className="w-5 h-5 text-[#0E7C74] dark:text-teal-300 shrink-0"
                    aria-hidden="true"
                  />
                  <span>Why This Training Is Needed</span>
                </h3>
                <p className="text-sm text-[#15213B]/75 dark:text-slate-300 leading-relaxed">
                  Many passengers with disabilities face challenges accessing
                  safe, reliable and respectful transport. Trained drivers help
                  remove these barriers by providing inclusive, accessible and
                  dignified mobility services.
                </p>
              </div>
            </div>

            {/* Why Apply? */}
            <div className="space-y-4 pt-2">
              <h3 className="font-display text-lg font-bold text-[#15213B] dark:text-white flex items-center gap-2">
                <Award
                  className="w-5 h-5 text-[#0E7C74] dark:text-teal-300 shrink-0"
                  aria-hidden="true"
                />
                <span>Why Apply?</span>
              </h3>

              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                {[
                  {
                    title: 'Professional Recognition',
                    desc: 'Earn an official Nia Disability Certificate.',
                  },
                  {
                    title: 'More Opportunities',
                    desc: 'Qualify for accessible transport trips and priority dispatch opportunities through Nia.',
                  },
                  {
                    title: 'Practical Skills',
                    desc: 'Learn safe wheelchair handling, boarding assistance and disability communication.',
                  },
                  {
                    title: 'Better Service',
                    desc: 'Build confidence in serving passengers with different accessibility needs.',
                  },
                ].map((item) => (
                  <li
                    key={item.title}
                    className="nia-card p-4 rounded-xl border border-[#15213B]/12 dark:border-white/12 space-y-1"
                  >
                    <div className="flex items-start gap-2 font-bold text-sm text-[#15213B] dark:text-white">
                      <CheckCircle2
                        className="w-4 h-4 text-[#0E7C74] dark:text-teal-300 shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <span>{item.title}:</span>
                    </div>
                    <p className="text-xs sm:text-sm text-[#15213B]/75 dark:text-slate-300 leading-relaxed pl-6">
                      {item.desc}
                    </p>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Right 5 Cols: Application Card */}
          <aside className="lg:col-span-5 rounded-2xl bg-[#15213B] dark:bg-[#0F172A] text-white p-7 sm:p-8 space-y-5 lg:sticky lg:top-24 border border-[#15213B] dark:border-white/12">
            <div className="text-xs font-bold tracking-wider uppercase text-[#FDB913]">
              Driver Training
            </div>
            <h3 className="font-display text-2xl sm:text-3xl font-extrabold text-white leading-tight [text-wrap:balance]">
              Ready to Become an Inclusive Mobility Driver?
            </h3>
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
              Apply today and become part of a transport network making mobility
              safer and more accessible for everyone.
            </p>
            <div className="pt-2">
              <button
                type="button"
                onClick={() => openContactTopic('Driver Disability Training Course')}
                className="w-full min-h-[48px] px-6 py-3 rounded-lg bg-[#0E7C74] hover:bg-[#095953] text-white text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors"
              >
                <span>Apply for Training</span>
              </button>
            </div>
          </aside>
        </div>
      </section>

      {/* 7. GET A QUOTE & CONTACT US — Uniform Light/Dark Band */}
      <section
        id="contact-section"
        aria-label="Get a Quote and Contact Us"
        className="bg-[#F6F8F7] dark:bg-[#0B1220] text-[#15213B] dark:text-white py-16 sm:py-20 nia-surface"
      >
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-10">
          {/* Clean Elevated White Form Card */}
          <div className="bg-white text-[#15213B] rounded-2xl p-6 sm:p-8 shadow-xl border border-[#15213B]/10 dark:border-white/15">
            <div
              role="tablist"
              aria-label="Request type"
              className="grid grid-cols-2 gap-1.5 p-1 rounded-lg bg-[#EDF3F2] border border-[#15213B]/10 mb-6"
            >
              <button
                type="button"
                role="tab"
                aria-selected={formTab === 'quote'}
                onClick={() => {
                  setFormTab('quote');
                  setSubmittedRef(null);
                  setFormError(null);
                }}
                className={`min-h-[42px] px-3 py-2 rounded-md text-xs sm:text-sm font-bold transition-colors ${
                  formTab === 'quote'
                    ? 'bg-[#0E7C74] text-white'
                    : 'text-[#15213B] hover:bg-white/80'
                }`}
              >
                Get a Quote
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={formTab === 'contact'}
                onClick={() => {
                  setFormTab('contact');
                  setSubmittedRef(null);
                  setFormError(null);
                }}
                className={`min-h-[42px] px-3 py-2 rounded-md text-xs sm:text-sm font-bold transition-colors ${
                  formTab === 'contact'
                    ? 'bg-[#0E7C74] text-white'
                    : 'text-[#15213B] hover:bg-white/80'
                }`}
              >
                Contact / B2B Inquiry
              </button>
            </div>

            {submittedRef ? (
              <div className="p-5 rounded-xl bg-[#EDF3F2] border border-[#0E7C74]/30 space-y-3">
                <div className="flex items-center gap-2 text-[#0E7C74] font-bold text-sm">
                  <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden="true" />
                  <span>Request Received · Ref {submittedRef.refCode}</span>
                </div>
                <p className="text-sm text-[#15213B] leading-relaxed">
                  {submittedRef.summary}
                </p>
                <button
                  type="button"
                  onClick={() => setSubmittedRef(null)}
                  className="min-h-[44px] px-5 py-2 rounded-lg bg-[#15213B] text-white text-xs font-bold hover:bg-[#0E7C74] transition-colors"
                >
                  Submit Another Request
                </button>
              </div>
            ) : formTab === 'quote' ? (
              <form onSubmit={handleSubmitQuote} className="space-y-4" noValidate>
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200">
                  <div className="text-xs font-semibold text-slate-600">
                    Attach accessibility requirements upfront
                  </div>
                  <div className="text-right">
                    <span className="text-xs text-slate-500 mr-1.5">Est. Fare:</span>
                    <span className="font-mono text-base font-bold tabular-nums text-[#0E7C74]">
                      {formatKes(estimatedTotalKes)}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="quote-name"
                      className="block text-xs font-bold text-[#15213B] mb-1"
                    >
                      Your Name
                    </label>
                    <input
                      id="quote-name"
                      type="text"
                      value={contactName}
                      onChange={(e) => setContactName(e.target.value)}
                      placeholder="Full name"
                      className="w-full min-h-[44px] rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-[#15213B]"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="quote-phone"
                      className="block text-xs font-bold text-[#15213B] mb-1"
                    >
                      Phone Number
                    </label>
                    <input
                      id="quote-phone"
                      type="tel"
                      value={contactPhone}
                      onChange={(e) => setContactPhone(e.target.value)}
                      placeholder="+254 7XX XXX XXX"
                      className="w-full min-h-[44px] rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-[#15213B]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-1.5 p-1 rounded-lg bg-[#EDF3F2] border border-[#15213B]/10">
                  <button
                    type="button"
                    aria-pressed={timingMode === 'on_demand'}
                    onClick={() => setTimingMode('on_demand')}
                    className={`min-h-[40px] px-3 py-1.5 rounded-md text-xs font-bold transition-colors ${
                      timingMode === 'on_demand'
                        ? 'bg-[#15213B] text-white'
                        : 'text-[#15213B]'
                    }`}
                  >
                    On-Demand
                  </button>
                  <button
                    type="button"
                    aria-pressed={timingMode === 'scheduled'}
                    onClick={() => setTimingMode('scheduled')}
                    className={`min-h-[40px] px-3 py-1.5 rounded-md text-xs font-bold transition-colors ${
                      timingMode === 'scheduled'
                        ? 'bg-[#15213B] text-white'
                        : 'text-[#15213B]'
                    }`}
                  >
                    Scheduled Trip
                  </button>
                </div>

                {timingMode === 'scheduled' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      type="date"
                      aria-label="Pickup Date"
                      value={pickupDate}
                      onChange={(e) => setPickupDate(e.target.value)}
                      className="w-full min-h-[44px] rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-[#15213B]"
                    />
                    <select
                      aria-label="Pickup Time"
                      value={pickupTime}
                      onChange={(e) => setPickupTime(e.target.value)}
                      className="w-full min-h-[44px] rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-[#15213B]"
                    >
                      {QUICK_TIME_SLOTS.map((slot) => (
                        <option key={slot} value={slot}>
                          {slot}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div>
                  <label
                    htmlFor="quote-need"
                    className="block text-xs font-bold text-[#15213B] mb-1"
                  >
                    Accessibility &amp; Support Need
                  </label>
                  <select
                    id="quote-need"
                    value={profileId}
                    onChange={(e) => setProfileId(e.target.value)}
                    className="w-full min-h-[44px] rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-[#15213B]"
                  >
                    {INITIAL_MOBILITY_PROFILES.map((prof) => (
                      <option key={prof.id} value={prof.id}>
                        {getWheelchairLabel(prof.wheelchairType)} ·{' '}
                        {getRampLabel(prof.rampOrLift)} ·{' '}
                        {getCommunicationLabel(prof.communicationMode)}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="quote-pickup"
                      className="block text-xs font-bold text-[#15213B] mb-1"
                    >
                      Pickup Corridor
                    </label>
                    <select
                      id="quote-pickup"
                      value={pickupCorridorLabel}
                      onChange={(e) => setPickupCorridorLabel(e.target.value)}
                      className="w-full min-h-[44px] rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-[#15213B]"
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
                      htmlFor="quote-dest"
                      className="block text-xs font-bold text-[#15213B] mb-1"
                    >
                      Destination
                    </label>
                    <select
                      id="quote-dest"
                      value={selectedPlaceId}
                      onChange={(e) => setSelectedPlaceId(e.target.value)}
                      className="w-full min-h-[44px] rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-[#15213B]"
                    >
                      {INITIAL_PLACES.map((pl) => (
                        <option key={pl.id} value={pl.id}>
                          {pl.name} ({getPlaceStateTag(pl.verificationState)})
                        </option>
                      ))}
                      <option value="custom">Other Nairobi address…</option>
                    </select>
                    {selectedPlaceId === 'custom' && (
                      <input
                        type="text"
                        aria-label="Custom destination address"
                        value={customDestination}
                        onChange={(e) => setCustomDestination(e.target.value)}
                        placeholder="Enter building or street"
                        className="mt-2 w-full min-h-[44px] rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-[#15213B]"
                      />
                    )}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="quote-vehicle"
                    className="block text-xs font-bold text-[#15213B] mb-1"
                  >
                    Accessible Fleet
                  </label>
                  <select
                    id="quote-vehicle"
                    value={selectedPartner.id}
                    onChange={(e) => setSelectedPartnerId(e.target.value)}
                    className="w-full min-h-[44px] rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-[#15213B]"
                  >
                    {TRANSPORT_PARTNERS.map((pt) => {
                      const check = evaluateVehicleSuitability(activeProfile, pt);
                      return (
                        <option key={pt.id} value={pt.id}>
                          {pt.name} · {pt.doorWidthCm}cm / {pt.maxLiftKg}kg (
                          {check.compatible ? 'Compatible' : 'Not suitable'})
                        </option>
                      );
                    })}
                  </select>
                  {!partnerSuitability.compatible && (
                    <div
                      role="alert"
                      className="mt-1.5 flex items-start gap-1.5 text-xs font-semibold text-red-800"
                    >
                      <AlertTriangle
                        className="w-4 h-4 shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <span>{partnerSuitability.issues.join(' ')}</span>
                    </div>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="quote-notes"
                    className="block text-xs font-bold text-[#15213B] mb-1"
                  >
                    Support Details (Optional)
                  </label>
                  <textarea
                    id="quote-notes"
                    rows={2}
                    value={supportNotes}
                    onChange={(e) => setSupportNotes(e.target.value)}
                    placeholder="Gate instructions, escort seat, or kerbside drop-off preference"
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-[#15213B]"
                  />
                </div>

                {formError && (
                  <div
                    role="alert"
                    className="p-3 rounded-lg bg-red-50 border border-red-300 text-xs font-semibold text-red-900"
                  >
                    {formError}
                  </div>
                )}

                <button
                  type="submit"
                  className="w-full min-h-[48px] px-6 py-3 rounded-lg bg-[#0E7C74] hover:bg-[#095953] text-white text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors"
                >
                  <Send className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Request Quote</span>
                </button>
              </form>
            ) : (
              <form onSubmit={handleSubmitInquiry} className="space-y-4" noValidate>
                <div>
                  <label
                    htmlFor="contact-name"
                    className="block text-xs font-bold text-[#15213B] mb-1"
                  >
                    Name
                  </label>
                  <input
                    id="contact-name"
                    type="text"
                    value={inquiryName}
                    onChange={(e) => setInquiryName(e.target.value)}
                    placeholder="Your full name or organization"
                    className="w-full min-h-[44px] rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-[#15213B]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="contact-email"
                      className="block text-xs font-bold text-[#15213B] mb-1"
                    >
                      Email
                    </label>
                    <input
                      id="contact-email"
                      type="email"
                      value={inquiryEmail}
                      onChange={(e) => setInquiryEmail(e.target.value)}
                      placeholder="name@organization.co.ke"
                      className="w-full min-h-[44px] rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-[#15213B]"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="contact-phone"
                      className="block text-xs font-bold text-[#15213B] mb-1"
                    >
                      Phone Number
                    </label>
                    <input
                      id="contact-phone"
                      type="tel"
                      value={inquiryPhone}
                      onChange={(e) => setInquiryPhone(e.target.value)}
                      placeholder="+254 7XX XXX XXX"
                      className="w-full min-h-[44px] rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-[#15213B]"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="contact-topic"
                    className="block text-xs font-bold text-[#15213B] mb-1"
                  >
                    Partnership / Support Topic
                  </label>
                  <select
                    id="contact-topic"
                    value={inquiryTopic}
                    onChange={(e) => setInquiryTopic(e.target.value)}
                    className="w-full min-h-[44px] rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-[#15213B]"
                  >
                    <option value="Drive with NIA — WAV Driver Opt-In">
                      Drive with NIA — WAV Driver Opt-In
                    </option>
                    <option value="Nia Mobile App Early Access">
                      Nia Mobile App Early Access
                    </option>
                    <option value="Driver Disability Training Course">
                      Driver Disability Training Course
                    </option>
                    <option value="Hospital & Physio Referrals">
                      Hospital &amp; Physio Referrals
                    </option>
                    <option value="Corporate 5% PWD Quota Commutes">
                      Corporate 5% PWD Quota Commutes
                    </option>
                    <option value="Accessible Vehicle Fleet Partner">
                      Accessible Vehicle Fleet Partner
                    </option>
                    <option value="General Accessibility Support">
                      General Accessibility Support
                    </option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="contact-message"
                    className="block text-xs font-bold text-[#15213B] mb-1"
                  >
                    Message
                  </label>
                  <textarea
                    id="contact-message"
                    rows={3}
                    value={inquiryMessage}
                    onChange={(e) => setInquiryMessage(e.target.value)}
                    placeholder="Share how Nia can support your riders, patients, or team"
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-[#15213B]"
                  />
                </div>

                {formError && (
                  <div
                    role="alert"
                    className="p-3 rounded-lg bg-red-50 border border-red-300 text-xs font-semibold text-red-900"
                  >
                    {formError}
                  </div>
                )}

                <button
                  type="submit"
                  className="w-full min-h-[48px] px-6 py-3 rounded-lg bg-[#0E7C74] hover:bg-[#095953] text-white text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors"
                >
                  <Send className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Send Message</span>
                </button>
              </form>
            )}
          </div>
        </div>
      </section>

      {/* 8. QUIET MINIMALIST FOOTER */}
      <footer className="bg-[#F6F8F7] dark:bg-[#0B1220] text-[#15213B] dark:text-[#F3F5F4] py-12 nia-surface">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 grid grid-cols-1 md:grid-cols-3 gap-8 items-start">
          <div className="space-y-4">
            <NiaLogo
              variant="wordmark"
              className="h-7 w-auto text-[#15213B] dark:text-white"
            />
            <p className="text-xs text-[#15213B]/75 dark:text-slate-300 leading-relaxed max-w-xs">
              Inclusive Kenyan mobility built around disability accessibility,
              hospital transfers, and employer 5% quota compliance.
            </p>
            <AppStoreButtons
              compact
              tone="auto"
              onRequestMobileApp={() => openContactTopic('Nia Mobile App Early Access')}
            />
          </div>

          <div className="space-y-3 text-xs">
            <div className="font-bold tracking-wider uppercase text-[#0E7C74] dark:text-[#FDB913]">
              Contact
            </div>
            <div className="space-y-2 text-[#15213B] dark:text-slate-100 font-medium">
              <div className="flex items-start gap-2.5">
                <Phone
                  className="w-4 h-4 text-[#0E7C74] dark:text-[#FDB913] shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <div className="flex flex-col items-start gap-1">
                  <a
                    href="tel:+254718959518"
                    className="inline-flex items-center rounded-md px-1 py-0.5 hover:text-[#0E7C74] dark:hover:text-[#FDB913] hover:underline transition-colors"
                  >
                    +254718959518
                  </a>
                  <a
                    href="tel:+25411127809"
                    className="inline-flex items-center rounded-md px-1 py-0.5 hover:text-[#0E7C74] dark:hover:text-[#FDB913] hover:underline transition-colors"
                  >
                    +25411127809
                  </a>
                </div>
              </div>
              <div className="flex items-center gap-2.5">
                <Mail
                  className="w-4 h-4 text-[#0E7C74] dark:text-[#FDB913] shrink-0"
                  aria-hidden="true"
                />
                <a
                  href="mailto:niamobility@gmail.com"
                  className="inline-flex items-center rounded-md px-1 py-0.5 hover:text-[#0E7C74] dark:hover:text-[#FDB913] hover:underline transition-colors"
                >
                  niamobility@gmail.com
                </a>
              </div>
            </div>
            <p className="text-[#15213B]/65 dark:text-slate-400 pt-1 leading-relaxed">
              Press Ctrl+U or open Accessibility Controls in the top bar anytime
              to adjust contrast, text size, spacing, or Voice Guide.
            </p>
          </div>

          <div className="space-y-2 text-xs">
            <div className="font-bold tracking-wider uppercase text-[#0E7C74] dark:text-[#FDB913]">
              Nairobi Corridors
            </div>
            <p className="text-[#15213B]/85 dark:text-slate-200 leading-relaxed">
              Kilimani · Westlands · Upper Hill · Kileleshwa · Nairobi CBD ·
              Karen · Parklands · Lavington
            </p>
          </div>
        </div>
      </footer>

      {/* DRIVER TRAINING SYLLABUS MODAL */}
      {isSyllabusOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs"
          onClick={() => setIsSyllabusOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="syllabus-modal-title"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-3xl max-h-[88vh] flex flex-col rounded-2xl bg-white dark:bg-[#111A2B] text-[#15213B] dark:text-[#F3F5F4] border border-[#15213B]/15 dark:border-white/15 shadow-2xl overflow-hidden"
          >
            {/* Modal Header */}
            <div className="bg-[#15213B] text-white px-5 sm:px-6 py-4 flex items-start justify-between gap-4 border-b border-white/10 shrink-0">
              <div className="space-y-1">
                <div className="text-[11px] font-bold tracking-wider uppercase text-[#FDB913]">
                  Nia Driver Training Syllabus · {totalCourseHours} Hours (1–2 Weeks)
                </div>
                <h3
                  id="syllabus-modal-title"
                  className="font-display text-lg sm:text-xl font-bold text-white"
                >
                  Inclusive Mobility, Disability Etiquette &amp; Certification Syllabus
                </h3>
              </div>

              <button
                type="button"
                onClick={() => setIsSyllabusOpen(false)}
                aria-label="Close syllabus modal"
                className="w-10 h-10 min-w-[44px] min-h-[44px] rounded-lg bg-white/10 hover:bg-white/20 text-white flex items-center justify-center shrink-0 transition-colors"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="p-5 sm:p-6 overflow-y-auto space-y-7">
              {/* 1. Weekly Hour Breakdown */}
              <section aria-labelledby="syllabus-weekly-heading" className="space-y-3">
                <div className="flex items-center gap-2">
                  <Clock
                    className="w-5 h-5 text-[#0E7C74] dark:text-teal-300 shrink-0"
                    aria-hidden="true"
                  />
                  <h4
                    id="syllabus-weekly-heading"
                    className="font-display text-base sm:text-lg font-bold text-[#15213B] dark:text-white"
                  >
                    1. Weekly Hour Breakdown ({totalCourseHours} Hours Total)
                  </h4>
                </div>
                <p className="text-xs sm:text-sm text-[#15213B]/75 dark:text-slate-300 leading-relaxed">
                  Completed over 1 intensive week or 2 flexible weeks combining
                  classroom instruction, live wheelchair van drills, and road evaluation:
                </p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-4 rounded-xl border border-[#15213B]/12 dark:border-white/12 bg-[#EDF3F2] dark:bg-[#0B1220] space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-sm text-[#15213B] dark:text-white">
                        Week 1 · Foundations &amp; Securement Labs
                      </span>
                      <span className="font-mono text-xs font-bold text-[#0E7C74] dark:text-teal-300 tabular-nums">
                        28 hrs
                      </span>
                    </div>
                    <ul className="text-xs text-[#15213B]/80 dark:text-slate-200 space-y-1.5 leading-relaxed">
                      <li>
                        <strong>Module 01 (12 hrs):</strong> Disability etiquette,
                        person-first language, guide-dog laws &amp; Act 2025 duties.
                      </li>
                      <li>
                        <strong>Module 02 (16 hrs):</strong> Garage &amp; kerbside
                        drills on hydraulic lifts, ramps, brake locks &amp; 4-point straps.
                      </li>
                    </ul>
                  </div>

                  <div className="p-4 rounded-xl border border-[#15213B]/12 dark:border-white/12 bg-[#EDF3F2] dark:bg-[#0B1220] space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-sm text-[#15213B] dark:text-white">
                        Week 2 · Sensory Support &amp; Field Exam
                      </span>
                      <span className="font-mono text-xs font-bold text-[#0E7C74] dark:text-teal-300 tabular-nums">
                        32 hrs
                      </span>
                    </div>
                    <ul className="text-xs text-[#15213B]/80 dark:text-slate-200 space-y-1.5 leading-relaxed">
                      <li>
                        <strong>Module 03 (16 hrs):</strong> Boarding transfers,
                        walker/power chair handling &amp; hospital canopy drop-offs.
                      </li>
                      <li>
                        <strong>Module 04 (16 hrs):</strong> Blind sighted-guide &amp;
                        Deaf text-only drills plus supervised road assessment.
                      </li>
                    </ul>
                  </div>
                </div>
              </section>

              {/* 2. Disability Etiquette & Practical Modules */}
              <section aria-labelledby="syllabus-modules-heading" className="space-y-3">
                <div className="flex items-center gap-2">
                  <BookOpen
                    className="w-5 h-5 text-[#0E7C74] dark:text-teal-300 shrink-0"
                    aria-hidden="true"
                  />
                  <h4
                    id="syllabus-modules-heading"
                    className="font-display text-base sm:text-lg font-bold text-[#15213B] dark:text-white"
                  >
                    2. Disability Etiquette &amp; Core Training Modules
                  </h4>
                </div>

                <div className="divide-y divide-[#15213B]/10 dark:divide-white/10 border-y border-[#15213B]/10 dark:border-white/10">
                  {INITIAL_TRAINING_MODULES.map((mod) => (
                    <article key={mod.id} className="py-4 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <span className="font-mono text-xs font-bold text-[#0E7C74] dark:text-teal-300 tabular-nums">
                            {mod.number}
                          </span>
                          <h5 className="font-display text-sm font-bold text-[#15213B] dark:text-white">
                            {mod.title}
                          </h5>
                        </div>
                        <span className="font-mono text-xs font-bold text-[#15213B] dark:text-[#FDB913] tabular-nums">
                          {mod.durationHours} hrs
                        </span>
                      </div>
                      <p className="text-xs text-[#15213B]/75 dark:text-slate-300 leading-relaxed">
                        {mod.summary}
                      </p>
                      <ul className="space-y-1 text-xs text-[#15213B]/80 dark:text-slate-200 list-disc list-inside pt-1">
                        {mod.keyTakeaways.map((tip) => (
                          <li key={tip}>{tip}</li>
                        ))}
                      </ul>
                    </article>
                  ))}
                </div>
              </section>

              {/* 3. Certification Process */}
              <section aria-labelledby="syllabus-cert-heading" className="space-y-3">
                <div className="flex items-center gap-2">
                  <Award
                    className="w-5 h-5 text-[#0E7C74] dark:text-teal-300 shrink-0"
                    aria-hidden="true"
                  />
                  <h4
                    id="syllabus-cert-heading"
                    className="font-display text-base sm:text-lg font-bold text-[#15213B] dark:text-white"
                  >
                    3. Certification Process
                  </h4>
                </div>

                <ol className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <li className="p-3.5 rounded-xl border border-[#15213B]/12 dark:border-white/12 bg-[#F6F8F7] dark:bg-[#0B1220] space-y-1">
                    <div className="font-bold text-[#0E7C74] dark:text-teal-300">
                      Step 1 · Complete All {totalCourseHours} Course Hours
                    </div>
                    <p className="text-[#15213B]/75 dark:text-slate-300 leading-relaxed">
                      Finish every theory session and instructor-led wheelchair
                      lift, ramp, and securement drill across Modules 01–04.
                    </p>
                  </li>
                  <li className="p-3.5 rounded-xl border border-[#15213B]/12 dark:border-white/12 bg-[#F6F8F7] dark:bg-[#0B1220] space-y-1">
                    <div className="font-bold text-[#0E7C74] dark:text-teal-300">
                      Step 2 · Practical Vehicle &amp; Etiquette Observation
                    </div>
                    <p className="text-[#15213B]/75 dark:text-slate-300 leading-relaxed">
                      Demonstrate kerb alignment, 4-point frame strapping,
                      sighted-guide support, and Deaf text-only dispatch live.
                    </p>
                  </li>
                  <li className="p-3.5 rounded-xl border border-[#15213B]/12 dark:border-white/12 bg-[#F6F8F7] dark:bg-[#0B1220] space-y-1">
                    <div className="font-bold text-[#0E7C74] dark:text-teal-300">
                      Step 3 · Pass 100% Safety Assessment
                    </div>
                    <p className="text-[#15213B]/75 dark:text-slate-300 leading-relaxed">
                      Score 4/4 on the mandatory disability safety, emergency
                      release, and passenger dignity evaluation.
                    </p>
                  </li>
                  <li className="p-3.5 rounded-xl border border-[#15213B]/12 dark:border-white/12 bg-[#F6F8F7] dark:bg-[#0B1220] space-y-1">
                    <div className="font-bold text-[#0E7C74] dark:text-teal-300">
                      Step 4 · Receive Official Nia Certificate
                    </div>
                    <p className="text-[#15213B]/75 dark:text-slate-300 leading-relaxed">
                      Issued an official Nia Disability Accessibility Certificate
                      for priority hospital, corporate 5% quota, and WAV dispatch.
                    </p>
                  </li>
                </ol>
              </section>
            </div>

            {/* Modal Footer */}
            <div className="px-5 sm:px-6 py-4 bg-[#F6F8F7] dark:bg-[#0B1220] border-t border-[#15213B]/10 dark:border-white/10 flex flex-wrap items-center justify-between gap-3 shrink-0">
              <button
                type="button"
                onClick={() => setIsSyllabusOpen(false)}
                className="min-h-[44px] px-5 py-2 rounded-lg border border-[#15213B]/20 dark:border-white/20 text-xs sm:text-sm font-bold text-[#15213B] dark:text-white hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
              >
                Close Syllabus
              </button>

              <button
                type="button"
                onClick={() => {
                  setIsSyllabusOpen(false);
                  openContactTopic('Driver Disability Training Course');
                }}
                className="min-h-[44px] px-6 py-2 rounded-lg bg-[#0E7C74] hover:bg-[#095953] text-white text-xs sm:text-sm font-bold inline-flex items-center gap-2 transition-colors"
              >
                <span>Sign Up for the Course</span>
                <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
