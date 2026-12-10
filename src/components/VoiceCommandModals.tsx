import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Mic,
  ShieldAlert,
  ShieldCheck,
  X,
} from 'lucide-react';
import { AccessibleModal } from './AccessibleModal';
import { DictationTargetField } from '../utils/voiceGuide';

interface MicPermissionExplainModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirmAllowMic: () => void;
}

export const MicPermissionExplainModal: React.FC<
  MicPermissionExplainModalProps
> = ({ isOpen, onClose, onConfirmAllowMic }) => {
  return (
    <AccessibleModal
      isOpen={isOpen}
      onClose={onClose}
      labelledBy="mic-permission-modal-title"
      describedBy="mic-permission-modal-desc"
      maxWidthClass="max-w-lg"
    >
      <div className="p-6 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-teal-700 text-white flex items-center justify-center shrink-0">
              <Mic className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h2
                id="mic-permission-modal-title"
                className="font-display text-lg font-bold text-slate-900 dark:text-white"
              >
                Enable Nia Voice Commands
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                Microphone permission and privacy notice
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close microphone permission dialog"
            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div
          id="mic-permission-modal-desc"
          className="space-y-3 text-xs sm:text-sm text-slate-700 dark:text-slate-200 leading-relaxed"
        >
          <p>
            Nia needs your browser’s <strong>microphone permission</strong> to
            listen for navigation commands, step jumps, form assistance, and
            optional field dictation.
          </p>
          <ul className="space-y-2 bg-slate-50 dark:bg-slate-800/60 border border-slate-300 dark:border-slate-700 rounded-xl p-3.5 text-xs">
            <li className="flex items-start gap-2">
              <ShieldCheck
                className="w-4 h-4 text-teal-700 dark:text-teal-300 shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <span>
                <strong>Active session only:</strong> Microphone listening stays
                limited to your active Voice Commands session, stops when you
                click <em>Stop Listening</em>, and pauses while Voice Guide
                speaks.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <ShieldCheck
                className="w-4 h-4 text-teal-700 dark:text-teal-300 shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <span>
                <strong>Browser speech engine:</strong> Recognition uses your
                browser’s built-in SpeechRecognition service (Chrome/Edge require
                internet access; Nia does not upload audio recordings to external
                servers).
              </span>
            </li>
            <li className="flex items-start gap-2">
              <ShieldAlert
                className="w-4 h-4 text-[#C2410C] dark:text-orange-300 shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <span>
                <strong>Confirmation safeguard:</strong> Booking confirmation,
                cancellation, M-Pesa payment, and Emergency SOS never execute
                without your explicit confirmation.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <ShieldCheck
                className="w-4 h-4 text-teal-700 dark:text-teal-300 shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <span>
                <strong>Using Google Live Transcribe or loudspeaker screen readers?</strong>{' '}
                Leave Voice Commands off on Android while Live Transcribe holds the
                microphone, and use headphones with NVDA/TalkBack to prevent audio echo.
              </span>
            </li>
          </ul>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2 border-t border-slate-200 dark:border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-4 py-2 rounded-lg border border-slate-500 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-700"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirmAllowMic}
            className="min-h-[44px] px-4 py-2 rounded-lg bg-teal-700 text-white text-xs font-bold hover:bg-teal-800 inline-flex items-center gap-2"
          >
            <Mic className="w-4 h-4" aria-hidden="true" />
            <span>Allow Microphone & Start Listening</span>
          </button>
        </div>
      </div>
    </AccessibleModal>
  );
};

export interface PendingDictationReview {
  targetField: DictationTargetField;
  fieldLabel: string;
  recognizedText: string;
  currentValue: string;
  requiresExtraConfirm: boolean;
}

interface DictationReviewModalProps {
  review: PendingDictationReview | null;
  corridorSuggestions?: string[];
  onApply: (finalText: string, matchedCorridor?: string) => void;
  onRetryDictate: (targetField: DictationTargetField) => void;
  onClose: () => void;
}

