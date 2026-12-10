import React, { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  HelpCircle,
  MapPin,
  PlusCircle,
  Search,
  ShieldAlert,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  AccessiblePlace,
  PlaceAttributes,
  PlaceVerificationState,
} from '../types/nia';
import { AccessibleModal } from './AccessibleModal';

interface AccessiblePlacesViewProps {
  places: AccessiblePlace[];
  onBookRideToPlace: (place: AccessiblePlace) => void;
  onSubmitCommunityReport: (
    placeId: string,
    attributes: PlaceAttributes,
    dropOffNote: string,
    notes: string
  ) => void;
}

const STATE_LABELS: Record<PlaceVerificationState, string> = {
  confirmed: 'Confirmed accessible',
  reported: 'Reported by users',
  not_confirmed: 'Not confirmed',
};

function renderAttrValue(val: boolean | null, label: string) {
  if (val === true) {
    return (
      <li className="flex items-center gap-1.5 text-xs text-teal-800 dark:text-teal-300 font-semibold">
        <CheckCircle2
          className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400 shrink-0"
          aria-hidden="true"
        />
        <span>{label}: Yes</span>
      </li>
    );
  }
  if (val === false) {
    return (
      <li className="flex items-center gap-1.5 text-xs text-red-800 dark:text-red-300 font-semibold">
        <AlertCircle
          className="w-3.5 h-3.5 text-red-700 dark:text-red-400 shrink-0"
          aria-hidden="true"
        />
        <span>{label}: Limited / No</span>
      </li>
    );
  }
  return (
    <li className="flex items-center gap-1.5 text-xs text-slate-700 dark:text-slate-300 font-medium">
      <HelpCircle
        className="w-3.5 h-3.5 text-slate-600 dark:text-slate-300 shrink-0"
        aria-hidden="true"
      />
      <span>{label}: Unknown</span>
    </li>
  );
}

