import React, { useMemo, useRef, useState } from 'react';
import {
  CalendarCheck,
  CheckCircle2,
  KeyRound,
  PauseCircle,
  PlayCircle,
  Stethoscope,
  XCircle,
} from 'lucide-react';
import {
  AccessiblePlace,
  HospitalConsentGrant,
  HospitalReferral,
  RideRequest,
} from '../types/nia';
import {
  getCategoryLabel,
  getRampLabel,
  NAIROBI_CORRIDORS,
  TRANSPORT_PARTNERS,
} from '../data/mockNairobiData';
import {
  evaluateVehicleSuitability,
  formatShortDate,
} from '../utils/accessibilityMatching';

interface HospitalReferralViewProps {
  referrals: HospitalReferral[];
  places?: AccessiblePlace[];
  onVerifyConsentCode: (
    code: string
  ) => Promise<HospitalConsentGrant | null>;
  onCreateReferral: (
    referral: HospitalReferral,
    verifiedGrant: HospitalConsentGrant,
    timeSlot: string,
    days: string[]
  ) => void;
  onUpdateReferralStatus: (
    referralId: string,
    status: NonNullable<HospitalReferral['status']>
  ) => void;
  onDispatchNextSession: (referralId: string) => void;
}

const CLINIC_OPTIONS = [
  {
    name: 'The Nairobi Hospital — Rehabilitation & Physio Wing',
    dropOffBay:
      'Physio Block Canopy Bay (step-free kerb, security ramp right at entrance)',
  },
  {
    name: 'Aga Khan University Hospital — Doctors Plaza',
    dropOffBay:
      'Outpatient Pavilion East Drop-Off Lane (level kerb, porter station 6m away)',
  },
  {
    name: 'Kenyatta National Hospital — Physio Annex',
    dropOffBay:
      'Kenyatta Rehab Annex Level Entry Gate (hospital security-assisted canopy)',
  },
];

function buildGrantNeedsSnapshot(
  grant: HospitalConsentGrant
): RideRequest['needsSnapshot'] {
  return {
    category: grant.mobilityCategory,
    wheelchairType:
      grant.rampOrLift === 'hydraulic_lift'
        ? 'power_wheelchair'
        : grant.rampOrLift === 'folding_ramp'
        ? 'manual_folding'
        : 'none',
    rampOrLift: grant.rampOrLift,
    securingStraps: grant.securingStraps,
    transferHelp: 'door_to_door_transfer',
    escortCount: 1,
    serviceAnimal: false,
    communicationMode: 'caregiver_primary',
    extraBoardingMinutes: 10,
    wheelchairWidthCm: grant.wheelchairWidthCm || undefined,
    wheelchairWeightKg: grant.wheelchairWeightKg || undefined,
    notes: 'Consented clinical transport referral.',
  };
}

