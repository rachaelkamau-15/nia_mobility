import React from 'react';
import {
  Ban,
  BookOpenCheck,
  CheckCircle2,
  Contrast,
  Ear,
  Eye,
  Hand,
  Mic,
  MicOff,
  Moon,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Square,
  Sun,
  Type,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { AccessibilitySettings, TextScaleOption } from '../types/nia';
import {
  isSpeechSupported,
  speakWithBrowserVoice,
  stopBrowserSpeech,
  subscribeSpeechState,
} from '../utils/voiceSpeech';
import {
  isSpeechRecognitionSupported,
  VoiceGuidePrompt,
  VoiceSessionState,
} from '../utils/voiceGuide';

interface AccessibilitySettingsViewProps {
  settings: AccessibilitySettings;
  onUpdateSettings: (patch: Partial<AccessibilitySettings>) => void;
  onResetSettings: () => void;
  voiceAnnouncementsEnabled: boolean;
  onToggleVoiceAnnouncements: () => void;
  voiceGuidePrompt?: VoiceGuidePrompt;
  onRepeatVoiceGuide?: () => void;
  onStopVoiceGuide?: () => void;
  voiceSessionState?: VoiceSessionState;
  voiceCommandStatus?: string | null;
  onRequestEnableVoiceCommands?: () => void;
  onStopListening?: () => void;
  hasPendingVoiceCommand?: boolean;
  onCancelVoiceCommand?: () => void;
}

const TEXT_SCALE_OPTIONS: Array<{ id: TextScaleOption; label: string; hint: string }> = [
  { id: 'standard', label: 'Standard (100%)', hint: 'Default 16px base' },
  { id: 'large', label: 'Large (115%)', hint: 'Comfortably larger text' },
  { id: 'xlarge', label: 'Extra Large (130%)', hint: 'Maximum readability' },
];

export const AccessibilitySettingsView: React.FC<AccessibilitySettingsViewProps> = ({
  settings,
  onUpdateSettings,
  onResetSettings,
  voiceAnnouncementsEnabled,
  onToggleVoiceAnnouncements,
  voiceGuidePrompt,
  onRepeatVoiceGuide,
  onStopVoiceGuide,
  voiceSessionState = 'idle',
  voiceCommandStatus = null,
  onRequestEnableVoiceCommands,
  onStopListening,
  hasPendingVoiceCommand = false,
  onCancelVoiceCommand,
}) => {
  const [isSpeaking, setIsSpeaking] = React.useState(false);
  const voiceCommandsActive =
    voiceSessionState === 'listening' ||
    voiceSessionState === 'processing' ||
    voiceSessionState === 'requesting_permission';

  React.useEffect(() => {
    return subscribeSpeechState(setIsSpeaking);
  }, []);

  const ttsSupported = isSpeechSupported();
  const sttSupported = isSpeechRecognitionSupported();
  const currentInstruction =
    voiceGuidePrompt?.instruction ??
    'Accessibility Settings. Adjust text size, contrast, dark mode, reading spacing, Voice Announcements, or Nia Voice Guide spoken instructions.';
  const currentSectionLabel =
    voiceGuidePrompt?.sectionLabel ?? 'Accessibility & Voice Guide Settings';
  const toggleItems: Array<{
    key: keyof Omit<AccessibilitySettings, 'textScale'>;
    title: string;
    description: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    {
      key: 'highContrast',
      title: 'High-Contrast Mode',
      description:
        'Sharpens borders to 2px solid edges and forces maximum black-on-white (or white-on-black in dark mode) text contrast.',
      icon: Contrast,
    },
    {
      key: 'darkMode',
      title: 'Dark Mode',
      description:
        'Reduces screen glare using a deep navy background with high-contrast light text across all pages, forms, and dialogs.',
      icon: settings.darkMode ? Moon : Sun,
    },
    {
      key: 'reducedMotion',
      title: 'Reduced Motion',
      description:
        'Turns off hover transitions, route pulses, and smooth scrolling to prevent motion discomfort and support screen magnifiers.',
      icon: Sparkles,
    },
    {
      key: 'largeButtons',
      title: 'Larger Buttons & Touch Targets',
      description:
        'Expands interactive buttons, form controls, and dropdowns to at least 48px height for easier tapping or switch access.',
      icon: Hand,
    },
    {
      key: 'dyslexiaFont',
      title: 'Dyslexia-Friendly Typography',
      description:
        'Switches text to Lexend and Atkinson Hyperlegible with slightly wider letter and word spacing for clearer character recognition.',
      icon: Type,
    },
    {
      key: 'increasedSpacing',
      title: 'Increased Line & Paragraph Spacing',
      description:
        'Raises body line-height to 1.85 so dense instructions, driver notes, and place checklists are easier to follow.',
      icon: SlidersHorizontal,
    },
    {
      key: 'simplifiedReading',
      title: 'Simplified Reading Mode',
      description:
        'Hides secondary tour chrome and constrains long paragraphs to a 65-character reading column to minimize visual distraction.',
      icon: BookOpenCheck,
    },
    {
      key: 'visualCaptionsAndTextPref',
      title: 'Visual Captions & Text-Only Preference',
      description:
        'Displays live on-screen written captions for every spoken or ride-status update so zero information ever depends on audio.',
      icon: Ear,
    },
    {
      key: 'screenReaderMode',
      title: 'Screen Reader Mode (Avoid Dual Audio)',
      description:
        'Suppresses Nia’s automatic Web Speech voice while keeping all NVDA/TalkBack/VoiceOver live regions and written captions active so two voices never speak at once.',
      icon: VolumeX,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <section
        aria-labelledby="a11y-settings-heading"
        className="nia-card rounded-2xl p-6 sm:p-7 nia-surface flex flex-col lg:flex-row lg:items-center justify-between gap-4"
      >
        <div className="nia-reading-constrain">
          <div className="text-xs font-semibold text-[#0F2942] dark:text-teal-300">
            WCAG 2.2 Level AA · Persistent Browser Preferences
          </div>
          <h1
            id="a11y-settings-heading"
            className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight mt-1"
          >
            Accessibility & Reading Settings
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 nia-muted mt-1.5 leading-relaxed">
            Nia is designed to work out of the box with screen readers, keyboards, and visual
            aids. Use these optional settings to tailor text size, contrast, spacing, and captions
            to your comfort. All choices save automatically.
          </p>
        </div>

        <button
          type="button"
          onClick={onResetSettings}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] rounded-lg border border-slate-500 dark:border-slate-500 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors shrink-0"
        >
          <RotateCcw className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Reset to Defaults</span>
        </button>
      </section>

      {/* 1. Text Size + Audio Speech Controls */}
      <section
        aria-label="Text size and spoken ride announcements"
        className="grid grid-cols-1 lg:grid-cols-12 gap-6"
      >
        <div className="lg:col-span-7 nia-card rounded-2xl p-6 sm:p-7 nia-surface space-y-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#0F2942] text-white flex items-center justify-center shrink-0">
              <Type className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                1. Text Size
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-300 nia-muted mt-0.5">
                Scales headings, labels, tables, and buttons cleanly without horizontal overflow.
                Also works alongside browser zoom up to 200%.
              </p>
            </div>
          </div>

          <fieldset>
            <legend className="sr-only">Choose interface text size</legend>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {TEXT_SCALE_OPTIONS.map((opt) => {
                const active = settings.textScale === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onUpdateSettings({ textScale: opt.id })}
                    className={`p-3.5 min-h-[48px] rounded-xl border text-left transition-colors ${
                      active
                        ? 'border-[#0F2942] dark:border-teal-400 bg-[#0F2942] dark:bg-teal-900/60 text-white'
                        : 'border-slate-500 dark:border-slate-500 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-700/70'
                    }`}
                  >
                    <div className="text-sm font-bold">{opt.label}</div>
                    <div
                      className={`text-xs mt-0.5 ${
                        active ? 'text-slate-100' : 'text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {opt.hint}
                    </div>
                  </button>
                );
              })}
            </div>
          </fieldset>
        </div>

        <div className="lg:col-span-5 nia-card rounded-2xl p-6 sm:p-7 nia-surface flex flex-col justify-between space-y-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-teal-700 text-white flex items-center justify-center shrink-0">
              {voiceAnnouncementsEnabled ? (
                <Volume2 className="w-5 h-5" aria-hidden="true" />
              ) : (
                <VolumeX className="w-5 h-5" aria-hidden="true" />
              )}
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                Spoken Ride & Setting Announcements
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-300 nia-muted mt-0.5 leading-relaxed">
                Uses your device’s built-in text-to-speech voice whenever Voice Announcements are
                enabled and you toggle accessibility settings, book rides, or receive ride updates.
              </p>
            </div>
          </div>

          <div className="space-y-2.5">
            <button
              type="button"
              role="switch"
              aria-checked={voiceAnnouncementsEnabled}
              onClick={onToggleVoiceAnnouncements}
              className={`w-full min-h-[48px] px-4 py-3 rounded-xl border text-sm font-semibold flex items-center justify-between transition-colors ${
                voiceAnnouncementsEnabled
                  ? 'bg-teal-700 border-teal-800 text-white hover:bg-teal-800'
                  : 'bg-white dark:bg-slate-800 border-slate-500 dark:border-slate-500 text-slate-900 dark:text-slate-100 hover:bg-slate-50'
              }`}
            >
              <span>
                Voice Announcements: {voiceAnnouncementsEnabled ? 'Enabled' : 'Disabled'}
              </span>
              <span className="font-mono text-xs px-2 py-0.5 rounded bg-black/15">
                {voiceAnnouncementsEnabled ? 'ON' : 'OFF'}
              </span>
            </button>

            <button
              type="button"
              disabled={!ttsSupported}
              onClick={() => {
                if (!isSpeechSupported()) return;
                speakWithBrowserVoice(
                  'Nia voice test. Spoken announcements are working on this browser.'
                );
              }}
              className="w-full min-h-[44px] px-4 py-2 rounded-xl border border-slate-500 dark:border-slate-500 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-100 inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
            >
              <Volume2 className="w-4 h-4 text-teal-700 dark:text-teal-300" aria-hidden="true" />
              <span>
                {ttsSupported
                  ? 'Test Browser Voice Output'
                  : 'Browser Voice Output Unavailable'}
              </span>
            </button>
            {!ttsSupported && (
              <p className="text-xs text-amber-900 dark:text-amber-200">
                Built-in browser text-to-speech is not supported here. All written captions remain active.
              </p>
            )}
          </div>
        </div>
      </section>

      {/* Nia Voice Guide Settings Card */}
      <section
        aria-labelledby="nia-voice-guide-heading"
        className="nia-card rounded-2xl p-6 sm:p-7 nia-surface space-y-5"
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-start gap-3">
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                settings.voiceGuideEnabled
                  ? 'bg-[#0F2942] dark:bg-teal-700 text-white'
                  : 'bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-200'
              }`}
            >
              {settings.voiceGuideEnabled ? (
                <Volume2 className="w-5 h-5" aria-hidden="true" />
              ) : (
                <VolumeX className="w-5 h-5" aria-hidden="true" />
              )}
            </div>
            <div className="nia-reading-constrain">
              <h2
                id="nia-voice-guide-heading"
                className="font-display text-lg font-bold text-slate-900 dark:text-white"
              >
                Nia Voice Guide (Step-by-Step Spoken Guidance)
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-300 nia-muted mt-0.5 leading-relaxed">
                Speaks short instructions when you enter Dashboard, Mobility Profile, each of the 7
                ride-booking steps, Live Tracking, Accessible Places, or Emergency Assistance. Written
                text always stays visible, and speech pauses while typing in forms.
              </p>
            </div>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={settings.voiceGuideEnabled}
            onClick={() =>
              onUpdateSettings({ voiceGuideEnabled: !settings.voiceGuideEnabled })
            }
            className={`min-h-[48px] px-4 py-2.5 rounded-xl border text-sm font-semibold inline-flex items-center justify-between gap-3 shrink-0 transition-colors ${
              settings.voiceGuideEnabled
                ? 'bg-[#0F2942] dark:bg-teal-700 border-[#0F2942] dark:border-teal-500 text-white hover:bg-slate-800'
                : 'bg-white dark:bg-slate-800 border-slate-500 dark:border-slate-500 text-slate-900 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-700'
            }`}
          >
            <span>
              Nia Voice Guide: {settings.voiceGuideEnabled ? 'Enabled' : 'Disabled'}
            </span>
            <span className="font-mono text-xs px-2 py-0.5 rounded bg-black/15">
              {settings.voiceGuideEnabled ? 'ON' : 'OFF'}
            </span>
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-7 space-y-3">
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-300 dark:border-slate-700 space-y-2">
              <div className="text-xs font-bold text-[#0F2942] dark:text-teal-300">
                Current Section · {currentSectionLabel}
              </div>
              <p className="text-xs sm:text-sm text-slate-800 dark:text-slate-100 leading-relaxed">
                {currentInstruction}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                disabled={!ttsSupported}
                onClick={() => {
                  if (onRepeatVoiceGuide) {
                    onRepeatVoiceGuide();
                  } else if (ttsSupported) {
                    speakWithBrowserVoice(currentInstruction);
                  }
                }}
                className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-500 dark:border-slate-500 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-100 inline-flex items-center gap-2 disabled:opacity-50 transition-colors"
              >
                <Volume2 className="w-4 h-4 text-teal-700 dark:text-teal-300" aria-hidden="true" />
                <span>Repeat Current Instruction</span>
              </button>

              <button
                type="button"
                disabled={!isSpeaking}
                onClick={() => {
                  if (onStopVoiceGuide) {
                    onStopVoiceGuide();
                  } else {
                    stopBrowserSpeech();
                  }
                }}
                className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-500 dark:border-slate-500 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-100 inline-flex items-center gap-2 disabled:opacity-50 transition-colors"
              >
                <Square className="w-3.5 h-3.5 text-[#C2410C] dark:text-orange-300" aria-hidden="true" />
                <span>Stop Speaking</span>
              </button>
            </div>

            {!ttsSupported && (
              <p className="text-xs text-amber-900 dark:text-amber-200">
                Your browser does not support spoken Web Speech output. Written instructions in the
                Voice Guide bar remain active across every screen.
              </p>
            )}
          </div>

          <div className="lg:col-span-5 p-4 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/50 space-y-3">
            <div className="flex items-start gap-2.5">
              <div
                className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                  voiceCommandsActive
                    ? 'bg-teal-700 text-white'
                    : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200'
                }`}
              >
                {voiceCommandsActive ? (
                  <Mic className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <MicOff className="w-4 h-4" aria-hidden="true" />
                )}
              </div>
              <div>
                <h3 className="text-xs font-bold text-slate-900 dark:text-white">
                  Nia Voice Commands (Microphone Opt-In)
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5 leading-relaxed">
                  Works independently of Voice Guide. Enabling asks your browser
                  for microphone permission and listens only during your active
                  session (never on startup or in the background). Supported
                  commands include <strong>Open ride booking</strong>,{' '}
                  <strong>Go to pickup</strong>, <strong>Next step</strong>,{' '}
                  <strong>Read this field</strong>, and{' '}
                  <strong>Confirm my booking</strong> (with confirmation modal).
                </p>
              </div>
            </div>

            <div className="space-y-2.5">
              {voiceCommandsActive ? (
                <button
                  type="button"
                  onClick={() => onStopListening?.()}
                  className="w-full min-h-[44px] px-4 py-2 rounded-xl border border-red-700 bg-red-700 hover:bg-red-800 text-white text-xs font-bold flex items-center justify-between transition-colors"
                >
                  <span>Stop Listening</span>
                  <span className="font-mono uppercase">{voiceSessionState}</span>
                </button>
              ) : (
                <button
                  type="button"
                  disabled={!sttSupported || !onRequestEnableVoiceCommands}
                  onClick={() => onRequestEnableVoiceCommands?.()}
                  className="w-full min-h-[44px] px-4 py-2 rounded-xl border border-teal-700 dark:border-teal-500 bg-white dark:bg-slate-900 text-teal-950 dark:text-teal-100 hover:bg-teal-50 dark:hover:bg-teal-950/60 text-xs font-bold flex items-center justify-between transition-colors disabled:opacity-50"
                >
                  <span>Enable Voice Commands</span>
                  <span className="font-mono">OFF</span>
                </button>
              )}

              <button
                type="button"
                disabled={!hasPendingVoiceCommand || !onCancelVoiceCommand}
                onClick={() => onCancelVoiceCommand?.()}
                aria-label="Cancel Command: cancel pending voice command"
                className="w-full min-h-[44px] px-4 py-2 rounded-xl border border-amber-700 dark:border-amber-400 bg-amber-50 dark:bg-amber-950/60 hover:bg-amber-100 dark:hover:bg-amber-900/70 text-xs font-bold text-amber-950 dark:text-amber-100 flex items-center justify-between transition-colors disabled:opacity-50 disabled:border-slate-500 disabled:bg-white dark:disabled:bg-slate-900 disabled:text-slate-700 dark:disabled:text-slate-300"
              >
                <span className="inline-flex items-center gap-2">
                  <Ban className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Cancel Command</span>
                </span>
                <span className="font-mono text-xs">
                  {hasPendingVoiceCommand ? 'PENDING' : 'NONE'}
                </span>
              </button>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                <strong>Cancel Command</strong> clears only a pending or unconfirmed voice action—it does not stop the microphone, stop spoken audio, undo completed actions, or cancel a ride booking.
              </p>
            </div>

            <div className="text-xs text-slate-600 dark:text-slate-300">
              <strong>Current state:</strong>{' '}
              <span className="font-mono">{voiceSessionState}</span>
            </div>

            {!sttSupported && (
              <p className="text-xs text-slate-600 dark:text-slate-300">
                Speech recognition is unavailable in this browser (supported in
                Chrome/Edge with an active internet connection). All actions
                remain accessible via keyboard and touch.
              </p>
            )}

            {voiceCommandStatus && (
              <p
                role={voiceSessionState === 'error' ? 'alert' : 'status'}
                aria-live={voiceSessionState === 'error' ? 'assertive' : 'polite'}
                className={`text-xs font-medium ${
                  voiceSessionState === 'error'
                    ? 'text-red-800 dark:text-red-300'
                    : 'text-teal-900 dark:text-teal-200'
                }`}
              >
                {voiceCommandStatus}
              </p>
            )}
          </div>
        </div>
      </section>

      {/* 2-9 Feature Toggles */}
      <section
        aria-labelledby="a11y-toggles-heading"
        className="nia-card rounded-2xl p-6 sm:p-7 nia-surface space-y-5"
      >
        <div className="pb-4 border-b border-slate-100 dark:border-slate-800">
          <h2
            id="a11y-toggles-heading"
            className="font-display text-lg font-bold text-slate-900 dark:text-white"
          >
            Visual, Motor, Reading & Communication Preferences
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-300 nia-muted mt-0.5">
            Every toggle activates immediately and supports keyboard control via Tab, Space, or
            Enter.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {toggleItems.map((item, idx) => {
            const Icon = item.icon;
            const enabled = Boolean(settings[item.key]);
            return (
              <div
                key={item.key}
                className={`p-4 rounded-xl border transition-colors flex flex-col justify-between gap-4 ${
                  enabled
                    ? 'border-teal-700 dark:border-teal-400 bg-teal-50/60 dark:bg-teal-950/40'
                    : 'border-slate-400 dark:border-slate-600 bg-slate-50/40 dark:bg-slate-800/40'
                }`}
              >
                <div className="flex items-start gap-3">
                  <div
                    className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                      enabled
                        ? 'bg-teal-700 text-white'
                        : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    <Icon className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                      {idx + 2}. {item.title}
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-300 nia-muted mt-1 leading-relaxed">
                      {item.description}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={enabled}
                  onClick={() => onUpdateSettings({ [item.key]: !enabled })}
                  className={`w-full min-h-[44px] px-4 py-2 rounded-lg border text-xs font-semibold flex items-center justify-between transition-colors ${
                    enabled
                      ? 'bg-[#0F2942] dark:bg-teal-700 border-[#0F2942] dark:border-teal-500 text-white'
                      : 'bg-white dark:bg-slate-900 border-slate-500 dark:border-slate-500 text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  <span>{enabled ? 'Active' : 'Off'}</span>
                  <span className="inline-flex items-center gap-1.5 font-mono">
                    {enabled && <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />}
                    <span>{enabled ? 'ON' : 'OFF'}</span>
                  </span>
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Assistive Technology Compatibility & Simulation Transparency */}
      <section
        aria-labelledby="a11y-at-heading"
        className="grid grid-cols-1 lg:grid-cols-12 gap-6"
      >
        <article className="lg:col-span-7 nia-card rounded-2xl p-6 sm:p-7 nia-surface space-y-4 nia-reading-constrain">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#0F2942] dark:text-teal-300">
            <Eye className="w-4 h-4" aria-hidden="true" />
            <span>External Assistive Technology Support</span>
          </div>
          <h2
            id="a11y-at-heading"
            className="font-display text-lg font-bold text-slate-900 dark:text-white"
          >
            Compatibility Patterns for Screen Readers, Live Transcribe, Immersive Reader & Seeing AI
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-300 nia-muted leading-relaxed">
            Nia is designed to work alongside external assistive technologies installed on your Windows PC,
            Android phone, or iPhone without faking proprietary native integrations:
          </p>

          <dl className="space-y-3 text-xs">
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-300 dark:border-slate-600">
              <dt className="font-bold text-slate-900 dark:text-white">
                NVDA Screen Reader (Windows) & Keyboard Navigation
              </dt>
              <dd className="text-slate-700 dark:text-slate-200 nia-muted mt-1 leading-relaxed">
                Uses native HTML5 landmarks (navigation, main, dialogs), a Skip to Main Content
                link, full form label bindings, aria-live announcements on status changes, focus
                trapping inside dialogs, and visible focus outlines. Use headphones or keep Voice
                Commands off when NVDA speaks through device speakers.
              </dd>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-300 dark:border-slate-600">
              <dt className="font-bold text-slate-900 dark:text-white">
                Google Live Transcribe (Deaf & Hard-of-Hearing Support)
              </dt>
              <dd className="text-slate-700 dark:text-slate-200 nia-muted mt-1 leading-relaxed">
                No essential trip step relies on audio or phone calls. Riders can set “Text Only —
                No Phone Calls”, use in-app text messaging with drivers, view live written
                captions, and ask drivers to open their Large-Print Kerbside Greeting Card while
                using Google Live Transcribe on Android. Keep Nia Voice Commands off while Live
                Transcribe is actively using your phone microphone.
              </dd>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-300 dark:border-slate-600">
              <dt className="font-bold text-slate-900 dark:text-white">
                Microsoft Immersive Reader & Built-In Reading Mode
              </dt>
              <dd className="text-slate-700 dark:text-slate-200 nia-muted mt-1 leading-relaxed">
                Nia uses clean semantic article and main containers compatible with Microsoft Edge’s
                built-in Immersive Reader (press F9 in Edge), alongside Nia’s own Dyslexia Font,
                Increased Spacing, and Simplified Reading controls above. Note: Hosting the
                embedded Azure Immersive Reader SDK requires Azure Cognitive Services tenant
                credentials and an OAuth token server endpoint.
              </dd>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-300 dark:border-slate-600">
              <dt className="font-bold text-slate-900 dark:text-white">
                Microsoft Seeing AI & Windows High Contrast Mode
              </dt>
              <dd className="text-slate-700 dark:text-slate-200 nia-muted mt-1 leading-relaxed">
                Driver name, vehicle color/model, number plate, pickup gate, and drop-off bay are
                rendered as crisp readable text (never trapped inside images), with full CSS
                forced-colors support for Windows High Contrast themes.
              </dd>
            </div>
          </dl>
        </article>

        <section
          aria-labelledby="a11y-sim-scope-heading"
          className="lg:col-span-5 nia-card rounded-2xl p-6 sm:p-7 nia-surface space-y-4"
        >
          <div className="text-xs font-semibold text-[#C2410C] dark:text-orange-400">
            Transparency · Hackathon Prototype Scope
          </div>
          <h2
            id="a11y-sim-scope-heading"
            className="font-display text-lg font-bold text-slate-900 dark:text-white"
          >
            Simulated Features vs. Live Services
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-300 nia-muted leading-relaxed">
            To keep demonstration testing predictable without external telecom or dispatch fees, the
            following services operate in demonstration mode while authentication and profile storage
            run live on Firebase:
          </p>
          <ul className="space-y-2.5 text-xs text-slate-700 dark:text-slate-200">
            <li className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
              <strong className="text-slate-900 dark:text-white block">
                Live (Real): Firebase Auth & Firestore Account Records
              </strong>
              Google sign-in, role selection, and PII-separated account storage run against Firebase.
            </li>
            <li className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
              <strong className="text-slate-900 dark:text-white block">
                Simulated: M-Pesa STK Push Payments
              </strong>
              Validates Kenyan mobile formatting and simulates Safaricom Daraja STK authorization
              without charging real money (Daraja API consumer key/secret required in production).
            </li>
            <li className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
              <strong className="text-slate-900 dark:text-white block">
                Simulated: Live Driver GPS, Routing & One-Tap SOS Dispatch
              </strong>
              Uses Nairobi corridor graphs and simulated coordinates for safe demonstration without
              contacting real emergency dispatch centers.
            </li>
          </ul>
        </section>
      </section>
    </div>
  );
};
