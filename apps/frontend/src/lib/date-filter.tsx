"use client"

import { useEffect } from "react"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Label } from "@/components/ui/label"

export type DateFilterMode = "daily" | "weekly" | "monthly"

interface DateFilterProps {
  mode: DateFilterMode
  onModeChange: (mode: DateFilterMode) => void
  selectedPeriod: string
  onPeriodChange: (period: string) => void
  label?: string
}

// Date utility functions
const getWeekStart = (date: Date): Date => {
  const d = new Date(date)
  const day = d.getDay()
  const diff = d.getDate() - day + (day === 0 ? -6 : 1) // Monday as start of week
  return new Date(d.setDate(diff))
}

export function DateFilter({
  mode,
  onModeChange,
  selectedPeriod,
  onPeriodChange,
  label = "期間で絞り込み"
}: DateFilterProps) {
  // Generate period options based on mode
  const getPeriodOptions = () => {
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

  // Set default period when mode changes
  useEffect(() => {
    const options = getPeriodOptions()
    if (options.length > 0) {
      onPeriodChange(options[0].value)
    }
  }, [mode, onPeriodChange])

  const periodOptions = getPeriodOptions()

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="dateFilterMode" className="text-sm font-medium text-foreground">
          {label}
        </Label>
        <Select value={mode} onValueChange={onModeChange}>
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

      <div className="space-y-2">
        <Label htmlFor="selectedPeriod" className="text-sm font-medium text-foreground">
          期間
        </Label>
        <Select value={selectedPeriod} onValueChange={onPeriodChange}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {periodOptions.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </div>
  )
}
