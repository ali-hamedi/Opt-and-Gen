/** The mark: a well in a loss surface, its level sets, and a descent path into the minimum. */
export function Logo({ size = 30 }: { size?: number }) {
  return (
    <svg className="logo" width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <g fill="none" stroke="currentColor" strokeLinecap="round">
        <ellipse cx="32" cy="46" rx="27" ry="8" strokeWidth="1.4" opacity=".35" />
        <ellipse cx="32" cy="46" rx="17" ry="5" strokeWidth="1.4" opacity=".6" />
        <ellipse cx="32" cy="46" rx="7.5" ry="2.2" strokeWidth="1.4" opacity=".85" />
        <path d="M5 16 C 17 16, 20 46, 32 46 S 47 16, 59 16" strokeWidth="2.2" />
      </g>
      <path d="M7 16.2 C 17 17, 20.5 45, 32 46" fill="none" stroke="#e8553e" strokeWidth="3" strokeLinecap="round" />
      <circle cx="7" cy="16.2" r="3.2" fill="#e8553e" />
      <circle cx="32" cy="46" r="3.8" fill="#e8553e" />
    </svg>
  );
}
