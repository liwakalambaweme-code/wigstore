const PATHS = {
  grid: (
    <>
      <rect x="4" y="4" width="6.5" height="6.5" rx="1.5" />
      <rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5" />
      <rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5" />
      <rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5" />
    </>
  ),
  heart: (
    <path d="M12 20.5C12 20.5 4.5 16 4.5 10.2 4.5 7.9 6.3 6 8.6 6c1.4 0 2.7.7 3.4 1.8C12.7 6.7 14 6 15.4 6c2.3 0 4.1 1.9 4.1 4.2 0 5.8-7.5 10.3-7.5 10.3z" />
  ),
  bag: (
    <>
      <rect x="5" y="8" width="14" height="12" rx="1.5" />
      <path d="M9 8V7a3 3 0 0 1 6 0v1" />
    </>
  ),
  person: (
    <>
      <circle cx="12" cy="8.5" r="3.5" />
      <path d="M5 20c0-3.6 3.1-6 7-6s7 2.4 7 6" />
    </>
  ),
  chevron: <path d="M6.5 9.5l5.5 5.5 5.5-5.5" />,
  sun: (
    <>
      <circle cx="12" cy="12" r="3.5" />
      <path d="M12 3.5v2M12 18.5v2M3.5 12h2M18.5 12h2M5.9 5.9l1.4 1.4M16.7 16.7l1.4 1.4M5.9 18.1l1.4-1.4M16.7 7.3l1.4-1.4" />
    </>
  ),
  moon: <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />,
  half: (
    <>
      <circle cx="12" cy="12" r="8" />
      <path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor" />
    </>
  ),
  check: <path d="M5.5 12.5l4.2 4.2L18.5 7.5" />,
  close: <path d="M6 6l12 12M18 6L6 18" />,
  sliders: (
    <>
      <path d="M4 8h9M17 8h3M4 16h3M11 16h9" />
      <circle cx="15" cy="8" r="2" />
      <circle cx="9" cy="16" r="2" />
    </>
  ),
  filter: <path d="M4 7h16M7 12h10M10 17h4" />,
  arrow: <path d="M4.5 12h15M13.5 6l6 6-6 6" />,
};

export default function Icon({ name, size = 24, strokeWidth = 1.25, ...props }) {
  return (
    <svg
      viewBox="0 0 24 24" width={size} height={size}
      fill="none" stroke="currentColor"
      strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round"
      aria-hidden="true" focusable="false" {...props}
    >
      {PATHS[name]}
    </svg>
  );
}
