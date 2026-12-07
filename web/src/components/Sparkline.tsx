/** Downloads per week as a small line, the latest week on the right. */
export function Sparkline({ points, width = 52, height = 18, label }: { points: number[]; width?: number; height?: number; label?: string }) {
  if (points.length < 2) return null
  const max = Math.max(...points, 1)
  const step = width / (points.length - 1)
  const line = 'M' + points.map((p, i) => `${(i * step).toFixed(1)},${(height - 2 - (p / max) * (height - 4)).toFixed(1)}`).join('L')
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="none"
      className="shrink-0"
      style={{ width, height }}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      <path d={`${line}L${width},${height}L0,${height}Z`} fill="rgb(0 142 252 / 0.1)" />
      <path d={line} fill="none" stroke="var(--brand)" strokeWidth={1.25} strokeLinejoin="round" />
    </svg>
  )
}
