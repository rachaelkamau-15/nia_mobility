import { WorkspaceView } from '../types/nia';

export type BookingProfileFocusMode = 'overview' | 'edit' | 'create' | null;

export interface VoiceGuideContext {
  activeView: WorkspaceView;
  bookingStep: number;
  profileFocusMode: BookingProfileFocusMode;
  emergencyOpen: boolean;
  riderName?: string;
}

export interface VoiceGuidePrompt {
  id: string;
  sectionLabel: string;
  instruction: string;
}

export type VoiceSessionState =
  | 'idle'
  | 'requesting_permission'
  | 'listening'
  | 'processing'
  | 'needs_confirmation'
  | 'success'
  | 'error';

export type DictationTargetField =
  | 'pickup'
  | 'destination'
  | 'driver_instructions'
  | 'assistance_notes';

export type VoiceGuideCommand =
  | 'nav_dashboard'
  | 'nav_profile'
  | 'nav_places'
  | 'nav_rides'
  | 'nav_booking'
  | 'nav_accessibility'
  | 'next_step'
  | 'go_back'
  | 'repeat'
  | 'goto_pickup'
  | 'goto_destination'
  | 'goto_scheduling'
  | 'goto_mobility'
  | 'goto_vehicle'
  | 'review_booking'
  | 'help'
  | 'read_field'
  | 'clear_field'
  | 'stop_speaking'
  | 'stop_listening'
  | 'cancel_command'
  | 'confirm_booking'
  | 'cancel_booking';

export interface VoiceCommandOption {
  id: VoiceGuideCommand;
  label: string;
  category: 'Navigation' | 'Booking' | 'Form Assistance' | 'Booking Action';
  samplePhrase: string;
  requiresConfirmation?: boolean;
}

export type VoiceTranscriptAnalysis =
  | {
      kind: 'dictation';
      targetField: DictationTargetField;
      spokenText: string;
      transcript: string;
    }
  | {
      kind: 'command';
      command: VoiceGuideCommand;
      option: VoiceCommandOption;
      transcript: string;
    }
  | {
      kind: 'ambiguous';
      candidates: VoiceCommandOption[];
      transcript: string;
    }
  | {
      kind: 'ignored_noise';
      transcript: string;
    }
  | {
      kind: 'unrecognized';
      transcript: string;
    };

export interface SpeechRecognitionResultLike {
  transcript: string;
  confidence?: number;
}

export interface SpeechRecognitionEventLike {
  results: ArrayLike<
    ArrayLike<SpeechRecognitionResultLike> & { isFinal?: boolean }
  >;
}

export interface SpeechRecognitionErrorEventLike {
  error: string;
}

export interface BrowserSpeechRecognition {
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives?: number;
  lang: string;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort?: () => void;
}

type SpeechRecognitionConstructor = new () => BrowserSpeechRecognition;

export function getSpeechRecognitionConstructor(): SpeechRecognitionConstructor | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  };
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

export function isSpeechRecognitionSupported(): boolean {
  return getSpeechRecognitionConstructor() !== null;
}

export const VOICE_COMMAND_CATALOG: Array<
  VoiceCommandOption & { phrases: string[] }
