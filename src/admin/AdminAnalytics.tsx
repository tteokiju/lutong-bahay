import React, { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Users,
  UtensilsCrossed,
  Clock,
  Timer,
  Trophy,
  RefreshCw,
  Download,
  Send,
  MailOpen,
  Shuffle,
  Monitor,
  Smartphone,
  Tablet,
  Activity,
} from 'lucide-react'
import { supabase } from '../lib/supabaseClient'
import {
  formatDurationLong,
  formatDurationShort,
  type AdminDashboardStats,
} from './adminTypes'

type RangeDays = 7 | 30 | 90
type VisitorWindow = 'today' | '7d' | '30d' | 'total'

const EVENT_LABELS: Record<string, string> = {
  dish_created: 'Dish finished',
  gift_link_created: 'Gift link created',
  gift_link_opened: 'Gift link opened',
  reroll_triggered: 'Counter shuffled',
  chop_action: 'Chopped ingredient',
  eating_completed: 'Dish finished eating',
}

function downloadCsv(filename: string, rows: Array<Array<string | number>>) {
  const esc = (v: string | number) => {
    const s = String(v ?? '')
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
  }
  const csv = rows.map((r) => r.map(esc).join(',')).join('\n')
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}

export const AdminAnalytics: React.FC = () => {
  const [rangeDays, setRangeDays] = useState<RangeDays>(30)
  const [visitorWin, setVisitorWin] = useState<VisitorWindow>('total')
  const [stats, setStats] = useState<AdminDashboardStats | null>(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState('')

  const loadStats = useCallback(async (days: RangeDays, silent = false) => {
    if (!supabase) {
      setError('Supabase is not configured.')
      setLoading(false)
      return
    }
    if (silent) setRefreshing(true)
    else setLoading(true)
    setError('')

    const { data, error: rpcErr } = await supabase.rpc('get_admin_dashboard_stats', {
      p_range_days: days,
    })

    setLoading(false)
    setRefreshing(false)

    if (rpcErr) {
      setError('Unable to load analytics data. Verify your admin session and try again.')
      return
    }
    setStats(data as AdminDashboardStats)
  }, [])

  useEffect(() => {
    void loadStats(rangeDays)
  }, [loadStats, rangeDays])

  const visitorCount = useMemo(() => {
    if (!stats) return 0
    if (visitorWin === 'today') return stats.sessions.unique_visitors_today
    if (visitorWin === '7d') return stats.sessions.unique_visitors_7d
    if (visitorWin === '30d') return stats.sessions.unique_visitors_30d
    return stats.sessions.unique_visitors_total
  }, [stats, visitorWin])

  const topDish = stats?.dish_ranking[0] || null
  const totalCreated = stats?.events.gift_links_created || 0
  const totalOpened = stats?.events.gift_links_opened || 0
  const giftConversion = totalCreated > 0 ? Math.min(100, Math.round((totalOpened / totalCreated) * 100)) : 0

  const maxDailyVisitors = useMemo(
    () => Math.max(1, ...(stats?.daily_series.map((d) => d.visitors) || [1])),
    [stats],
  )
  const maxDailyDishes = useMemo(
    () => Math.max(1, ...(stats?.daily_series.map((d) => d.dishes) || [1])),
    [stats],
  )
  const maxPeakHour = useMemo(
    () => Math.max(1, ...(stats?.peak_hours.map((h) => h.sessions) || [1])),
    [stats],
  )
  const totalDeviceSessions = useMemo(
    () => Math.max(1, (stats?.device_breakdown || []).reduce((acc, d) => acc + d.sessions, 0)),
    [stats],
  )

  const handleExportCsv = () => {
    if (!stats) return
    const rows: Array<Array<string | number>> = [
      ['Metric', 'Value'],
      ['Range Days', stats.range_days],
      ['Total Unique Visitors', stats.sessions.unique_visitors_total],
      ['Unique Visitors (Today)', stats.sessions.unique_visitors_today],
      ['Unique Visitors (7d)', stats.sessions.unique_visitors_7d],
      ['Unique Visitors (30d)', stats.sessions.unique_visitors_30d],
      ['Total Sessions', stats.sessions.total_sessions],
      ['Total Dishes Made', stats.events.total_dishes_made],
      ['Total Time Spent (seconds)', stats.sessions.total_time_seconds],
      ['Avg Time per User (seconds)', stats.avg_time_per_user_seconds],
      ['Gift Links Created', stats.events.gift_links_created],
      ['Gift Links Opened', stats.events.gift_links_opened],
      ['Rerolls Triggered', stats.events.rerolls_count],
      [],
      ['Rank', 'Dish ID', 'Dish Name', 'Count', 'Share %', 'Avg Finish Time (s)', 'Avg Toppings'],
      ...stats.dish_ranking.map((r) => [
        r.rank,
        r.dish_id,
        r.dish_name,
        r.count,
        r.pct_share,
        r.avg_duration_seconds,
        r.avg_toppings,
      ]),
      [],
      ['Date', 'Unique Visitors', 'Dishes Made'],
      ...stats.daily_series.map((d) => [d.day, d.visitors, d.dishes]),
    ]
    const stamp = new Date().toISOString().slice(0, 10)
    downloadCsv(`lutong-bahay-analytics-${stamp}.csv`, rows)
  }

  if (loading && !stats) {
    return (
      <div className="adm-panel adm-center-pad">
        <div className="adm-spinner" />
        <p>Loading live Supabase analytics…</p>
      </div>
    )
  }

  if (error) {
    return (
      <div className="adm-panel adm-center-pad">
        <p className="adm-error-text">{error}</p>
        <button className="adm-btn-secondary" onClick={() => loadStats(rangeDays)}>
          <RefreshCw size={15} /> Retry
        </button>
      </div>
    )
  }

  if (!stats) return null

  return (
    <div className="adm-analytics">
      <div className="adm-toolbar">
        <div>
          <h2>Analytics Overview</h2>
          <p className="adm-muted">
            Updated {new Date(stats.generated_at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })} · Philippine Time (UTC+8) peak hours
          </p>
        </div>

        <div className="adm-toolbar-actions">
          <div className="adm-seg">
            {([7, 30, 90] as RangeDays[]).map((d) => (
              <button
                key={d}
                type="button"
                className={rangeDays === d ? 'active' : ''}
                onClick={() => setRangeDays(d)}
              >
                {d}d
              </button>
            ))}
          </div>

          <button
            type="button"
            className="adm-btn-secondary"
            onClick={() => loadStats(rangeDays, true)}
            disabled={refreshing}
          >
            <RefreshCw size={14} className={refreshing ? 'adm-spin' : ''} />
            Refresh
          </button>

          <button type="button" className="adm-btn-primary compact" onClick={handleExportCsv}>
            <Download size={14} /> Export CSV
          </button>
        </div>
      </div>

      {/* Required 5 KPI Summary Cards */}
      <section className="adm-kpi-grid">
        <article className="adm-kpi-card">
          <div className="adm-kpi-head">
            <span className="adm-kpi-label">Unique Visitors</span>
            <span className="adm-kpi-icon blue">
              <Users size={16} />
            </span>
          </div>
          <div className="adm-kpi-value">{visitorCount.toLocaleString()}</div>
          <div className="adm-mini-pills">
            {(['total', 'today', '7d', '30d'] as VisitorWindow[]).map((w) => (
              <button
                key={w}
                type="button"
                className={visitorWin === w ? 'active' : ''}
                onClick={() => setVisitorWin(w)}
              >
                {w === 'total' ? 'All' : w === 'today' ? 'Today' : w}
              </button>
            ))}
          </div>
        </article>

        <article className="adm-kpi-card">
          <div className="adm-kpi-head">
            <span className="adm-kpi-label">Total Dishes Made</span>
            <span className="adm-kpi-icon orange">
              <UtensilsCrossed size={16} />
            </span>
          </div>
          <div className="adm-kpi-value">{stats.events.total_dishes_made.toLocaleString()}</div>
          <div className="adm-kpi-sub">
            {stats.events.dishes_today} today · {stats.events.dishes_7d} in 7d
          </div>
        </article>

        <article className="adm-kpi-card">
          <div className="adm-kpi-head">
            <span className="adm-kpi-label">Total Time Spent</span>
            <span className="adm-kpi-icon blue">
              <Clock size={16} />
            </span>
          </div>
          <div className="adm-kpi-value">{formatDurationLong(stats.sessions.total_time_seconds)}</div>
          <div className="adm-kpi-sub">{stats.sessions.total_sessions.toLocaleString()} total sessions</div>
        </article>

        <article className="adm-kpi-card">
          <div className="adm-kpi-head">
            <span className="adm-kpi-label">Avg Time / User</span>
            <span className="adm-kpi-icon orange">
              <Timer size={16} />
            </span>
          </div>
          <div className="adm-kpi-value">{formatDurationLong(stats.avg_time_per_user_seconds)}</div>
          <div className="adm-kpi-sub">
            Avg session: {formatDurationShort(stats.sessions.avg_session_seconds)}
          </div>
        </article>

        <article className="adm-kpi-card">
          <div className="adm-kpi-head">
            <span className="adm-kpi-label">#1 Most Made Dish</span>
            <span className="adm-kpi-icon gold">
              <Trophy size={16} />
            </span>
          </div>
          <div className="adm-kpi-value adm-kpi-text">{topDish ? topDish.dish_name : 'No data yet'}</div>
          <div className="adm-kpi-sub">
            {topDish ? `${topDish.count} made · ${topDish.pct_share}% share` : 'Waiting for first completed dish'}
          </div>
        </article>
      </section>

      {/* Time-Series Activity + Gift Link Funnel */}
      <div className="adm-row-2-1">
        <section className="adm-panel">
          <div className="adm-panel-head">
            <h3>Daily Activity ({rangeDays} days)</h3>
            <div className="adm-legend">
              <span><i className="dot blue" /> Visitors</span>
              <span><i className="dot orange" /> Dishes</span>
            </div>
          </div>
          <div className="adm-timeseries">
            <svg viewBox="0 0 640 200" preserveAspectRatio="none" className="adm-ts-svg" aria-label="Daily activity chart">
              {[0, 0.25, 0.5, 0.75, 1].map((t) => (
                <line
                  key={t}
                  x1="0"
                  x2="640"
                  y1={18 + t * 154}
                  y2={18 + t * 154}
                  stroke="#e5e9ee"
                  strokeWidth="1"
                />
              ))}
              {stats.daily_series.length > 0 && (
                <>
                  {/* Dishes bars */}
                  {stats.daily_series.map((d, i) => {
                    const n = stats.daily_series.length
                    const step = 640 / Math.max(1, n)
                    const barW = Math.max(3, step * 0.55)
                    const h = (d.dishes / maxDailyDishes) * 150
                    return (
                      <rect
                        key={d.day}
                        x={i * step + (step - barW) / 2}
                        y={172 - h}
                        width={barW}
                        height={h}
                        rx="2"
                        fill="rgba(224, 134, 72, 0.42)"
                      >
                        <title>{`${d.day}: ${d.visitors} visitors, ${d.dishes} dishes`}</title>
                      </rect>
                    )
                  })}
                  {/* Visitors line */}
                  <polyline
                    fill="none"
                    stroke="#5a849c"
                    strokeWidth="2.5"
                    strokeLinejoin="round"
                    strokeLinecap="round"
                    points={stats.daily_series
                      .map((d, i) => {
                        const n = Math.max(1, stats.daily_series.length - 1)
                        const x = (i / n) * 620 + 10
                        const y = 172 - (d.visitors / maxDailyVisitors) * 148
                        return `${x},${y}`
                      })
                      .join(' ')}
                  />
                </>
              )}
            </svg>
            <div className="adm-ts-axis">
              <span>{stats.daily_series[0]?.day || ''}</span>
              <span>peak {maxDailyVisitors} visitors / {maxDailyDishes} dishes</span>
              <span>{stats.daily_series[stats.daily_series.length - 1]?.day || ''}</span>
            </div>
          </div>
        </section>

        <section className="adm-panel">
          <div className="adm-panel-head">
            <h3>Gift Link Funnel</h3>
          </div>
          <div className="adm-funnel">
            <div className="adm-funnel-step">
              <div className="adm-funnel-meta">
                <span><Send size={14} /> Links Created</span>
                <strong>{totalCreated.toLocaleString()}</strong>
              </div>
              <div className="adm-bar-track">
                <div className="adm-bar-fill blue" style={{ width: totalCreated > 0 ? '100%' : '0%' }} />
              </div>
            </div>

            <div className="adm-funnel-step">
              <div className="adm-funnel-meta">
                <span><MailOpen size={14} /> Links Opened</span>
                <strong>{totalOpened.toLocaleString()}</strong>
              </div>
              <div className="adm-bar-track">
                <div className="adm-bar-fill orange" style={{ width: `${giftConversion}%` }} />
              </div>
            </div>

            <div className="adm-funnel-rate">
              <span>Open Rate</span>
              <strong>{giftConversion}%</strong>
            </div>

            <div className="adm-mini-stats-row">
              <div>
                <span><Shuffle size={12} /> Counter Rerolls</span>
                <strong>{stats.events.rerolls_count.toLocaleString()}</strong>
              </div>
              <div>
                <span>Shared DB Rows</span>
                <strong>{stats.shared_links_eaten}/{stats.shared_links_total} eaten</strong>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* Dish Ranking Leaderboard + Horizontal Bars */}
      <section className="adm-panel">
        <div className="adm-panel-head">
          <h3>Most Made Dish Ranking</h3>
          <span className="adm-muted">{stats.dish_ranking.length} dishes cooked</span>
        </div>

        {stats.dish_ranking.length === 0 ? (
          <p className="adm-empty">No completed dishes recorded yet. Once players finish cooking, rankings will appear here automatically.</p>
        ) : (
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead>
                <tr>
                  <th>Rank</th>
                  <th>Dish</th>
                  <th>Popularity</th>
                  <th>Count</th>
                  <th>Share</th>
                  <th>Avg Finish</th>
                  <th>Avg Toppings</th>
                </tr>
              </thead>
              <tbody>
                {stats.dish_ranking.map((r) => (
                  <tr key={r.dish_id}>
                    <td>
                      <span className={`adm-rank ${r.rank <= 3 ? `top-${r.rank}` : ''}`}>#{r.rank}</span>
                    </td>
                    <td><strong>{r.dish_name}</strong></td>
                    <td style={{ minWidth: 160 }}>
                      <div className="adm-bar-track thin">
                        <div className="adm-bar-fill blue" style={{ width: `${Math.max(4, r.pct_share)}%` }} />
                      </div>
                    </td>
                    <td>{r.count.toLocaleString()}</td>
                    <td>{r.pct_share}%</td>
                    <td>{formatDurationShort(r.avg_duration_seconds)}</td>
                    <td>{r.avg_toppings}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Device Breakdown + Peak Hours */}
      <div className="adm-row-1-2">
        <section className="adm-panel">
          <div className="adm-panel-head">
            <h3>Device Breakdown</h3>
          </div>
          <div className="adm-device-list">
            {(['desktop', 'mobile', 'tablet'] as const).map((type) => {
              const found = stats.device_breakdown.find((d) => d.device_type === type)
              const count = found?.sessions || 0
              const pct = Math.round((count / totalDeviceSessions) * 100)
              const Icon = type === 'mobile' ? Smartphone : type === 'tablet' ? Tablet : Monitor
              return (
                <div key={type} className="adm-device-row">
                  <div className="adm-device-label">
                    <Icon size={15} />
                    <span>{type.charAt(0).toUpperCase() + type.slice(1)}</span>
                    <strong>{pct}%</strong>
                  </div>
                  <div className="adm-bar-track thin">
                    <div
                      className={`adm-bar-fill ${type === 'mobile' ? 'orange' : 'blue'}`}
                      style={{ width: `${count > 0 ? Math.max(4, pct) : 0}%` }}
                    />
                  </div>
                  <span className="adm-muted small">{count} sessions · {found?.visitors || 0} visitors</span>
                </div>
              )
            })}
          </div>
        </section>

        <section className="adm-panel">
          <div className="adm-panel-head">
            <h3>Peak Active Hours (PHT)</h3>
            <span className="adm-muted">Sessions started by hour</span>
          </div>
          <div className="adm-hours-grid">
            {stats.peak_hours.map((h) => {
              const pct = Math.round((h.sessions / maxPeakHour) * 100)
              return (
                <div key={h.hour} className="adm-hour-col" title={`${h.hour}:00 — ${h.sessions} sessions`}>
                  <div className="adm-hour-bar-wrap">
                    <div
                      className="adm-hour-bar"
                      style={{ height: `${h.sessions > 0 ? Math.max(8, pct) : 3}%`, opacity: h.sessions > 0 ? 0.35 + (pct / 100) * 0.65 : 0.16 }}
                    />
                  </div>
                  <span className="adm-hour-lbl">{h.hour % 3 === 0 ? `${h.hour}` : ''}</span>
                </div>
              )
            })}
          </div>
        </section>
      </div>

      {/* Recent Activity Feed */}
      <section className="adm-panel">
        <div className="adm-panel-head">
          <h3><Activity size={15} style={{ verticalAlign: '-2px', marginRight: 6 }} />Recent Activity</h3>
          <span className="adm-muted">Last 30 anonymized events</span>
        </div>
        {stats.recent_activity.length === 0 ? (
          <p className="adm-empty">No events logged yet.</p>
        ) : (
          <div className="adm-table-wrap">
            <table className="adm-table compact">
              <thead>
                <tr>
                  <th>Time</th>
                  <th>Event</th>
                  <th>Dish</th>
                  <th>Details</th>
                  <th>Device</th>
                  <th>Visitor</th>
                </tr>
              </thead>
              <tbody>
                {stats.recent_activity.map((ev) => (
                  <tr key={ev.id}>
                    <td className="adm-muted nowrap">
                      {new Date(ev.created_at).toLocaleString([], {
                        month: 'short',
                        day: 'numeric',
                        hour: 'numeric',
                        minute: '2-digit',
                      })}
                    </td>
                    <td>
                      <span className={`adm-ev-pill ${ev.event_type}`}>
                        {EVENT_LABELS[ev.event_type] || ev.event_type}
                      </span>
                    </td>
                    <td>{ev.dish_name || ev.dish_id || '—'}</td>
                    <td className="adm-muted">
                      {[
                        ev.duration_seconds ? formatDurationShort(ev.duration_seconds) : null,
                        ev.toppings_count !== null ? `${ev.toppings_count} toppings` : null,
                      ]
                        .filter(Boolean)
                        .join(' · ') || '—'}
                    </td>
                    <td className="adm-muted">{ev.device_type}</td>
                    <td className="adm-mono">{ev.visitor_tag}…</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}
