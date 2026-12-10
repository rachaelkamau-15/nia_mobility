import React, { useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  Cross,
  MapPin,
  MessageCircle,
  PhoneCall,
  Radio,
  RotateCcw,
  ShieldAlert,
  Square,
  Volume2,
  X,
} from 'lucide-react';
import { RideRequest, RideStatus, TrustedContact } from '../types/nia';
import { getRampLabel, getRideStatusLabel } from '../data/mockNairobiData';
import { AccessibleModal } from './AccessibleModal';

interface EmergencyModalProps {
  isOpen: boolean;
  onClose: () => void;
  onRestoreFocus?: () => void;
  activeRide: RideRequest | null;
  trustedContacts?: TrustedContact[];
  onLogSimulatedSos?: (rideId: string, target: string, refId: string) => void;
  voiceGuideEnabled?: boolean;
  voiceGuideInstruction?: string;
  onRepeatVoiceGuide?: () => void;
  onStopVoiceGuide?: () => void;
}

const NAIROBI_EMERGENCY_CONTACTS = [
  {
    service: 'Kenya Police / National Emergency',
    detail: '24/7 Police, Fire & Ambulance Toll-Free',
    number: '999',
    tel: '999',
  },
  {
    service: 'Kenya Red Cross / E-Plus Ambulance',
    detail: 'Medical Emergency & Accessible Evacuation',
    number: '1199',
    tel: '1199',
  },
  {
    service: 'St. John Ambulance Nairobi',
    detail: 'Countywide Trauma & First Aid Dispatch',
    number: '+254 721 225 285',
    tel: '+254721225285',
  },
  {
    service: 'Nia 24/7 Accessibility Safety Desk',
    detail: 'Caregiver & Driver Escalation Line',
    number: '+254 700 642 999',
    tel: '+254700642999',
  },
];

const STATUS_SEQUENCE: RideStatus[] = [
  'pending_partner',
  'driver_assigned',
  'en_route',
  'arrived_kerb',
  'boarding',
  'in_transit',
  'completed',
];

function getNearestNairobiResponders(ride: RideRequest | null) {
  const locationText = `${ride?.pickup ?? ''} ${ride?.destination ?? ''}`.toLowerCase();
  const idx = ride ? Math.max(0, STATUS_SEQUENCE.indexOf(ride.status)) : 0;
  const t = idx / (STATUS_SEQUENCE.length - 1);

  if (locationText.includes('westlands') || locationText.includes('parklands')) {
    return {
      policeStation: 'Parklands Police Station (1.1 km away)',
      ambulanceService: 'Aga Khan / E-Plus Ambulance Unit (0.9 km away)',
      gpsCoords: `${(-1.2635 - t * 0.004).toFixed(5)}, ${(36.8024 + t * 0.006).toFixed(5)}`,
    };
  }
  if (locationText.includes('karen')) {
    return {
      policeStation: 'Karen Police Station (1.4 km away)',
      ambulanceService: 'AAR Karen Rescue Ambulance (1.6 km away)',
      gpsCoords: `${(-1.3192 + t * 0.008).toFixed(5)}, ${(36.7085 + t * 0.012).toFixed(5)}`,
    };
  }
  if (
    locationText.includes('cbd') ||
    locationText.includes('upper hill') ||
    locationText.includes('nairobi hospital')
  ) {
    return {
      policeStation: 'Capitol Hill / Kilimani Police Station (0.8 km away)',
      ambulanceService: 'The Nairobi Hospital / Red Cross 1199 Ambulance (0.7 km away)',
      gpsCoords: `${(-1.2965 - t * 0.003).toFixed(5)}, ${(36.8045 + t * 0.005).toFixed(5)}`,
    };
  }
  return {
    policeStation: 'Kilimani Police Station (0.9 km away)',
    ambulanceService: 'Kenya Red Cross E-Plus Ambulance (1.2 km away)',
    gpsCoords: `${(-1.2921 - t * 0.006).toFixed(5)}, ${(36.7862 + t * 0.009).toFixed(5)}`,
  };
}

