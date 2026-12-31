const PATHS = {
  left: "M15 5L8 12L15 19",
  right: "M9 5L16 12L9 19",
  again: "M5 12A7 7 0 1 0 8 6.3M8 2.5V6.8H12.3",
  pencil: "M5 19L6 15L16 5L19 8L9 18Z",
  close: "M6 6L18 18M18 6L6 18",
  plus: "M12 5V19M5 12H19",
  minus: "M5 12H19",
  sound: "M4 10V14H8L13 18V6L8 10ZM17 9C18.5 10.5 18.5 13.5 17 15",
};

/** Small line icon; the text or label next to it carries the meaning. */
export const Icon = ({ name }: { name: keyof typeof PATHS }) => (
  <svg className="icon" aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
    <path d={PATHS[name]} />
  </svg>
);

export const MicIcon = ({ size }: { size?: number }) => (
  <svg className="icon" aria-hidden="true" width={size} height={size} viewBox="-46 -46 92 92" fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round">
    <rect x="-14" y="-38" width="28" height="48" rx="14" fill="currentColor" />
    <path d="M-26 -4C-26 14-14 23 0 23S26 14 26-4M0 23V38M-14 38H14" />
  </svg>
);
