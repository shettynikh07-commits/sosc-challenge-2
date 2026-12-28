export function MatchRing({
  score = 0,
  size = 68,
  stroke = 6,
  tone = "lime",
  showLabel = true,
  ariaLabel = "",
}) {
  const safeScore = Math.max(0, Math.min(100, Number(score) || 0));
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (safeScore / 100) * circumference;

  return (
    <div
      className={`match-ring tone-${tone}`}
      style={{ width: size, height: size }}
      role="img"
      aria-label={ariaLabel || `${safeScore} percent match`}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
        <circle
          className="match-ring-track"
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={stroke}
        />
        <circle
          className="match-ring-value"
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </svg>
      {showLabel && (
        <span className="match-ring-label" aria-hidden="true">
          {safeScore}
          <small>%</small>
        </span>
      )}
    </div>
  );
}
