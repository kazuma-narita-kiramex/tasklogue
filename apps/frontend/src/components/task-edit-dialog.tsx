"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Edit2, Save, X } from "lucide-react"
import { taskService, categoryService } from "@/lib/api-service"
import type { Task, Category } from "@/lib/types"

interface TaskEditDialogProps {
  task: Task
  onTaskUpdated?: (task: Task) => void
}

export function TaskEditDialog({ task, onTaskUpdated }: TaskEditDialogProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [categories, setCategories] = useState<Category[]>([])
  const [formData, setFormData] = useState({
    date: task.date,
    taskName: task.taskName,
    category: task.category,
    workTime: task.workTime.toString(),
    memo: task.memo || "",
  })

  // Load categories
  useEffect(() => {
    const loadCategories = async () => {
      const categoryList = await categoryService.getAll()
      setCategories(categoryList)
    }
    loadCategories()
  }, [])

  // Reset form data when task changes
  useEffect(() => {
    setFormData({
      date: task.date,
      taskName: task.taskName,
      category: task.category,
      workTime: task.workTime.toString(),
      memo: task.memo || "",
    })
  }, [task])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!formData.taskName.trim() || !formData.category || !formData.workTime) {
      return
    }

    setIsSubmitting(true)

    try {
      const updatedTask = await taskService.update(task.id, {
        date: formData.date,
        taskName: formData.taskName.trim(),
        category: formData.category,
        workTime: Number.parseFloat(formData.workTime),
        memo: formData.memo.trim() || undefined,
      })

      if (updatedTask) {
        onTaskUpdated?.(updatedTask)
        setIsOpen(false)
      }
    } catch (error) {
      console.error("Failed to update task:", error)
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

  const handleCancel = () => {
    setFormData({
      date: task.date,
      taskName: task.taskName,
      category: task.category,
      workTime: task.workTime.toString(),
      memo: task.memo || "",
    })
    setIsOpen(false)
  }

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
          <Edit2 className="h-4 w-4" />
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>タスクを編集</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Task Name */}
          <div className="space-y-2">
            <Label htmlFor="taskName" className="text-sm font-medium text-foreground">
              タスク名
            </Label>
            <Input
              id="taskName"
              placeholder="例: コードレビュー"
              value={formData.taskName}
              onChange={(e) => setFormData({ ...formData, taskName: e.target.value })}
              required
            />
          </div>

          {/* Date */}
          <div className="space-y-2">
            <Label htmlFor="date" className="text-sm font-medium text-foreground">
              作業日
            </Label>
            <Input
              id="date"
              type="date"
              value={formData.date}
              onChange={(e) => setFormData({ ...formData, date: e.target.value })}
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
              placeholder="例: 2.5"
              value={formData.workTime}
              onChange={(e) => handleWorkTimeChange(e.target.value)}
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

          {/* Action Buttons */}
          <div className="flex justify-end gap-2 pt-4">
            <Button type="button" variant="outline" onClick={handleCancel}>
              <X className="h-4 w-4 mr-2" />
              キャンセル
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting || !formData.taskName.trim() || !formData.category || !formData.workTime}
            >
              <Save className="h-4 w-4 mr-2" />
              {isSubmitting ? "保存中..." : "保存"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
