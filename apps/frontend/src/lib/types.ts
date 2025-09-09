export interface Task {
  id: string
  date: string // ISO date string (YYYY-MM-DD)
  taskName: string
  category: string
  workTime: number // in hours (decimal format, e.g., 2.5 for 2h 30m)
  memo?: string
  createdAt: string // ISO timestamp
  updatedAt: string // ISO timestamp
}

export interface Category {
  id: string
  name: string
  color: string // hex color code
  createdAt: string
}

export interface TimeAggregation {
  date: string
  totalHours: number
  categoryBreakdown: Record<string, number>
}

export interface WeeklyAggregation {
  weekStart: string // ISO date string for Monday of the week
  totalHours: number
  categoryBreakdown: Record<string, number>
}

export interface MonthlyAggregation {
  month: string // YYYY-MM format
  totalHours: number
  categoryBreakdown: Record<string, number>
}
