import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Accessibility,
  AlignLeft,
  ArrowUpDown,
  Contrast,
  Ear,
  EyeOff,
  Link2,
  Maximize2,
  Moon,
  MousePointer2,
  PauseCircle,
  RotateCcw,
  Space,
  Type,
  Volume2,
  X,
} from 'lucide-react';
import { AccessibilitySettings } from '../types/nia';

interface AccessibilityWidgetProps {
  settings: AccessibilitySettings;
  onUpdateSettings: (patch: Partial<AccessibilitySettings>) => void;
  onResetSettings: () => void;
  buttonClassName?: string;
}

export const AccessibilityWidget: React.FC<AccessibilityWidgetProps> = ({
  settings,
  onUpdateSettings,
  onResetSettings,
  buttonClassName = '',
}) => {
  const [open, setOpen] = useState(false);
  const [oversized, setOversized] = useState(false);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'u') {
        e.preventDefault();
        setOpen((prev) => !prev);
        return;
      }
      if (e.key === 'Escape' && open) {
        e.preventDefault();
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  useEffect(() => {
    if (open) {
      const frame = window.requestAnimationFrame(() => {
        closeBtnRef.current?.focus();
      });
      return () => window.cancelAnimationFrame(frame);
    }
  }, [open]);

  const cycleTextScale = () => {
    const next =
      settings.textScale === 'standard'
        ? 'large'
        : settings.textScale === 'large'
          ? 'xlarge'
          : 'standard';
    onUpdateSettings({ textScale: next });
  };

  const textScaleLabel =
    settings.textScale === 'standard'
      ? 'Bigger Text'
      : settings.textScale === 'large'
        ? 'Text: 115%'
        : 'Text: 130%';

  const activeCount = [
    settings.highContrast,
    Boolean(settings.highlightLinks),
    settings.textScale !== 'standard',
    settings.increasedSpacing,
    settings.reducedMotion,
    Boolean(settings.hideImages),
    settings.dyslexiaFont,
    Boolean(settings.largeCursor),
    settings.visualCaptionsAndTextPref,
    settings.simplifiedReading,
    Boolean(settings.leftAlignText),
    settings.darkMode,
    settings.voiceGuideEnabled,
    Boolean(settings.screenReaderMode),
  ].filter(Boolean).length;

  const tiles: Array<{
    id: string;
    label: string;
    active: boolean;
    onToggle: () => void;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    {
      id: 'contrast',
      label: 'Contrast +',
      active: settings.highContrast,
      onToggle: () => onUpdateSettings({ highContrast: !settings.highContrast }),
      icon: Contrast,
    },
    {
      id: 'links',
      label: 'Highlight Links',
      active: Boolean(settings.highlightLinks),
      onToggle: () => onUpdateSettings({ highlightLinks: !settings.highlightLinks }),
      icon: Link2,
    },
    {
      id: 'text',
      label: textScaleLabel,
      active: settings.textScale !== 'standard',
      onToggle: cycleTextScale,
      icon: Type,
    },
    {
      id: 'spacing',
      label: 'Text Spacing',
      active: settings.increasedSpacing,
      onToggle: () =>
        onUpdateSettings({ increasedSpacing: !settings.increasedSpacing }),
      icon: Space,
    },
    {
      id: 'motion',
      label: 'Pause Animations',
      active: settings.reducedMotion,
      onToggle: () => onUpdateSettings({ reducedMotion: !settings.reducedMotion }),
      icon: PauseCircle,
    },
    {
      id: 'images',
      label: 'Hide Images',
      active: Boolean(settings.hideImages),
      onToggle: () => onUpdateSettings({ hideImages: !settings.hideImages }),
      icon: EyeOff,
    },
    {
      id: 'dyslexia',
      label: 'Dyslexia Friendly',
      active: settings.dyslexiaFont,
      onToggle: () => onUpdateSettings({ dyslexiaFont: !settings.dyslexiaFont }),
      icon: Type,
    },
    {
      id: 'cursor',
      label: 'Bigger Cursor',
      active: Boolean(settings.largeCursor),
      onToggle: () => onUpdateSettings({ largeCursor: !settings.largeCursor }),
      icon: MousePointer2,
    },
    {
      id: 'captions',
      label: 'Visual Captions',
      active: settings.visualCaptionsAndTextPref,
      onToggle: () =>
        onUpdateSettings({
          visualCaptionsAndTextPref: !settings.visualCaptionsAndTextPref,
        }),
      icon: Ear,
    },
    {
      id: 'lineheight',
      label: 'Line & Focus Mode',
      active: settings.simplifiedReading,
      onToggle: () =>
        onUpdateSettings({ simplifiedReading: !settings.simplifiedReading }),
      icon: ArrowUpDown,
    },
    {
      id: 'align',
      label: 'Text Align Left',
      active: Boolean(settings.leftAlignText),
      onToggle: () => onUpdateSettings({ leftAlignText: !settings.leftAlignText }),
      icon: AlignLeft,
    },
    {
      id: 'darkmode',
      label: 'Dark Mode',
      active: settings.darkMode,
      onToggle: () => onUpdateSettings({ darkMode: !settings.darkMode }),
      icon: Moon,
    },
  ];

  const drawerContent = open ? (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-labelledby="nia-a11y-widget-heading"
    >
      <div
        className="fixed inset-0 bg-[#15213B]/45 dark:bg-black/60 backdrop-blur-[1px]"
        onClick={() => setOpen(false)}
        aria-hidden="true"
      />

      <div
        ref={panelRef}
        className={`relative z-10 h-full overflow-y-auto bg-[#F6F8F7] dark:bg-[#0B1220] text-[#15213B] dark:text-[#F3F5F4] shadow-2xl border-l border-[#15213B]/15 dark:border-white/10 flex flex-col ${
          oversized ? 'w-full max-w-[440px]' : 'w-full max-w-[360px]'
        }`}
      >
        {/* Top Header Bar with Nia Teal Accent */}
        <header className="sticky top-0 z-10 bg-[#15213B] dark:bg-[#0B1220] text-white px-5 py-4 flex items-center justify-between gap-2 border-b border-white/10">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-lg bg-[#0E7C74] text-white flex items-center justify-center shrink-0">
              <Accessibility className="w-4 h-4" aria-hidden="true" />
            </span>
            <div>
              <h2
                id="nia-a11y-widget-heading"
                className="font-display text-sm sm:text-base font-bold tracking-tight leading-tight"
              >
                Accessibility Controls
              </h2>
              <p className="text-[11px] text-slate-300 font-mono">Ctrl + U</p>
            </div>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={() => {
              setOpen(false);
              triggerRef.current?.focus();
            }}
            aria-label="Close Accessibility Menu"
            className="w-10 h-10 min-w-[44px] min-h-[44px] rounded-lg bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </header>

        <div className="p-4 space-y-4 flex-1">
          {/* Voice Guide Quick Toggle */}
          <button
            type="button"
            role="switch"
            aria-checked={settings.voiceGuideEnabled}
            onClick={() =>
              onUpdateSettings({ voiceGuideEnabled: !settings.voiceGuideEnabled })
            }
            className={`w-full min-h-[46px] px-4 py-2.5 rounded-lg font-bold text-xs sm:text-sm flex items-center justify-between transition-colors border ${
              settings.voiceGuideEnabled
                ? 'bg-[#0E7C74] text-white border-[#0E7C74]'
                : 'bg-white dark:bg-[#0F172A] text-[#15213B] dark:text-[#F3F5F4] border-[#15213B]/15 dark:border-white/15 hover:border-[#0E7C74]'
            }`}
          >
            <span className="inline-flex items-center gap-2">
              <Volume2
                className={`w-4 h-4 shrink-0 ${
                  settings.voiceGuideEnabled
                    ? 'text-[#FDB913]'
                    : 'text-[#0E7C74] dark:text-teal-300'
                }`}
                aria-hidden="true"
              />
              <span>Nia Voice Guide (Spoken)</span>
            </span>
            <span
              className={`font-mono text-xs px-2 py-0.5 rounded ${
                settings.voiceGuideEnabled
                  ? 'bg-black/20 text-white'
                  : 'bg-[#EDF3F2] dark:bg-white/10 text-[#15213B] dark:text-slate-200'
              }`}
            >
              {settings.voiceGuideEnabled ? 'ON' : 'OFF'}
            </span>
          </button>

          {/* Oversized Widget Toggle */}
          <div className="flex items-center justify-between px-1">
            <span className="text-xs font-bold text-[#15213B] dark:text-slate-200 inline-flex items-center gap-1.5">
              <Maximize2 className="w-3.5 h-3.5 text-[#0E7C74] dark:text-teal-300" aria-hidden="true" />
              <span>Oversized Menu</span>
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={oversized}
              onClick={() => setOversized((v) => !v)}
              aria-label="Toggle oversized accessibility menu"
              className={`min-h-[36px] px-3 py-1 rounded-lg text-xs font-bold border transition-colors ${
                oversized
                  ? 'bg-[#0E7C74] text-white border-[#0E7C74]'
                  : 'bg-white dark:bg-[#0F172A] text-[#15213B] dark:text-slate-100 border-[#15213B]/20 dark:border-white/20 hover:border-[#0E7C74]'
              }`}
            >
              {oversized ? 'Expanded' : 'Compact'}
            </button>
          </div>

          {/* 2-Column Interactive Icon Tile Grid */}
          <div className="grid grid-cols-2 gap-2.5">
            {tiles.map((tile) => {
              const Icon = tile.icon;
              return (
                <button
                  key={tile.id}
                  type="button"
                  aria-pressed={tile.active}
                  onClick={tile.onToggle}
                  className={`p-3.5 min-h-[86px] rounded-xl border flex flex-col items-center justify-center gap-2 text-center transition-colors ${
                    tile.active
                      ? 'bg-[#0E7C74] text-white border-[#0E7C74]'
                      : 'bg-white dark:bg-[#0F172A] text-[#15213B] dark:text-[#F3F5F4] border-[#15213B]/12 dark:border-white/12 hover:border-[#0E7C74]'
                  }`}
                >
                  <Icon
                    className={`w-5 h-5 shrink-0 ${
                      tile.active
                        ? 'text-[#FDB913]'
                        : 'text-[#0E7C74] dark:text-teal-300'
                    }`}
                    aria-hidden="true"
                  />
                  <span
                    className={`font-semibold leading-tight ${
                      oversized ? 'text-sm' : 'text-xs'
                    }`}
                  >
                    {tile.label}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Reset All Accessibility Settings */}
          <button
            type="button"
            onClick={onResetSettings}
            className="w-full min-h-[44px] px-4 py-2.5 rounded-lg bg-white dark:bg-[#0F172A] hover:bg-[#EDF3F2] dark:hover:bg-white/10 text-[#15213B] dark:text-[#F3F5F4] border border-[#15213B]/20 dark:border-white/20 text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors"
          >
            <RotateCcw className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Reset All Settings</span>
          </button>
        </div>

        <footer className="px-5 py-3 border-t border-[#15213B]/10 dark:border-white/10 bg-[#F6F8F7] dark:bg-[#0B1220] flex items-center justify-between text-[11px] font-semibold text-slate-600 dark:text-slate-300">
          <span>Nia Inclusive Controls</span>
          <span className="font-mono tabular-nums">{activeCount} active</span>
        </footer>
      </div>
    </div>
  ) : null;

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen(true)}
        aria-label={`Open Accessibility Tools Menu (Ctrl+U)${
          activeCount > 0 ? `, ${activeCount} active` : ''
        }`}
        title="Accessibility Tools (Ctrl+U)"
        className={`relative w-11 h-11 min-w-[44px] min-h-[44px] rounded-lg bg-[#15213B] dark:bg-[#0F172A] border border-[#15213B] dark:border-white/15 text-white hover:bg-[#0E7C74] hover:border-[#0E7C74] flex items-center justify-center transition-colors shrink-0 ${buttonClassName}`}
      >
        <Accessibility className="w-5 h-5" aria-hidden="true" />
        {activeCount > 0 && (
          <span
            aria-hidden="true"
            className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-[#FDB913] text-[#15213B] font-mono text-[10px] font-extrabold flex items-center justify-center"
          >
            {activeCount}
          </span>
        )}
      </button>

      {drawerContent &&
        (typeof document !== 'undefined'
          ? createPortal(drawerContent, document.body)
          : drawerContent)}
    </>
  );
};
