import React, { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';

interface AccessibleModalProps {
  isOpen: boolean;
  onClose: () => void;
  onRestoreFocus?: () => void;
  shouldSkipRestoreFocus?: () => boolean;
  labelledBy: string;
  describedBy?: string;
  maxWidthClass?: string;
  children: React.ReactNode;
}

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

let activeModalLayerCount = 0;

export function acquireBackgroundInert(): void {
  if (typeof document === 'undefined') return;
  activeModalLayerCount += 1;
  const shell = document.getElementById('nia-app-shell');
  if (shell) {
    shell.setAttribute('aria-hidden', 'true');
    (shell as HTMLElement & { inert?: boolean }).inert = true;
  }
}

export function releaseBackgroundInert(): void {
  if (typeof document === 'undefined') return;
  activeModalLayerCount = Math.max(0, activeModalLayerCount - 1);
  if (activeModalLayerCount === 0) {
    const shell = document.getElementById('nia-app-shell');
    if (shell) {
      shell.removeAttribute('aria-hidden');
      (shell as HTMLElement & { inert?: boolean }).inert = false;
    }
  }
}

function getVisibleFocusableElements(container: HTMLElement): HTMLElement[] {
  return Array.from(
    container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)
  ).filter((el) => {
    if (el.closest('[hidden], [aria-hidden="true"]')) return false;
    if (typeof window !== 'undefined' && typeof window.getComputedStyle === 'function') {
      const style = window.getComputedStyle(el);
      if (style.display === 'none' || style.visibility === 'hidden') return false;
    }
    return true;
  });
}

export const AccessibleModal: React.FC<AccessibleModalProps> = ({
  isOpen,
  onClose,
  onRestoreFocus,
  shouldSkipRestoreFocus,
  labelledBy,
  describedBy,
  maxWidthClass = 'max-w-lg',
  children,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const onCloseRef = useRef(onClose);
  const onRestoreFocusRef = useRef(onRestoreFocus);
  const shouldSkipRestoreFocusRef = useRef(shouldSkipRestoreFocus);

  onCloseRef.current = onClose;
  onRestoreFocusRef.current = onRestoreFocus;
  shouldSkipRestoreFocusRef.current = shouldSkipRestoreFocus;

  useEffect(() => {
    if (!isOpen) return;

    previousFocusRef.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    acquireBackgroundInert();

    const frameId = window.requestAnimationFrame(() => {
      const container = containerRef.current;
      if (!container) return;
      const focusable = getVisibleFocusableElements(container);
      if (focusable.length > 0) {
        focusable[0].focus();
      } else {
        container.focus();
      }
    });

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onCloseRef.current();
        return;
      }

      if (e.key === 'Tab') {
        const container = containerRef.current;
        if (!container) return;
        const focusable = getVisibleFocusableElements(container);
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

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.cancelAnimationFrame(frameId);
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = prevOverflow;
      releaseBackgroundInert();
      if (shouldSkipRestoreFocusRef.current?.()) {
        return;
      }
      if (onRestoreFocusRef.current) {
        onRestoreFocusRef.current();
      } else {
        const prevEl = previousFocusRef.current;
        window.requestAnimationFrame(() => {
          if (prevEl && prevEl.isConnected) {
            prevEl.focus();
          }
        });
      }
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const modalMarkup = (
    <div
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-[2px] flex items-start justify-center p-3 sm:p-4 overflow-y-auto"
      role="presentation"
      onClick={onClose}
    >
      <div
        ref={containerRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
        aria-describedby={describedBy}
        tabIndex={-1}
        className={`my-auto bg-white dark:bg-slate-900 border border-slate-500 dark:border-slate-500 rounded-2xl ${maxWidthClass} w-full max-h-[90dvh] overflow-y-auto shadow-2xl nia-surface`}
        onClick={(e) => e.stopPropagation()}
      >
        {children}
      </div>
    </div>
  );

  if (typeof document !== 'undefined') {
    return createPortal(modalMarkup, document.body);
  }

  return modalMarkup;
};
