import { useId } from 'react'
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Skeleton } from '@/components/ui/skeleton'
import { count, plural } from '@/lib/format'
import { useStats } from '@/lib/queries'

const dayFmt = new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric', timeZone: 'UTC' })
const dayLabel = (day: string) => dayFmt.format(new Date(`${day}T00:00:00Z`))

interface TipProps {
  active?: boolean
  payload?: { payload: { day: string; downloads: number } }[]
}

function Tip({ active, payload }: TipProps) {
  if (!active || !payload?.length) return null
  const d = payload[0].payload
  return (
    <div className="rounded-sm border border-input bg-popover px-2 py-1 text-[12px] shadow-float">
      <div className="text-muted-foreground">{dayLabel(d.day)}</div>
      <div className="font-mono font-medium">{plural(d.downloads, 'download')}</div>
    </div>
  )
}

export function DownloadsChart({ name }: { name: string }) {
  const stats = useStats(name)
  const gradient = useId().replace(/:/g, '')

  if (stats.isPending) return <Skeleton className="h-[112px] w-full" />
  if (stats.isError) return <p className="text-[13px] text-muted-foreground">Download numbers are not available right now.</p>

  const days = stats.data.days
  const sum = days.reduce((n, d) => n + d.downloads, 0)
  const first = days[0]?.day
  const last = days[days.length - 1]?.day

  return (
    <div>
      <div className="mb-2 flex items-baseline justify-between gap-2">
        <span className="font-mono text-[19px] leading-none font-medium tracking-[-0.03em] tabular-nums">{count(sum)}</span>
        <span className="lbl text-faint">last 90 days</span>
      </div>
      <div className="h-[72px]" role="img" aria-label={`${plural(sum, 'download')} in the last 90 days`}>
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={days} margin={{ top: 4, right: 0, bottom: 0, left: 0 }}>
            <defs>
              <linearGradient id={gradient} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--brand)" stopOpacity={0.28} />
                <stop offset="100%" stopColor="var(--brand)" stopOpacity={0} />
              </linearGradient>
            </defs>
            <XAxis dataKey="day" hide />
            <YAxis hide domain={[0, (max: number) => Math.max(max, 1)]} />
            <Tooltip content={<Tip />} cursor={{ stroke: 'var(--input)', strokeWidth: 1 }} isAnimationActive={false} />
            <Area
              type="monotone"
              dataKey="downloads"
              stroke="var(--brand)"
              strokeWidth={1.75}
              fill={`url(#${gradient})`}
              isAnimationActive={false}
              activeDot={{ r: 3, fill: 'var(--brand)', stroke: 'var(--card)', strokeWidth: 2 }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
      {first && last && (
        <div className="mt-1 flex justify-between font-mono text-[12px] text-faint">
          <span>{dayLabel(first)}</span>
          <span>{dayLabel(last)}</span>
        </div>
      )}
    </div>
  )
}