export const EmergencyModal: React.FC<EmergencyModalProps> = ({
  isOpen,
  onClose,
  onRestoreFocus,
  activeRide,
  trustedContacts = [],
  onLogSimulatedSos,
  voiceGuideEnabled = false,
  voiceGuideInstruction,
  onRepeatVoiceGuide,
  onStopVoiceGuide,
}) => {
  const [copied, setCopied] = useState(false);
  const [directDispatch, setDirectDispatch] = useState<{
    type: 'police' | 'ambulance';
    target: string;
    coords: string;
    timestamp: string;
    referenceId: string;
  } | null>(null);

  const responders = getNearestNairobiResponders(activeRide);

  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const liveTrackUrl = activeRide
    ? activeRide.shareToken
      ? `${origin}/?share=${activeRide.shareToken}`
      : `${origin}/?trip=${activeRide.id}`
    : origin;

  const whatsappMessage = activeRide
    ? [
        `NIA EMERGENCY ASSISTANCE — NAIROBI`,
        `Rider: ${activeRide.riderName}`,
        `Trip ID: ${activeRide.id} (${getRideStatusLabel(activeRide.status)})`,
        `Current GPS: ${responders.gpsCoords}`,
        `Route: ${activeRide.pickup} -> ${activeRide.destination}`,
        `Drop-off point: ${activeRide.dropOffNote}`,
        `Mobility requirement: ${getRampLabel(activeRide.needsSnapshot.rampOrLift)}`,
        `Driver & Vehicle: ${
          activeRide.driverName
            ? `${activeRide.driverName} · ${activeRide.vehicleModel} (${activeRide.vehiclePlate})`
            : `Awaiting assignment (${activeRide.partnerName})`
        }`,
        `Live Nairobi GPS & Status Link: ${liveTrackUrl}`,
      ].join('\n')
    : `NIA EMERGENCY ASSISTANCE — NAIROBI\nCurrent GPS: ${responders.gpsCoords}\nRequesting immediate assistance.\nLive Link: ${liveTrackUrl}`;

  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(whatsappMessage)}`;

  const handleCopyMessage = () => {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(whatsappMessage).catch(() => {});
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2500);
  };

  const handleDirectNotify = (type: 'police' | 'ambulance') => {
    const nowTime = new Date().toLocaleTimeString('en-KE', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
    const target =
      type === 'police'
        ? responders.policeStation
        : responders.ambulanceService;
    const refId = `SOS-SIM-${Math.floor(1000 + Math.random() * 9000)}`;
    setDirectDispatch({
      type,
      target,
      coords: responders.gpsCoords,
      timestamp: nowTime,
      referenceId: refId,
    });
    if (activeRide) {
      onLogSimulatedSos?.(activeRide.id, target, refId);
    }
  };

  return (
    <AccessibleModal
      isOpen={isOpen}
      onClose={onClose}
      onRestoreFocus={onRestoreFocus}
      labelledBy="emergency-modal-title"
      describedBy="emergency-modal-desc"
      maxWidthClass="max-w-xl"
    >
      {/* Modal Header */}
      <header className="bg-red-700 text-white px-6 py-4 flex items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <ShieldAlert className="w-5 h-5 shrink-0" aria-hidden="true" />
          <div>
            <h2
              id="emergency-modal-title"
              className="font-display text-lg font-bold leading-tight"
            >
              Emergency Assistance (SOS) — Nairobi
            </h2>
            <p id="emergency-modal-desc" className="text-xs text-red-100">
              Direct help dispatch, Nairobi emergency numbers, and written GPS
              location sharing
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="p-2 min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-lg text-red-100 hover:text-white hover:bg-red-800 transition-colors"
          aria-label="Close emergency assistance dialog"
        >
          <X className="w-5 h-5" aria-hidden="true" />
        </button>
      </header>

      <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto">
        {voiceGuideEnabled && voiceGuideInstruction && (
          <div
            aria-label="Emergency Voice Guide instruction"
            aria-live="off"
            className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-500 dark:border-slate-600 space-y-2"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0F2942] dark:text-teal-300">
                <Volume2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Nia Voice Guide</span>
              </span>
              <div className="flex flex-wrap items-center gap-2">
                {onRepeatVoiceGuide && (
                  <button
                    type="button"
                    onClick={onRepeatVoiceGuide}
                    className="min-h-[44px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-500 dark:border-slate-500 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-100"
                  >
                    <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Repeat</span>
                  </button>
                )}
                {onStopVoiceGuide && (
                  <button
                    type="button"
                    onClick={onStopVoiceGuide}
                    className="min-h-[44px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-500 dark:border-slate-500 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-100"
                  >
                    <Square className="w-3.5 h-3.5 text-[#C2410C]" aria-hidden="true" />
                    <span>Stop</span>
                  </button>
                )}
              </div>
            </div>
            <p className="text-xs text-slate-800 dark:text-slate-100 leading-relaxed">
              {voiceGuideInstruction}
            </p>
          </div>
        )}

        {/* Direct Help: One-Tap Police & Ambulance GPS Dispatch */}
        <section
          aria-labelledby="emergency-direct-help-heading"
          className="p-4 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Radio
                className="w-4 h-4 text-red-700 dark:text-red-300 shrink-0"
                aria-hidden="true"
              />
              <h3
                id="emergency-direct-help-heading"
                className="font-display text-sm font-bold text-red-950 dark:text-red-100"
              >
                Direct Help — One-Tap GPS Dispatch (Demo Simulation)
              </h3>
            </div>
            <span className="font-mono text-xs font-semibold text-red-900 dark:text-red-200 tabular-nums inline-flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{responders.gpsCoords}</span>
            </span>
          </div>

          <div className="text-xs text-red-950 dark:text-red-100 space-y-1">
            <div>
              <strong>Nearest Police:</strong> {responders.policeStation}
            </div>
            <div>
              <strong>Nearest Ambulance:</strong> {responders.ambulanceService}
            </div>
            <div className="text-red-800 dark:text-red-200">
              In a real emergency in Kenya, also dial 999 or 1199 below.
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => handleDirectNotify('police')}
              className="min-h-[44px] inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-lg bg-red-700 text-white text-xs font-semibold hover:bg-red-800 transition-colors text-center"
            >
              <ShieldAlert className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>One-Tap Notify Police</span>
            </button>

            <button
              type="button"
              onClick={() => handleDirectNotify('ambulance')}
              className="min-h-[44px] inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-lg bg-[#0F2942] text-white text-xs font-semibold hover:bg-slate-800 transition-colors text-center"
            >
              <Cross className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>One-Tap Notify Ambulance</span>
            </button>
          </div>

          {directDispatch && (
            <div
              role="status"
              aria-live="polite"
              className="p-3.5 rounded-lg bg-white dark:bg-slate-900 border border-red-300 dark:border-red-700 text-xs text-slate-900 dark:text-slate-100 space-y-1"
            >
              <div className="font-semibold text-red-800 dark:text-red-300 flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2
                    className="w-4 h-4 text-teal-700 dark:text-teal-400 shrink-0"
                    aria-hidden="true"
                  />
                  <span>
                    Simulated Dispatch Logged ({directDispatch.referenceId})
                  </span>
                </span>
                <span className="font-mono text-slate-600 dark:text-slate-300 tabular-nums">
                  {directDispatch.timestamp}
                </span>
              </div>
              <div className="text-slate-700 dark:text-slate-200">
                <strong className="text-red-800 dark:text-red-300">
                  Demo Simulation Only — Does NOT contact Kenya 999 or 1199 dispatch.
                </strong>{' '}
                Prepared GPS payload (
                <span className="font-mono">{directDispatch.coords}</span>)
                {activeRide ? `, rider ${activeRide.riderName}` : ''}{' '}
                {activeRide?.vehiclePlate
                  ? `and plate ${activeRide.vehiclePlate} `
                  : ''}
                for <strong>{directDispatch.target}</strong>. Use the live phone or
                SMS buttons below in a real emergency.
              </div>
            </div>
          )}
        </section>

        {trustedContacts.length > 0 && (
          <section aria-labelledby="emergency-saved-trusted-heading">
            <h3
              id="emergency-saved-trusted-heading"
              className="text-xs font-semibold text-slate-700 dark:text-slate-200 mb-2"
            >
              Your Saved Trusted Contacts (Direct Call & SMS)
            </h3>
            <ul className="divide-y divide-slate-300 dark:divide-slate-600 border border-slate-300 dark:border-slate-600 rounded-xl overflow-hidden">
              {trustedContacts.map((tc) => (
                <li
                  key={tc.id}
                  className="px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 bg-white dark:bg-slate-800/70"
                >
                  <div>
                    <div className="text-xs font-bold text-slate-900 dark:text-white">
                      {tc.name} ({tc.relationship})
                    </div>
                    <div className="text-xs font-mono text-slate-600 dark:text-slate-300">
                      {tc.phone}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <a
                      href={`sms:${tc.phone}?body=${encodeURIComponent(whatsappMessage)}`}
                      className="min-h-[44px] inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-teal-700 dark:border-teal-400 bg-teal-50 dark:bg-teal-950/60 text-teal-900 dark:text-teal-200 text-xs font-semibold"
                    >
                      <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Text SMS</span>
                    </a>
                    <a
                      href={`tel:${tc.phone}`}
                      className="min-h-[44px] inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-400 dark:border-slate-600 text-slate-900 dark:text-white font-mono text-xs font-bold"
                    >
                      <PhoneCall className="w-3.5 h-3.5 text-red-700 dark:text-red-400" aria-hidden="true" />
                      <span>Call</span>
                    </a>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* Nairobi Emergency Contact Numbers */}
        <section aria-labelledby="emergency-contacts-heading">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
            <h3
              id="emergency-contacts-heading"
              className="text-xs font-semibold text-slate-700 dark:text-slate-200"
            >
              Nairobi Emergency Contacts (Toll-Free, Direct Call & SMS)
            </h3>
            <span className="text-xs font-semibold text-teal-800 dark:text-teal-300">
              No voice call required — use Text SMS, WhatsApp, or Copy Written Alert below
            </span>
          </div>
          <ul className="divide-y divide-slate-300 dark:divide-slate-600 border border-slate-300 dark:border-slate-600 rounded-xl overflow-hidden">
            {NAIROBI_EMERGENCY_CONTACTS.map((contact) => (
              <li
                key={contact.service}
                className="px-4 py-3 flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-slate-800/70"
              >
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-slate-900 dark:text-white">
                    {contact.service}
                  </div>
                  <div className="text-xs text-slate-600 dark:text-slate-300 nia-muted">
                    {contact.detail}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {contact.tel.startsWith('+') && (
                    <a
                      href={`sms:${contact.tel}?body=${encodeURIComponent(whatsappMessage)}`}
                      aria-label={`Text SMS to ${contact.service} at ${contact.number}`}
                      className="min-h-[44px] inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-teal-700 dark:border-teal-400 bg-teal-50 dark:bg-teal-950/60 hover:bg-teal-100 dark:hover:bg-teal-900/60 text-teal-900 dark:text-teal-200 text-xs font-semibold transition-colors"
                    >
                      <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Text SMS</span>
                    </a>
                  )}
                  <a
                    href={`tel:${contact.tel}`}
                    aria-label={`Call ${contact.service} at ${contact.number}`}
                    className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-400 dark:border-slate-600 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-900 dark:text-white font-mono text-xs font-bold tabular-nums whitespace-nowrap transition-colors"
                  >
                    <PhoneCall
                      className="w-3.5 h-3.5 text-red-700 dark:text-red-400"
                      aria-hidden="true"
                    />
                    <span>{contact.number}</span>
                  </a>
                </div>
              </li>
            ))}
          </ul>
        </section>

        {/* Active Ride Live Location & Text/WhatsApp Share */}
        <section
          aria-labelledby="emergency-gps-details-heading"
          className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-3"
        >
          <div className="flex items-center justify-between gap-2">
            <h3
              id="emergency-gps-details-heading"
              className="text-sm font-bold text-slate-900 dark:text-white"
            >
              Written Ride Details & GPS Location
            </h3>
            {activeRide && (
              <span className="font-mono text-xs font-semibold text-teal-800 dark:text-teal-300 tabular-nums">
                {activeRide.id}
              </span>
            )}
          </div>

          {activeRide ? (
            <div className="text-xs text-slate-700 dark:text-slate-300 space-y-1">
              <div>
                <strong className="text-slate-900 dark:text-white">Rider:</strong>{' '}
                {activeRide.riderName}
              </div>
              <div>
                <strong className="text-slate-900 dark:text-white">Route:</strong>{' '}
                {activeRide.pickup} → {activeRide.destination}
              </div>
              <div>
                <strong className="text-slate-900 dark:text-white">
                  Vehicle:
                </strong>{' '}
                {activeRide.driverName
                  ? `${activeRide.driverName} · ${activeRide.vehicleModel} (${activeRide.vehiclePlate})`
                  : `${activeRide.partnerName} (Awaiting driver confirmation)`}
              </div>
              <div className="font-mono text-xs text-slate-600 dark:text-slate-300 break-all pt-1">
                Link: {liveTrackUrl}
              </div>
            </div>
          ) : (
            <p className="text-xs text-slate-600 dark:text-slate-300">
              No active trip found. Copy or share your current Nairobi coordinates
              below without needing a voice call.
            </p>
          )}

          <div className="pt-1 flex flex-wrap items-center gap-2.5">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 min-w-0 sm:min-w-[200px] min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-teal-700 text-white text-xs font-semibold hover:bg-teal-800 transition-colors text-center"
            >
              <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Share Text Location via WhatsApp</span>
            </a>

            <button
              type="button"
              onClick={handleCopyMessage}
              className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-lg border border-slate-500 dark:border-slate-500 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors shrink-0"
            >
              {copied ? (
                <Check
                  className="w-4 h-4 text-teal-700 dark:text-teal-400"
                  aria-hidden="true"
                />
              ) : (
                <Copy className="w-4 h-4" aria-hidden="true" />
              )}
              <span>{copied ? 'Alert Copied' : 'Copy Written Alert'}</span>
            </button>
          </div>
        </section>
      </div>

      <footer className="px-6 py-3.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 flex justify-end">
        <button
          type="button"
          onClick={onClose}
          className="min-h-[44px] px-4 py-2 rounded-lg border border-slate-500 dark:border-slate-500 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-700"
        >
          Close Emergency Dialog
        </button>
      </footer>
    </AccessibleModal>
  );
};
