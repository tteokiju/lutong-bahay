export interface DishRankingRow {
  rank: number
  dish_id: string
  dish_name: string
  count: number
  pct_share: number
  avg_duration_seconds: number
  avg_toppings: number
}

export interface DailySeriesRow {
  day: string
  visitors: number
  dishes: number
}

export interface DeviceBreakdownRow {
  device_type: 'desktop' | 'mobile' | 'tablet'
  sessions: number
  visitors: number
}

export interface PeakHourRow {
  hour: number
  sessions: number
}

export interface RecentActivityRow {
  id: number
  event_type: string
  dish_id: string | null
  dish_name: string | null
  duration_seconds: number | null
  toppings_count: number | null
  device_type: string
  created_at: string
  visitor_tag: string
}

export interface AdminDashboardStats {
  range_days: number
  sessions: {
    unique_visitors_total: number
    unique_visitors_today: number
    unique_visitors_7d: number
    unique_visitors_30d: number
    unique_visitors_range: number
    total_sessions: number
    total_time_seconds: number
    avg_session_seconds: number
  }
  avg_time_per_user_seconds: number
  events: {
    total_dishes_made: number
    dishes_in_range: number
    dishes_7d: number
    dishes_today: number
    gift_links_created: number
    gift_links_opened: number
    rerolls_count: number
    chops_count: number
    eating_completed_count: number
  }
  dish_ranking: DishRankingRow[]
  daily_series: DailySeriesRow[]
  device_breakdown: DeviceBreakdownRow[]
  peak_hours: PeakHourRow[]
  recent_activity: RecentActivityRow[]
  shared_links_total: number
  shared_links_eaten: number
  generated_at: string
}

export function formatDurationLong(totalSec: number): string {
  const s = Math.max(0, Math.round(totalSec || 0))
  if (s === 0) return '0m'
  const hours = Math.floor(s / 3600)
  const mins = Math.floor((s % 3600) / 60)
  if (hours > 0) return `${hours}h ${mins}m`
  if (mins > 0) return `${mins}m ${s % 60}s`
  return `${s}s`
}

export function formatDurationShort(totalSec: number): string {
  const s = Math.max(0, Math.round(totalSec || 0))
  if (s === 0) return '—'
  const mins = Math.floor(s / 60)
  const rem = s % 60
  if (mins >= 60) {
    const h = Math.floor(mins / 60)
    return `${h}h ${mins % 60}m`
  }
  if (mins > 0) return `${mins}m ${rem}s`
  return `${rem}s`
}
