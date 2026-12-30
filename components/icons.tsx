const line = { width: 20, height: 20, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;

export const SearchIcon = () => (
  <svg {...line}><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></svg>
);

export const TruckIcon = () => (
  <svg {...line}><path d="M3 6h11v11H3zM14 10h4l3 3.5V17h-7" /><circle cx="7.5" cy="18" r="2" /><circle cx="17.5" cy="18" r="2" /></svg>
);

/** 提灯の印。app/icon.svg と同じ形。 */
export const Lantern = () => (
  <svg width="26" height="32" viewBox="0 0 26 32" aria-hidden="true">
    <path d="M8 0h10v5H8zM8 27h10v5H8z" fill="currentColor" />
    <rect y="4" width="26" height="24" rx="10" fill="#d92f1a" />
    <path d="M1 12h24M1 20h24" stroke="#fff" strokeWidth="2" />
  </svg>
);

export const CartIcon = () => (
  <svg {...line} width={24} height={24}><path d="M3 4h2.5l2.2 11h10.1L20 7.5H6.2" /><circle cx="9" cy="19.5" r="1.5" /><circle cx="17" cy="19.5" r="1.5" /></svg>
);

export const PersonIcon = () => (
  <svg {...line} width={24} height={24}><circle cx="12" cy="8" r="4" /><path d="M4.5 20c1-4 4-6 7.5-6s6.5 2 7.5 6" /></svg>
);

export const HeartIcon = () => (
  <svg {...line}><path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.2a4.3 4.3 0 0 1 7.5 2.6C19.5 15.4 12 20 12 20z" /></svg>
);
