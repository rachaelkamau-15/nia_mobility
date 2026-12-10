import React from 'react';

interface NiaLogoProps {
  variant?: 'wordmark' | 'mark' | 'tile';
  className?: string;
  decorative?: boolean;
}

/**
 * Official Nia brand mark & wordmark matching the mobile app SVG assets:
 * - Navy/Cream N-path with hollow anchor circle
 * - Warm Gold (#FDB913) beacon dot
 * - Deep Teal (#0E7C74) 'i' dot on the full wordmark
 */
export const NiaLogo: React.FC<NiaLogoProps> = ({
  variant = 'wordmark',
  className = 'h-7 w-auto',
  decorative = false,
}) => {
  const ariaProps = decorative
    ? { 'aria-hidden': true as const }
    : { role: 'img' as const, 'aria-label': 'Nia' };

  if (variant === 'tile') {
    return (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="-111 -110 600 600"
        className={`rounded-xl border border-[#15213B]/15 dark:border-[#F4F2EC]/15 ${className}`}
        {...ariaProps}
      >
        <rect
          x="-111"
          y="-110"
          width="600"
          height="600"
          className="fill-[#F8F6F1] dark:fill-[#0B1220]"
        />
        <g
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="stroke-[#15213B] dark:stroke-[#F4F2EC]"
        >
          <path d="M70 296 V72 L305 344 V84" strokeWidth="36" />
          <circle cx="70" cy="338" r="26" strokeWidth="12" />
        </g>
        <circle
          cx="305"
          cy="50"
          r="30"
          fill="#FDB913"
          strokeWidth="11"
          className="stroke-[#15213B] dark:stroke-[#F4F2EC]"
        />
      </svg>
    );
  }

  if (variant === 'mark') {
    return (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="-11 -10 400 400"
        className={className}
        {...ariaProps}
      >
        <g
          fill="none"
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M70 296 V72 L305 344 V84" strokeWidth="36" />
          <circle cx="70" cy="338" r="26" strokeWidth="12" />
        </g>
        <circle
          cx="305"
          cy="50"
          r="30"
          fill="#FDB913"
          stroke="currentColor"
          strokeWidth="11"
        />
      </svg>
    );
  }

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="24 6 632 372"
      className={className}
      {...ariaProps}
    >
      <g
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M70 296 V72 L305 344 V84" strokeWidth="36" />
        <circle cx="70" cy="338" r="26" strokeWidth="12" />
        <path d="M395 156 V344" strokeWidth="36" />
        <circle cx="535" cy="254" r="72" strokeWidth="36" />
        <path d="M625 176 V344" strokeWidth="36" />
      </g>
      <circle
        cx="305"
        cy="50"
        r="30"
        fill="#FDB913"
        stroke="currentColor"
        strokeWidth="11"
      />
      <circle cx="395" cy="98" r="21" fill="#0E7C74" />
    </svg>
  );
};
