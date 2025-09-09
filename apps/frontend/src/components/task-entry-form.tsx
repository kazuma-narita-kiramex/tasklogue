"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { taskService, categoryService } from "@/lib/api-service"
import type { Task, Category } from "@/lib/types"

interface TaskEntryFormProps {
  onTaskAdded?: (task: Task) => void
}

export function TaskEntryForm({ onTaskAdded }: TaskEntryFormProps) {
  const [formData, setFormData] = useState({
    date: new Date().toISOString().split("T")[0], // Today's date in YYYY-MM-DD format
    taskName: "",
    category: "",
    workTime: "",
    memo: "",
  })

  const [isSubmitting, setIsSubmitting] = useState(false)
  const [categories, setCategories] = useState<Category[]>([])

  useEffect(() => {
    const loadCategories = async () => {
      const categoryList = await categoryService.getAll()
      setCategories(categoryList)
    }
    loadCategories()
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!formData.taskName.trim() || !formData.category || !formData.workTime) {
      return
    }

    setIsSubmitting(true)

    try {
      const newTask = await taskService.add({
        date: formData.date,
        taskName: formData.taskName.trim(),
        category: formData.category,
        workTime: Number.parseFloat(formData.workTime),
        memo: formData.memo.trim() || undefined,
      })

      if (newTask) {
        // Reset form
        setFormData({
          date: new Date().toISOString().split("T")[0],
          taskName: "",
          category: "",
          workTime: "",
          memo: "",
        })

        onTaskAdded?.(newTask)
      }
    } catch (error) {
      console.error("Failed to add task:", error)
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleWorkTimeChange = (value: string) => {
    // Allow decimal numbers (e.g., 2.5 for 2h 30m)
    if (value === "" || /^\d*\.?\d*$/.test(value)) {
      setFormData({ ...formData, workTime: value })
    }
  }

  return (
    <Card className="w-full max-w-2xl">
      <CardHeader>
        <CardTitle className="text-lg font-semibold text-foreground">新しいタスクを記録</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Work Date */}
            <div className="space-y-2">
              <Label htmlFor="date" className="text-sm font-medium text-foreground">
                作業日
              </Label>
              <Input
                id="date"
                type="date"
                value={formData.date}
                onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                className="w-full"
                required
              />
            </div>

            {/* Work Time */}
            <div className="space-y-2">
              <Label htmlFor="workTime" className="text-sm font-medium text-foreground">
                作業時間 (時間)
              </Label>
              <Input
                id="workTime"
                type="text"
                placeholder="例: 2.5 (2時間30分)"
                value={formData.workTime}
                onChange={(e) => handleWorkTimeChange(e.target.value)}
                className="w-full"
                required
              />
            </div>
          </div>

          {/* Task Name */}
          <div className="space-y-2">
            <Label htmlFor="taskName" className="text-sm font-medium text-foreground">
              作業名
            </Label>
            <Input
              id="taskName"
              type="text"
              placeholder="例: API設計調整"
              value={formData.taskName}
              onChange={(e) => setFormData({ ...formData, taskName: e.target.value })}
              className="w-full"
              required
            />
          </div>

          {/* Category */}
          <div className="space-y-2">
            <Label htmlFor="category" className="text-sm font-medium text-foreground">
              カテゴリ
            </Label>
            <Select
              value={formData.category}
              onValueChange={(value) => setFormData({ ...formData, category: value })}
              required
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder="カテゴリを選択してください" />
              </SelectTrigger>
              <SelectContent>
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

          {/* Memo */}
          <div className="space-y-2">
            <Label htmlFor="memo" className="text-sm font-medium text-foreground">
              メモ (任意)
            </Label>
            <Textarea
              id="memo"
              placeholder="例: エンドポイント整理"
              value={formData.memo}
              onChange={(e) => setFormData({ ...formData, memo: e.target.value })}
              className="w-full min-h-[80px] resize-none"
            />
          </div>

          {/* Submit Button */}
          <div className="pt-4">
            <Button
              type="submit"
              disabled={isSubmitting || !formData.taskName.trim() || !formData.category || !formData.workTime}
              className="w-full bg-primary text-primary-foreground hover:bg-primary/90"
            >
              {isSubmitting ? "記録中..." : "タスクを記録"}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  )
}