export const AccessiblePlacesView: React.FC<AccessiblePlacesViewProps> = ({
  places,
  onBookRideToPlace,
  onSubmitCommunityReport,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [stateFilter, setStateFilter] = useState<
    'all' | PlaceVerificationState
  >('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [featureFilters, setFeatureFilters] = useState<{
    stepFreeEntrance: boolean;
    accessibleToilet: boolean;
    dropOffBay: boolean;
    liftAvailable: boolean;
    staffAssistance: boolean;
  }>({
    stepFreeEntrance: false,
    accessibleToilet: false,
    dropOffBay: false,
    liftAvailable: false,
    staffAssistance: false,
  });
  const [checkingPlace, setCheckingPlace] = useState<AccessiblePlace | null>(
    null
  );
  const [expandedReportsPlaceIds, setExpandedReportsPlaceIds] = useState<
    Record<string, boolean>
  >({});
  const [reportConfirmation, setReportConfirmation] = useState<string | null>(
    null
  );

  // Community check form (preserves null = Unknown)
  const [stepFree, setStepFree] = useState<boolean | null>(true);
  const [toilet, setToilet] = useState<boolean | null>(null);
  const [dropBay, setDropBay] = useState<boolean | null>(true);
  const [lift, setLift] = useState<boolean | null>(null);
  const [staffHelp, setStaffHelp] = useState<boolean | null>(true);
  const [dropOffInput, setDropOffInput] = useState('');
  const [notesInput, setNotesInput] = useState('');
  const [modalError, setModalError] = useState<string | null>(null);
  const modalErrorRef = useRef<HTMLDivElement | null>(null);

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    stateFilter !== 'all' ||
    categoryFilter !== 'all' ||
    Object.values(featureFilters).some(Boolean);

  const resetAllFilters = () => {
    setSearchQuery('');
    setStateFilter('all');
    setCategoryFilter('all');
    setFeatureFilters({
      stepFreeEntrance: false,
      accessibleToilet: false,
      dropOffBay: false,
      liftAvailable: false,
      staffAssistance: false,
    });
  };

  const filteredPlaces = useMemo(() => {
    return places.filter((p) => {
      const matchesState =
        stateFilter === 'all' || p.verificationState === stateFilter;
      const matchesCat =
        categoryFilter === 'all' || p.category === categoryFilter;
      const matchesFeatures =
        (!featureFilters.stepFreeEntrance ||
          p.attributes.stepFreeEntrance === true) &&
        (!featureFilters.accessibleToilet ||
          p.attributes.accessibleToilet === true) &&
        (!featureFilters.dropOffBay || p.attributes.dropOffBay === true) &&
        (!featureFilters.liftAvailable ||
          p.attributes.liftAvailable === true) &&
        (!featureFilters.staffAssistance ||
          p.attributes.staffAssistance === true);
      const q = searchQuery.trim().toLowerCase();
      const matchesQ =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.neighborhood.toLowerCase().includes(q) ||
        p.address.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.dropOffPoint.toLowerCase().includes(q) ||
        p.notes.toLowerCase().includes(q);
      return matchesState && matchesCat && matchesFeatures && matchesQ;
    });
  }, [places, searchQuery, stateFilter, categoryFilter, featureFilters]);

  const openCheckModal = (place: AccessiblePlace) => {
    setCheckingPlace(place);
    setStepFree(place.attributes.stepFreeEntrance);
    setToilet(place.attributes.accessibleToilet);
    setDropBay(place.attributes.dropOffBay);
    setLift(place.attributes.liftAvailable);
    setStaffHelp(place.attributes.staffAssistance);
    setDropOffInput(place.dropOffPoint);
    setNotesInput('');
    setModalError(null);
  };

  const handleSaveReport = (e: React.FormEvent) => {
    e.preventDefault();
    if (!checkingPlace) return;
    if (!dropOffInput.trim()) {
      setModalError(
        'Please provide the best accessible parking or drop-off point for drivers.'
      );
      window.requestAnimationFrame(() => {
        modalErrorRef.current?.focus();
      });
      return;
    }
    setModalError(null);
    const venueName = checkingPlace.name;
    const wasConfirmed = checkingPlace.verificationState === 'confirmed';
    onSubmitCommunityReport(
      checkingPlace.id,
      {
        stepFreeEntrance: stepFree,
        accessibleToilet: toilet,
        dropOffBay: dropBay,
        liftAvailable: lift,
        staffAssistance: staffHelp,
      },
      dropOffInput.trim(),
      notesInput.trim()
    );
    setCheckingPlace(null);
    setReportConfirmation(
      wasConfirmed
        ? `Community report recorded for ${venueName}. Official partner audit remains confirmed; community feedback logged.`
        : `Saved community accessibility report for ${venueName}. Status updated to Reported by users.`
    );
  };

  return (
    <div className="space-y-6">
      <section
        aria-labelledby="places-directory-heading"
        className="nia-card rounded-2xl p-6 sm:p-7 nia-surface"
      >
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-slate-200 dark:border-slate-800">
          <div className="nia-reading-constrain">
            <h1
              id="places-directory-heading"
              className="font-display text-2xl font-bold text-slate-900 dark:text-white tracking-tight"
            >
              Accessible Places Directory (Nairobi)
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-300 nia-muted mt-1 leading-relaxed">
              Every venue separates{' '}
              <strong>Confirmed accessible</strong>,{' '}
              <strong>Reported by users</strong>, and{' '}
              <strong>Not confirmed</strong> status, with step-free entrances,
              accessible toilets, accessible parking or drop-off bays, lifts,
              staff assistance, and verification dates.
            </p>
          </div>
          <div
            role="status"
            aria-live="polite"
            className="text-xs text-slate-700 dark:text-slate-300 font-mono tabular-nums shrink-0"
          >
            Showing {filteredPlaces.length} of {places.length} Nairobi venues
          </div>
        </div>

        {reportConfirmation && (
          <div
            role="status"
            aria-live="polite"
            className="mt-4 p-3 rounded-xl bg-teal-50 dark:bg-teal-950/60 border border-teal-400 dark:border-teal-600 text-xs font-semibold text-teal-950 dark:text-teal-100 flex items-center justify-between gap-2"
          >
            <div className="flex items-center gap-2">
              <CheckCircle2
                className="w-4 h-4 text-teal-700 dark:text-teal-300 shrink-0"
                aria-hidden="true"
              />
              <span>{reportConfirmation}</span>
            </div>
            <button
              type="button"
              onClick={() => setReportConfirmation(null)}
              aria-label="Dismiss confirmation message"
              className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-lg hover:bg-teal-100 dark:hover:bg-teal-900/50 shrink-0"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        )}

        {/* Search & Filter Controls */}
        <div
          role="search"
          aria-label="Search and filter accessible Nairobi places"
          className="mt-5 space-y-3"
        >
          <div className="flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between">
            <div className="relative flex-1 max-w-md flex items-center gap-1.5">
              <div className="relative flex-1">
                <label htmlFor="places-search-input" className="sr-only">
                  Search accessible hospitals, restaurants, offices, parking or
                  drop-off bays, or areas in Nairobi
                </label>
                <Search
                  className="w-4 h-4 text-slate-600 dark:text-slate-300 absolute left-3 top-1/2 -translate-y-1/2"
                  aria-hidden="true"
                />
                <input
                  id="places-search-input"
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search hospital, parking bay, Westlands..."
                  className="w-full min-h-[44px] pl-9 pr-3 py-2 rounded-lg border border-slate-500 dark:border-slate-500 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-slate-100"
                />
              </div>
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search query"
                  className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-lg border border-slate-500 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <div
                role="group"
                aria-label="Filter by verification status"
                className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 border border-slate-400 dark:border-slate-600 rounded-xl"
              >
                {(
                  [
                    { id: 'all', label: 'All Statuses' },
                    { id: 'confirmed', label: 'Confirmed' },
                    { id: 'reported', label: 'Reported' },
                    { id: 'not_confirmed', label: 'Not Confirmed' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    aria-pressed={stateFilter === tab.id}
                    onClick={() => setStateFilter(tab.id)}
                    className={`px-3 py-2 min-h-[44px] rounded-lg text-xs font-semibold transition-all ${
                      stateFilter === tab.id
                        ? 'bg-[#0F2942] dark:bg-teal-700 text-white shadow-xs'
                        : 'text-slate-700 dark:text-slate-200 hover:text-slate-950'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div>
                <label htmlFor="places-category-select" className="sr-only">
                  Filter by venue category
                </label>
                <select
                  id="places-category-select"
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  className="min-h-[44px] rounded-lg border border-slate-500 dark:border-slate-500 bg-white dark:bg-slate-800 px-3 py-2 text-xs font-semibold text-slate-800 dark:text-slate-100"
                >
                  <option value="all">All Venue Types</option>
                  <option value="Hospital & Clinic">Hospitals & Clinics</option>
                  <option value="Office & Bank">Offices & Banks</option>
                  <option value="Shopping & Dining">
                    Restaurants & Shopping
                  </option>
                  <option value="Public Space">Public Spaces</option>
                </select>
              </div>
            </div>
          </div>

          {/* Physical Feature Filters */}
          <fieldset className="pt-2 border-t border-slate-200 dark:border-slate-800">
            <legend className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Filter by Accessibility Features:
            </legend>
            <div className="flex flex-wrap items-center gap-2">
              {(
                [
                  { key: 'stepFreeEntrance', label: 'Step-free entrance' },
                  { key: 'accessibleToilet', label: 'Accessible toilet' },
                  { key: 'dropOffBay', label: 'Accessible parking / drop-off' },
                  { key: 'liftAvailable', label: 'Lift / elevator' },
                  { key: 'staffAssistance', label: 'Staff assistance' },
                ] as const
              ).map((feat) => {
                const active = featureFilters[feat.key];
                return (
                  <button
                    key={feat.key}
                    type="button"
                    aria-pressed={active}
                    onClick={() =>
                      setFeatureFilters((prev) => ({
                        ...prev,
                        [feat.key]: !prev[feat.key],
                      }))
                    }
                    className={`min-h-[44px] px-3 py-2 rounded-lg border text-xs font-semibold transition-colors ${
                      active
                        ? 'bg-[#0F2942] dark:bg-teal-700 border-[#0F2942] dark:border-teal-500 text-white'
                        : 'bg-white dark:bg-slate-800 border-slate-500 dark:border-slate-500 text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-700'
                    }`}
                  >
                    {feat.label}
                  </button>
                );
              })}

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="min-h-[44px] px-3 py-2 rounded-lg border border-slate-500 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  Reset filters
                </button>
              )}
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300 mt-1.5">
              Feature filters match venues marked “Yes” (venues marked “Limited
              / No” or “Unknown” are hidden while a feature filter is active).
            </p>
          </fieldset>
        </div>
      </section>

      {/* Places Grid */}
      {filteredPlaces.length === 0 ? (
        <section
          role="status"
          aria-live="polite"
          aria-labelledby="places-empty-heading"
          className="nia-card rounded-2xl p-10 text-center nia-surface space-y-3"
        >
          <h2
            id="places-empty-heading"
            className="font-display font-bold text-slate-900 dark:text-white"
          >
            No matching Nairobi venues
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Clear your search or feature filters to inspect all hospitals,
            clinics, restaurants, offices, and public spaces.
          </p>
          <button
            type="button"
            onClick={resetAllFilters}
            className="min-h-[44px] px-4 py-2 rounded-lg bg-[#0F2942] dark:bg-teal-700 text-white text-xs font-semibold"
          >
            Reset All Filters
          </button>
        </section>
      ) : (
        <section
          aria-label="Nairobi accessible places directory results"
          className="grid grid-cols-1 lg:grid-cols-2 gap-5"
        >
          {filteredPlaces.map((place) => {
            const StateIcon =
              place.verificationState === 'confirmed'
                ? ShieldCheck
                : place.verificationState === 'reported'
                ? ShieldAlert
                : HelpCircle;

            const stateTone =
              place.verificationState === 'confirmed'
                ? 'text-teal-800 dark:text-teal-300'
                : place.verificationState === 'reported'
                ? 'text-amber-800 dark:text-amber-300'
                : 'text-slate-700 dark:text-slate-300';

            const reportsList = place.communityReports ?? [];
            const latestCommunityNote =
              reportsList.length > 0 ? reportsList[0] : null;
            const isHistoryExpanded = Boolean(
              expandedReportsPlaceIds[place.id]
            );

            return (
              <article
                key={place.id}
                aria-labelledby={`place-heading-${place.id}`}
                className="nia-card rounded-2xl p-6 sm:p-7 flex flex-col justify-between gap-4 nia-surface hover:border-slate-300 dark:hover:border-slate-600 transition-colors"
              >
                <div className="space-y-3">
                  {/* Heading leads DOM order for screen-reader navigation, followed directly by category and verification status */}
                  <div>
                    <h2
                      id={`place-heading-${place.id}`}
                      className="font-display text-lg font-bold text-slate-900 dark:text-white"
                    >
                      {place.name}
                    </h2>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs mt-1">
                      <div className="text-slate-600 dark:text-slate-300 nia-muted">
                        <span>{place.category}</span>
                        <span aria-hidden="true"> · </span>
                        <span>{place.neighborhood}</span>
                        <span aria-hidden="true"> · </span>
                        <span>{place.address}</span>
                      </div>
                      <div
                        className={`inline-flex items-center gap-1 font-semibold ${stateTone}`}
                      >
                        <StateIcon
                          className="w-3.5 h-3.5 shrink-0"
                          aria-hidden="true"
                        />
                        <span>{STATE_LABELS[place.verificationState]}</span>
                      </div>
                    </div>
                  </div>

                  <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 text-xs text-slate-700 dark:text-slate-200">
                    <span className="font-semibold text-slate-900 dark:text-white">
                      {place.verificationState === 'not_confirmed'
                        ? 'Suggested Kerbside Area (Unverified): '
                        : 'Accessible Parking & Drop-Off: '}
                    </span>
                    {place.dropOffPoint}
                  </div>

                  {/* 5 Explicit Physical Attributes */}
                  <ul
                    aria-label={`Accessibility features for ${place.name}`}
                    className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-1"
                  >
                    {renderAttrValue(
                      place.attributes.stepFreeEntrance,
                      'Step-free entry'
                    )}
                    {renderAttrValue(
                      place.attributes.accessibleToilet,
                      'Accessible toilet'
                    )}
                    {renderAttrValue(
                      place.attributes.dropOffBay,
                      'Parking / drop-off'
                    )}
                    {renderAttrValue(place.attributes.liftAvailable, 'Lift')}
                    {renderAttrValue(
                      place.attributes.staffAssistance,
                      'Staff assistance'
                    )}
                  </ul>

                  <p className="text-xs text-slate-700 dark:text-slate-300 nia-muted leading-relaxed nia-reading-constrain">
                    {place.notes}
                  </p>

                  {latestCommunityNote && (
                    <div className="p-2.5 rounded-lg bg-amber-50/70 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700 text-xs text-amber-950 dark:text-amber-100 space-y-2">
                      <div>
                        <strong>
                          Latest User Report ({latestCommunityNote.reportedDate}
                          ):
                        </strong>{' '}
                        {latestCommunityNote.dropOffNote}
                        {latestCommunityNote.comment
                          ? ` — ${latestCommunityNote.comment}`
                          : ''}
                      </div>
                      {reportsList.length > 1 && (
                        <div>
                          <button
                            type="button"
                            aria-expanded={isHistoryExpanded}
                            aria-controls={`place-reports-${place.id}`}
                            onClick={() =>
                              setExpandedReportsPlaceIds((prev) => ({
                                ...prev,
                                [place.id]: !prev[place.id],
                              }))
                            }
                            className="min-h-[44px] inline-flex items-center px-2.5 py-1 rounded-md border border-amber-500/70 bg-white/80 dark:bg-slate-900/80 text-xs font-semibold text-amber-950 dark:text-amber-100 hover:bg-amber-100 dark:hover:bg-amber-900/50"
                          >
                            {isHistoryExpanded
                              ? `Hide older reports (${reportsList.length} total)`
                              : `View all ${reportsList.length} dated user reports`}
                          </button>
                          {isHistoryExpanded && (
                            <ul
                              id={`place-reports-${place.id}`}
                              className="mt-2 space-y-1.5 border-t border-amber-300/70 dark:border-amber-700/70 pt-2"
                            >
                              {reportsList.slice(1).map((rep) => (
                                <li key={rep.id} className="leading-relaxed">
                                  <strong>{rep.reportedDate}:</strong>{' '}
                                  {rep.dropOffNote}
                                  {rep.comment ? ` — ${rep.comment}` : ''}
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
                  <div className="text-xs text-slate-600 dark:text-slate-300 font-mono tabular-nums space-y-0.5">
                    <div>
                      {place.verifiedBy} ·{' '}
                      {place.officialAuditDate
                        ? `Partner audit ${place.officialAuditDate}`
                        : `Last checked ${place.lastVerifiedDate}`}
                    </div>
                    <div>
                      {place.reportCount > 0 ? (
                        <>
                          {place.reportCount}{' '}
                          {place.reportCount === 1
                            ? 'user report'
                            : 'user reports'}
                          {place.latestReportDate
                            ? ` · Latest report ${place.latestReportDate}`
                            : ''}
                        </>
                      ) : (
                        '0 user reports yet'
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => openCheckModal(place)}
                      className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-500 dark:border-slate-500 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-700"
                    >
                      <PlusCircle className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>
                        {place.verificationState === 'not_confirmed'
                          ? 'Help Us Check'
                          : 'Add Community Report'}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onBookRideToPlace(place)}
                      className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#C2410C] text-white text-xs font-semibold hover:bg-[#9A3412] transition-colors"
                    >
                      <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Book Ride Here</span>
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </section>
      )}

      {/* Community Verification Modal (Focus-Trapped) */}
      <AccessibleModal
        isOpen={Boolean(checkingPlace)}
        onClose={() => setCheckingPlace(null)}
        labelledBy="check-place-title"
        describedBy="check-place-desc"
      >
        {checkingPlace && (
          <form
            onSubmit={handleSaveReport}
            noValidate
            className="p-6 sm:p-7 space-y-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-xs font-semibold text-teal-800 dark:text-teal-300">
                  Community Accessibility Report
                </div>
                <h2
                  id="check-place-title"
                  className="font-display text-lg font-bold text-slate-900 dark:text-white mt-0.5"
                >
                  {checkingPlace.name}
                </h2>
                <p
                  id="check-place-desc"
                  className="text-xs text-slate-600 dark:text-slate-300 mt-1"
                >
                  {checkingPlace.verificationState === 'confirmed'
                    ? 'This venue already has an official partner audit. Your submission logs a dated user report alongside it without altering official audit fields.'
                    : 'Community submissions update unverified venues to “Reported by users” until partner verification confirms them. Leave uninspected features as Unknown.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCheckingPlace(null)}
                aria-label="Close accessibility report dialog"
                className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            {modalError && (
              <div
                ref={modalErrorRef}
                id="check-place-error"
                role="alert"
                tabIndex={-1}
                className="p-3 rounded-lg bg-red-50 dark:bg-red-950/60 border border-red-400 dark:border-red-600 text-xs font-semibold text-red-900 dark:text-red-100 focus:outline-3 focus:outline-[#c2410c] focus:outline-offset-2 dark:focus:outline-[#fb923c]"
              >
                {modalError}
              </div>
            )}

            {checkingPlace.verificationState === 'confirmed' && (
              <div className="p-3 rounded-lg bg-teal-50 dark:bg-teal-950/50 border border-teal-300 dark:border-teal-700 text-xs text-teal-950 dark:text-teal-100 space-y-1">
                <div className="font-bold">
                  Official Partner Audit ({checkingPlace.officialAuditDate || checkingPlace.lastVerifiedDate})
                </div>
                <div>
                  Primary bay: {checkingPlace.dropOffPoint}
                </div>
              </div>
            )}

            <fieldset>
              <legend className="text-xs font-semibold text-slate-800 dark:text-slate-200 mb-2">
                {checkingPlace.verificationState === 'confirmed'
                  ? 'Your Observed Accessibility Today (Logged in Report History)'
                  : 'Observed Accessibility Features'}
              </legend>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                {[
                  {
                    id: 'check-stepfree',
                    label: 'Step-free entrance',
                    state: stepFree,
                    set: setStepFree,
                  },
                  {
                    id: 'check-toilet',
                    label: 'Accessible toilet',
                    state: toilet,
                    set: setToilet,
                  },
                  {
                    id: 'check-dropbay',
                    label: 'Accessible parking / drop-off',
                    state: dropBay,
                    set: setDropBay,
                  },
                  {
                    id: 'check-lift',
                    label: 'Working lift / elevator',
                    state: lift,
                    set: setLift,
                  },
                  {
                    id: 'check-staff',
                    label: 'Trained staff assistance',
                    state: staffHelp,
                    set: setStaffHelp,
                  },
                ].map((item) => (
                  <div
                    key={item.id}
                    className="p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 space-y-1"
                  >
                    <label
                      htmlFor={item.id}
                      className="block text-xs font-semibold text-slate-800 dark:text-slate-100"
                    >
                      {item.label}
                    </label>
                    <select
                      id={item.id}
                      value={
                        item.state === null
                          ? 'unknown'
                          : item.state
                          ? 'yes'
                          : 'no'
                      }
                      onChange={(e) => {
                        const v = e.target.value;
                        item.set(
                          v === 'unknown' ? null : v === 'yes' ? true : false
                        );
                      }}
                      className="w-full min-h-[44px] rounded-md border border-slate-500 dark:border-slate-500 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100"
                    >
                      <option value="yes">Yes — Confirmed available</option>
                      <option value="no">No / Limited</option>
                      <option value="unknown">Unknown / Not checked</option>
                    </select>
                  </div>
                ))}
              </div>
            </fieldset>

            <div>
              <label
                htmlFor="check-dropoff-input"
                className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1"
              >
                {checkingPlace.verificationState === 'confirmed'
                  ? 'Observed Parking / Drop-Off Tip for Drivers (required)'
                  : 'Best Accessible Parking or Drop-Off Point for Drivers (required)'}
              </label>
              <input
                id="check-dropoff-input"
                type="text"
                required
                aria-required="true"
                aria-invalid={Boolean(modalError)}
                aria-describedby={modalError ? 'check-place-error' : undefined}
                value={dropOffInput}
                onChange={(e) => {
                  setDropOffInput(e.target.value);
                  if (modalError) setModalError(null);
                }}
                className="w-full min-h-[44px] rounded-lg border border-slate-500 dark:border-slate-500 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label
                htmlFor="check-notes-input"
                className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1"
              >
                Your Observation / Field Comment (ramps, doorway widths, guard
                support)
              </label>
              <textarea
                id="check-notes-input"
                rows={2}
                value={notesInput}
                onChange={(e) => setNotesInput(e.target.value)}
                placeholder="Share what you observed during this visit (optional)..."
                className="w-full rounded-lg border border-slate-500 dark:border-slate-500 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>

            <div className="flex flex-wrap justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setCheckingPlace(null)}
                className="min-h-[44px] px-4 py-2 rounded-lg border border-slate-500 dark:border-slate-500 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="min-h-[44px] px-4 py-2 rounded-lg bg-[#C2410C] text-white text-xs font-semibold hover:bg-[#9A3412]"
              >
                Submit Accessibility Report
              </button>
            </div>
          </form>
        )}
      </AccessibleModal>
    </div>
  );
};
