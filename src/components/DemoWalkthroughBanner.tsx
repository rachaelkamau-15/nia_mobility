import React from 'react';
import { ChevronRight, Play, X } from 'lucide-react';
import { UserRole } from '../types/nia';

interface DemoWalkthroughBannerProps {
  currentStep: number;
  userRole?: UserRole;
  onSelectStep: (step: number) => void;
  onDismiss: () => void;
}

interface TourStep {
  step: number;
  shortLabel: string;
  description: string;
}

function getStepsForRole(role: UserRole): TourStep[] {
  switch (role) {
    case 'driver':
      return [
        {
          step: 1,
          shortLabel: '1. Register & Verify',
          description:
            'Complete driver credentials, vehicle capacities, all 4 training modules, and pass the 4/4 etiquette quiz.',
        },
        {
          step: 2,
          shortLabel: '2. Dispatch & Needs',
          description:
            'Review rider mobility equipment, tie-downs, transfer level, and communication protocol before accepting.',
        },
        {
          step: 3,
          shortLabel: '3. Kerbside Card',
          description:
            'Use the Large-Print Kerbside Greeting Card and confirm 4-point securement before starting transit.',
        },
      ];
    case 'employer':
      return [
        {
          step: 1,
          shortLabel: '1. Quota & Staff',
          description:
            'Verify organization headcount and live 5% PWD Persons with Disabilities Act 2025 compliance ratio.',
        },
        {
          step: 2,
          shortLabel: '2. Commute Passes',
          description:
            'Issue, pause, or export employee commute passes with anonymized accessibility tags and formula-safe CSV.',
        },
      ];
    case 'hospital':
      return [
        {
          step: 1,
          shortLabel: '1. Patient Consent',
          description:
            'Verify an active patient-issued consent code before attaching clinical transport recommendations.',
        },
        {
          step: 2,
          shortLabel: '2. Physio Schedule',
          description:
            'Match clinic-specific accessible drop-off bays and partner fleets to patient equipment requirements.',
        },
      ];
    case 'caregiver':
    case 'rider':
    default:
      return [
        {
          step: 1,
          shortLabel: '1. Profile & Consent',
          description:
            'Select a saved or caregiver-linked mobility profile and manage trusted contacts.',
        },
        {
          step: 2,
          shortLabel: '2. Schedule Ride',
          description:
            'Pick verified accessible places and match a partner fleet whose equipment meets chair/lift requirements.',
        },
        {
          step: 3,
          shortLabel: '3. Track & Share',
          description:
            'Follow the 5-stage trip tracker, send written driver messages, or issue an expiring public trip link.',
        },
        {
          step: 4,
          shortLabel: '4. Places Directory',
          description:
            'Inspect Confirmed Accessible, Reported by Users, and Not Confirmed Nairobi venues.',
        },
      ];
  }
}

export const DemoWalkthroughBanner: React.FC<DemoWalkthroughBannerProps> = ({
  currentStep,
  userRole = 'rider',
  onSelectStep,
  onDismiss,
}) => {
  const steps = getStepsForRole(userRole);
  const active = steps.find((s) => s.step === currentStep) ?? steps[0];
  const maxStep = steps[steps.length - 1]?.step ?? 1;

  return (
    <aside
      aria-label="Guided platform tour"
      className="bg-[#15213B] text-white border-b border-slate-800 px-4 sm:px-6 lg:px-8 py-2.5"
    >
      <div className="max-w-7xl mx-auto flex flex-col xl:flex-row xl:items-center justify-between gap-2.5">
        <div className="flex items-start sm:items-center gap-2.5 min-w-0">
          <Play className="w-3.5 h-3.5 text-[#FDB913] shrink-0 mt-0.5 sm:mt-0" aria-hidden="true" />
          <div className="text-xs min-w-0 leading-relaxed">
            <span className="font-bold text-teal-300">Guided Tour (Demo):</span>{' '}
            <span className="text-slate-100">{active.description}</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <nav aria-label="Guided tour steps">
            <ol className="flex flex-wrap items-center gap-1 bg-[#0B1220]/55 p-1 rounded-lg border border-slate-700/80">
              {steps.map((item) => {
                const isCurrent = item.step === active.step;
                return (
                  <li key={item.step}>
                    <button
                      type="button"
                      aria-current={isCurrent ? 'step' : undefined}
                      onClick={() => onSelectStep(item.step)}
                      className={`min-h-[44px] px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                        isCurrent
                          ? 'bg-[#0E7C74] text-white shadow-xs'
                          : 'text-slate-200 hover:bg-slate-800 hover:text-white'
                      }`}
                    >
                      {item.shortLabel}
                    </button>
                  </li>
                );
              })}
            </ol>
          </nav>
          {active.step < maxStep && (
            <button
              type="button"
              onClick={() => onSelectStep(active.step + 1)}
              className="min-h-[44px] inline-flex items-center gap-1 px-3.5 py-2 rounded-lg text-xs font-bold bg-[#F8F6F1] text-[#15213B] hover:bg-[#F1EDE4] shrink-0 transition-colors"
            >
              <span>Next</span>
              <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          )}
          <button
            type="button"
            onClick={onDismiss}
            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center p-2 text-slate-200 hover:text-white rounded-lg shrink-0 transition-colors"
            aria-label="Hide guided tour bar"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </aside>
  );
};
