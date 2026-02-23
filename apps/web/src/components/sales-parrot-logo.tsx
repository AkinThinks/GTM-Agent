export function SalesParrotLogo({ size = 20, className = '' }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      {/* Stylized parrot silhouette */}
      <path
        d="M12 2C8.5 2 6 4.5 6 7.5C6 9 6.5 10 7.5 11L6 14L4 16.5C3.5 17.2 4 18 4.8 18H7L8 20C8.3 20.6 8.8 21 9.5 21H11C11.6 21 12 20.6 12 20V18H13C14.1 18 15 17.1 15 16V14.5C17 13.5 18 11.5 18 9C18 5 15.5 2 12 2Z"
        fill="currentColor"
      />
      {/* Eye */}
      <circle cx="10.5" cy="7" r="1.5" fill="var(--background, #0C0F1D)" />
      <circle cx="10.5" cy="7" r="0.7" fill="currentColor" />
      {/* Beak */}
      <path
        d="M14 8L17 7.5L14 9.5V8Z"
        fill="var(--primary, #FF6B35)"
      />
      {/* Wing detail */}
      <path
        d="M8 11C8 11 10 12 12 11.5C13 11.2 14 10.5 14.5 10"
        stroke="var(--background, #0C0F1D)"
        strokeWidth="0.5"
        strokeLinecap="round"
        opacity="0.3"
      />
    </svg>
  );
}
