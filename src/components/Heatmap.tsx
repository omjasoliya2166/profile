import { useMemo } from 'react'

interface Props {
  /** LeetCode submissionCalendar: { "<unix seconds of UTC day>": count } */
  calendar: Record<string, number>
}

const DAY = 86400000
const key = (d: Date) => d.toISOString().slice(0, 10)
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const LEVEL = ['bg-fg/[0.07]', 'bg-cyan/30', 'bg-cyan/55', 'bg-violet/75', 'bg-violet']

export function Heatmap({ calendar }: Props) {
  const { weeks, total, max, months } = useMemo(() => {
    const counts = new Map<string, number>()
    for (const [ts, n] of Object.entries(calendar)) counts.set(key(new Date(Number(ts) * 1000)), n)

    const today = new Date()
    const end = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate()))
    const start = new Date(end.getTime() - 52 * 7 * DAY)
    start.setTime(start.getTime() - start.getUTCDay() * DAY) // align to Sunday

    const weeks: { date: Date; n: number; future: boolean }[][] = []
    let total = 0
    let max = 0
    for (let d = start.getTime(); d <= end.getTime() + (6 - end.getUTCDay()) * DAY; d += 7 * DAY) {
      const col = []
      for (let i = 0; i < 7; i++) {
        const date = new Date(d + i * DAY)
        const future = date.getTime() > end.getTime()
        const n = future ? 0 : (counts.get(key(date)) ?? 0)
        total += n
        max = Math.max(max, n)
        col.push({ date, n, future })
      }
      weeks.push(col)
    }
    const months: { label: string; col: number }[] = []
    weeks.forEach((w, i) => {
      const m = w[0].date.getUTCMonth()
      if (i === 0 || m !== weeks[i - 1][0].date.getUTCMonth()) months.push({ label: MONTHS[m], col: i })
    })
    return { weeks, total, max, months }
  }, [calendar])

  const level = (n: number) => (n === 0 ? 0 : Math.min(4, Math.ceil((n / Math.max(max, 1)) * 4)))

  return (
    <figure>
      <div className="overflow-x-auto pb-2">
        <div className="min-w-max" role="img" aria-label={`${total} submissions in the last year`}>
          <div className="relative mb-1.5 h-4 text-[11px] text-muted" style={{ width: weeks.length * 15 }}>
            {months.map((m) => (
              <span key={m.col + m.label} className="absolute" style={{ left: m.col * 15 }}>
                {m.label}
              </span>
            ))}
          </div>
          <div className="flex gap-[3px]">
            {weeks.map((w, i) => (
              <div key={i} className="grid gap-[3px]">
                {w.map(({ date, n, future }) => (
                  <span
                    key={date.getTime()}
                    title={future ? undefined : `${n} submission${n === 1 ? '' : 's'} on ${date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })}`}
                    className={`h-3 w-3 rounded-[3px] ${future ? 'opacity-0' : LEVEL[level(n)]}`}
                  />
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
      <figcaption className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
        <span>{total.toLocaleString('en-IN')} submissions in the last year</span>
        <span className="flex items-center gap-1.5" aria-hidden>
          Less
          {LEVEL.map((c) => (
            <span key={c} className={`h-3 w-3 rounded-[3px] ${c}`} />
          ))}
          More
        </span>
      </figcaption>
    </figure>
  )
}