export const DictationReviewModal: React.FC<DictationReviewModalProps> = ({
  review,
  corridorSuggestions = [],
  onApply,
  onRetryDictate,
  onClose,
}) => {
  const [editedText, setEditedText] = useState('');
  const [selectedCorridor, setSelectedCorridor] = useState('');

  useEffect(() => {
    if (!review) return;
    setEditedText(review.recognizedText);
    if (review.targetField === 'pickup' && corridorSuggestions.length > 0) {
      const lower = review.recognizedText.toLowerCase();
      const matched =
        corridorSuggestions.find((c) => {
          const area = c.split('(')[0].trim().toLowerCase();
          return lower.includes(area) || area.includes(lower);
        }) ?? '';
      setSelectedCorridor(matched);
    } else {
      setSelectedCorridor('');
    }
  }, [review, corridorSuggestions]);

  if (!review) return null;

  return (
    <AccessibleModal
      isOpen={Boolean(review)}
      onClose={onClose}
      labelledBy="dictation-review-title"
      describedBy="dictation-review-desc"
      maxWidthClass="max-w-lg"
    >
      <div className="p-6 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="text-xs font-semibold text-teal-800 dark:text-teal-300">
              Review Spoken Information
            </div>
            <h2
              id="dictation-review-title"
              className="font-display text-lg font-bold text-slate-900 dark:text-white mt-0.5"
            >
              Confirm Text for {review.fieldLabel}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Discard dictated text"
            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <p
          id="dictation-review-desc"
          className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed"
        >
          Check and edit what Nia heard before placing it into the form. Applying
          this text does not submit or confirm your booking.
        </p>

        {review.currentValue && (
          <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-300 dark:border-slate-700 text-xs text-slate-700 dark:text-slate-300">
            <strong>Current field value:</strong> {review.currentValue}
          </div>
        )}

        <div>
          <label
            htmlFor="dictation-review-input"
            className="block text-xs font-bold text-slate-900 dark:text-white mb-1"
          >
            Recognized Text (Editable)
          </label>
          <textarea
            id="dictation-review-input"
            rows={3}
            value={editedText}
            onChange={(e) => setEditedText(e.target.value)}
            className="w-full rounded-lg border border-slate-500 dark:border-slate-500 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
          />
        </div>

        {review.targetField === 'pickup' && corridorSuggestions.length > 0 && (
          <div>
            <label
              htmlFor="dictation-corridor-match"
              className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1"
            >
              Match to Nairobi Pickup Corridor (Required for fare distance)
            </label>
            <select
              id="dictation-corridor-match"
              value={selectedCorridor}
              onChange={(e) => setSelectedCorridor(e.target.value)}
              className="w-full min-h-[44px] rounded-lg border border-slate-500 dark:border-slate-500 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
            >
              <option value="">
                Keep existing corridor and append pickup detail to driver note
              </option>
              {corridorSuggestions.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
        )}

        {review.requiresExtraConfirm && (
          <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-950/50 border border-amber-400 text-xs text-amber-950 dark:text-amber-100 flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              Care and assistance instructions affect driver boarding support.
              Please confirm the text above is accurate before applying.
            </span>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
          <button
            type="button"
            onClick={() => onRetryDictate(review.targetField)}
            className="min-h-[44px] px-3.5 py-2 rounded-lg border border-slate-500 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-50 inline-flex items-center gap-1.5"
          >
            <Mic className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Dictate Again</span>
          </button>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-4 py-2 rounded-lg border border-slate-500 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-100"
            >
              Discard
            </button>
            <button
              type="button"
              disabled={!editedText.trim()}
              onClick={() =>
                onApply(editedText.trim(), selectedCorridor || undefined)
              }
              className="min-h-[44px] px-4 py-2 rounded-lg bg-[#0F2942] dark:bg-teal-700 text-white text-xs font-bold hover:bg-slate-800 disabled:opacity-50 inline-flex items-center gap-1.5"
            >
              <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
              <span>Confirm & Apply to Field</span>
            </button>
          </div>
        </div>
      </div>
    </AccessibleModal>
  );
};

export interface BookingConfirmSummary {
  mode: 'confirm_submit' | 'cancel_draft';
  riderName: string;
  pickup: string;
  destination: string;
  destinationReady: boolean;
  destinationBlockedMessage?: string;
  scheduleLabel: string;
  partnerName: string;
  totalFareLabel: string;
  paymentReady: boolean;
  paymentBlockedMessage?: string;
}

interface BookingActionConfirmModalProps {
  summary: BookingConfirmSummary | null;
  onConfirmAction: () => void;
  onGoToDestinationStep?: () => void;
  onGoToPaymentStep?: () => void;
  onClose: () => void;
}

export const BookingActionConfirmModal: React.FC<
  BookingActionConfirmModalProps
> = ({
  summary,
  onConfirmAction,
  onGoToDestinationStep,
  onGoToPaymentStep,
  onClose,
}) => {
  const skipRestoreRef = React.useRef(false);

  React.useEffect(() => {
    if (summary) {
      skipRestoreRef.current = false;
    }
  }, [summary]);

  if (!summary) return null;

  const isCancel = summary.mode === 'cancel_draft';

  return (
    <AccessibleModal
      isOpen={Boolean(summary)}
      onClose={onClose}
      shouldSkipRestoreFocus={() => {
        const skip = skipRestoreRef.current;
        skipRestoreRef.current = false;
        return skip;
      }}
      labelledBy="booking-action-confirm-title"
      describedBy="booking-action-confirm-desc"
      maxWidthClass="max-w-lg"
    >
      <div className="p-6 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 text-white ${
                isCancel ? 'bg-red-700' : 'bg-[#C2410C]'
              }`}
            >
              {isCancel ? (
                <AlertTriangle className="w-5 h-5" aria-hidden="true" />
              ) : (
                <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
              )}
            </div>
            <div>
              <h2
                id="booking-action-confirm-title"
                className="font-display text-lg font-bold text-slate-900 dark:text-white"
              >
                {isCancel
                  ? 'Confirm Cancel Booking Draft?'
                  : 'Confirm Ride Booking Request?'}
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                Explicit confirmation required before making changes
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close confirmation dialog"
            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <p
          id="booking-action-confirm-desc"
          className="text-xs sm:text-sm text-slate-700 dark:text-slate-200 leading-relaxed"
        >
          {isCancel
            ? 'Cancelling will reset your current unsent booking fields (pickup, destination, and custom notes) back to defaults.'
            : 'Please verify these trip details before dispatching your accessible ride request:'}
        </p>

        <dl className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-300 dark:border-slate-700 space-y-1.5 text-xs">
          <div className="flex justify-between gap-3">
            <dt className="text-slate-600 dark:text-slate-300">Rider</dt>
            <dd className="font-semibold text-slate-900 dark:text-white text-right">
              {summary.riderName}
            </dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-slate-600 dark:text-slate-300">Pickup</dt>
            <dd className="font-semibold text-slate-900 dark:text-white text-right">
              {summary.pickup}
            </dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-slate-600 dark:text-slate-300">Destination</dt>
            <dd className="font-semibold text-slate-900 dark:text-white text-right">
              {summary.destination}
            </dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-slate-600 dark:text-slate-300">Schedule</dt>
            <dd className="font-semibold text-slate-900 dark:text-white text-right">
              {summary.scheduleLabel}
            </dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-slate-600 dark:text-slate-300">Partner</dt>
            <dd className="font-semibold text-slate-900 dark:text-white text-right">
              {summary.partnerName}
            </dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-slate-600 dark:text-slate-300">Total Fare</dt>
            <dd className="font-mono font-bold text-slate-900 dark:text-white text-right">
              {summary.totalFareLabel}
            </dd>
          </div>
        </dl>

        {!isCancel &&
          !summary.destinationReady &&
          summary.destinationBlockedMessage && (
            <div
              role="alert"
              className="p-3 rounded-lg bg-amber-50 dark:bg-amber-950/60 border border-amber-500 text-xs font-semibold text-amber-950 dark:text-amber-100"
            >
              {summary.destinationBlockedMessage}
            </div>
          )}

        {!isCancel && !summary.paymentReady && summary.paymentBlockedMessage && (
          <div
            role="alert"
            className="p-3 rounded-lg bg-amber-50 dark:bg-amber-950/60 border border-amber-500 text-xs font-semibold text-amber-950 dark:text-amber-100"
          >
            {summary.paymentBlockedMessage}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2 border-t border-slate-200 dark:border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-4 py-2 rounded-lg border border-slate-500 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-100"
          >
            {isCancel ? 'Keep Editing Booking' : 'Go Back & Review'}
          </button>

          {!isCancel && !summary.destinationReady && onGoToDestinationStep ? (
            <button
              type="button"
              onClick={() => {
                skipRestoreRef.current = true;
                onGoToDestinationStep();
              }}
              className="min-h-[44px] px-4 py-2 rounded-lg bg-[#0F2942] dark:bg-teal-700 text-white text-xs font-bold hover:bg-slate-800"
            >
              Go to Step 2 Destination
            </button>
          ) : !isCancel && !summary.paymentReady && onGoToPaymentStep ? (
            <button
              type="button"
              onClick={() => {
                skipRestoreRef.current = true;
                onGoToPaymentStep();
              }}
              className="min-h-[44px] px-4 py-2 rounded-lg bg-[#0F2942] dark:bg-teal-700 text-white text-xs font-bold hover:bg-slate-800"
            >
              Go to Step 6 Payment
            </button>
          ) : (
            <button
              type="button"
              onClick={onConfirmAction}
              className={`min-h-[44px] px-4 py-2 rounded-lg text-white text-xs font-bold inline-flex items-center gap-1.5 ${
                isCancel
                  ? 'bg-red-700 hover:bg-red-800'
                  : 'bg-[#C2410C] hover:bg-[#9A3412]'
              }`}
            >
              <span>
                {isCancel ? 'Yes, Cancel Booking' : 'Confirm & Send Booking'}
              </span>
            </button>
          )}
        </div>
      </div>
    </AccessibleModal>
  );
};
