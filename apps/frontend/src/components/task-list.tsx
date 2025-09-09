"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { Trash2, Calendar, Clock } from "lucide-react"
import { taskService, categoryService } from "@/lib/api-service"
import type { Task, Category } from "@/lib/types"
import type { DateFilterMode } from "@/lib/date-filter"
import { TaskEditDialog } from "./task-edit-dialog"

// Date utility functions
const getWeekStart = (date: Date): Date => {
  const d = new Date(date)
  const day = d.getDay()
  const diff = d.getDate() - day + (day === 0 ? -6 : 1) // Monday as start of week
  return new Date(d.setDate(diff))
}

const getWeekEnd = (date: Date): Date => {
  const end = new Date(date)
  end.setDate(date.getDate() + 6)
  return end
}

const getMonthEnd = (date: Date): Date => {
  return new Date(date.getFullYear(), date.getMonth() + 1, 0)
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

interface TaskListProps {
  refreshTrigger?: number
}

export function TaskList({ refreshTrigger }: TaskListProps) {
  const [tasks, setTasks] = useState<Task[]>([])
  const [filteredTasks, setFilteredTasks] = useState<Task[]>([])
  const [dateFilterMode, setDateFilterMode] = useState<DateFilterMode>("weekly")
  const [selectedPeriod, setSelectedPeriod] = useState("")
  const [filterCategory, setFilterCategory] = useState("all")
  const [sortBy, setSortBy] = useState<"date" | "category" | "workTime">("date")
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc")
  const [categories, setCategories] = useState<Category[]>([])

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
    const options = getPeriodOptions(dateFilterMode)
    if (options.length > 0 && !selectedPeriod) {
      setSelectedPeriod(options[0].value)
    }
  }, [dateFilterMode, selectedPeriod])

  // Load tasks from API with filters
  useEffect(() => {
    const loadTasks = async () => {
      const filters: {
        workDate?: string;
        workDateFrom?: string;
        workDateTo?: string;
        categoryId?: string
      } = {}

      // Apply date filter based on mode
      if (selectedPeriod) {
        if (dateFilterMode === "daily") {
          filters.workDate = selectedPeriod
        } else if (dateFilterMode === "weekly") {
          const weekStart = new Date(selectedPeriod)
          const weekEnd = getWeekEnd(weekStart)
          filters.workDateFrom = weekStart.toISOString().split('T')[0]
          filters.workDateTo = weekEnd.toISOString().split('T')[0]
        } else if (dateFilterMode === "monthly") {
          const monthStart = new Date(selectedPeriod + "-01")
          const monthEnd = getMonthEnd(monthStart)
          filters.workDateFrom = monthStart.toISOString().split('T')[0]
          filters.workDateTo = monthEnd.toISOString().split('T')[0]
        }
      }

      if (filterCategory !== "all") {
        filters.categoryId = filterCategory
      }

      const filteredTasks = await taskService.getAll(filters)
      setTasks(filteredTasks)
    }
    loadTasks()
  }, [refreshTrigger, dateFilterMode, selectedPeriod, filterCategory])

  // Apply sorting only (filtering is now done on backend)
  useEffect(() => {
    let filtered = [...tasks]

    // Apply sorting
    filtered.sort((a, b) => {
      let comparison = 0

      switch (sortBy) {
        case "date":
          comparison = new Date(a.date).getTime() - new Date(b.date).getTime()
          break
        case "category":
          comparison = a.category.localeCompare(b.category)
          break
        case "workTime":
          comparison = a.workTime - b.workTime
          break
      }

      return sortOrder === "asc" ? comparison : -comparison
    })

    setFilteredTasks(filtered)
  }, [tasks, sortBy, sortOrder])

  const handleDeleteTask = async (taskId: string) => {
    if (confirm("このタスクを削除しますか？")) {
      const success = await taskService.delete(taskId)
      if (success) {
        setTasks((prev) => prev.filter((task) => task.id !== taskId))
      }
    }
  }

  const handleTaskUpdated = (updatedTask: Task) => {
    setTasks((prev) => prev.map((task) => (task.id === updatedTask.id ? updatedTask : task)))
  }

  const getCategoryColor = (categoryId: string) => {
    const category = categories.find((cat) => cat.id === categoryId)
    return category?.color || "#4b5563"
  }

  const getCategoryName = (categoryId: string) => {
    const category = categories.find((cat) => cat.id === categoryId)
    return category?.name || "未分類"
  }

  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    return date.toLocaleDateString("ja-JP", {
      year: "numeric",
      month: "short",
      day: "numeric",
      weekday: "short",
    })
  }

  const formatWorkTime = (hours: number) => {
    const wholeHours = Math.floor(hours)
    const minutes = Math.round((hours - wholeHours) * 60)

    if (minutes === 0) {
      return `${wholeHours}時間`
    }
    return `${wholeHours}時間${minutes}分`
  }

  const getTotalHours = () => {
    return filteredTasks.reduce((total, task) => total + task.workTime, 0)
  }

  return (
    <div className="space-y-6">
      {/* Filters and Controls */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg font-semibold text-foreground">タスク一覧</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-5 gap-4 mb-4">
            {/* Date Filter Mode */}
            <div className="space-y-2">
              <Label htmlFor="dateFilterMode" className="text-sm font-medium text-foreground">
                集計期間
              </Label>
              <Select value={dateFilterMode} onValueChange={(value: DateFilterMode) => setDateFilterMode(value)}>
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
                  {getPeriodOptions(dateFilterMode).map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Category Filter */}
            <div className="space-y-2">
              <Label htmlFor="filterCategory" className="text-sm font-medium text-foreground">
                カテゴリ
              </Label>
              <Select value={filterCategory} onValueChange={setFilterCategory}>
                <SelectTrigger>
                  <SelectValue placeholder="すべて" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">すべて</SelectItem>
                  {categories.map((category) => (
                    <SelectItem key={category.id} value={category.id}>
                      <div className="flex items-center gap-2">
                        <div className="w-3 h-3 rounded-full" style={{ backgroundColor: category.color }} />
                        {category.name}
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Sort By */}
            <div className="space-y-2">
              <Label htmlFor="sortBy" className="text-sm font-medium text-foreground">
                並び順
              </Label>
              <Select value={sortBy} onValueChange={(value: "date" | "category" | "workTime") => setSortBy(value)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="date">日付順</SelectItem>
                  <SelectItem value="category">カテゴリ順</SelectItem>
                  <SelectItem value="workTime">作業時間順</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Sort Order */}
            <div className="space-y-2">
              <Label htmlFor="sortOrder" className="text-sm font-medium text-foreground">
                順序
              </Label>
              <Select value={sortOrder} onValueChange={(value: "asc" | "desc") => setSortOrder(value)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="desc">降順</SelectItem>
                  <SelectItem value="asc">昇順</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Summary */}
          <div className="flex items-center justify-between pt-4 border-t border-border">
            <div className="text-sm text-muted-foreground">{filteredTasks.length}件のタスク</div>
            <div className="text-sm font-medium text-foreground">合計: {formatWorkTime(getTotalHours())}</div>
          </div>
        </CardContent>
      </Card>

      {/* Task List */}
      <div className="space-y-3">
        {filteredTasks.length === 0 ? (
          <Card>
            <CardContent className="py-8">
              <div className="text-center text-muted-foreground">
                {tasks.length === 0 ? "まだタスクが記録されていません" : "条件に一致するタスクがありません"}
              </div>
            </CardContent>
          </Card>
        ) : (
          filteredTasks.map((task) => (
            <Card key={task.id} className="hover:shadow-md transition-shadow">
              <CardContent className="p-4">
                <div className="flex items-start justify-between">
                  <div className="flex-1 space-y-2">
                    {/* Task Name and Category */}
                    <div className="flex items-center gap-3">
                      <h3 className="font-medium text-foreground">{task.taskName}</h3>
                      <Badge
                        variant="secondary"
                        className="text-xs"
                        style={{
                          backgroundColor: `${getCategoryColor(task.category)}20`,
                          color: getCategoryColor(task.category),
                          borderColor: getCategoryColor(task.category),
                        }}
                      >
                        {getCategoryName(task.category)}
                      </Badge>
                    </div>

                    {/* Date and Work Time */}
                    <div className="flex items-center gap-4 text-sm text-muted-foreground">
                      <div className="flex items-center gap-1">
                        <Calendar className="w-4 h-4" />
                        {formatDate(task.date)}
                      </div>
                      <div className="flex items-center gap-1">
                        <Clock className="w-4 h-4" />
                        {formatWorkTime(task.workTime)}
                      </div>
                    </div>

                    {/* Memo */}
                    {task.memo && <p className="text-sm text-muted-foreground bg-muted p-2 rounded">{task.memo}</p>}
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-2 ml-4">
                    <TaskEditDialog task={task} onTaskUpdated={handleTaskUpdated} />
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDeleteTask(task.id)}
                      className="text-destructive hover:text-destructive hover:bg-destructive/10"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  )
}
