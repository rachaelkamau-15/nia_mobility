import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Building2,
  CalendarClock,
  Compass,
  LayoutDashboard,
  LogOut,
  MapPin,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  Stethoscope,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { NiaUserAccount, UserRole, WorkspaceView } from '../types/nia';
import { isViewAllowedForRole } from '../utils/accessibilityMatching';
import { acquireBackgroundInert, releaseBackgroundInert } from './AccessibleModal';
import { NiaLogo } from './NiaLogo';

interface SidebarProps {
  activeView: WorkspaceView;
  onSelectView: (view: WorkspaceView) => void;
  pendingDriverCount: number;
  activeRideCount: number;
  driverVerified: boolean;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onOpenEmergencyModal: () => void;
  voiceAnnouncementsEnabled: boolean;
  onToggleVoiceAnnouncements: () => void;
  userAccount: NiaUserAccount | null;
  onSignOut: () => void;
}

const ROLE_LABELS: Record<UserRole, string> = {
  rider: 'Rider',
  caregiver: 'Caregiver',
  driver: 'Driver Partner',
  employer: 'Employer',
  hospital: 'Hospital / Clinic',
};

const NAV_ITEMS: Array<{
  id: WorkspaceView;
  label: string;
  roleHint: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    id: 'overview',
    label: 'Overview & How It Works',
    roleHint: 'Home & Nairobi context',
    icon: LayoutDashboard,
  },
  {
    id: 'book',
    label: 'Book & Profiles',
    roleHint: 'Rider & Caregiver',
    icon: CalendarClock,
  },
  {
    id: 'tracking',
    label: 'Live Tracking & My Rides',
    roleHint: 'Alerts, messages & ratings',
    icon: Compass,
  },
  {
    id: 'places',
    label: 'Accessible Places',
    roleHint: 'Audited Nairobi directory',
    icon: MapPin,
  },
  {
    id: 'driver',
    label: 'Driver & Partner Desk',
    roleHint: 'Dispatch & Training',
    icon: ShieldCheck,
  },
  {
    id: 'employer',
    label: 'Employer Quota Portal',
    roleHint: 'PWD Act 2025 (5%)',
    icon: Building2,
  },
  {
    id: 'hospital',
    label: 'Hospital Referrals',
    roleHint: 'Physio schedules',
    icon: Stethoscope,
  },
  {
    id: 'accessibility',
    label: 'Accessibility Settings',
    roleHint: 'Text, contrast, spacing',
    icon: SlidersHorizontal,
  },
];

