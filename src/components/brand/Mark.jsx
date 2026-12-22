export default function Mark({ className = "h-8 w-8" }) {
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true" fill="none">
      <circle cx="20" cy="20" r="19" fill="#0B2A2E" />
      <path
        d="M12.5 27.5c4.6-.6 7.2-3.6 7.6-8.2.3-3.4 2-6 6.2-7.2"
        stroke="#62D0C4"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <circle cx="12.6" cy="27.4" r="3.1" fill="#F08A5D" />
    </svg>
  );
}