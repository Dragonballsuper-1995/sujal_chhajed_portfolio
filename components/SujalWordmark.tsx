import React from 'react';

interface SujalWordmarkProps {
  id?: string;
  className?: string;
  letterClassName?: string;
  accentClassName?: string;
  letterFill?: string;
  accentFill?: string;
  ariaLabel?: string;
  ariaHidden?: boolean;
}

export const SujalWordmark: React.FC<SujalWordmarkProps> = ({
  id,
  className = '',
  letterClassName = '',
  accentClassName = '',
  letterFill,
  accentFill,
  ariaLabel = 'SUJAL.',
  ariaHidden = false,
}) => (
  <svg
    id={id}
    className={className}
    viewBox="0 0 1030 170"
    preserveAspectRatio="xMidYMid meet"
    xmlns="http://www.w3.org/2000/svg"
    role={ariaHidden ? undefined : 'img'}
    aria-label={ariaHidden ? undefined : ariaLabel}
    aria-hidden={ariaHidden || undefined}
  >
    {/* S */}
    <path
      className={letterClassName}
      fill={letterFill}
      d="M 22 0 H 170 L 192 22 V 48 H 76 V 68 H 170 L 192 90 V 148 L 170 170 H 22 L 0 148 V 122 H 116 V 102 H 22 L 0 80 V 22 Z"
    />
    {/* U */}
    <path
      className={letterClassName}
      fill={letterFill}
      d="M 202 0 H 282 V 124 H 314 V 0 H 394 V 148 L 372 170 H 224 L 202 148 Z"
    />
    {/* J */}
    <path
      className={letterClassName}
      fill={letterFill}
      d="M 454 0 H 596 V 148 L 574 170 H 426 L 404 148 V 98 H 484 V 124 H 516 V 44 H 454 Z"
    />
    {/* A */}
    <path
      className={letterClassName}
      fill={letterFill}
      fillRule="evenodd"
      d="M 628 0 H 776 L 798 22 V 170 H 718 V 124 H 686 V 170 H 606 V 22 Z M 686 38 H 718 V 86 H 686 Z"
    />
    {/* L */}
    <path
      className={letterClassName}
      fill={letterFill}
      d="M 808 0 H 892 V 114 H 990 V 148 L 968 170 H 830 L 808 148 Z"
    />
    {/* Neo-Pink Signature Period */}
    <rect
      className={accentClassName}
      fill={accentFill}
      x="1002"
      y="132"
      width="28"
      height="38"
    />
  </svg>
);
