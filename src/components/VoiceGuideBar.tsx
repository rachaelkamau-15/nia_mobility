import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Ban,
  CheckCircle2,
  HelpCircle,
  Loader2,
  Mic,
  MicOff,
  RotateCcw,
  ShieldCheck,
  Square,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { isSpeechSupported, subscribeSpeechState } from '../utils/voiceSpeech';
import {
  isSpeechRecognitionSupported,
  VOICE_COMMAND_CATALOG,
  VoiceCommandOption,
  VoiceGuideCommand,
  VoiceGuidePrompt,
  VoiceSessionState,
} from '../utils/voiceGuide';

interface VoiceGuideBarProps {
  voiceGuideEnabled: boolean;
  onToggleVoiceGuide: () => void;
  prompt: VoiceGuidePrompt;
  onRepeatInstruction: () => void;
  onStopSpeaking: () => void;
  voiceSessionState: VoiceSessionState;
  voiceCommandStatus: string | null;
  lastTranscript: string | null;
  dictationTargetLabel: string | null;
  ambiguousChoice: {
    transcript: string;
    candidates: VoiceCommandOption[];
  } | null;
  onRequestEnableVoiceCommands: () => void;
  onStopListening: () => void;
  hasPendingCommand: boolean;
  onCancelCommand: () => void;
  onSelectCommandAlternative: (command: VoiceGuideCommand) => void;
  onDismissAmbiguous: () => void;
  onShowHelpInstruction: () => void;
  reducedMotion?: boolean;
}

const SESSION_BADGE_MAP: Record<
  VoiceSessionState,
  { label: string; className: string }
> = {
  idle: {
    label: 'Voice Commands: Off',
    className:
      'bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200',
  },
  requesting_permission: {
    label: 'Requesting Mic Permission…',
    className:
      'bg-amber-100 dark:bg-amber-950/70 text-amber-900 dark:text-amber-200 border border-amber-400',
  },
  listening: {
    label: 'Listening…',
    className:
      'bg-teal-700 text-white border border-teal-800',
  },
  processing: {
    label: 'Processing…',
    className:
      'bg-[#0F2942] text-white border border-slate-700',
  },
  needs_confirmation: {
    label: 'Confirmation Required',
    className:
      'bg-amber-100 dark:bg-amber-950/70 text-amber-900 dark:text-amber-200 border border-amber-500',
  },
  success: {
    label: 'Command Recognized',
    className:
      'bg-teal-100 dark:bg-teal-900/70 text-teal-900 dark:text-teal-200 border border-teal-400',
  },
  error: {
    label: 'Mic Error / Unavailable',
    className:
      'bg-red-100 dark:bg-red-950/70 text-red-900 dark:text-red-200 border border-red-400',
  },
};

