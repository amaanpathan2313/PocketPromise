import { useId } from 'react';

/**
 * Reusable PocketPromise brand emblem and wordmark.
 */
export default function BrandLogo({
  size = 'md',
  subtitle,
  forceLight = false,
}) {
  const uid = useId();
  const bgId = `pp-logo-bg-${uid}`;
  const rimId = `pp-logo-rim-${uid}`;
  const iconSize = size === 'lg' ? 40 : 34;
  const titleSize = size === 'lg' ? '1.22rem' : '1.05rem';

  return (
    <div style={{ display: 'inline-flex', alignItems: 'center', gap: size === 'lg' ? '12px' : '10px' }}>
      <svg
        width={iconSize}
        height={iconSize}
        viewBox="0 0 64 64"
        fill="none"
        aria-hidden="true"
        style={{
          flexShrink: 0,
          filter: 'drop-shadow(0 4px 12px rgba(79, 70, 229, 0.28))',
        }}
      >
        <defs>
          <linearGradient id={bgId} x1="8" y1="6" x2="58" y2="58" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#4F46E5" />
            <stop offset="55%" stopColor="#2563EB" />
            <stop offset="100%" stopColor="#10B981" />
          </linearGradient>
          <linearGradient id={rimId} x1="16" y1="14" x2="48" y2="50" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.04" />
          </linearGradient>
        </defs>

        <rect x="4" y="4" width="56" height="56" rx="16" fill={`url(#${bgId})`} />
        <rect x="4.75" y="4.75" width="54.5" height="54.5" rx="15.25" stroke={`url(#${rimId})`} strokeWidth="1.5" />

        <path
          d="M22 47V21C22 18.7909 23.7909 17 26 17H35.5C41.8513 17 47 22.1487 47 28.5C47 34.8513 41.8513 40 35.5 40H28"
          stroke="#FFFFFF"
          strokeWidth="5.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M29.5 28.5L33.5 32.5L41.5 24"
          stroke="#A7F3D0"
          strokeWidth="4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="22" cy="47" r="2.8" fill="#A7F3D0" />
      </svg>

      <div style={{ textAlign: 'left' }}>
        <div
          style={{
            fontFamily: 'var(--font-display)',
            fontWeight: 700,
            fontSize: titleSize,
            letterSpacing: '-0.025em',
            color: forceLight ? '#f8fafc' : 'var(--text-primary)',
            lineHeight: 1.12,
          }}
        >
          Pocket
          <span style={{ color: forceLight ? '#818cf8' : 'var(--primary)' }}>Promise</span>
        </div>
        {subtitle && (
          <div
            style={{
              fontSize: '0.7rem',
              color: forceLight ? '#94a3b8' : 'var(--text-muted)',
              fontWeight: 500,
              marginTop: '1px',
            }}
          >
            {subtitle}
          </div>
        )}
      </div>
    </div>
  );
}
