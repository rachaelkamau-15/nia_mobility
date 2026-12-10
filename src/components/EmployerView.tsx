import React, { useMemo, useRef, useState } from 'react';
import {
  Building2,
  Calculator,
  Copy,
  Download,
  Edit3,
  PauseCircle,
  PlayCircle,
  Plus,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import {
  EmployeeCommutePass,
  EmployerAccessNeedTag,
  EmployerOrganization,
} from '../types/nia';
import { formatKes } from '../data/mockNairobiData';
import { escapeCsvCell, generateShortCode } from '../utils/accessibilityMatching';

interface EmployerViewProps {
  organization: EmployerOrganization;
  passes: EmployeeCommutePass[];
  onSaveOrganization: (org: EmployerOrganization) => Promise<void> | void;
  onAddCommutePass: (pass: EmployeeCommutePass) => void;
  onTogglePassStatus: (passId: string) => void;
  onDeletePass: (passId: string) => void;
}

const NEED_TAG_OPTIONS: Array<{
  tag: EmployerAccessNeedTag;
  label: string;
}> = [
  { tag: 'wheelchair_van', label: 'Wheelchair Van / Ramp or Lift' },
  { tag: 'low_step_vehicle', label: 'Low-Step Grab-Rail Vehicle' },
  { tag: 'text_only_support', label: 'Deaf Rider · Text-Only Protocol' },
  { tag: 'visual_guidance', label: 'Blind / Low Vision · Audio & Guide Dog' },
  { tag: 'general_access', label: 'General Accessible Support' },
];

export const EmployerView: React.FC<EmployerViewProps> = ({
  organization,
  passes,
  onSaveOrganization,
  onAddCommutePass,
  onTogglePassStatus,
  onDeletePass,
}) => {
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingOrg, setEditingOrg] = useState(false);
  const [orgDraft, setOrgDraft] = useState<EmployerOrganization>(organization);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  React.useEffect(() => {
    setOrgDraft(organization);
  }, [organization]);

  const [employeeName, setEmployeeName] = useState('');
  const [department, setDepartment] = useState('Operations');
  const [accessNeedTag, setAccessNeedTag] =
    useState<EmployerAccessNeedTag>('wheelchair_van');
  const [route, setRoute] = useState(
    `Kilimani → ${organization.headquartersCorridor}`
  );
  const [schedule, setSchedule] = useState('Mon–Fri · 08:00 AM & 05:00 PM');
  const [monthlyPassKes, setMonthlyPassKes] = useState(16200);
  const [formError, setFormError] = useState<string | null>(null);
  const formErrorRef = useRef<HTMLDivElement | null>(null);
  const addPassButtonRef = useRef<HTMLButtonElement | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const activePasses = useMemo(
    () => passes.filter((p) => p.status === 'Active'),
    [passes]
  );
  const pausedCount = passes.length - activePasses.length;

  const totalStaff = Math.max(1, organization.totalStaff);
  const pwdEmployeesCount = Math.min(
    totalStaff,
    activePasses.length + Math.max(0, organization.nonPassPwdHeadcount)
  );
  const quotaRatio = (pwdEmployeesCount / totalStaff) * 100;
  const quotaPct = quotaRatio.toFixed(1);
  const statutoryApplicable = totalStaff >= 20;
  const quotaMet = !statutoryApplicable || quotaRatio >= 5.0;
  const staffNeededForFivePercent = statutoryApplicable
    ? Math.max(0, Math.ceil(totalStaff * 0.05) - pwdEmployeesCount)
    : 0;

  const totalMonthlyBudgetKes = activePasses.reduce(
    (sum, p) => sum + p.monthlyPassKes,
    0
  );
  const totalSpentThisMonthKes = passes.reduce(
    (sum, p) => sum + (p.spentThisMonthKes ?? 0),
    0
  );
  const totalTripsMonth = passes.reduce((sum, p) => sum + p.tripsThisMonth, 0);

  // Cost Estimation Tool state
  const [estEmployeesInput, setEstEmployeesInput] = useState<string>(
    String(Math.max(1, activePasses.length))
  );
  const parsedEstEmployees = Number(estEmployeesInput.trim());
  const estEmployeesInvalid =
    estEmployeesInput.trim() === '' ||
    !Number.isInteger(parsedEstEmployees) ||
    parsedEstEmployees < 1 ||
    parsedEstEmployees > 100;
  const estEmployees = estEmployeesInvalid
    ? Math.max(1, activePasses.length)
    : parsedEstEmployees;
  const [estDaysPerWeek, setEstDaysPerWeek] = useState<number>(5);
  const [estCorridorId, setEstCorridorId] = useState<
    'inner' | 'westlands' | 'karen'
  >('inner');

  const CORRIDOR_BENCHMARKS = {
    inner: {
      label: 'Kilimani / Kileleshwa ↔ Upper Hill (~7 km)',
      niaPerTrip: 435,
      privateTaxiPerTrip: 690,
      publicTransitWithFallbackPerTrip: 500,
      matatuBaseFare: 120,
    },
    westlands: {
      label: 'Westlands / Parklands ↔ CBD (~8.5 km)',
      niaPerTrip: 485,
      privateTaxiPerTrip: 760,
      publicTransitWithFallbackPerTrip: 550,
      matatuBaseFare: 130,
    },
    karen: {
      label: 'Karen / Lavington ↔ Upper Hill (~13 km)',
      niaPerTrip: 670,
      privateTaxiPerTrip: 1050,
      publicTransitWithFallbackPerTrip: 740,
      matatuBaseFare: 170,
    },
  };

  const costProjection = useMemo(() => {
    const benchmark = CORRIDOR_BENCHMARKS[estCorridorId];
    const tripsPerEmployeePerMonth = Math.round(estDaysPerWeek * 4.33 * 2);
    const totalMonthlyTrips = estEmployees * tripsPerEmployeePerMonth;

    const niaMonthly = totalMonthlyTrips * benchmark.niaPerTrip;
    const taxiMonthly = totalMonthlyTrips * benchmark.privateTaxiPerTrip;
    const publicTransitMonthly =
      totalMonthlyTrips * benchmark.publicTransitWithFallbackPerTrip;

    return {
      benchmark,
      tripsPerEmployeePerMonth,
      totalMonthlyTrips,
      niaMonthly,
      taxiMonthly,
      publicTransitMonthly,
      savingsVsTaxiMonthly: taxiMonthly - niaMonthly,
      savingsVsPublicMonthly: publicTransitMonthly - niaMonthly,
      annualSavingsVsTaxi: (taxiMonthly - niaMonthly) * 12,
    };
  }, [estEmployees, estDaysPerWeek, estCorridorId]);

  const handleSaveOrgForm = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = orgDraft.organizationName.trim();
    if (cleanName.length < 2) {
      setFormError('Please enter your organization name.');
      return;
    }
    const staffCount = Math.max(1, Number(orgDraft.totalStaff) || 1);
    const nonPass = Math.min(
      staffCount,
      Math.max(0, Number(orgDraft.nonPassPwdHeadcount) || 0)
    );
    setFormError(null);
    await onSaveOrganization({
      ...orgDraft,
      organizationName: cleanName,
      totalStaff: staffCount,
      nonPassPwdHeadcount: nonPass,
    });
    setEditingOrg(false);
    setStatusMessage('Organization profile and PWD quota headcount updated.');
    window.setTimeout(() => setStatusMessage(null), 4000);
  };

  const handleExportCsv = () => {
    const header = [
      'Organization',
      'Pass Code',
      'Employee Name',
      'Department',
      'Accessibility Tag',
      'Corridor Route',
      'Schedule',
      'Trips This Month',
      'Spent This Month (KES)',
      'Monthly Cap (KES)',
      'Status',
    ];
    const rows = passes.map((p) => [
      organization.organizationName,
      p.passCode ?? p.id,
      p.employeeName,
      p.department,
      p.mobilityNeedSummary,
      p.route,
      p.schedule,
      p.tripsThisMonth,
      p.spentThisMonthKes ?? 0,
      p.monthlyPassKes,
      p.status,
    ]);
    const summaryRow = [
      organization.organizationName,
      'SUMMARY',
      'PWD Act 2025 Quota Summary',
      `Total Staff: ${totalStaff}`,
      `PWD Staff: ${pwdEmployeesCount} (${quotaPct}%)`,
      statutoryApplicable ? 'Statutory Minimum: 5.0%' : 'Under 20 Staff (Advisory)',
      quotaMet ? 'Compliance: Met' : `Action Needed (+${staffNeededForFivePercent} staff)`,
      totalTripsMonth,
      totalSpentThisMonthKes,
      totalMonthlyBudgetKes,
      `${activePasses.length} Active / ${pausedCount} Paused`,
    ];

    const csvContent = [header, ...rows, summaryRow]
      .map((row) => row.map((cell) => escapeCsvCell(cell)).join(','))
      .join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'nia-pwd-act-2025-quota-commute-report.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    setStatusMessage('Exported nia-pwd-act-2025-quota-commute-report.csv');
    window.setTimeout(() => setStatusMessage(null), 3500);
  };

  const handleCreatePass = (e: React.FormEvent) => {
    e.preventDefault();
    if (employeeName.trim().length < 2) {
      setFormError('Please enter the employee full name before issuing a pass.');
      window.requestAnimationFrame(() => {
        formErrorRef.current?.focus();
      });
      return;
    }
    if (!Number.isFinite(Number(monthlyPassKes)) || Number(monthlyPassKes) < 1000) {
      setFormError(
        'Enter a valid monthly commute pass cap (at least KES 1,000).'
      );
      window.requestAnimationFrame(() => {
        formErrorRef.current?.focus();
      });
      return;
    }
    const selectedTagObj =
      NEED_TAG_OPTIONS.find((o) => o.tag === accessNeedTag) ??
      NEED_TAG_OPTIONS[0];
    setFormError(null);
    const passCode = generateShortCode('NIA-EMP', 6);
    onAddCommutePass({
      id: `emp-${Date.now()}`,
      passCode,
      employeeName: employeeName.trim(),
      department: department.trim() || 'Operations',
      mobilityNeedSummary: selectedTagObj.label,
      accessNeedTag,
      route: route.trim() || organization.headquartersCorridor,
      schedule: schedule.trim() || 'Mon–Fri',
      monthlyPassKes: Number(monthlyPassKes) || 16000,
      spentThisMonthKes: 0,
      tripsThisMonth: 0,
      status: 'Active',
    });
    setEmployeeName('');
    setShowAddForm(false);
    setStatusMessage(
      `Issued commute pass ${passCode} for ${employeeName.trim()}.`
    );
    window.requestAnimationFrame(() => {
      addPassButtonRef.current?.focus();
    });
    window.setTimeout(() => setStatusMessage(null), 5000);
  };

  return (
    <div className="space-y-6">
      {/* Header & CSV Export */}
      <section
        aria-labelledby="employer-portal-heading"
        className="nia-card rounded-2xl p-6 sm:p-7 nia-surface flex flex-col lg:flex-row lg:items-center justify-between gap-4"
      >
        <div className="nia-reading-constrain">
          <div className="flex items-center gap-2 text-xs font-semibold text-teal-800 dark:text-teal-300">
            <Building2 className="w-4 h-4" aria-hidden="true" />
            <span>
              {organization.organizationName} ·{' '}
              {organization.headquartersCorridor} ({totalStaff} Staff)
            </span>
          </div>
          <h1
            id="employer-portal-heading"
            className="font-display text-2xl font-bold text-slate-900 dark:text-white tracking-tight mt-1"
          >
            Employer Quota & Commute Pass Portal
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 nia-muted mt-1 leading-relaxed">
            Under the Persons with Disabilities Act 2025, employers with 20+
            staff must reserve 5% of roles for{' '}
            <abbr title="Persons with Disabilities">PWDs</abbr>. Employer pass
            ledgers track commuter allowances without exposing private rider
            medical histories.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            aria-expanded={editingOrg}
            onClick={() => setEditingOrg((v) => !v)}
            className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg border border-slate-500 dark:border-slate-500 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-700"
          >
            <Edit3 className="w-4 h-4" aria-hidden="true" />
            <span>{editingOrg ? 'Close Org Settings' : 'Edit Organisation'}</span>
          </button>

          <button
            ref={addPassButtonRef}
            type="button"
            aria-expanded={showAddForm}
            onClick={() => {
              setShowAddForm((v) => !v);
              setFormError(null);
            }}
            className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg border border-slate-500 dark:border-slate-500 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-700"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Add Employee Pass</span>
          </button>

          <button
            type="button"
            onClick={handleExportCsv}
            className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#C2410C] text-white text-xs font-semibold hover:bg-[#9A3412] transition-colors"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            <span>Export Quota Report (CSV)</span>
          </button>
        </div>
      </section>

      {statusMessage && (
        <div
          role="status"
          aria-live="polite"
          className="bg-teal-50 dark:bg-teal-950/60 border border-teal-300 dark:border-teal-700 rounded-xl px-4 py-3 text-xs font-semibold text-teal-950 dark:text-teal-100 flex items-center gap-2"
        >
          <ShieldCheck
            className="w-4 h-4 text-teal-700 dark:text-teal-400 shrink-0"
            aria-hidden="true"
          />
          <span>{statusMessage}</span>
        </div>
      )}

      {/* Editable Organization Workforce & Quota Profile */}
      {editingOrg && (
        <form
          onSubmit={handleSaveOrgForm}
          noValidate
          className="nia-card rounded-2xl p-6 space-y-4 nia-surface"
        >
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
            Organisation & Workforce Quota Parameters
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label
                htmlFor="org-name-input"
                className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1"
              >
                Organisation Name
              </label>
              <input
                id="org-name-input"
                type="text"
                value={orgDraft.organizationName}
                onChange={(e) =>
                  setOrgDraft((prev) => ({
                    ...prev,
                    organizationName: e.target.value,
                  }))
                }
                className="w-full min-h-[44px] rounded-lg border border-slate-500 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label
                htmlFor="org-hq-input"
                className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1"
              >
                Headquarters Corridor
              </label>
              <input
                id="org-hq-input"
                type="text"
                value={orgDraft.headquartersCorridor}
                onChange={(e) =>
                  setOrgDraft((prev) => ({
                    ...prev,
                    headquartersCorridor: e.target.value,
                  }))
                }
                className="w-full min-h-[44px] rounded-lg border border-slate-500 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label
                htmlFor="org-staff-input"
                className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1"
              >
                Total Staff Headcount
              </label>
              <input
                id="org-staff-input"
                type="number"
                min={1}
                value={orgDraft.totalStaff}
                onChange={(e) =>
                  setOrgDraft((prev) => ({
                    ...prev,
                    totalStaff: Math.max(1, Number(e.target.value) || 1),
                  }))
                }
                className="w-full min-h-[44px] rounded-lg border border-slate-500 bg-white dark:bg-slate-800 px-3 py-2 text-sm font-mono text-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label
                htmlFor="org-nonpass-pwd"
                className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1"
              >
                Other PWD Staff Not on Nia Pass
              </label>
              <input
                id="org-nonpass-pwd"
                type="number"
                min={0}
                value={orgDraft.nonPassPwdHeadcount}
                onChange={(e) =>
                  setOrgDraft((prev) => ({
                    ...prev,
                    nonPassPwdHeadcount: Math.max(
                      0,
                      Number(e.target.value) || 0
                    ),
                  }))
                }
                className="w-full min-h-[44px] rounded-lg border border-slate-500 bg-white dark:bg-slate-800 px-3 py-2 text-sm font-mono text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="submit"
              className="min-h-[44px] px-4 py-2 rounded-lg bg-[#0F2942] dark:bg-teal-700 text-white text-xs font-semibold"
            >
              Save Organisation Details
            </button>
          </div>
        </form>
      )}

      {/* 4 Compliance & Revenue KPIs */}
      <section
        aria-label="Employer compliance and commute metrics"
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
      >
        <div className="nia-card rounded-2xl p-5 sm:p-6 nia-surface">
          <div
            className={`font-mono text-2xl font-bold tabular-nums ${
              quotaMet
                ? 'text-teal-800 dark:text-teal-300'
                : 'text-amber-800 dark:text-amber-300'
            }`}
          >
            {quotaPct}%
          </div>
          <div className="text-sm font-semibold text-slate-900 dark:text-white mt-1">
            PWD Workforce Share ({pwdEmployeesCount}/{totalStaff})
          </div>
          <div className="text-xs text-slate-600 dark:text-slate-300 mt-1">
            {!statutoryApplicable
              ? 'Under 20 staff (advisory quota tracking)'
              : quotaMet
              ? 'Meets 5.0% Persons with Disabilities Act 2025 target'
              : `Below 5.0% target — ${staffNeededForFivePercent} more PWD staff needed`}
          </div>
        </div>

        <div className="nia-card rounded-2xl p-5 sm:p-6 nia-surface">
          <div className="font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
            {activePasses.length}
          </div>
          <div className="text-sm font-semibold text-slate-900 dark:text-white mt-1">
            Active Commute Passes
          </div>
          <div className="text-xs text-slate-600 dark:text-slate-300 mt-1">
            {pausedCount > 0
              ? `${pausedCount} paused pass(es) excluded from quota`
              : 'All issued passes currently active'}
          </div>
        </div>

        <div className="nia-card rounded-2xl p-5 sm:p-6 nia-surface">
          <div className="font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
            {totalTripsMonth}
          </div>
          <div className="text-sm font-semibold text-slate-900 dark:text-white mt-1">
            Staff Rides Logged This Month
          </div>
          <div className="text-xs text-slate-600 dark:text-slate-300 mt-1">
            Tracked directly from corporate pass dispatches
          </div>
        </div>

        <div className="nia-card rounded-2xl p-5 sm:p-6 nia-surface">
          <div className="font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
            {formatKes(totalMonthlyBudgetKes)}
          </div>
          <div className="text-sm font-semibold text-slate-900 dark:text-white mt-1">
            Monthly Pass Budget Cap
          </div>
          <div className="text-xs text-slate-600 dark:text-slate-300 mt-1">
            Actual billed usage so far: {formatKes(totalSpentThisMonthKes)}
          </div>
        </div>
      </section>

      {/* Add Employee Commute Pass Form */}
      {showAddForm && (
        <form
          onSubmit={handleCreatePass}
          noValidate
          className="nia-card rounded-2xl p-6 sm:p-7 space-y-4 nia-surface"
        >
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
            Issue New Employee Commute Pass
          </h2>

          {formError && (
            <div
              ref={formErrorRef}
              id="emp-pass-error"
              role="alert"
              tabIndex={-1}
              className="p-3 rounded-lg bg-red-50 dark:bg-red-950/60 border border-red-400 dark:border-red-600 text-xs font-semibold text-red-900 dark:text-red-100 focus:outline-3 focus:outline-[#c2410c] focus:outline-offset-2 dark:focus:outline-[#fb923c]"
            >
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label
                htmlFor="emp-pass-name"
                className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1"
              >
                Employee Name (required)
              </label>
              <input
                id="emp-pass-name"
                type="text"
                required
                aria-required="true"
                aria-invalid={Boolean(
                  formError && employeeName.trim().length < 2
                )}
                aria-describedby={formError ? 'emp-pass-error' : undefined}
                value={employeeName}
                onChange={(e) => {
                  setEmployeeName(e.target.value);
                  if (formError) setFormError(null);
                }}
                placeholder="e.g. Mary Wambui"
                className="w-full min-h-[44px] rounded-lg border border-slate-500 dark:border-slate-500 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label
                htmlFor="emp-pass-dept"
                className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1"
              >
                Department
              </label>
              <input
                id="emp-pass-dept"
                type="text"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="w-full min-h-[44px] rounded-lg border border-slate-500 dark:border-slate-500 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label
                htmlFor="emp-pass-need"
                className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1"
              >
                Sanitized Transport Tag
              </label>
              <select
                id="emp-pass-need"
                value={accessNeedTag}
                onChange={(e) =>
                  setAccessNeedTag(e.target.value as EmployerAccessNeedTag)
                }
                className="w-full min-h-[44px] rounded-lg border border-slate-500 dark:border-slate-500 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
              >
                {NEED_TAG_OPTIONS.map((opt) => (
                  <option key={opt.tag} value={opt.tag}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label
                htmlFor="emp-pass-route"
                className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1"
              >
                Commute Corridor
              </label>
              <input
                id="emp-pass-route"
                type="text"
                value={route}
                onChange={(e) => setRoute(e.target.value)}
                className="w-full min-h-[44px] rounded-lg border border-slate-500 dark:border-slate-500 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label
                htmlFor="emp-pass-schedule"
                className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1"
              >
                Schedule
              </label>
              <input
                id="emp-pass-schedule"
                type="text"
                value={schedule}
                onChange={(e) => setSchedule(e.target.value)}
                className="w-full min-h-[44px] rounded-lg border border-slate-500 dark:border-slate-500 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label
                htmlFor="emp-pass-cost"
                className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1"
              >
                Monthly Cap (<abbr title="Kenya Shillings">KES</abbr>)
              </label>
              <input
                id="emp-pass-cost"
                type="number"
                inputMode="numeric"
                min={1000}
                value={monthlyPassKes}
                aria-describedby="emp-pass-cost-hint"
                onChange={(e) => {
                  setMonthlyPassKes(Number(e.target.value));
                  if (formError) setFormError(null);
                }}
                className="w-full min-h-[44px] rounded-lg border border-slate-500 dark:border-slate-500 bg-white dark:bg-slate-800 px-3 py-2 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100"
              />
              <p
                id="emp-pass-cost-hint"
                className="text-xs text-slate-600 dark:text-slate-300 mt-1"
              >
                Numeric monthly cap in Kenya Shillings (minimum 1,000).
              </p>
            </div>
          </div>
          <div className="flex flex-wrap justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                setShowAddForm(false);
                setFormError(null);
                window.requestAnimationFrame(() => {
                  addPassButtonRef.current?.focus();
                });
              }}
              className="min-h-[44px] px-4 py-2 rounded-lg border border-slate-500 dark:border-slate-500 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-100"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="min-h-[44px] px-4 py-2 rounded-lg bg-[#C2410C] text-white text-xs font-semibold hover:bg-[#9A3412]"
            >
              Issue Commute Pass
            </button>
          </div>
        </form>
      )}

      {/* Employee Commute Pass Table */}
      <section
        aria-labelledby="employer-passes-heading"
        className="nia-card rounded-2xl p-6 sm:p-7 nia-surface"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h2
              id="employer-passes-heading"
              className="font-display text-lg font-bold text-slate-900 dark:text-white"
            >
              Employee Commute Passes & B2B Ledger
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-300 nia-muted">
              Share an employee’s Pass Code so they can bill eligible work
              commute rides to corporate invoice in Step 6.
            </p>
          </div>
        </div>

        <div
          tabIndex={0}
          role="region"
          aria-label="Employee commute passes table"
          className="mt-4 overflow-x-auto rounded-lg focus:outline-3 focus:outline-[#c2410c] focus:outline-offset-2 dark:focus:outline-[#fb923c]"
        >
          <table className="w-full text-left border-collapse text-sm">
            <caption className="sr-only">
              Employee accessible commute passes, pass codes, and monthly
              spending ledger
            </caption>
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-700 text-xs uppercase tracking-wider text-slate-600 dark:text-slate-300">
                <th scope="col" className="py-3 pr-4 font-semibold">
                  Employee & Code
                </th>
                <th scope="col" className="py-3 px-4 font-semibold">
                  Department & Tag
                </th>
                <th scope="col" className="py-3 px-4 font-semibold">
                  Route & Schedule
                </th>
                <th scope="col" className="py-3 px-4 font-semibold text-right">
                  Trips / Spend
                </th>
                <th scope="col" className="py-3 px-4 font-semibold text-right">
                  Monthly Cap
                </th>
                <th scope="col" className="py-3 pl-4 font-semibold text-right">
                  Status & Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {passes.map((p) => (
                <tr
                  key={p.id}
                  className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                >
                  <th
                    scope="row"
                    className="py-3 pr-4 font-semibold text-slate-900 dark:text-white whitespace-nowrap text-left"
                  >
                    <div>{p.employeeName}</div>
                    {p.passCode && (
                      <div className="flex items-center gap-1 mt-0.5 font-mono text-xs text-teal-800 dark:text-teal-300 font-normal">
                        <span>{p.passCode}</span>
                        <button
                          type="button"
                          onClick={() => {
                            if (navigator.clipboard?.writeText) {
                              navigator.clipboard
                                .writeText(p.passCode!)
                                .catch(() => {});
                            }
                            setCopiedCode(p.passCode!);
                            window.setTimeout(() => setCopiedCode(null), 1800);
                          }}
                          aria-label={`Copy pass code for ${p.employeeName}`}
                          className="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-700"
                        >
                          <Copy className="w-3 h-3" aria-hidden="true" />
                        </button>
                        {copiedCode === p.passCode && (
                          <span className="text-[11px]">Copied</span>
                        )}
                      </div>
                    )}
                  </th>
                  <td className="py-3 px-4 text-xs text-slate-700 dark:text-slate-200">
                    <div className="font-semibold">{p.department}</div>
                    <div className="text-slate-600 dark:text-slate-300">
                      {p.mobilityNeedSummary}
                    </div>
                  </td>
                  <td className="py-3 px-4 text-xs text-slate-600 dark:text-slate-300">
                    <div className="font-medium text-slate-900 dark:text-white">
                      {p.route}
                    </div>
                    <div>{p.schedule}</div>
                  </td>
                  <td className="py-3 px-4 font-mono text-xs tabular-nums text-right text-slate-700 dark:text-slate-200 whitespace-nowrap">
                    <div>{p.tripsThisMonth} rides</div>
                    <div>{formatKes(p.spentThisMonthKes ?? 0)}</div>
                  </td>
                  <td className="py-3 px-4 font-mono text-xs font-semibold tabular-nums text-right text-slate-900 dark:text-white whitespace-nowrap">
                    {formatKes(p.monthlyPassKes)}
                  </td>
                  <td className="py-3 pl-4 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1.5">
                      <span
                        className={`text-xs font-bold px-2 py-0.5 rounded ${
                          p.status === 'Active'
                            ? 'text-teal-800 dark:text-teal-300'
                            : 'text-amber-800 dark:text-amber-300'
                        }`}
                      >
                        {p.status}
                      </span>
                      <button
                        type="button"
                        onClick={() => onTogglePassStatus(p.id)}
                        className="min-h-[44px] px-2.5 py-1 rounded border border-slate-500 text-xs font-semibold text-slate-800 dark:text-slate-100 inline-flex items-center gap-1 hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        {p.status === 'Active' ? (
                          <>
                            <PauseCircle
                              className="w-3.5 h-3.5"
                              aria-hidden="true"
                            />
                            <span>Pause</span>
                          </>
                        ) : (
                          <>
                            <PlayCircle
                              className="w-3.5 h-3.5"
                              aria-hidden="true"
                            />
                            <span>Resume</span>
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeletePass(p.id)}
                        aria-label={`Remove commute pass for ${p.employeeName}`}
                        className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded border border-red-400 text-red-700 dark:text-red-300 hover:bg-red-50 dark:hover:bg-red-950/40"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Transit Cost Estimation & Monthly Savings Tool */}
      <section
        aria-labelledby="employer-estimator-heading"
        className="nia-card rounded-2xl p-6 sm:p-7 space-y-5 nia-surface"
      >
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-teal-800 dark:text-teal-300">
              <Calculator className="w-4 h-4" aria-hidden="true" />
              <span>Employer Transit Savings Estimator (Illustrative)</span>
            </div>
            <h2
              id="employer-estimator-heading"
              className="font-display text-lg font-bold text-slate-900 dark:text-white mt-0.5"
            >
              Monthly Cost Projection: Nia vs. Public Transit & Private Taxis
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-300 nia-muted mt-0.5">
              Illustrative Nairobi corridor estimates comparing Nia corporate
              commute passes against on-demand private taxis and matatu fallback.
            </p>
          </div>
          <div className="text-left lg:text-right">
            <div className="text-xs text-slate-600 dark:text-slate-300">
              Projected Monthly Savings vs. Private Taxis
            </div>
            <div className="font-mono text-xl font-bold tabular-nums text-teal-800 dark:text-teal-300">
              {formatKes(costProjection.savingsVsTaxiMonthly)} / mo
            </div>
          </div>
        </div>

        {/* Interactive Estimator Controls */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
          <div>
            <label
              htmlFor="est-employees-input"
              className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1"
            >
              PWD Employees on Commute Pass
            </label>
            <input
              id="est-employees-input"
              type="number"
              inputMode="numeric"
              min={1}
              max={100}
              aria-invalid={estEmployeesInvalid}
              aria-describedby={
                estEmployeesInvalid
                  ? 'est-employees-hint est-employees-error'
                  : 'est-employees-hint'
              }
              value={estEmployeesInput}
              onChange={(e) => setEstEmployeesInput(e.target.value)}
              className="w-full min-h-[44px] rounded-lg border border-slate-500 dark:border-slate-500 bg-white dark:bg-slate-900 px-3 py-2 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100"
            />
            <p
              id="est-employees-hint"
              className="text-xs text-slate-600 dark:text-slate-300 mt-1"
            >
              Enter 1 to 100 employees.
            </p>
            {estEmployeesInvalid && (
              <p
                id="est-employees-error"
                role="alert"
                className="text-xs font-semibold text-red-700 dark:text-red-300 mt-1"
              >
                Enter a whole number between 1 and 100 employees (currently
                projecting {estEmployees}).
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="est-days-select"
              className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1"
            >
              In-Office Commute Days / Week
            </label>
            <select
              id="est-days-select"
              value={estDaysPerWeek}
              onChange={(e) => setEstDaysPerWeek(Number(e.target.value))}
              className="w-full min-h-[44px] rounded-lg border border-slate-500 dark:border-slate-500 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
            >
              <option value={3}>3 days / week (26 trips/mo each)</option>
              <option value={4}>4 days / week (35 trips/mo each)</option>
              <option value={5}>5 days / week (43 trips/mo each)</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="est-corridor-select"
              className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1"
            >
              Average Nairobi Commute Corridor
            </label>
            <select
              id="est-corridor-select"
              value={estCorridorId}
              onChange={(e) =>
                setEstCorridorId(
                  e.target.value as 'inner' | 'westlands' | 'karen'
                )
              }
              className="w-full min-h-[44px] rounded-lg border border-slate-500 dark:border-slate-500 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
            >
              <option value="inner">
                Kilimani / Kileleshwa ↔ Upper Hill (~7 km)
              </option>
              <option value="westlands">
                Westlands / Parklands ↔ CBD (~8.5 km)
              </option>
              <option value="karen">
                Karen / Lavington ↔ Upper Hill (~13 km)
              </option>
            </select>
          </div>
        </div>

        {/* Summary Comparison Table */}
        <div
          tabIndex={0}
          role="region"
          aria-label="Monthly employer transit cost comparison table"
          className="overflow-x-auto rounded-lg focus:outline-3 focus:outline-[#c2410c] focus:outline-offset-2 dark:focus:outline-[#fb923c]"
        >
          <table className="w-full text-left border-collapse text-sm">
            <caption className="sr-only">
              Monthly employer transit cost comparison across Nia, private
              taxis, and public transit
            </caption>
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-700 text-xs uppercase tracking-wider text-slate-600 dark:text-slate-300">
                <th scope="col" className="py-3 pr-4 font-semibold">
                  Transit Option
                </th>
                <th scope="col" className="py-3 px-4 font-semibold text-right">
                  Per Trip
                </th>
                <th scope="col" className="py-3 px-4 font-semibold text-right">
                  Monthly Total ({costProjection.totalMonthlyTrips} trips)
                </th>
                <th scope="col" className="py-3 px-4 font-semibold text-right">
                  Monthly Savings with Nia
                </th>
                <th scope="col" className="py-3 pl-4 font-semibold">
                  Accessibility & Operational Impact
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              <tr className="bg-teal-50/50 dark:bg-teal-950/40">
                <th
                  scope="row"
                  className="py-3.5 pr-4 font-semibold text-teal-900 dark:text-teal-200 whitespace-nowrap text-left"
                >
                  Nia Corporate Commute Pass
                </th>
                <td className="py-3.5 px-4 font-mono text-xs tabular-nums text-right text-slate-900 dark:text-white whitespace-nowrap">
                  {formatKes(costProjection.benchmark.niaPerTrip)}
                </td>
                <td className="py-3.5 px-4 font-mono text-sm font-bold tabular-nums text-right text-teal-900 dark:text-teal-200 whitespace-nowrap">
                  {formatKes(costProjection.niaMonthly)}
                </td>
                <td className="py-3.5 px-4 font-mono text-xs font-semibold tabular-nums text-right text-teal-800 dark:text-teal-300 whitespace-nowrap">
                  Baseline (scheduled pass)
                </td>
                <td className="py-3.5 pl-4 text-xs text-slate-700 dark:text-slate-200">
                  Needs-matched accessible vehicle, trained driver, PWD Act 2025
                  CSV report
                </td>
              </tr>

              <tr className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                <th
                  scope="row"
                  className="py-3.5 pr-4 font-medium text-slate-900 dark:text-white whitespace-nowrap text-left"
                >
                  Private Taxis / On-Demand Ride-Hail
                </th>
                <td className="py-3.5 px-4 font-mono text-xs tabular-nums text-right text-slate-700 dark:text-slate-200 whitespace-nowrap">
                  {formatKes(costProjection.benchmark.privateTaxiPerTrip)}
                </td>
                <td className="py-3.5 px-4 font-mono text-sm font-semibold tabular-nums text-right text-slate-900 dark:text-white whitespace-nowrap">
                  {formatKes(costProjection.taxiMonthly)}
                </td>
                <td className="py-3.5 px-4 font-mono text-xs font-bold tabular-nums text-right text-teal-800 dark:text-teal-300 whitespace-nowrap">
                  Save {formatKes(costProjection.savingsVsTaxiMonthly)} / mo
                </td>
                <td className="py-3.5 pl-4 text-xs text-slate-600 dark:text-slate-300 nia-muted">
                  Peak-hour surge pricing, no wheelchair lifts, frequent kerb
                  cancellations
                </td>
              </tr>

              <tr className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                <th
                  scope="row"
                  className="py-3.5 pr-4 font-medium text-slate-900 dark:text-white whitespace-nowrap text-left"
                >
                  Standard Public Transit (Matatu + Fallback)
                </th>
                <td className="py-3.5 px-4 font-mono text-xs tabular-nums text-right text-slate-700 dark:text-slate-200 whitespace-nowrap">
                  {formatKes(
                    costProjection.benchmark.publicTransitWithFallbackPerTrip
                  )}
                </td>
                <td className="py-3.5 px-4 font-mono text-sm font-semibold tabular-nums text-right text-slate-900 dark:text-white whitespace-nowrap">
                  {formatKes(costProjection.publicTransitMonthly)}
                </td>
                <td className="py-3.5 px-4 font-mono text-xs font-bold tabular-nums text-right text-teal-800 dark:text-teal-300 whitespace-nowrap">
                  Save {formatKes(costProjection.savingsVsPublicMonthly)} / mo
                </td>
                <td className="py-3.5 pl-4 text-xs text-slate-600 dark:text-slate-300 nia-muted">
                  Matatu fare (
                  {formatKes(costProjection.benchmark.matatuBaseFare)}) excludes
                  wheelchairs, forcing costly last-mile accessible transfers
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-300 nia-muted">
          <span>
            Projected annual employer savings vs. private taxis:{' '}
            <strong className="font-mono text-slate-900 dark:text-white tabular-nums">
              {formatKes(costProjection.annualSavingsVsTaxi)} / year
            </strong>
          </span>
          <span className="font-mono tabular-nums">
            {estEmployees} staff · {costProjection.tripsPerEmployeePerMonth}{' '}
            trips/staff/mo
          </span>
        </div>
      </section>
    </div>
  );
};