> = [
  // Navigation
  {
    id: 'nav_dashboard',
    label: 'Go to dashboard',
    category: 'Navigation',
    samplePhrase: 'Go to dashboard',
    phrases: [
      'go to dashboard',
      'open dashboard',
      'show dashboard',
      'go home',
      'open overview',
    ],
  },
  {
    id: 'nav_profile',
    label: 'Open my profile',
    category: 'Navigation',
    samplePhrase: 'Open my profile',
    phrases: [
      'open my profile',
      'open profile',
      'go to my profile',
      'edit my profile',
      'my mobility profile',
    ],
  },
  {
    id: 'nav_places',
    label: 'Open accessible places',
    category: 'Navigation',
    samplePhrase: 'Open accessible places',
    phrases: [
      'open accessible places',
      'go to accessible places',
      'accessible places',
      'places directory',
      'open places',
    ],
  },
  {
    id: 'nav_rides',
    label: 'Open my rides',
    category: 'Navigation',
    samplePhrase: 'Open my rides',
    phrases: [
      'open my rides',
      'go to my rides',
      'my rides',
      'open live tracking',
      'live tracking',
      'track my ride',
    ],
  },
  {
    id: 'nav_booking',
    label: 'Open ride booking',
    category: 'Navigation',
    samplePhrase: 'Open ride booking',
    phrases: [
      'open ride booking',
      'open booking',
      'book a ride',
      'start booking',
      'go to ride booking',
    ],
  },
  {
    id: 'nav_accessibility',
    label: 'Open accessibility settings',
    category: 'Navigation',
    samplePhrase: 'Open accessibility settings',
    phrases: [
      'open accessibility settings',
      'accessibility settings',
      'open settings',
      'go to accessibility settings',
    ],
  },

  // Booking navigation
  {
    id: 'next_step',
    label: 'Next step',
    category: 'Booking',
    samplePhrase: 'Next step',
    phrases: ['next step', 'go next', 'continue step', 'next'],
  },
  {
    id: 'go_back',
    label: 'Go back',
    category: 'Booking',
    samplePhrase: 'Go back',
    phrases: ['go back', 'previous step', 'previous', 'back'],
  },
  {
    id: 'repeat',
    label: 'Repeat instructions',
    category: 'Booking',
    samplePhrase: 'Repeat instructions',
    phrases: [
      'repeat instructions',
      'repeat instruction',
      'say again',
      'repeat step',
      'repeat',
    ],
  },
  {
    id: 'goto_pickup',
    label: 'Go to pickup',
    category: 'Booking',
    samplePhrase: 'Go to pickup',
    phrases: [
      'go to pickup',
      'pickup location',
      'select pickup',
      'step one pickup',
    ],
  },
  {
    id: 'goto_destination',
    label: 'Go to destination',
    category: 'Booking',
    samplePhrase: 'Go to destination',
    phrases: [
      'go to destination',
      'select destination',
      'destination',
      'step two destination',
    ],
  },
  {
    id: 'goto_scheduling',
    label: 'Go to scheduling',
    category: 'Booking',
    samplePhrase: 'Go to scheduling',
    phrases: [
      'go to scheduling',
      'go to schedule',
      'scheduling',
      'schedule time',
      'step three scheduling',
    ],
  },
  {
    id: 'goto_mobility',
    label: 'Go to mobility needs',
    category: 'Booking',
    samplePhrase: 'Go to mobility needs',
    phrases: [
      'go to mobility needs',
      'mobility needs',
      'mobility requirements',
      'step four mobility',
    ],
  },
  {
    id: 'goto_vehicle',
    label: 'Go to vehicle selection',
    category: 'Booking',
    samplePhrase: 'Go to vehicle selection',
    phrases: [
      'go to vehicle selection',
      'vehicle selection',
      'select vehicle',
      'choose vehicle',
      'select driver',
      'step five vehicle',
    ],
  },
  {
    id: 'review_booking',
    label: 'Review my booking',
    category: 'Booking',
    samplePhrase: 'Review my booking',
    phrases: [
      'review my booking',
      'review booking',
      'review fare',
      'check booking',
      'step six fare',
    ],
  },

  // Form assistance
  {
    id: 'help',
    label: 'Help me',
    category: 'Form Assistance',
    samplePhrase: 'Help me',
    phrases: [
      'help me',
      'what can i say',
      'voice commands',
      'show commands',
      'help',
    ],
  },
  {
    id: 'read_field',
    label: 'Read this field',
    category: 'Form Assistance',
    samplePhrase: 'Read this field',
    phrases: [
      'read this field',
      'read field',
      'what is in this field',
      'what field is this',
    ],
  },
  {
    id: 'clear_field',
    label: 'Clear this field',
    category: 'Form Assistance',
    samplePhrase: 'Clear this field',
    phrases: [
      'clear this field',
      'clear field',
      'erase this field',
      'reset this field',
    ],
  },
  {
    id: 'stop_speaking',
    label: 'Stop speaking',
    category: 'Form Assistance',
    samplePhrase: 'Stop speaking',
    phrases: [
      'stop speaking',
      'pause speech',
      'mute voice',
      'be quiet',
      'stop reading',
    ],
  },
  {
    id: 'stop_listening',
    label: 'Stop listening',
    category: 'Form Assistance',
    samplePhrase: 'Stop listening',
    phrases: [
      'stop listening',
      'turn off microphone',
      'disable voice commands',
      'stop voice commands',
    ],
  },
  {
    id: 'cancel_command',
    label: 'Cancel command',
    category: 'Form Assistance',
    samplePhrase: 'Cancel command',
    phrases: [
      'cancel command',
      'cancel voice command',
      'cancel pending command',
      'abort command',
      'never mind command',
    ],
  },

  // Booking actions (Always confirmation-gated)
  {
    id: 'confirm_booking',
    label: 'Confirm my booking',
    category: 'Booking Action',
    samplePhrase: 'Confirm my booking',
    requiresConfirmation: true,
    phrases: [
      'confirm my booking',
      'confirm booking',
      'submit my booking',
      'submit booking',
      'finish booking',
    ],
  },
  {
    id: 'cancel_booking',
    label: 'Cancel booking',
    category: 'Booking Action',
    samplePhrase: 'Cancel booking',
    requiresConfirmation: true,
    phrases: [
      'cancel booking',
      'cancel my booking',
      'cancel ride',
      'discard booking',
    ],
  },
];