function getInitials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeView,
  onSelectView,
  pendingDriverCount,
  activeRideCount,
  driverVerified,
  mobileOpen,
  onCloseMobile,
  onOpenEmergencyModal,
  voiceAnnouncementsEnabled,
  onToggleVoiceAnnouncements,
  userAccount,
  onSignOut,
}) => {
  const [avatarError, setAvatarError] = useState(false);
  const closeMobileBtnRef = useRef<HTMLButtonElement | null>(null);
  const mobileDrawerRef = useRef<HTMLDivElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const suppressRestoreOnCloseRef = useRef(false);
  const onCloseMobileRef = useRef(onCloseMobile);

  onCloseMobileRef.current = onCloseMobile;

  useEffect(() => {
    if (!mobileOpen) return;

    suppressRestoreOnCloseRef.current = false;
    previousFocusRef.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    acquireBackgroundInert();

    const frameId = window.requestAnimationFrame(() => {
      closeMobileBtnRef.current?.focus();
    });

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onCloseMobileRef.current();
        return;
      }

      if (e.key === 'Tab') {
        const container = mobileDrawerRef.current;
        if (!container) return;
        const focusable = Array.from(
          container.querySelectorAll<HTMLElement>(
            'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'
          )
        );
        if (focusable.length === 0) {
          e.preventDefault();
          return;
        }
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (e.shiftKey) {
          if (
            document.activeElement === first ||
            !container.contains(document.activeElement)
          ) {
            e.preventDefault();
            last.focus();
          }
        } else if (
          document.activeElement === last ||
          !container.contains(document.activeElement)
        ) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.cancelAnimationFrame(frameId);
      window.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = prevOverflow;
      releaseBackgroundInert();
      const shouldSuppress = suppressRestoreOnCloseRef.current;
      suppressRestoreOnCloseRef.current = false;
      if (
        !shouldSuppress &&
        previousFocusRef.current &&
        document.contains(previousFocusRef.current)
      ) {
        previousFocusRef.current.focus();
      }
    };
  }, [mobileOpen]);

  const handleSelect = (id: WorkspaceView) => {
    suppressRestoreOnCloseRef.current = true;
    onSelectView(id);
    onCloseMobile();
  };

  const displayName = userAccount?.displayName ?? 'Nia Member';
  const initials = getInitials(displayName) || 'NM';

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-white dark:bg-[#131D31] border-r border-[#15213B]/15 dark:border-[#F4F2EC]/15 w-[min(280px,88vw)] nia-surface">
      <div className="flex-1 overflow-y-auto">
        <header className="flex items-center justify-between px-5 py-5 border-b border-[#15213B]/12 dark:border-[#F4F2EC]/12">
          <button
            type="button"
            onClick={() => handleSelect('overview')}
            className="text-left focus-visible:rounded-md group min-h-[44px] flex flex-col justify-center"
          >
            <NiaLogo
              variant="wordmark"
              className="h-7 w-auto text-[#15213B] dark:text-[#F4F2EC] group-hover:text-[#0E7C74] dark:group-hover:text-teal-300 transition-colors shrink-0"
            />
            <span className="text-xs font-medium text-slate-600 dark:text-slate-300 nia-muted block mt-1.5">
              Accessible Nairobi Mobility
            </span>
          </button>
          <button
            ref={closeMobileBtnRef}
            type="button"
            onClick={onCloseMobile}
            className="lg:hidden p-2.5 min-w-[44px] min-h-[44px] flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"
            aria-label="Close navigation menu"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </header>

        <nav aria-label="Primary workspace navigation" className="p-3.5 space-y-1">
          {NAV_ITEMS.filter((item) =>
            isViewAllowedForRole(item.id, userAccount?.role ?? 'rider')
          ).map((item) => {
            const Icon = item.icon;
            const isActive = activeView === item.id;
            const countText =
              item.id === 'driver' && pendingDriverCount > 0
                ? `${pendingDriverCount}`
                : item.id === 'tracking' && activeRideCount > 0
                ? `${activeRideCount}`
                : null;

            return (
              <button
                key={item.id}
                type="button"
                aria-current={isActive ? 'page' : undefined}
                onClick={() => handleSelect(item.id)}
                className={`w-full min-h-[46px] flex items-center justify-between px-3 py-2.5 rounded-lg text-left transition-colors ${
                  isActive
                    ? 'bg-[#15213B] dark:bg-[#0E7C74]/85 text-white border border-[#15213B] dark:border-teal-400 shadow-xs'
                    : 'text-[#15213B] dark:text-[#F4F2EC] hover:bg-[#F1EDE4]/70 dark:hover:bg-slate-800/70 border border-transparent'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                      isActive
                        ? 'bg-[#0E7C74] dark:bg-[#15213B] text-white'
                        : 'bg-[#F1EDE4] dark:bg-slate-800 text-[#15213B] dark:text-teal-300'
                    }`}
                  >
                    <Icon className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <div
                      className={`text-sm leading-snug ${
                        isActive ? 'font-bold text-white' : 'font-semibold'
                      }`}
                    >
                      {item.label}
                    </div>
                    <div
                      className={`text-xs leading-snug ${
                        isActive
                          ? 'text-slate-100'
                          : 'text-slate-600 dark:text-slate-300 nia-muted'
                      }`}
                    >
                      {item.roleHint}
                    </div>
                  </div>
                </div>
                {countText && (
                  <span
                    aria-label={
                      item.id === 'driver'
                        ? `${countText} pending requests`
                        : `${countText} active rides`
                    }
                    className={`font-mono text-xs font-bold tabular-nums pl-2 shrink-0 ${
                      isActive ? 'text-teal-200' : 'text-[#0F2942] dark:text-teal-300'
                    }`}
                  >
                    {countText}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      <section
        aria-label="Voice announcements, emergency assistance, and account controls"
        className="p-4 border-t border-[#15213B]/12 dark:border-[#F4F2EC]/12 bg-[#F8F6F1]/75 dark:bg-[#0B1220]/70 space-y-2.5 nia-surface"
      >
        <button
          type="button"
          role="switch"
          aria-checked={voiceAnnouncementsEnabled}
          onClick={onToggleVoiceAnnouncements}
          className="w-full min-h-[44px] flex items-center justify-between gap-2 px-3 py-2 rounded-lg border border-slate-500 dark:border-slate-500 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-100 transition-colors"
        >
          <span className="inline-flex items-center gap-2 min-w-0">
            {voiceAnnouncementsEnabled ? (
              <Volume2 className="w-4 h-4 text-teal-700 dark:text-teal-300 shrink-0" aria-hidden="true" />
            ) : (
              <VolumeX className="w-4 h-4 text-slate-600 dark:text-slate-300 shrink-0" aria-hidden="true" />
            )}
            <span className="text-left">Voice Announcements</span>
          </span>
          <span
            className={`font-mono text-xs font-bold shrink-0 ${
              voiceAnnouncementsEnabled
                ? 'text-teal-800 dark:text-teal-300'
                : 'text-slate-700 dark:text-slate-200'
            }`}
          >
            {voiceAnnouncementsEnabled ? 'ON' : 'OFF'}
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            suppressRestoreOnCloseRef.current = true;
            onCloseMobile();
            onOpenEmergencyModal();
          }}
          className="w-full min-h-[44px] flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg bg-red-700 text-white text-xs font-bold hover:bg-red-800 transition-colors text-center shadow-xs"
        >
          <ShieldAlert className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Emergency Assistance (SOS)</span>
        </button>

        <footer className="pt-2 border-t border-slate-200/80 dark:border-slate-800 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              {userAccount?.photoURL && !avatarError ? (
                <img
                  src={userAccount.photoURL}
                  alt={`${displayName} profile avatar`}
                  referrerPolicy="no-referrer"
                  onError={() => setAvatarError(true)}
                  className="w-9 h-9 rounded-lg object-cover shrink-0 bg-slate-200 border border-slate-200 dark:border-slate-700"
                />
              ) : (
                <div
                  aria-hidden="true"
                  className="w-9 h-9 rounded-lg bg-[#15213B] text-[#F4F2EC] flex items-center justify-center font-display text-xs font-bold shrink-0"
                >
                  {initials}
                </div>
              )}
              <div className="min-w-0">
                <div className="text-sm font-semibold text-slate-900 dark:text-white break-words">
                  {displayName}
                </div>
                <div className="text-xs text-slate-600 dark:text-slate-300 nia-muted break-words">
                  {userAccount
                    ? `${ROLE_LABELS[userAccount.role]} · ${userAccount.neighborhood}`
                    : 'Nairobi'}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                onCloseMobile();
                onSignOut();
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[44px] rounded-lg border border-slate-500 dark:border-slate-500 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-100 shrink-0 transition-colors"
              aria-label="Sign out of Nia"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Sign Out</span>
            </button>
          </div>

          {userAccount?.email && (
            <div className="text-xs font-mono text-slate-600 dark:text-slate-300 break-all">
              {userAccount.email}
            </div>
          )}

          {userAccount?.role === 'driver' ? (
            <div className="pt-1.5 border-t border-slate-200/70 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300 nia-muted">
              Driver Account: {displayName} ·{' '}
              <span
                className={
                  driverVerified
                    ? 'text-teal-800 dark:text-teal-300 font-semibold'
                    : 'text-amber-800 dark:text-amber-300 font-semibold'
                }
              >
                {driverVerified ? 'Verified Partner Driver' : 'Verification Pending'}
              </span>
            </div>
          ) : (
            <div className="pt-1.5 border-t border-slate-200/70 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300 nia-muted">
              Workspace Scope:{' '}
              <span className="font-semibold text-slate-800 dark:text-slate-100">
                {userAccount ? ROLE_LABELS[userAccount.role] : 'Rider'}
              </span>{' '}
              (Role-isolated)
            </div>
          )}
        </footer>
      </section>
    </div>
  );

  const mobileDrawerMarkup = mobileOpen ? (
    <div
      className="fixed inset-0 z-50 lg:hidden flex"
      role="dialog"
      aria-modal="true"
      aria-label="Mobile navigation drawer"
    >
      <div
        className="fixed inset-0 bg-slate-950/55 backdrop-blur-[2px]"
        onClick={onCloseMobile}
        aria-hidden="true"
      />
      <div ref={mobileDrawerRef} className="relative z-10 h-full overflow-y-auto">
        {sidebarContent}
      </div>
    </div>
  ) : null;

  return (
    <>
      <aside aria-label="Workspace sidebar and quick controls" className="hidden lg:block shrink-0 lg:sticky lg:top-0 lg:h-screen">
        {sidebarContent}
      </aside>

      {mobileDrawerMarkup &&
        (typeof document !== 'undefined'
          ? createPortal(mobileDrawerMarkup, document.body)
          : mobileDrawerMarkup)}
    </>
  );
};