export const VoiceGuideBar: React.FC<VoiceGuideBarProps> = ({
  voiceGuideEnabled,
  onToggleVoiceGuide,
  prompt,
  onRepeatInstruction,
  onStopSpeaking,
  voiceSessionState,
  voiceCommandStatus,
  lastTranscript,
  dictationTargetLabel,
  ambiguousChoice,
  onRequestEnableVoiceCommands,
  onStopListening,
  hasPendingCommand,
  onCancelCommand,
  onSelectCommandAlternative,
  onDismissAmbiguous,
  onShowHelpInstruction,
  reducedMotion = false,
}) => {
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [showCommandsHelp, setShowCommandsHelp] = useState(false);

  const ttsSupported = isSpeechSupported();
  const sttSupported = isSpeechRecognitionSupported();
  const isListening =
    voiceSessionState === 'listening' ||
    voiceSessionState === 'processing' ||
    voiceSessionState === 'requesting_permission';

  useEffect(() => {
    return subscribeSpeechState(setIsSpeaking);
  }, []);

  const badge = SESSION_BADGE_MAP[voiceSessionState];

  return (
    <section
      aria-label="Nia Voice Guide and Voice Commands"
      className="mb-6 nia-card rounded-2xl p-4 sm:p-5 border border-slate-500 dark:border-slate-600 bg-white dark:bg-slate-900 nia-surface space-y-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div
            className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
              isListening
                ? 'bg-teal-700 text-white'
                : voiceGuideEnabled
                ? 'bg-[#0F2942] dark:bg-teal-700 text-white'
                : 'bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-200'
            }`}
          >
            {isListening ? (
              <Mic className="w-4 h-4" aria-hidden="true" />
            ) : voiceGuideEnabled ? (
              <Volume2 className="w-4 h-4" aria-hidden="true" />
            ) : (
              <VolumeX className="w-4 h-4" aria-hidden="true" />
            )}
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-display text-sm font-bold text-slate-900 dark:text-white">
                Nia Voice Guide & Commands
              </span>
              <span
                className={`font-mono text-xs font-bold px-2 py-0.5 rounded ${
                  voiceGuideEnabled
                    ? 'bg-teal-100 dark:bg-teal-900/70 text-teal-900 dark:text-teal-200'
                    : 'bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200'
                }`}
              >
                Guide: {voiceGuideEnabled ? 'ON' : 'OFF'}
              </span>
              <span
                className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-0.5 rounded ${badge.className}`}
              >
                {voiceSessionState === 'listening' && (
                  <span
                    className={`w-2 h-2 rounded-full bg-white ${
                      reducedMotion ? '' : 'animate-pulse'
                    }`}
                    aria-hidden="true"
                  />
                )}
                {voiceSessionState === 'processing' && (
                  <Loader2
                    className={`w-3 h-3 ${reducedMotion ? '' : 'animate-spin'}`}
                    aria-hidden="true"
                  />
                )}
                {voiceSessionState === 'success' && (
                  <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                )}
                {(voiceSessionState === 'error' ||
                  voiceSessionState === 'needs_confirmation') && (
                  <AlertTriangle className="w-3 h-3" aria-hidden="true" />
                )}
                <span>{badge.label}</span>
              </span>
              {isSpeaking && (
                <span className="text-xs font-semibold text-teal-800 dark:text-teal-300">
                  Speaking (mic paused)…
                </span>
              )}
            </div>
            <div className="text-xs font-semibold text-slate-700 dark:text-slate-300 break-words mt-0.5">
              {dictationTargetLabel
                ? `Dictating into: ${dictationTargetLabel}`
                : prompt.sectionLabel}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            role="switch"
            aria-checked={voiceGuideEnabled}
            onClick={onToggleVoiceGuide}
            className={`min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border text-xs font-semibold transition-colors ${
              voiceGuideEnabled
                ? 'bg-[#0F2942] dark:bg-teal-700 border-[#0F2942] dark:border-teal-500 text-white hover:bg-slate-800'
                : 'bg-white dark:bg-slate-800 border-slate-500 dark:border-slate-500 text-slate-900 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-700'
            }`}
          >
            {voiceGuideEnabled ? (
              <Volume2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            ) : (
              <VolumeX className="w-4 h-4 shrink-0" aria-hidden="true" />
            )}
            <span>{voiceGuideEnabled ? 'Turn Off Guide' : 'Turn On Guide'}</span>
          </button>

          <button
            type="button"
            onClick={onRepeatInstruction}
            disabled={!ttsSupported}
            className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-500 dark:border-slate-500 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-100 disabled:opacity-50 transition-colors"
          >
            <RotateCcw
              className="w-3.5 h-3.5 text-teal-700 dark:text-teal-300 shrink-0"
              aria-hidden="true"
            />
            <span>Repeat Instruction</span>
          </button>

          <button
            type="button"
            onClick={onStopSpeaking}
            disabled={!isSpeaking}
            className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-500 dark:border-slate-500 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-100 disabled:opacity-50 transition-colors"
          >
            <Square
              className="w-3.5 h-3.5 text-[#C2410C] dark:text-orange-300 shrink-0"
              aria-hidden="true"
            />
            <span>Stop Speaking</span>
          </button>

          <button
            type="button"
            onClick={onCancelCommand}
            disabled={!hasPendingCommand}
            aria-label="Cancel Command: cancel pending voice command"
            title={
              hasPendingCommand
                ? 'Cancel only the pending or unconfirmed voice command without stopping microphone listening, stopping speech, or cancelling a ride'
                : 'No pending voice command to cancel'
            }
            className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-amber-700 dark:border-amber-400 bg-amber-50 dark:bg-amber-950/60 hover:bg-amber-100 dark:hover:bg-amber-900/70 text-xs font-semibold text-amber-950 dark:text-amber-100 disabled:opacity-50 disabled:border-slate-400 disabled:bg-white dark:disabled:bg-slate-800 disabled:text-slate-600 dark:disabled:text-slate-400 transition-colors"
          >
            <Ban className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Cancel Command</span>
          </button>

          {isListening ? (
            <button
              type="button"
              onClick={onStopListening}
              className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-red-700 bg-red-700 text-white hover:bg-red-800 text-xs font-bold transition-colors"
            >
              <MicOff className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Stop Listening</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onRequestEnableVoiceCommands}
              disabled={!sttSupported}
              title={
                sttSupported
                  ? 'Request microphone permission and start Nia Voice Commands'
                  : 'Speech recognition is not supported in this browser'
              }
              className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-teal-700 dark:border-teal-500 bg-teal-50 dark:bg-teal-950/60 hover:bg-teal-100 dark:hover:bg-teal-900/70 text-xs font-semibold text-teal-950 dark:text-teal-100 disabled:opacity-50 transition-colors"
            >
              <Mic className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Enable Voice Commands</span>
            </button>
          )}

          <button
            type="button"
            aria-expanded={showCommandsHelp}
            onClick={() => {
              const next = !showCommandsHelp;
              setShowCommandsHelp(next);
              if (next && voiceGuideEnabled) {
                onShowHelpInstruction();
              }
            }}
            className="min-h-[44px] inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-500 dark:border-slate-500 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-100 transition-colors"
          >
            <HelpCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Commands & Help</span>
          </button>
        </div>
      </div>

      <p className="text-sm text-slate-800 dark:text-slate-100 leading-relaxed bg-slate-50 dark:bg-slate-800/70 border border-slate-300 dark:border-slate-700 rounded-xl px-4 py-2.5">
        {prompt.instruction}
      </p>

      {(voiceCommandStatus || lastTranscript) && (
        <div
          role={voiceSessionState === 'error' ? 'alert' : 'status'}
          aria-live={voiceSessionState === 'error' ? 'assertive' : 'polite'}
          aria-atomic="true"
          className="p-3 rounded-xl border border-slate-400 dark:border-slate-600 bg-slate-50/80 dark:bg-slate-800/60 text-xs space-y-1"
        >
          {lastTranscript && (
            <div className="text-slate-700 dark:text-slate-300">
              <strong className="text-slate-900 dark:text-white">
                Recognized Speech:
              </strong>{' '}
              “{lastTranscript}”
            </div>
          )}
          {voiceCommandStatus && (
            <div
              className={`font-semibold ${
                voiceSessionState === 'error'
                  ? 'text-red-800 dark:text-red-300'
                  : 'text-teal-900 dark:text-teal-200'
              }`}
            >
              {voiceCommandStatus}
            </div>
          )}
        </div>
      )}

      {ambiguousChoice && (
        <div
          role="region"
          aria-label="Clarify ambiguous voice command"
          className="p-3.5 rounded-xl border border-amber-500 bg-amber-50 dark:bg-amber-950/50 space-y-2.5"
        >
          <div className="text-xs font-bold text-amber-950 dark:text-amber-100">
            Multiple commands could match “{ambiguousChoice.transcript}”. Choose
            the action you intended:
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {ambiguousChoice.candidates.map((cand) => (
              <button
                key={cand.id}
                type="button"
                onClick={() => onSelectCommandAlternative(cand.id)}
                className="min-h-[44px] px-3.5 py-2 rounded-lg bg-[#0F2942] dark:bg-teal-700 text-white text-xs font-semibold hover:bg-slate-800 transition-colors"
              >
                {cand.label}
              </button>
            ))}
            <button
              type="button"
              onClick={onDismissAmbiguous}
              aria-label="Cancel Command: dismiss ambiguous voice command"
              className="min-h-[44px] px-3.5 py-2 rounded-lg border border-amber-700 dark:border-amber-400 bg-white dark:bg-slate-800 text-amber-950 dark:text-amber-100 text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-amber-100 dark:hover:bg-amber-900/50"
            >
              <Ban className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Cancel Command</span>
            </button>
          </div>
        </div>
      )}

      {!ttsSupported && (
        <p className="text-xs text-amber-900 dark:text-amber-200">
          Spoken text-to-speech is not supported in this browser. Written step
          instructions above remain available.
        </p>
      )}

      {!sttSupported && (
        <p className="text-xs text-slate-600 dark:text-slate-300">
          Speech recognition is unavailable in this browser (supported in Chrome
          and Edge over HTTPS with internet access). Every action below works
          fully with keyboard, switch, or touch controls.
        </p>
      )}

      {showCommandsHelp && (
        <div className="p-4 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 space-y-3">
          <div className="flex items-start gap-2 text-xs text-slate-800 dark:text-slate-100">
            <ShieldCheck
              className="w-4 h-4 text-teal-700 dark:text-teal-300 shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <span>
              Tap any command below as a keyboard/touch alternative, or speak it
              while Voice Commands is listening. Confirmations, payments, and
              Emergency SOS always require explicit confirmation.
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            {VOICE_COMMAND_CATALOG.filter((c) => c.id !== 'stop_listening').map(
              (cmd) => (
                <button
                  key={cmd.id}
                  type="button"
                  onClick={() => onSelectCommandAlternative(cmd.id)}
                  className="min-h-[44px] px-3 py-1.5 rounded-lg border border-slate-400 dark:border-slate-600 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-100 transition-colors"
                >
                  “{cmd.samplePhrase}”
                </button>
              )
            )}
          </div>
        </div>
      )}
    </section>
  );
};
