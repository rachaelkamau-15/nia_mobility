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
        className="fixed inset-0 bg-[#15213B]/45 backdrop-blur-[1px]"
        onClick={() => setOpen(false)}
        aria-hidden="true"
      />

      <div
        ref={panelRef}
        className={`relative z-10 h-full overflow-y-auto bg-[#F4F2EC] dark:bg-[#0B1220] text-[#15213B] dark:text-[#F4F2EC] shadow-2xl border-l border-[#15213B]/20 dark:border-slate-700 flex flex-col ${
          oversized ? 'w-full max-w-[440px]' : 'w-full max-w-[360px]'
        }`}
      >
        {/* Top Nia Gold Header Bar matching Ace's Accessibility Menu (CTRL+U) */}
        <header className="sticky top-0 z-10 bg-[#FDB913] text-[#15213B] px-4 py-3.5 flex items-center justify-between gap-2 border-b border-[#15213B]/20">
          <div className="flex items-center gap-2">
            <Accessibility className="w-5 h-5 shrink-0" aria-hidden="true" />
            <h2
              id="nia-a11y-widget-heading"
              className="font-display text-sm sm:text-base font-bold tracking-tight"
            >
              Accessibility Menu (CTRL+U)
            </h2>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={() => {
              setOpen(false);
              triggerRef.current?.focus();
            }}
            aria-label="Close Accessibility Menu"
            className="w-10 h-10 min-w-[44px] min-h-[44px] rounded-full bg-[#15213B]/15 hover:bg-[#15213B]/25 text-[#15213B] flex items-center justify-center transition-colors"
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
            className={`w-full min-h-[46px] px-4 py-2.5 rounded-xl font-bold text-xs sm:text-sm flex items-center justify-between transition-colors border ${
              settings.voiceGuideEnabled
                ? 'bg-[#0E7C74] text-white border-[#0E7C74]'
                : 'bg-[#FDB913] text-[#15213B] border-[#15213B]/20 hover:bg-[#eab308]'
            }`}
          >
            <span className="inline-flex items-center gap-2">
              <Volume2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Nia Voice Guide (Spoken)</span>
            </span>
            <span className="font-mono text-xs px-2 py-0.5 rounded bg-black/15">
              {settings.voiceGuideEnabled ? 'ON' : 'OFF'}
            </span>
          </button>

          {/* Oversized Widget Toggle */}
          <div className="flex items-center justify-between px-1">
            <span className="text-xs font-bold text-[#15213B] dark:text-slate-200 inline-flex items-center gap-1.5">
              <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Oversized Menu</span>
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={oversized}
              onClick={() => setOversized((v) => !v)}
              aria-label="Toggle oversized accessibility menu"
              className={`min-h-[36px] px-3 py-1 rounded-full text-xs font-bold border transition-colors ${
                oversized
                  ? 'bg-[#15213B] text-white border-[#15213B]'
                  : 'bg-white dark:bg-slate-800 text-[#15213B] dark:text-slate-100 border-slate-400'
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
                      ? 'bg-[#15213B] dark:bg-[#0E7C74] text-white border-[#15213B] dark:border-teal-400 shadow-xs'
                      : 'bg-white dark:bg-[#131D31] text-[#15213B] dark:text-[#F4F2EC] border-slate-300 dark:border-slate-700 hover:border-[#0E7C74]'
                  }`}
                >
                  <Icon
                    className={`w-5 h-5 shrink-0 ${
                      tile.active
                        ? 'text-[#FDB913]'
                        : 'text-[#15213B] dark:text-teal-300'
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
            className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-[#FDB913] hover:bg-[#eab308] text-[#15213B] text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors shadow-xs"
          >
            <RotateCcw className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Reset All Accessibility Settings</span>
          </button>
        </div>

        <footer className="px-4 py-3 border-t border-slate-300 dark:border-slate-800 bg-white dark:bg-[#131D31] flex items-center justify-between text-[11px] font-semibold text-slate-600 dark:text-slate-300">
          <span>Nia Inclusive Controls</span>
          <span className="font-mono">{activeCount} active</span>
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
        className={`relative w-11 h-11 min-w-[44px] min-h-[44px] rounded-full bg-[#FDB913] text-[#15213B] border-2 border-[#15213B] hover:bg-[#eab308] flex items-center justify-center transition-colors shrink-0 shadow-xs ${buttonClassName}`}
      >
        <Accessibility className="w-5 h-5" aria-hidden="true" />
        {activeCount > 0 && (
          <span
            aria-hidden="true"
            className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#0E7C74] text-white font-mono text-[10px] font-bold flex items-center justify-center"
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