const COMMAND_BY_ID: Record<VoiceGuideCommand, VoiceCommandOption> =
  VOICE_COMMAND_CATALOG.reduce(
    (acc, item) => {
      acc[item.id] = {
        id: item.id,
        label: item.label,
        category: item.category,
        samplePhrase: item.samplePhrase,
        requiresConfirmation: item.requiresConfirmation,
      };
      return acc;
    },
    {} as Record<VoiceGuideCommand, VoiceCommandOption>
  );

function normalizeTranscript(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[^\w\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const DICTATION_PREFIXES: Array<{
  regex: RegExp;
  targetField: DictationTargetField;
}> = [
  {
    regex:
      /^(?:dictate|set|enter|type)\s+(?:the\s+)?pickup(?:\s+location)?(?:\s+to|\s+as)?\s+(.+)$/i,
    targetField: 'pickup',
  },
  {
    regex:
      /^(?:dictate|set|enter|type)\s+(?:the\s+)?destination(?:\s+address)?(?:\s+to|\s+as)?\s+(.+)$/i,
    targetField: 'destination',
  },
  {
    regex:
      /^(?:dictate|add|set|enter)\s+(?:additional\s+)?(?:driver\s+instructions?|driver\s+notes?|drop\s*off\s+(?:note|point))(?:\s+to|\s+as)?\s+(.+)$/i,
    targetField: 'driver_instructions',
  },
  {
    regex:
      /^(?:dictate|add|set|enter)\s+(?:special\s+)?(?:assistance\s+notes?|care\s+instructions?|care\s+notes?)(?:\s+to|\s+as)?\s+(.+)$/i,
    targetField: 'assistance_notes',
  },
];

const CONVERSATIONAL_STOP_WORDS = new Set([
  'um',
  'uh',
  'okay',
  'ok',
  'yeah',
  'yes',
  'no',
  'hmm',
  'hello',
  'hi',
  'thanks',
  'thank you',
]);

function scoreTranscriptAgainstCommand(
  clean: string,
  phrases: string[]
): number {
  let best = 0;
  for (const phrase of phrases) {
    if (clean === phrase) {
      return 1;
    }
    if (clean.includes(phrase)) {
      const ratio = phrase.length / Math.max(clean.length, phrase.length);
      best = Math.max(best, 0.72 + ratio * 0.25);
    } else {
      const cleanWords = clean.split(' ');
      const phraseWords = phrase.split(' ');
      if (cleanWords.length <= 6 && phraseWords.length >= 2) {
        const overlap = phraseWords.filter((w) => cleanWords.includes(w)).length;
        const coverage = overlap / phraseWords.length;
        if (coverage >= 0.75) {
          best = Math.max(best, 0.62 * coverage);
        }
      }
    }
  }
  return best;
}

export function parseVoiceGuideCommand(
  rawTranscript: string
): VoiceGuideCommand | null {
  const analysis = analyzeVoiceTranscript([{ transcript: rawTranscript }]);
  return analysis.kind === 'command' ? analysis.command : null;
}

export function analyzeVoiceTranscript(
  alternatives: Array<{ transcript: string; confidence?: number }>,
  forcedDictationTarget?: DictationTargetField | null
): VoiceTranscriptAnalysis {
  const primary = alternatives[0];
  const raw = primary?.transcript?.trim() ?? '';
  const clean = normalizeTranscript(raw);

  if (!clean) {
    return { kind: 'ignored_noise', transcript: raw };
  }

  // Filter low-confidence audio or short filler utterances
  if (
    typeof primary?.confidence === 'number' &&
    primary.confidence > 0 &&
    primary.confidence < 0.35
  ) {
    return { kind: 'ignored_noise', transcript: raw };
  }

  // Always allow urgent speech/mic stop commands even during dictation mode
  if (clean === 'stop listening' || clean === 'disable voice commands') {
    return {
      kind: 'command',
      command: 'stop_listening',
      option: COMMAND_BY_ID.stop_listening,
      transcript: raw,
    };
  }
  if (clean === 'stop speaking' || clean === 'pause speech') {
    return {
      kind: 'command',
      command: 'stop_speaking',
      option: COMMAND_BY_ID.stop_speaking,
      transcript: raw,
    };
  }
  if (
    clean === 'cancel command' ||
    clean === 'cancel voice command' ||
    clean === 'cancel pending command' ||
    clean === 'abort command'
  ) {
    return {
      kind: 'command',
      command: 'cancel_command',
      option: COMMAND_BY_ID.cancel_command,
      transcript: raw,
    };
  }

  // If user pressed Dictate on a specific field, capture spoken text directly for review
  if (forcedDictationTarget) {
    return {
      kind: 'dictation',
      targetField: forcedDictationTarget,
      spokenText: raw,
      transcript: raw,
    };
  }

  // Check explicit inline dictation prefixes ("Dictate destination...", etc.)
  for (const rule of DICTATION_PREFIXES) {
    const match = raw.match(rule.regex);
    if (match && match[1]?.trim()) {
      return {
        kind: 'dictation',
        targetField: rule.targetField,
        spokenText: match[1].trim(),
        transcript: raw,
      };
    }
  }

  if (CONVERSATIONAL_STOP_WORDS.has(clean)) {
    return { kind: 'ignored_noise', transcript: raw };
  }

  // Reject long background conversation fragments (> 10 words without explicit dictation prefix)
  const wordCount = clean.split(' ').length;
  if (wordCount > 10) {
    return { kind: 'ignored_noise', transcript: raw };
  }

  // Score primary + alternative transcripts to catch ambiguity safely
  const scores = new Map<VoiceGuideCommand, number>();

  for (const alt of alternatives.slice(0, 3)) {
    const altClean = normalizeTranscript(alt.transcript ?? '');
    if (!altClean) continue;
    const altConf =
      typeof alt.confidence === 'number' && alt.confidence > 0
        ? Math.min(1, alt.confidence + 0.15)
        : 1;

    for (const def of VOICE_COMMAND_CATALOG) {
      const score = scoreTranscriptAgainstCommand(altClean, def.phrases) * altConf;
      if (score >= 0.52) {
        scores.set(def.id, Math.max(scores.get(def.id) ?? 0, score));
      }
    }
  }

  if (scores.size === 0) {
    return { kind: 'unrecognized', transcript: raw };
  }

  const ranked = Array.from(scores.entries()).sort((a, b) => b[1] - a[1]);
  const [topId, topScore] = ranked[0];

  // If two distinct intents score strongly or close together, ask instead of guessing
  if (ranked.length >= 2) {
    const [secondId, secondScore] = ranked[1];
    const involvesSensitiveAction =
      topId === 'confirm_booking' ||
      topId === 'cancel_booking' ||
      secondId === 'confirm_booking' ||
      secondId === 'cancel_booking';

    if (
      topScore - secondScore <= 0.22 ||
      (involvesSensitiveAction && secondScore >= 0.6 && topScore < 0.98)
    ) {
      const candidates = ranked
        .slice(0, 3)
        .filter(([, sc]) => topScore - sc <= 0.25 || sc >= 0.65)
        .map(([id]) => COMMAND_BY_ID[id]);

      return {
        kind: 'ambiguous',
        candidates,
        transcript: raw,
      };
    }
  }

  if (topScore < 0.58) {
    return { kind: 'unrecognized', transcript: raw };
  }

  return {
    kind: 'command',
    command: topId,
    option: COMMAND_BY_ID[topId],
    transcript: raw,
  };
}

export interface InspectedFormField {
  label: string;
  value: string;
  isEditableText: boolean;
  fieldId: string | null;
}

export function inspectFocusedField(): InspectedFormField | null {
  if (typeof document === 'undefined') return null;
  const active = document.activeElement;
  if (!(active instanceof HTMLElement)) return null;
  if (
    active.tagName !== 'INPUT' &&
    active.tagName !== 'TEXTAREA' &&
    active.tagName !== 'SELECT'
  ) {
    return null;
  }

  const id = active.id || null;
  let label = active.getAttribute('aria-label')?.trim() ?? '';

  if (!label && id) {
    const labelEl = document.querySelector(`label[for="${CSS.escape(id)}"]`);
    if (labelEl?.textContent) {
      label = labelEl.textContent.trim();
    }
  }
  if (!label) {
    const wrappingLabel = active.closest('label');
    if (wrappingLabel?.textContent) {
      label = wrappingLabel.textContent.trim();
    }
  }
  if (!label) {
    label = active.getAttribute('placeholder')?.trim() ?? 'Selected form field';
  }

  if (active.tagName === 'SELECT') {
    const sel = active as HTMLSelectElement;
    const selectedText =
      sel.options[sel.selectedIndex]?.text ?? sel.value ?? 'Nothing selected';
    return {
      label,
      value: selectedText,
      isEditableText: false,
      fieldId: id,
    };
  }

  if (active.tagName === 'INPUT') {
    const inp = active as HTMLInputElement;
    const type = (inp.type || 'text').toLowerCase();
    if (type === 'checkbox' || type === 'radio') {
      return {
        label,
        value: inp.checked ? 'Checked' : 'Not checked',
        isEditableText: false,
        fieldId: id,
      };
    }
    const isEditableText = ['text', 'search', 'tel', 'url'].includes(type);
    return {
      label,
      value: inp.value.trim() || 'Empty',
      isEditableText,
      fieldId: id,
    };
  }

  const ta = active as HTMLTextAreaElement;
  return {
    label,
    value: ta.value.trim() || 'Empty',
    isEditableText: true,
    fieldId: id,
  };
}

export const VOICE_GUIDE_HELP_TEXT =
  'Voice commands: Go to dashboard, Open my profile, Open accessible places, Open my rides, Open ride booking, Open accessibility settings, Next step, Go back, Go to pickup, Go to destination, Go to scheduling, Go to vehicle selection, Review my booking, Read this field, Clear this field, Confirm my booking, Cancel booking, Cancel command, Repeat instructions, Stop speaking, and Stop listening. Confirmations and Emergency SOS always require explicit approval.';

export function getBookingStepGuidance(
  step: number,
  riderName?: string
): VoiceGuidePrompt {
  const rider = riderName ? ` for ${riderName}` : '';
  switch (step) {
    case 1:
      return {
        id: 'book-step-1',
        sectionLabel: 'Booking Step 1 of 7 · Pickup Location',
        instruction: `Step 1: Pickup location${rider}. Select your Nairobi pickup corridor from the Pickup Location list or use Dictate Pickup, then move to Step 2 when ready.`,
      };
    case 2:
      return {
        id: 'book-step-2',
        sectionLabel: 'Booking Step 2 of 7 · Destination',
        instruction:
          'Step 2: Destination. Choose an audited accessible Nairobi venue, type or dictate a custom destination address, and add written drop-off instructions for the driver.',
      };
    case 3:
      return {
        id: 'book-step-3',
        sectionLabel: 'Booking Step 3 of 7 · Schedule',
        instruction:
          'Step 3: Scheduling. Choose whether this trip is On-Demand Now, Scheduled One-Off, or Recurring, and pick your preferred days and pickup time.',
      };
    case 4:
      return {
        id: 'book-step-4',
        sectionLabel: 'Booking Step 4 of 7 · Mobility Requirements',
        instruction: `Step 4: Mobility needs${rider}. Review the attached wheelchair, ramp or hydraulic lift, transfer help, escort seats, and communication preference before choosing a vehicle.`,
      };
    case 5:
      return {
        id: 'book-step-5',
        sectionLabel: 'Booking Step 5 of 7 · Vehicle Selection',
        instruction:
          'Step 5: Vehicle selection. Compare verified Nairobi transport partners and choose a vehicle equipped for the rider’s ramp, lift, or communication needs.',
      };
    case 6:
      return {
        id: 'book-step-6',
        sectionLabel: 'Booking Step 6 of 7 · Fare Review & Payment',
        instruction:
          'Step 6: Fare review and payment. Check the transparent Nairobi fare estimate and select Demo M-Pesa STK prompt or Corporate Invoice.',
      };
    case 7:
    default:
      return {
        id: 'book-step-7',
        sectionLabel: 'Booking Step 7 of 7 · Confirmation',
        instruction:
          'Step 7: Booking confirmation. Review your route, schedule, and attached mobility needs, then confirm explicitly on screen to send your ride request.',
      };
  }
}

export function getVoiceGuidePrompt(ctx: VoiceGuideContext): VoiceGuidePrompt {
  if (ctx.emergencyOpen) {
    return {
      id: 'emergency-sos',
      sectionLabel: 'Emergency & Safety Assistance',
      instruction:
        'Emergency Assistance is open. Review your current GPS coordinates and vehicle details at the top, or use the manual Call and SMS text links for Police 999, Red Cross 1199, or the Nia Safety Desk. Emergency actions require your manual click or tap.',
    };
  }

  switch (ctx.activeView) {
    case 'overview':
      return {
        id: 'view-overview',
        sectionLabel: 'Dashboard Overview',
        instruction:
          'Welcome to the Nia Dashboard. Here you can start an accessible ride booking, choose a support focus such as wheelchair or Deaf text-only travel, compare transparent Nairobi fares, or open Emergency Assistance.',
      };
    case 'book': {
      if (ctx.profileFocusMode === 'create') {
        return {
          id: 'book-profile-create',
          sectionLabel: 'Mobility Profile · Create New Profile',
          instruction:
            'Creating a new mobility profile. Enter the rider’s full name, disability support focus, ramp or lift preference, and communication mode, then save the profile.',
        };
      }
      if (ctx.profileFocusMode === 'edit') {
        return {
          id: 'book-profile-edit',
          sectionLabel: 'Mobility Profile · Edit Saved Needs',
          instruction: `Editing saved mobility profile${
            ctx.riderName ? ` for ${ctx.riderName}` : ''
          }. Review or adjust wheelchair type, boarding buffer minutes, escorts, and communication rules, or dictate special assistance notes.`,
        };
      }
      return getBookingStepGuidance(ctx.bookingStep, ctx.riderName);
    }
    case 'tracking':
      return {
        id: 'view-tracking',
        sectionLabel: 'Live Ride Tracking & History',
        instruction:
          'Live Ride Tracking. Follow your driver’s current milestone on the visual status bar and route map, read or send written text messages without voice calls, or copy a live trip link for caregivers.',
      };
    case 'places':
      return {
        id: 'view-places',
        sectionLabel: 'Accessible Places Directory',
        instruction:
          'Accessible Places Directory in Nairobi. Search or filter venues by step-free entrance, accessible toilets, kerbside drop-off bays, and lifts, or choose Book Ride Here to set a place as your destination.',
      };
    case 'driver':
      return {
        id: 'view-driver',
        sectionLabel: 'Driver & Partner Desk',
        instruction:
          'Driver and Transport Partner Desk. Review incoming accessible trip requests, open the Large-Print Kerbside Greeting Card for Deaf or low-vision riders, plan smooth asphalt routes, or complete training.',
      };
    case 'employer':
      return {
        id: 'view-employer',
        sectionLabel: 'Employer Quota & Commute Passes',
        instruction:
          'Employer Quota and Commute Passes. Calculate Persons with Disabilities Act 2025 compliance estimates and manage monthly accessible employee commute passes.',
      };
    case 'hospital':
      return {
        id: 'view-hospital',
        sectionLabel: 'Hospital & Physio Referrals',
        instruction:
          'Hospital and Physio Referrals. Schedule recurring accessible patient rides and select clinic appointment days for outpatient physiotherapy.',
      };
    case 'accessibility':
      return {
        id: 'view-accessibility',
        sectionLabel: 'Accessibility & Voice Settings',
        instruction:
          'Accessibility Settings. Adjust text size, contrast, dark mode, reading spacing, Nia Voice Guide spoken instructions, or Enable Voice Commands.',
      };
  }
}
