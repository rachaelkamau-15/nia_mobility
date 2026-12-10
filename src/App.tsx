import { useCallback, useEffect, useState } from 'react';
import { AccessibilitySettings } from './types/nia';
import { OverviewView } from './components/OverviewView';
import { NiaLogo } from './components/NiaLogo';
import { AccessibilityWidget } from './components/AccessibilityWidget';
import {
  isSpeechSupported,
  speakWithBrowserVoice,
  stopBrowserSpeech,
} from './utils/voiceSpeech';

const A11Y_STORAGE_KEY = 'nia_a11y_settings_v1';

const DEFAULT_A11Y_SETTINGS: AccessibilitySettings = {
  textScale: 'standard',
  highContrast: false,
  darkMode: false,
  reducedMotion: false,
  largeButtons: false,
  dyslexiaFont: false,
  simplifiedReading: false,
  increasedSpacing: false,
  visualCaptionsAndTextPref: false,
  voiceGuideEnabled: false,
  screenReaderMode: false,
  highlightLinks: false,
  hideImages: false,
  largeCursor: false,
  leftAlignText: false,
};

function loadInitialA11ySettings(): AccessibilitySettings {
  try {
    const raw = window.localStorage.getItem(A11Y_STORAGE_KEY);
    if (raw) {
      return {
        ...DEFAULT_A11Y_SETTINGS,
        ...(JSON.parse(raw) as Partial<AccessibilitySettings>),
      };
    }
  } catch {
    // ignore storage errors
  }
  return DEFAULT_A11Y_SETTINGS;
}

