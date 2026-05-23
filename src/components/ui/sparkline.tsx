type SparklineProps = {
  values: number[];
  tone?: 'accent' | 'positive' | 'danger' | 'muted';
  className?: string;
  height?: number;
  width?: number;
};

const TONE_STROKE: Record<NonNullable<SparklineProps['tone']>, string> = {
  accent: 'hsl(var(--accent))',
  positive: 'hsl(var(--positive, var(--accent)))',
  danger: 'hsl(var(--danger))',
  muted: 'hsl(var(--fg-muted))',
};

export function Sparkline({
  values,
  tone = 'accent',
  className,
  height = 24,
  width = 80,
}: SparklineProps) {
  if (values.length < 2) {
    return <div className={className} style={{ height, width }} aria-hidden />;
  }
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;
  const stepX = width / (values.length - 1);
  const points = values.map((v, i) => {
    const x = i * stepX;
    const y = height - ((v - min) / range) * height;
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });
  const stroke = TONE_STROKE[tone];
  const polyline = points.join(' ');
  const areaPoints = `0,${height} ${polyline} ${width},${height}`;
  const fillId = `spark-fill-${tone}`;
  return (
    <svg
      role="img"
      aria-label="trend"
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="none"
      className={className}
    >
      <defs>
        <linearGradient id={fillId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={stroke} stopOpacity={0.22} />
          <stop offset="100%" stopColor={stroke} stopOpacity={0} />
        </linearGradient>
      </defs>
      <polygon points={areaPoints} fill={`url(#${fillId})`} />
      <polyline
        points={polyline}
        fill="none"
        stroke={stroke}
        strokeWidth={1.5}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </svg>
  );
}