export const HospitalReferralView: React.FC<HospitalReferralViewProps> = ({
  referrals,
  places = [],
  onVerifyConsentCode,
  onCreateReferral,
  onUpdateReferralStatus,
  onDispatchNextSession,
}) => {
  const [clinicName, setClinicName] = useState(CLINIC_OPTIONS[0].name);
  const [clinicianName, setClinicianName] = useState('Dr. Catherine Omondi');
  const [pickupCorridor, setPickupCorridor] = useState(
    NAIROBI_CORRIDORS[0].label
  );
  const [consentInput, setConsentInput] = useState('');
  const [verifyingConsent, setVerifyingConsent] = useState(false);
  const [verifiedGrant, setVerifiedGrant] =
    useState<HospitalConsentGrant | null>(null);
  const [partnerId, setPartnerId] = useState('partner-savanna');
  const [days, setDays] = useState<string[]>(['Tue', 'Thu']);
  const [timeSlot, setTimeSlot] = useState('09:00 AM');
  const [sessionsInput, setSessionsInput] = useState('8');
  const parsedSessions = Number(sessionsInput.trim());
  const sessionsInvalid =
    sessionsInput.trim() === '' ||
    !Number.isInteger(parsedSessions) ||
    parsedSessions < 1 ||
    parsedSessions > 24;
  const [createdBanner, setCreatedBanner] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const formErrorRef = useRef<HTMLDivElement | null>(null);

  const selectedClinic =
    CLINIC_OPTIONS.find((c) => c.name === clinicName) ?? CLINIC_OPTIONS[0];
  const matchedClinicPlace = places.find(
    (p) => p.name.trim().toLowerCase() === selectedClinic.name.trim().toLowerCase()
  );
  const selectedPartner =
    TRANSPORT_PARTNERS.find((pt) => pt.id === partnerId) ??
    TRANSPORT_PARTNERS[0];

  const partnerSuitability = useMemo(() => {
    if (!verifiedGrant) return null;
    return evaluateVehicleSuitability(
      buildGrantNeedsSnapshot(verifiedGrant),
      selectedPartner
    );
  }, [verifiedGrant, selectedPartner]);

  const handleCheckConsent = async () => {
    const clean = consentInput.trim().toUpperCase();
    if (!clean) {
      setFormError(
        'Enter the Patient Consent Code shared by the patient or caregiver (e.g. NIA-MED-DEMO101).'
      );
      window.requestAnimationFrame(() => formErrorRef.current?.focus());
      return;
    }
    setVerifyingConsent(true);
    setFormError(null);
    try {
      const grant = await onVerifyConsentCode(clean);
      if (!grant) {
        setVerifiedGrant(null);
        setFormError(
          `Consent code "${clean}" is invalid, revoked, or expired. Ask the patient/caregiver to generate an active Hospital Referral Consent Code.`
        );
        window.requestAnimationFrame(() => formErrorRef.current?.focus());
        return;
      }
      setVerifiedGrant(grant);
      const compatible = TRANSPORT_PARTNERS.find(
        (pt) =>
          evaluateVehicleSuitability(buildGrantNeedsSnapshot(grant), pt)
            .compatible
      );
      if (compatible) {
        setPartnerId(compatible.id);
      }
    } finally {
      setVerifyingConsent(false);
    }
  };

  const toggleDay = (day: string) => {
    setDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
    );
    if (formError) setFormError(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!verifiedGrant) {
      setFormError(
        'Verify a patient’s active consent code first. Hospitals cannot attach patient mobility profiles without patient consent.'
      );
      window.requestAnimationFrame(() => formErrorRef.current?.focus());
      return;
    }
    if (clinicianName.trim().length < 2) {
      setFormError('Please enter the referring clinician name.');
      window.requestAnimationFrame(() => formErrorRef.current?.focus());
      return;
    }
    if (partnerSuitability && !partnerSuitability.compatible) {
      setFormError(
        `${selectedPartner.name} cannot support ${verifiedGrant.patientDisplayName}: ${partnerSuitability.issues.join(
          ' '
        )}`
      );
      window.requestAnimationFrame(() => formErrorRef.current?.focus());
      return;
    }
    if (days.length === 0) {
      setFormError(
        'Please select at least one recurring physio day (e.g. Tue or Thu).'
      );
      window.requestAnimationFrame(() => formErrorRef.current?.focus());
      return;
    }
    if (sessionsInvalid) {
      setFormError('Please enter a whole number of sessions between 1 and 24.');
      window.requestAnimationFrame(() => formErrorRef.current?.focus());
      return;
    }
    setFormError(null);
    const activeDays = days;
    const ref: HospitalReferral = {
      id: `ref-${Date.now()}`,
      consentCode: verifiedGrant.consentCode,
      clinicName: selectedClinic.name,
      clinicDropOffBay: selectedClinic.dropOffBay,
      pickupCorridor,
      clinicianName: clinicianName.trim(),
      patientName: verifiedGrant.patientDisplayName,
      patientProfileId: verifiedGrant.profileId,
      mobilityCategory: `${getCategoryLabel(
        verifiedGrant.mobilityCategory
      )} · ${getRampLabel(verifiedGrant.rampOrLift)}`,
      partnerId: selectedPartner.id,
      partnerName: selectedPartner.name,
      destination: selectedClinic.name,
      recurringSchedule: `${activeDays.join(' & ')} · ${timeSlot}`,
      recurringDays: activeDays,
      sessionsRemaining: parsedSessions,
      sessionsCompleted: 0,
      status: 'Active',
      linkedRideIds: [],
      createdAt: formatShortDate(new Date()),
    };
    onCreateReferral(ref, verifiedGrant, timeSlot, activeDays);
    setCreatedBanner(
      `Referral & recurring ${activeDays.join(
        ' & '
      )} ride schedule created for ${verifiedGrant.patientDisplayName}.`
    );
    window.setTimeout(() => setCreatedBanner(null), 5000);
  };

  return (
    <div className="space-y-6">
      <section
        aria-labelledby="hospital-portal-heading"
        className="nia-card rounded-2xl p-6 sm:p-7 nia-surface"
      >
        <div className="flex items-center gap-2 text-xs font-semibold text-teal-800 dark:text-teal-300">
          <Stethoscope className="w-4 h-4" aria-hidden="true" />
          <span>Hospital & Physiotherapy Clinic Referral Link</span>
        </div>
        <h1
          id="hospital-portal-heading"
          className="font-display text-2xl font-bold text-slate-900 dark:text-white tracking-tight mt-1"
        >
          Patient Physio & Appointment Ride Referrals
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-300 nia-muted mt-1 max-w-3xl leading-relaxed">
          Clinics schedule recurring rehab transport only after verifying a
          patient-issued consent code. Verified clinic drop-off bays and
          multi-attribute fleet checks attach automatically.
        </p>
      </section>

      {createdBanner && (
        <div
          role="status"
          aria-live="polite"
          className="bg-teal-50 dark:bg-teal-950/60 border border-teal-300 dark:border-teal-700 rounded-xl p-4 text-xs font-semibold text-teal-950 dark:text-teal-100 flex items-center gap-2"
        >
          <CheckCircle2
            className="w-4 h-4 text-teal-700 dark:text-teal-400 shrink-0"
            aria-hidden="true"
          />
          <span>{createdBanner}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section
          aria-labelledby="hospital-form-heading"
          className="lg:col-span-6 nia-card rounded-2xl p-6 sm:p-7 nia-surface"
        >
          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <h2
              id="hospital-form-heading"
              className="font-display text-lg font-bold text-slate-900 dark:text-white"
            >
              Create Consented Clinic Transport Referral
            </h2>

            {formError && (
              <div
                ref={formErrorRef}
                id="hospital-form-error"
                role="alert"
                tabIndex={-1}
                className="p-3 rounded-lg bg-red-50 dark:bg-red-950/60 border border-red-400 dark:border-red-600 text-xs font-semibold text-red-900 dark:text-red-100 focus:outline-3 focus:outline-[#c2410c] focus:outline-offset-2 dark:focus:outline-[#fb923c]"
              >
                {formError}
              </div>
            )}

            {/* Patient Consent Code Verification */}
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-300 dark:border-slate-700 space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-900 dark:text-white">
                <KeyRound className="w-4 h-4 text-teal-700 dark:text-teal-400" aria-hidden="true" />
                <span>Step 1 · Patient Consent Code Verification (Required)</span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                Patients issue codes in Book & Profiles → Family Links &
                Consent. Demo test code:{' '}
                <code className="font-mono font-bold">NIA-MED-DEMO101</code>.
              </p>
              <div className="flex flex-col sm:flex-row gap-2">
                <label htmlFor="hosp-consent-input" className="sr-only">
                  Patient consent code
                </label>
                <input
                  id="hosp-consent-input"
                  type="text"
                  value={consentInput}
                  onChange={(e) => {
                    setConsentInput(e.target.value);
                    setVerifiedGrant(null);
                    if (formError) setFormError(null);
                  }}
                  placeholder="Enter patient code (e.g. NIA-MED-DEMO101)"
                  className="flex-1 min-h-[44px] rounded-lg border border-slate-500 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-mono uppercase text-slate-900 dark:text-slate-100"
                />
                <button
                  type="button"
                  disabled={verifyingConsent}
                  onClick={handleCheckConsent}
                  className="min-h-[44px] px-4 py-2 rounded-lg bg-[#0F2942] dark:bg-teal-700 text-white text-xs font-semibold hover:bg-slate-800 shrink-0"
                >
                  {verifyingConsent ? 'Verifying...' : 'Verify Consent'}
                </button>
              </div>

              {verifiedGrant && (
                <div
                  role="status"
                  className="p-3 rounded-lg bg-teal-50 dark:bg-teal-950/60 border border-teal-400 text-xs text-teal-950 dark:text-teal-100 space-y-0.5"
                >
                  <div className="font-bold">
                    Consent Active: {verifiedGrant.patientDisplayName} (
                    {verifiedGrant.consentCode})
                  </div>
                  <div>
                    Needs: {getCategoryLabel(verifiedGrant.mobilityCategory)} ·{' '}
                    {getRampLabel(verifiedGrant.rampOrLift)} ·{' '}
                    {verifiedGrant.securingStraps
                      ? '4-point straps required'
                      : 'Standard belt'}
                  </div>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="hosp-clinic-select"
                  className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1"
                >
                  Hospital / Physio Unit
                </label>
                <select
                  id="hosp-clinic-select"
                  value={clinicName}
                  onChange={(e) => setClinicName(e.target.value)}
                  className="w-full min-h-[44px] rounded-lg border border-slate-500 dark:border-slate-500 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
                >
                  {CLINIC_OPTIONS.map((c) => (
                    <option key={c.name} value={c.name}>
                      {c.name}
                    </option>
                  ))}
                </select>
                <p
                  className={`text-xs mt-1 ${
                    matchedClinicPlace?.verificationState === 'confirmed'
                      ? 'text-teal-800 dark:text-teal-300'
                      : 'text-amber-800 dark:text-amber-300'
                  }`}
                >
                  Drop-off bay: {selectedClinic.dropOffBay} ·{' '}
                  {matchedClinicPlace?.verificationState === 'confirmed'
                    ? 'Confirmed accessible'
                    : matchedClinicPlace?.verificationState === 'reported'
                    ? 'Reported by users'
                    : 'Not confirmed in Places Directory'}
                </p>
              </div>

              <div>
                <label
                  htmlFor="hosp-clinician-input"
                  className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1"
                >
                  Referring Clinician (required)
                </label>
                <input
                  id="hosp-clinician-input"
                  type="text"
                  required
                  aria-required="true"
                  aria-invalid={Boolean(
                    formError && clinicianName.trim().length < 2
                  )}
                  aria-describedby={
                    formError ? 'hospital-form-error' : undefined
                  }
                  value={clinicianName}
                  onChange={(e) => {
                    setClinicianName(e.target.value);
                    if (formError) setFormError(null);
                  }}
                  className="w-full min-h-[44px] rounded-lg border border-slate-500 dark:border-slate-500 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
                />
              </div>

              <div>
                <label
                  htmlFor="hosp-pickup-select"
                  className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1"
                >
                  Patient Pickup Corridor
                </label>
                <select
                  id="hosp-pickup-select"
                  value={pickupCorridor}
                  onChange={(e) => setPickupCorridor(e.target.value)}
                  className="w-full min-h-[44px] rounded-lg border border-slate-500 dark:border-slate-500 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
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
                  htmlFor="hosp-partner-select"
                  className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1"
                >
                  Recommended Partner Fleet
                </label>
                <select
                  id="hosp-partner-select"
                  value={partnerId}
                  onChange={(e) => {
                    setPartnerId(e.target.value);
                    if (formError) setFormError(null);
                  }}
                  className="w-full min-h-[44px] rounded-lg border border-slate-500 dark:border-slate-500 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
                >
                  {TRANSPORT_PARTNERS.map((pt) => {
                    const suit = verifiedGrant
                      ? evaluateVehicleSuitability(
                          buildGrantNeedsSnapshot(verifiedGrant),
                          pt
                        )
                      : null;
                    return (
                      <option key={pt.id} value={pt.id}>
                        {pt.name}
                        {suit
                          ? suit.compatible
                            ? ' — Suitable'
                            : ' — Incompatible'
                          : ''}
                      </option>
                    );
                  })}
                </select>
                {partnerSuitability && !partnerSuitability.compatible && (
                  <p className="text-xs font-semibold text-red-700 dark:text-red-300 mt-1">
                    Incompatible: {partnerSuitability.issues.join(' ')}
                  </p>
                )}
              </div>
            </div>

            <fieldset
              aria-describedby={formError ? 'hospital-form-error' : undefined}
            >
              <legend className="text-xs font-semibold text-slate-800 dark:text-slate-200 mb-2">
                Recurring Physio Days (select at least one)
              </legend>
              <div className="flex flex-wrap gap-2">
                {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => {
                  const active = days.includes(d);
                  return (
                    <button
                      key={d}
                      type="button"
                      aria-pressed={active}
                      onClick={() => toggleDay(d)}
                      className={`min-h-[44px] px-3.5 py-2 rounded-lg text-xs font-semibold border transition-colors ${
                        active
                          ? 'bg-[#0F2942] dark:bg-teal-700 text-white border-[#0F2942]'
                          : 'bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 border-slate-500 dark:border-slate-500 hover:bg-slate-50'
                      }`}
                    >
                      {d}
                    </button>
                  );
                })}
              </div>
            </fieldset>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="hosp-time-select"
                  className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1"
                >
                  Appointment Time
                </label>
                <select
                  id="hosp-time-select"
                  value={timeSlot}
                  onChange={(e) => setTimeSlot(e.target.value)}
                  className="w-full min-h-[44px] rounded-lg border border-slate-500 dark:border-slate-500 bg-white dark:bg-slate-800 px-3 py-2 text-sm font-mono text-slate-900 dark:text-slate-100"
                >
                  <option value="08:30 AM">08:30 AM</option>
                  <option value="09:00 AM">09:00 AM</option>
                  <option value="11:00 AM">11:00 AM</option>
                  <option value="02:30 PM">02:30 PM</option>
                </select>
              </div>
              <div>
                <label
                  htmlFor="hosp-sessions-input"
                  className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1"
                >
                  Total Sessions Prescribed
                </label>
                <input
                  id="hosp-sessions-input"
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={24}
                  aria-invalid={sessionsInvalid}
                  aria-describedby={
                    sessionsInvalid
                      ? 'hosp-sessions-hint hosp-sessions-error'
                      : 'hosp-sessions-hint'
                  }
                  value={sessionsInput}
                  onChange={(e) => {
                    setSessionsInput(e.target.value);
                    if (formError) setFormError(null);
                  }}
                  className="w-full min-h-[44px] rounded-lg border border-slate-500 dark:border-slate-500 bg-white dark:bg-slate-800 px-3 py-2 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100"
                />
                <p
                  id="hosp-sessions-hint"
                  className="text-xs text-slate-600 dark:text-slate-300 mt-1"
                >
                  Number of sessions between 1 and 24.
                </p>
                {sessionsInvalid && (
                  <p
                    id="hosp-sessions-error"
                    role="alert"
                    className="text-xs font-semibold text-red-700 dark:text-red-300 mt-1"
                  >
                    Enter a whole number between 1 and 24 sessions.
                  </p>
                )}
              </div>
            </div>

            <button
              type="submit"
              className="w-full min-h-[48px] py-2.5 px-4 rounded-lg bg-[#C2410C] text-white text-sm font-semibold hover:bg-[#9A3412] transition-colors flex items-center justify-center gap-2"
            >
              <CalendarCheck className="w-4 h-4" aria-hidden="true" />
              <span>Send Referral & Schedule Initial Ride</span>
            </button>
          </form>
        </section>

        <section
          aria-labelledby="active-referrals-heading"
          className="lg:col-span-6 nia-card rounded-2xl p-6 sm:p-7 space-y-4 nia-surface"
        >
          <h2
            id="active-referrals-heading"
            className="font-display text-lg font-bold text-slate-900 dark:text-white"
          >
            Patient Transport Referrals ({referrals.length})
          </h2>

          <div className="space-y-3">
            {referrals.map((ref) => {
              const status = ref.status ?? 'Active';
              return (
                <article
                  key={ref.id}
                  aria-labelledby={`referral-patient-${ref.id}`}
                  className="p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/50 space-y-2.5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3
                          id={`referral-patient-${ref.id}`}
                          className="font-display font-bold text-slate-900 dark:text-white"
                        >
                          {ref.patientName}
                        </h3>
                        <span
                          className={`text-xs font-bold ${
                            status === 'Active'
                              ? 'text-teal-800 dark:text-teal-300'
                              : status === 'Paused'
                              ? 'text-amber-800 dark:text-amber-300'
                              : status === 'Completed'
                              ? 'text-slate-700 dark:text-slate-200'
                              : 'text-red-700 dark:text-red-300'
                          }`}
                        >
                          · {status}
                        </span>
                      </div>
                      <div className="text-xs text-teal-800 dark:text-teal-300 font-semibold">
                        {ref.mobilityCategory}
                      </div>
                    </div>
                    <div className="font-mono text-xs font-semibold text-slate-700 dark:text-slate-300 tabular-nums text-right">
                      <div>{ref.sessionsRemaining} left</div>
                      <div>{ref.sessionsCompleted ?? 0} completed</div>
                    </div>
                  </div>
                  <div className="text-xs text-slate-600 dark:text-slate-300 space-y-0.5">
                    <div>
                      <strong className="text-slate-900 dark:text-white">
                        Clinic:
                      </strong>{' '}
                      {ref.clinicName} ({ref.clinicianName})
                    </div>
                    {ref.clinicDropOffBay && (
                      <div>
                        <strong className="text-slate-900 dark:text-white">
                          Clinic Drop-Off Bay:
                        </strong>{' '}
                        {ref.clinicDropOffBay}
                      </div>
                    )}
                    <div>
                      <strong className="text-slate-900 dark:text-white">
                        Pickup & Partner:
                      </strong>{' '}
                      {ref.pickupCorridor ?? 'Configured corridor'} →{' '}
                      {ref.partnerName} · {ref.recurringSchedule}
                    </div>
                  </div>

                  {status !== 'Cancelled' && status !== 'Completed' && (
                    <div className="pt-2 border-t border-slate-200 dark:border-slate-700 flex flex-wrap gap-2">
                      {status === 'Active' && ref.sessionsRemaining > 0 && (
                        <button
                          type="button"
                          onClick={() => onDispatchNextSession(ref.id)}
                          className="min-h-[44px] px-3 py-1.5 rounded-lg bg-[#0F2942] dark:bg-teal-700 text-white text-xs font-semibold hover:bg-slate-800"
                        >
                          Schedule Next Session Ride
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateReferralStatus(
                            ref.id,
                            status === 'Active' ? 'Paused' : 'Active'
                          )
                        }
                        className="min-h-[44px] px-3 py-1.5 rounded-lg border border-slate-500 text-xs font-semibold text-slate-800 dark:text-slate-100 inline-flex items-center gap-1"
                      >
                        {status === 'Active' ? (
                          <>
                            <PauseCircle
                              className="w-3.5 h-3.5"
                              aria-hidden="true"
                            />
                            <span>Pause</span>
                          </>
                        ) : (
                          <>
                            <PlayCircle
                              className="w-3.5 h-3.5"
                              aria-hidden="true"
                            />
                            <span>Resume</span>
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateReferralStatus(ref.id, 'Cancelled')
                        }
                        className="min-h-[44px] px-3 py-1.5 rounded-lg border border-red-500 text-red-700 dark:text-red-300 text-xs font-semibold inline-flex items-center gap-1"
                      >
                        <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Cancel Referral</span>
                      </button>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
};