export default function App() {
  const [a11ySettings, setA11ySettings] = useState<AccessibilitySettings>(
    loadInitialA11ySettings
  );
  const [liveAnnouncement, setLiveAnnouncement] = useState('');
  const [contactModeIntent, setContactModeIntent] = useState<{
    tab: 'quote' | 'contact';
    seq: number;
  }>({ tab: 'quote', seq: 0 });

  useEffect(() => {
    document.title = 'Nia — Accessible Mobility & Inclusive Transport in Kenya';
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', a11ySettings.darkMode);
    root.classList.toggle('nia-high-contrast', a11ySettings.highContrast);
    root.classList.toggle('nia-reduced-motion', a11ySettings.reducedMotion);
    root.classList.toggle('nia-large-buttons', a11ySettings.largeButtons);
    root.classList.toggle('nia-dyslexic-font', a11ySettings.dyslexiaFont);
    root.classList.toggle(
      'nia-increased-spacing',
      a11ySettings.increasedSpacing
    );
    root.classList.toggle(
      'nia-simplified-reading',
      a11ySettings.simplifiedReading
    );
    root.classList.toggle(
      'nia-highlight-links',
      Boolean(a11ySettings.highlightLinks)
    );
    root.classList.toggle('nia-hide-images', Boolean(a11ySettings.hideImages));
    root.classList.toggle(
      'nia-large-cursor',
      Boolean(a11ySettings.largeCursor)
    );
    root.classList.toggle(
      'nia-left-align',
      Boolean(a11ySettings.leftAlignText)
    );
    root.classList.toggle(
      'nia-text-large',
      a11ySettings.textScale === 'large'
    );
    root.classList.toggle(
      'nia-text-xlarge',
      a11ySettings.textScale === 'xlarge'
    );

    try {
      window.localStorage.setItem(
        A11Y_STORAGE_KEY,
        JSON.stringify(a11ySettings)
      );
    } catch {
      // ignore storage errors
    }
  }, [a11ySettings]);

  const handleUpdateA11ySettings = useCallback(
    (patch: Partial<AccessibilitySettings>) => {
      setA11ySettings((prev) => {
        const next = { ...prev, ...patch };
        if (patch.voiceGuideEnabled !== undefined) {
          if (patch.voiceGuideEnabled && isSpeechSupported()) {
            speakWithBrowserVoice(
              'Nia Voice Guide enabled. Use Tab to navigate Services, B2B Partners, Vehicles, Driver Training, Contact Us, Get a Quote, and Accessibility Controls.'
            );
          } else {
            stopBrowserSpeech();
          }
        } else if (next.voiceGuideEnabled && isSpeechSupported()) {
          const changedKey = Object.keys(patch)[0];
          if (changedKey) {
            speakWithBrowserVoice(`Updated accessibility setting: ${changedKey}.`);
          }
        }
        return next;
      });
      setLiveAnnouncement('Accessibility setting updated.');
    },
    []
  );

  const handleResetA11ySettings = useCallback(() => {
    stopBrowserSpeech();
    setA11ySettings(DEFAULT_A11Y_SETTINGS);
    setLiveAnnouncement('All accessibility settings reset to defaults.');
  }, []);

  const scrollToSection = (sectionId: string, tab?: 'quote' | 'contact') => {
    if (tab) {
      setContactModeIntent((prev) => ({ tab, seq: prev.seq + 1 }));
    }
    window.setTimeout(() => {
      document
        .getElementById(sectionId)
        ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 20);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F6F1] dark:bg-[#0B1220] text-[#15213B] dark:text-[#F4F2EC]">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      <div role="status" aria-live="polite" className="sr-only">
        {liveAnnouncement}
      </div>

      {/* Upper Bar: Logo, Services, B2B Partners, Vehicles, Driver Training, Contact Us, Get a Quote, and Accessibility Symbol */}
      <header className="nia-topbar-sticky bg-white/95 dark:bg-[#131D31]/95 backdrop-blur-md border-b border-[#15213B]/12 dark:border-[#F4F2EC]/15 px-4 sm:px-6 lg:px-10 py-3 nia-surface">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="flex items-center min-h-[44px] focus-visible:rounded-md shrink-0"
            aria-label="Nia Home"
          >
            <NiaLogo
              variant="wordmark"
              className="h-7 w-auto text-[#15213B] dark:text-[#F4F2EC] shrink-0"
            />
          </a>

          <nav
            aria-label="Primary website navigation"
            className="flex flex-wrap items-center gap-1 sm:gap-2 lg:gap-3 text-xs sm:text-sm font-semibold"
          >
            <a
              href="#services-section"
              onClick={(e) => {
                e.preventDefault();
                scrollToSection('services-section');
              }}
              className="min-h-[40px] px-3 py-1.5 rounded-full inline-flex items-center text-[#15213B] dark:text-[#F4F2EC] hover:bg-[#15213B]/6 dark:hover:bg-white/10 hover:text-[#0E7C74] dark:hover:text-[#FDB913] transition-colors"
            >
              Services
            </a>
            <a
              href="#partners-section"
              onClick={(e) => {
                e.preventDefault();
                scrollToSection('partners-section');
              }}
              className="min-h-[40px] px-3 py-1.5 rounded-full inline-flex items-center text-[#15213B] dark:text-[#F4F2EC] hover:bg-[#15213B]/6 dark:hover:bg-white/10 hover:text-[#0E7C74] dark:hover:text-[#FDB913] transition-colors"
            >
              B2B Partners
            </a>
            <a
              href="#vehicles-section"
              onClick={(e) => {
                e.preventDefault();
                scrollToSection('vehicles-section');
              }}
              className="min-h-[40px] px-3 py-1.5 rounded-full inline-flex items-center text-[#15213B] dark:text-[#F4F2EC] hover:bg-[#15213B]/6 dark:hover:bg-white/10 hover:text-[#0E7C74] dark:hover:text-[#FDB913] transition-colors"
            >
              Vehicles
            </a>
            <a
              href="#driver-training-section"
              onClick={(e) => {
                e.preventDefault();
                scrollToSection('driver-training-section');
              }}
              className="min-h-[40px] px-3 py-1.5 rounded-full inline-flex items-center text-[#15213B] dark:text-[#F4F2EC] hover:bg-[#15213B]/6 dark:hover:bg-white/10 hover:text-[#0E7C74] dark:hover:text-[#FDB913] transition-colors"
            >
              Driver Training
            </a>
            <a
              href="#contact-section"
              onClick={(e) => {
                e.preventDefault();
                scrollToSection('contact-section', 'contact');
              }}
              className="min-h-[40px] px-3 py-1.5 rounded-full inline-flex items-center text-[#15213B] dark:text-[#F4F2EC] hover:bg-[#15213B]/6 dark:hover:bg-white/10 hover:text-[#0E7C74] dark:hover:text-[#FDB913] transition-colors"
            >
              Contact Us
            </a>
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => scrollToSection('contact-section', 'quote')}
              className="inline-flex items-center justify-center px-4 sm:px-5 py-2 min-h-[44px] rounded-full bg-[#15213B] dark:bg-[#0E7C74] text-white text-xs sm:text-sm font-bold hover:bg-[#1E2E52] dark:hover:bg-teal-600 transition-colors"
            >
              Get a quote
            </button>

            <AccessibilityWidget
              settings={a11ySettings}
              onUpdateSettings={handleUpdateA11ySettings}
              onResetSettings={handleResetA11ySettings}
            />
          </div>
        </div>
      </header>

      <main
        id="main-content"
        tabIndex={-1}
        className="flex-1 w-full focus:outline-3 focus:outline-[#c2410c] focus:outline-offset-2 dark:focus:outline-[#fb923c]"
      >
        <OverviewView contactModeIntent={contactModeIntent} />
      </main>
    </div>
  );
}
