"use client"

import { useState, useEffect, useMemo } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
} from "recharts"
import { BarChart3, PieChartIcon, TrendingUp } from "lucide-react"
import { taskService, categoryService } from "@/lib/api-service"
import type { Task, Category } from "@/lib/types"

interface AnalyticsDashboardProps {
  refreshTrigger?: number
}

export function AnalyticsDashboard({ refreshTrigger }: AnalyticsDashboardProps) {
  const [tasks, setTasks] = useState<Task[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [timeRange, setTimeRange] = useState<"7days" | "30days" | "90days">("30days")

  // Load categories
  useEffect(() => {
    const loadCategories = async () => {
      const categoryList = await categoryService.getAll()
      setCategories(categoryList)
    }
    loadCategories()
  }, [])

  // Load tasks
  useEffect(() => {
    const loadTasks = async () => {
      const allTasks = await taskService.getAll()
      setTasks(allTasks)
    }
    loadTasks()
  }, [refreshTrigger])

  // Filter tasks by time range
  const filteredTasks = useMemo(() => {
    const now = new Date()
    const daysBack = timeRange === "7days" ? 7 : timeRange === "30days" ? 30 : 90
    const cutoffDate = new Date(now.getTime() - daysBack * 24 * 60 * 60 * 1000)
    const cutoffDateStr = cutoffDate.toISOString().split("T")[0]

    return tasks.filter((task) => task.date >= cutoffDateStr)
  }, [tasks, timeRange])

  // Category distribution data for pie chart
  const categoryData = useMemo(() => {
    const categoryTotals: Record<string, number> = {}

    filteredTasks.forEach((task) => {
      categoryTotals[task.category] = (categoryTotals[task.category] || 0) + task.workTime
    })

    return Object.entries(categoryTotals)
      .map(([categoryId, hours]) => {
        const category = categories.find((cat) => cat.id === categoryId)
        return {
          name: category?.name || "未分類",
          hours: Number(hours.toFixed(1)),
          color: category?.color || "#4b5563",
        }
      })
      .sort((a, b) => b.hours - a.hours)
  }, [filteredTasks, categories])

  // Daily work time trend data for line chart
  const dailyTrendData = useMemo(() => {
    const dailyTotals: Record<string, number> = {}

    filteredTasks.forEach((task) => {
      dailyTotals[task.date] = (dailyTotals[task.date] || 0) + task.workTime
    })

    // Fill in missing dates with 0
    const now = new Date()
    const daysBack = timeRange === "7days" ? 7 : timeRange === "30days" ? 30 : 90
    const data = []

    for (let i = daysBack - 1; i >= 0; i--) {
      const date = new Date(now.getTime() - i * 24 * 60 * 60 * 1000)
      const dateStr = date.toISOString().split("T")[0]
      const dayName = date.toLocaleDateString("ja-JP", { weekday: "short" })
      const monthDay = date.toLocaleDateString("ja-JP", { month: "numeric", day: "numeric" })

      data.push({
        date: dateStr,
        label: timeRange === "7days" ? dayName : monthDay,
        hours: Number((dailyTotals[dateStr] || 0).toFixed(1)),
      })
    }

    return data
  }, [filteredTasks, timeRange])

  // Category comparison data for bar chart
  const categoryComparisonData = useMemo(() => {
    return categoryData.map((item) => ({
      category: item.name,
      hours: item.hours,
      fill: item.color,
    }))
  }, [categoryData])

  // Summary statistics
  const stats = useMemo(() => {
    const totalHours = filteredTasks.reduce((sum, task) => sum + task.workTime, 0)
    const totalTasks = filteredTasks.length
    const uniqueDays = new Set(filteredTasks.map((task) => task.date)).size
    const avgHoursPerDay = uniqueDays > 0 ? totalHours / uniqueDays : 0
    const avgHoursPerTask = totalTasks > 0 ? totalHours / totalTasks : 0

    return {
      totalHours,
      totalTasks,
      uniqueDays,
      avgHoursPerDay,
      avgHoursPerTask,
    }
  }, [filteredTasks])

  const formatWorkTime = (hours: number) => {
    const wholeHours = Math.floor(hours)
    const minutes = Math.round((hours - wholeHours) * 60)
    if (minutes === 0) return `${wholeHours}h`
    return `${wholeHours}h${minutes}m`
  }

  const getTimeRangeLabel = (range: string) => {
    switch (range) {
      case "7days":
        return "過去7日間"
      case "30days":
        return "過去30日間"
      case "90days":
        return "過去90日間"
      default:
        return "過去30日間"
    }
  }

  return (
    <div className="space-y-6">
      {/* Controls */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg font-semibold text-foreground flex items-center gap-2">
            <BarChart3 className="w-5 h-5" />
            分析ダッシュボード
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium text-foreground">期間</label>
              <Select value={timeRange} onValueChange={(value: "7days" | "30days" | "90days") => setTimeRange(value)}>
                <SelectTrigger className="w-[180px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="7days">過去7日間</SelectItem>
                  <SelectItem value="30days">過去30日間</SelectItem>
                  <SelectItem value="90days">過去90日間</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="text-sm text-muted-foreground">{getTimeRangeLabel(timeRange)}のデータを表示中</div>
          </div>
        </CardContent>
      </Card>

      {/* Summary Stats */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <Card>
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-primary">{formatWorkTime(stats.totalHours)}</div>
            <div className="text-xs text-muted-foreground">総作業時間</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-secondary">{stats.totalTasks}</div>
            <div className="text-xs text-muted-foreground">総タスク数</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-accent">{stats.uniqueDays}</div>
            <div className="text-xs text-muted-foreground">作業日数</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-chart-3">{formatWorkTime(stats.avgHoursPerDay)}</div>
            <div className="text-xs text-muted-foreground">日平均時間</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-chart-4">{formatWorkTime(stats.avgHoursPerTask)}</div>
            <div className="text-xs text-muted-foreground">タスク平均時間</div>
          </CardContent>
        </Card>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Category Distribution Pie Chart */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base font-medium text-foreground flex items-center gap-2">
              <PieChartIcon className="w-4 h-4" />
              カテゴリ別作業時間分布
            </CardTitle>
          </CardHeader>
          <CardContent>
            {categoryData.length > 0 ? (
              <div className="space-y-4">
                <ResponsiveContainer width="100%" height={200}>
                  <PieChart>
                    <Pie
                      data={categoryData}
                      cx="50%"
                      cy="50%"
                      innerRadius={40}
                      outerRadius={80}
                      paddingAngle={2}
                      dataKey="hours"
                    >
                      {categoryData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value) => [formatWorkTime(Number(value)), "作業時間"]} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="space-y-2">
                  {categoryData.map((item) => (
                    <div key={item.name} className="flex items-center justify-between text-sm">
                      <div className="flex items-center gap-2">
                        <div className="w-3 h-3 rounded-full" style={{ backgroundColor: item.color }} />
                        <span className="text-foreground">{item.name}</span>
                      </div>
                      <Badge variant="secondary">{formatWorkTime(item.hours)}</Badge>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="text-center text-muted-foreground py-8">この期間にはデータがありません</div>
            )}
          </CardContent>
        </Card>

        {/* Category Comparison Bar Chart */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base font-medium text-foreground flex items-center gap-2">
              <BarChart3 className="w-4 h-4" />
              カテゴリ別比較
            </CardTitle>
          </CardHeader>
          <CardContent>
            {categoryComparisonData.length > 0 ? (
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={categoryComparisonData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                  <XAxis
                    dataKey="category"
                    tick={{ fontSize: 12 }}
                    interval={0}
                    angle={-45}
                    textAnchor="end"
                    height={80}
                  />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip formatter={(value) => [formatWorkTime(Number(value)), "作業時間"]} />
                  <Bar dataKey="hours" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="text-center text-muted-foreground py-8">この期間にはデータがありません</div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Daily Trend Line Chart */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base font-medium text-foreground flex items-center gap-2">
            <TrendingUp className="w-4 h-4" />
            日別作業時間推移
          </CardTitle>
        </CardHeader>
        <CardContent>
          {dailyTrendData.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={dailyTrendData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                <XAxis dataKey="label" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip
                  formatter={(value) => [formatWorkTime(Number(value)), "作業時間"]}
                  labelFormatter={(label, payload) => {
                    if (payload && payload[0]) {
                      const data = payload[0].payload
                      return new Date(data.date).toLocaleDateString("ja-JP", {
                        year: "numeric",
                        month: "short",
                        day: "numeric",
                        weekday: "short",
                      })
                    }
                    return label
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="hours"
                  stroke="hsl(var(--primary))"
                  strokeWidth={2}
                  dot={{ fill: "hsl(var(--primary))", strokeWidth: 2, r: 4 }}
                  activeDot={{ r: 6, stroke: "hsl(var(--primary))", strokeWidth: 2 }}
                />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div className="text-center text-muted-foreground py-8">この期間にはデータがありません</div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
