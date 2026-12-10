import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { SeriesPoint } from '../../progress/progressLogic'

const AXIS_TICK = { fill: 'var(--muted)', fontSize: 12 }

const formatShortDate = (time: number) =>
  new Date(time).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })

type Props = {
  readonly points: readonly SeriesPoint[]
  /** 'line' for per-session values (time-scaled), 'bar' for fixed buckets like weeks. */
  readonly kind: 'line' | 'bar'
  readonly format: (value: number) => string
  /** Used for the screen-reader table caption and column header. */
  readonly title: string
}

type TooltipProps = {
  readonly active?: boolean
  readonly payload?: readonly { readonly payload: SeriesPoint }[]
  readonly format: (value: number) => string
  readonly prefix: string
}

const ChartTooltip = ({ active, payload, format, prefix }: TooltipProps) => {
  const p = payload?.[0]?.payload
  if (!active || !p) return null
  return (
    <div className="rounded-lg border border-line bg-surface px-2 py-1 text-sm text-fg shadow">
      <div className="text-muted">
        {prefix}
        {formatShortDate(p.time)}
      </div>
      <div className="tabular-nums">{format(p.value)}</div>
    </div>
  )
}

/** Recharts SVG is aria-hidden; the <details> table is the accessible version of the data. */
export const TrendChart = ({ points, kind, format, title }: Props) => {
  const data = [...points]
  const tooltip = <ChartTooltip format={format} prefix={kind === 'bar' ? 'Week of ' : ''} />
  const axes = (
    <>
      <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} />
      <YAxis
        tick={AXIS_TICK}
        stroke="var(--border)"
        width={48}
        tickFormatter={format}
        domain={kind === 'line' ? ['auto', 'auto'] : [0, 'auto']}
        allowDecimals={false}
      />
    </>
  )

  return (
    <div className="space-y-2">
      <div className="h-44 w-full" aria-hidden="true">
        <ResponsiveContainer width="100%" height="100%">
          {kind === 'line' ? (
            <LineChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: -8 }}>
              {axes}
              <XAxis
                dataKey="time"
                type="number"
                scale="time"
                domain={['dataMin', 'dataMax']}
                tickFormatter={formatShortDate}
                tick={AXIS_TICK}
                stroke="var(--border)"
                padding={{ left: 8, right: 8 }}
              />
              <Tooltip content={tooltip} cursor={{ stroke: 'var(--border)' }} />
              <Line
                type="monotone"
                dataKey="value"
                stroke="var(--accent)"
                strokeWidth={2}
                dot={{ r: 3, fill: 'var(--accent)', stroke: 'var(--accent)' }}
                activeDot={{ r: 5 }}
                isAnimationActive={false}
              />
            </LineChart>
          ) : (
            <BarChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: -8 }}>
              {axes}
              <XAxis dataKey="time" tickFormatter={formatShortDate} tick={AXIS_TICK} stroke="var(--border)" />
              <Tooltip content={tooltip} cursor={{ fill: 'var(--surface-2)' }} />
              <Bar dataKey="value" fill="var(--accent)" radius={[4, 4, 0, 0]} isAnimationActive={false} />
            </BarChart>
          )}
        </ResponsiveContainer>
      </div>
      <details className="text-sm">
        <summary className="cursor-pointer text-muted">Show data</summary>
        <table className="mt-2 w-full text-left tabular-nums">
          <caption className="sr-only">{title}</caption>
          <thead>
            <tr className="text-muted">
              <th scope="col" className="font-normal">
                {kind === 'bar' ? 'Week of' : 'Date'}
              </th>
              <th scope="col" className="text-right font-normal">
                {title}
              </th>
            </tr>
          </thead>
          <tbody>
            {points.map((p) => (
              <tr key={p.time}>
                <td>{formatShortDate(p.time)}</td>
                <td className="text-right">{format(p.value)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </div>
  )
}
