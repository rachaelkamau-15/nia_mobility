import React from 'react';
import { Menu, Plus } from 'lucide-react';
import { AccessibilitySettings, UserRole, WorkspaceView } from '../types/nia';
import { AccessibilityWidget } from './AccessibilityWidget';

interface TopBarProps {
  activeView: WorkspaceView;
  userRole?: UserRole;
  a11ySettings: AccessibilitySettings;
  onUpdateA11ySettings: (patch: Partial<AccessibilitySettings>) => void;
  onResetA11ySettings: () => void;
  onOpenAccessibilitySettings: () => void;
  onQuickBook: () => void;
  onNavigateRoleHome?: (view: WorkspaceView) => void;
  onOpenMobileMenu: () => void;
}

const VIEW_BREADCRUMBS: Record<WorkspaceView, { section: string; page: string }> = {
  overview: { section: 'Nairobi Accessible Mobility', page: 'Overview & How Nia Works' },
  book: { section: 'Rider & Caregiver', page: 'Book Ride & Mobility Profile' },
  tracking: { section: 'Caregiver & Rider', page: 'Live Tracking, Messages & My Rides' },
  places: { section: 'Nairobi Directory', page: 'Accessible Places' },
  driver: { section: 'Operations', page: 'Driver Desk, Routes & Training' },
  employer: { section: 'B2B Compliance', page: 'Employer Quota & Commute Passes' },
  hospital: { section: 'Clinical Partnerships', page: 'Hospital Physio Referrals' },
  accessibility: { section: 'Preferences', page: 'Accessibility & Reading Settings' },
};

export const TopBar: React.FC<TopBarProps> = ({
  activeView,
  userRole = 'rider',
  a11ySettings,
  onUpdateA11ySettings,
  onResetA11ySettings,
  onOpenAccessibilitySettings,
  onQuickBook,
  onNavigateRoleHome,
  onOpenMobileMenu,
}) => {
  const crumb = VIEW_BREADCRUMBS[activeView];
  const canBook = userRole === 'rider' || userRole === 'caregiver';

  const roleActionLabel =
    userRole === 'driver'
      ? 'Driver Desk'
      : userRole === 'employer'
        ? 'Employer Portal'
        : 'Hospital Referrals';

  const roleActionTarget: WorkspaceView =
    userRole === 'driver'
      ? 'driver'
      : userRole === 'employer'
        ? 'employer'
        : 'hospital';

  return (
    <header className="nia-topbar-sticky bg-[#F8F6F1]/95 dark:bg-[#131D31]/95 backdrop-blur-md border-b border-[#15213B]/15 dark:border-[#F4F2EC]/15 px-3 sm:px-6 lg:px-8 py-2.5 sm:py-3 flex flex-wrap items-center justify-between gap-2.5 sm:gap-4 nia-surface">
      <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="lg:hidden p-2.5 -ml-1 min-w-[44px] min-h-[44px] shrink-0 flex items-center justify-center text-[#15213B] dark:text-[#F4F2EC] hover:bg-[#F1EDE4] dark:hover:bg-slate-800 rounded-lg transition-colors"
          aria-label="Open navigation menu"
        >
          <Menu className="w-5 h-5" aria-hidden="true" />
        </button>
        <nav aria-label="Breadcrumb" className="min-w-0">
          <ol className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm min-w-0">
            <li className="text-slate-600 dark:text-slate-300 nia-muted hidden sm:inline">
              {crumb.section}
            </li>
            <li className="text-slate-600 dark:text-slate-300 hidden sm:inline" aria-hidden="true">
              /
            </li>
            <li
              aria-current="page"
              className="font-bold text-[#15213B] dark:text-[#F4F2EC] break-words"
            >
              {crumb.page}
            </li>
          </ol>
        </nav>
      </div>

      <nav
        aria-label="Quick workspace actions"
        className="flex flex-wrap items-center gap-2.5 shrink-0"
      >
        {canBook ? (
          <button
            type="button"
            onClick={onQuickBook}
            className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[44px] rounded-full text-xs font-bold bg-[#15213B] text-white hover:bg-[#1E2E52] dark:bg-[#0E7C74] dark:hover:bg-teal-600 transition-colors shrink-0 shadow-xs"
          >
            <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Book a ride</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => onNavigateRoleHome?.(roleActionTarget)}
            className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[44px] rounded-full text-xs font-bold bg-[#15213B] text-white hover:bg-[#1E2E52] dark:bg-[#0E7C74] dark:hover:bg-teal-600 transition-colors shrink-0 shadow-xs"
          >
            <span>{roleActionLabel}</span>
          </button>
        )}

        <AccessibilityWidget
          settings={a11ySettings}
          onUpdateSettings={onUpdateA11ySettings}
          onResetSettings={onResetA11ySettings}
        />
      </nav>
    </header>
  );
};
