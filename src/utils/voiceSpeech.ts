let scheduledSpeakTimer: number | null = null;
let currentSpeaking = false;
const speakingListeners = new Set<(speaking: boolean) => void>();

function notifySpeakingChange(next: boolean): void {
  if (currentSpeaking === next) return;
  currentSpeaking = next;
  speakingListeners.forEach((listener) => listener(next));
}

export function isCurrentlySpeaking(): boolean {
  return currentSpeaking;
}

export function subscribeSpeechState(
  listener: (speaking: boolean) => void
): () => void {
  speakingListeners.add(listener);
  listener(currentSpeaking);
  return () => {
    speakingListeners.delete(listener);
  };
}

export function isTextInputFocused(): boolean {
  if (typeof document === 'undefined') return false;
  const active = document.activeElement;
  if (!(active instanceof HTMLElement)) return false;
  if (active.isContentEditable) return true;
  if (active.tagName === 'TEXTAREA' || active.tagName === 'SELECT') {
    return true;
  }
  if (active.tagName === 'INPUT') {
    const type = ((active as HTMLInputElement).type || 'text').toLowerCase();
    return !['button', 'submit', 'reset', 'checkbox', 'radio'].includes(type);
  }
  return false;
}

export interface SpeakOptions {
  rate?: number;
  pitch?: number;
  volume?: number;
  onStart?: () => void;
  onEnd?: () => void;
  onError?: () => void;
}

export function isSpeechSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof SpeechSynthesisUtterance !== 'undefined'
  );
}

function pickBestVoice(synth: SpeechSynthesis): SpeechSynthesisVoice | null {
  const voices = synth.getVoices();
  if (!voices || voices.length === 0) return null;

  return (
    voices.find((v) => v.lang.toLowerCase() === 'en-ke') ??
    voices.find((v) => v.lang.toLowerCase() === 'en-gb') ??
    voices.find((v) => v.lang.toLowerCase().startsWith('en') && v.default) ??
    voices.find((v) => v.lang.toLowerCase().startsWith('en')) ??
    voices[0] ??
    null
  );
}

export function stopBrowserSpeech(): void {
  if (typeof window === 'undefined') return;
  if (scheduledSpeakTimer !== null) {
    window.clearTimeout(scheduledSpeakTimer);
    scheduledSpeakTimer = null;
  }
  if ('speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // ignore browser speech cancellation errors
    }
  }
  notifySpeakingChange(false);
}

export function speakWithBrowserVoice(
  text: string,
  options?: SpeakOptions
): boolean {
  const cleanText = text.trim();
  if (!cleanText || !isSpeechSupported()) {
    notifySpeakingChange(false);
    return false;
  }

  const synth = window.speechSynthesis;

  if (scheduledSpeakTimer !== null) {
    window.clearTimeout(scheduledSpeakTimer);
    scheduledSpeakTimer = null;
  }

  const enqueueUtterance = () => {
    try {
      if (synth.paused) {
        synth.resume();
      }
      const utter = new SpeechSynthesisUtterance(cleanText);
      const selectedVoice = pickBestVoice(synth);
      if (selectedVoice) {
        utter.voice = selectedVoice;
        utter.lang = selectedVoice.lang;
      } else {
        utter.lang = 'en-US';
      }
      utter.rate = options?.rate ?? 0.95;
      utter.pitch = options?.pitch ?? 1;
      utter.volume = options?.volume ?? 1;
      utter.onstart = () => {
        notifySpeakingChange(true);
        options?.onStart?.();
      };
      utter.onend = () => {
        notifySpeakingChange(false);
        options?.onEnd?.();
      };
      utter.onerror = () => {
        notifySpeakingChange(false);
        options?.onError?.();
      };

      notifySpeakingChange(true);
      synth.speak(utter);
    } catch {
      notifySpeakingChange(false);
      options?.onError?.();
    }
  };

  if (synth.speaking || synth.pending) {
    try {
      synth.cancel();
    } catch {
      // ignore
    }
    scheduledSpeakTimer = window.setTimeout(() => {
      scheduledSpeakTimer = null;
      enqueueUtterance();
    }, 50);
  } else {
    enqueueUtterance();
  }

  return true;
}
