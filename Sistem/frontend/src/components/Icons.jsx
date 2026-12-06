const stroke = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.5,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": "true",
  focusable: "false",
};

export function PlayIcon({ className = "h-5 w-5" }) {
  return (
    <svg className={className} {...stroke}>
      <path d="M9.75 7.5 16.5 12l-6.75 4.5V7.5Z" />
    </svg>
  );
}

export function ScaleIcon({ className = "h-5 w-5" }) {
  return (
    <svg className={className} {...stroke}>
      <path d="M12 4.5v15" />
      <path d="M7.5 19.5h9" />
      <path d="M5 7.5h14" />
      <path d="M5 7.5 2.75 13.5h4.5L5 7.5Z" />
      <path d="M19 7.5l-2.25 6h4.5L19 7.5Z" />
    </svg>
  );
}

export function CheckIcon({ className = "h-3.5 w-3.5" }) {
  return (
    <svg className={className} {...stroke} strokeWidth={2}>
      <path d="m5 12.5 4.5 4.5L19 7" />
    </svg>
  );
}

export function ChevronDownIcon({ className = "h-4 w-4" }) {
  return (
    <svg className={className} {...stroke}>
      <path d="m6 9.5 6 6 6-6" />
    </svg>
  );
}

export function ArrowLeftIcon({ className = "h-4 w-4" }) {
  return (
    <svg className={className} {...stroke}>
      <path d="M19 12H5" />
      <path d="m11 6-6 6 6 6" />
    </svg>
  );
}

export function ArrowRightIcon({ className = "h-4 w-4" }) {
  return (
    <svg className={className} {...stroke}>
      <path d="M5 12h14" />
      <path d="m13 6 6 6-6 6" />
    </svg>
  );
}

export function FilmIcon({ className = "h-5 w-5" }) {
  return (
    <svg className={className} {...stroke}>
      <rect x="3.25" y="4.25" width="17.5" height="15.5" rx="2" />
      <path d="M7.5 4.25v15.5M16.5 4.25v15.5" />
      <path d="M3.25 9h4.25M3.25 15h4.25M16.5 9h4.25M16.5 15h4.25" />
    </svg>
  );
}

export function InfoIcon({ className = "h-4 w-4" }) {
  return (
    <svg className={className} {...stroke}>
      <circle cx="12" cy="12" r="8.25" />
      <path d="M12 11v5" />
      <path d="M12 8h.01" />
    </svg>
  );
}

export function BrandMark({ className = "h-[18px] w-[18px]" }) {
  return (
    <svg className={className} {...stroke} strokeWidth={1.4}>
      <rect x="3.5" y="4.75" width="17" height="14.5" rx="1.8" />
      <path d="M10.25 8.9 14.75 12l-4.5 3.1V8.9Z" />
    </svg>
  );
}
