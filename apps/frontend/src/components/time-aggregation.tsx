"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Calendar, Clock, TrendingUp } from "lucide-react"
import { timeAggregationService, categoryService } from "@/lib/api-service"
import type { Category } from "@/lib/types"
import type { DateFilterMode } from "@/lib/date-filter"

// Date utility functions
const getWeekStart = (date: Date): Date => {
  const d = new Date(date)
  const day = d.getDay()
  const diff = d.getDate() - day + (day === 0 ? -6 : 1) // Monday as start of week
  return new Date(d.setDate(diff))
}

// Generate period options based on mode
const getPeriodOptions = (mode: DateFilterMode) => {
  const today = new Date()
  const options: { value: string; label: string }[] = []

  switch (mode) {
    case "daily":
      // Last 30 days
      for (let i = 0; i < 30; i++) {
        const date = new Date(today)
        date.setDate(today.getDate() - i)
        const dateStr = date.toISOString().split("T")[0]
        const label = date.toLocaleDateString("ja-JP", {
          month: "short",
          day: "numeric",
          weekday: "short",
        })
        options.push({ value: dateStr, label })
      }
      break

    case "weekly":
      // Last 12 weeks
      for (let i = 0; i < 12; i++) {
        const date = new Date(today)
        date.setDate(today.getDate() - i * 7)
        // Get Monday of that week
        const monday = getWeekStart(date)
        const dateStr = monday.toISOString().split("T")[0]
        const label = `${monday.toLocaleDateString("ja-JP", {
          month: "short",
          day: "numeric",
        })}の週`
        options.push({ value: dateStr, label })
      }
      break

    case "monthly":
      // Last 12 months
      for (let i = 0; i < 12; i++) {
        const date = new Date(today.getFullYear(), today.getMonth() - i, 1)
        const dateStr = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`
        const label = date.toLocaleDateString("ja-JP", {
          year: "numeric",
          month: "long",
        })
        options.push({ value: dateStr, label })
      }
      break
  }

  return options
}

interface TimeAggregationProps {
  refreshTrigger?: number
}

export function TimeAggregation({ refreshTrigger }: TimeAggregationProps) {
  const [viewType, setViewType] = useState<DateFilterMode>("daily")
  const [selectedPeriod, setSelectedPeriod] = useState("")
  const [categories, setCategories] = useState<Category[]>([])
  const [aggregationData, setAggregationData] = useState<{
    totalHours: number
    categoryBreakdown: Record<string, number>
    period: string
  } | null>(null)

  // Load categories
  useEffect(() => {
    const loadCategories = async () => {
      const categoryList = await categoryService.getAll()
      setCategories(categoryList)
    }
    loadCategories()
  }, [])

  // Set default period when mode changes
  useEffect(() => {
    const options = getPeriodOptions(viewType)
    if (options.length > 0 && !selectedPeriod) {
      setSelectedPeriod(options[0].value)
    }
  }, [viewType, selectedPeriod])


  // Load aggregation data when period or view type changes
  useEffect(() => {
    if (!selectedPeriod) return

    const loadAggregationData = async () => {
      let data
      switch (viewType) {
        case "daily":
          data = await timeAggregationService.getDailyTotal(selectedPeriod)
          break
        case "weekly":
          data = await timeAggregationService.getWeeklyTotal(selectedPeriod)
          break
        case "monthly":
          data = await timeAggregationService.getMonthlyTotal(selectedPeriod)
          break
      }

      setAggregationData({
        totalHours: data.totalHours,
        categoryBreakdown: data.categoryBreakdown,
        period: selectedPeriod,
      })
    }

    loadAggregationData()
  }, [selectedPeriod, viewType, refreshTrigger])

  const formatWorkTime = (hours: number) => {
    const wholeHours = Math.floor(hours)
    const minutes = Math.round((hours - wholeHours) * 60)

    if (minutes === 0) {
      return `${wholeHours}時間`
    }
    return `${wholeHours}時間${minutes}分`
  }

  const getCategoryColor = (categoryId: string) => {
    const category = categories.find((cat) => cat.id === categoryId)
    return category?.color || "#4b5563"
  }

  const getCategoryName = (categoryId: string) => {
    const category = categories.find((cat) => cat.id === categoryId)
    return category?.name || "未分類"
  }

  return (
    <div className="space-y-6">
      {/* Controls */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg font-semibold text-foreground flex items-center gap-2">
            <TrendingUp className="w-5 h-5" />
            作業時間集計
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Date Filter Mode */}
            <div className="space-y-2">
              <Label htmlFor="dateFilterMode" className="text-sm font-medium text-foreground">
                集計期間
              </Label>
              <Select value={viewType} onValueChange={(value: DateFilterMode) => setViewType(value)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="daily">日別</SelectItem>
                  <SelectItem value="weekly">週別</SelectItem>
                  <SelectItem value="monthly">月別</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Date Filter Period */}
            <div className="space-y-2">
              <Label htmlFor="selectedPeriod" className="text-sm font-medium text-foreground">
                期間
              </Label>
              <Select value={selectedPeriod} onValueChange={setSelectedPeriod}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {getPeriodOptions(viewType).map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Aggregation Results */}
      {aggregationData && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Total Hours */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base font-medium text-foreground flex items-center gap-2">
                <Clock className="w-4 h-4" />
                合計作業時間
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-center">
                <div className="text-3xl font-bold text-primary mb-2">{formatWorkTime(aggregationData.totalHours)}</div>
                <div className="text-sm text-muted-foreground">
                  {viewType === "daily" && "日別"}
                  {viewType === "weekly" && "週別"}
                  {viewType === "monthly" && "月別"}
                  の作業時間
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Category Breakdown */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base font-medium text-foreground flex items-center gap-2">
                <Calendar className="w-4 h-4" />
                カテゴリ別内訳
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {Object.entries(aggregationData.categoryBreakdown).length === 0 ? (
                  <div className="text-center text-muted-foreground py-4">この期間にはタスクがありません</div>
                ) : (
                  Object.entries(aggregationData.categoryBreakdown)
                    .sort(([, a], [, b]) => b - a) // Sort by hours descending
                    .map(([categoryId, hours]) => {
                      const percentage =
                        aggregationData.totalHours > 0 ? Math.round((hours / aggregationData.totalHours) * 100) : 0

                      return (
                        <div key={categoryId} className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <div
                              className="w-3 h-3 rounded-full"
                              style={{ backgroundColor: getCategoryColor(categoryId) }}
                            />
                            <span className="text-sm font-medium text-foreground">{getCategoryName(categoryId)}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <Badge variant="secondary" className="text-xs">
                              {percentage}%
                            </Badge>
                            <span className="text-sm text-muted-foreground min-w-[80px] text-right">
                              {formatWorkTime(hours)}
                            </span>
                          </div>
                        </div>
                      )
                    })
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Summary Stats */}
      {aggregationData && Object.keys(aggregationData.categoryBreakdown).length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base font-medium text-foreground">統計情報</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
              <div>
                <div className="text-lg font-semibold text-foreground">
                  {Object.keys(aggregationData.categoryBreakdown).length}
                </div>
                <div className="text-xs text-muted-foreground">カテゴリ数</div>
              </div>
              <div>
                <div className="text-lg font-semibold text-foreground">
                  {Math.max(...Object.values(aggregationData.categoryBreakdown)).toFixed(1)}h
                </div>
                <div className="text-xs text-muted-foreground">最大カテゴリ</div>
              </div>
              <div>
                <div className="text-lg font-semibold text-foreground">
                  {(aggregationData.totalHours / Object.keys(aggregationData.categoryBreakdown).length).toFixed(1)}h
                </div>
                <div className="text-xs text-muted-foreground">平均時間</div>
              </div>
              <div>
                <div className="text-lg font-semibold text-foreground">
                  {viewType === "daily"
                    ? aggregationData.totalHours.toFixed(1)
                    : viewType === "weekly"
                      ? (aggregationData.totalHours / 7).toFixed(1)
                      : (aggregationData.totalHours / 30).toFixed(1)}
                  h
                </div>
                <div className="text-xs text-muted-foreground">
                  {viewType === "daily" ? "日平均" : viewType === "weekly" ? "日平均" : "日平均"}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
