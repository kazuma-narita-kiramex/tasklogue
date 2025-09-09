"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Badge } from "@/components/ui/badge"
import { Plus, Edit2, Trash2, Palette, Save, X } from "lucide-react"
import { categoryService, taskService } from "@/lib/api-service"
import { taskStorage } from "@/lib/storage"
import type { Category } from "@/lib/types"

interface CategoryManagementProps {
  refreshTrigger?: number
  onCategoriesChanged?: () => void
}

const PRESET_COLORS = [
  "#0891b2", // cyan-600
  "#ec4899", // pink-500
  "#d97706", // amber-600
  "#be123c", // rose-700
  "#4b5563", // gray-600
  "#059669", // emerald-600
  "#7c3aed", // violet-600
  "#dc2626", // red-600
  "#ea580c", // orange-600
  "#0d9488", // teal-600
  "#7c2d12", // amber-900
  "#1e40af", // blue-700
]

export function CategoryManagement({ refreshTrigger, onCategoriesChanged }: CategoryManagementProps) {
  const [categories, setCategories] = useState<Category[]>([])
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false)
  const [editingCategory, setEditingCategory] = useState<Category | null>(null)
  const [newCategoryName, setNewCategoryName] = useState("")
  const [newCategoryColor, setNewCategoryColor] = useState(PRESET_COLORS[0])

  // Load categories
  useEffect(() => {
    const loadCategories = async () => {
      const allCategories = await categoryService.getAll()
      setCategories(allCategories)
    }
    loadCategories()
  }, [refreshTrigger])

  // Check if category is in use
  const isCategoryInUse = async (categoryId: string) => {
    const tasks = await taskService.getAll()
    return tasks.some((task) => task.category === categoryId)
  }

  // Handle add category
  const handleAddCategory = async () => {
    if (!newCategoryName.trim()) return

    const newCategory = await categoryService.add({
      name: newCategoryName.trim(),
      color: newCategoryColor,
    })

    if (newCategory) {
      setCategories((prev) => [...prev, newCategory])
      setNewCategoryName("")
      setNewCategoryColor(PRESET_COLORS[0])
      setIsAddDialogOpen(false)
      onCategoriesChanged?.()
    }
  }

  // Handle edit category
  const handleEditCategory = (category: Category) => {
    setEditingCategory(category)
    setNewCategoryName(category.name)
    setNewCategoryColor(category.color)
  }

  // Handle save edit
  const handleSaveEdit = async () => {
    if (!editingCategory || !newCategoryName.trim()) return

    const updatedCategory = await categoryService.update(editingCategory.id, {
      name: newCategoryName.trim(),
      color: newCategoryColor,
    })

    if (updatedCategory) {
      setCategories((prev) => prev.map((cat) => (cat.id === editingCategory.id ? updatedCategory : cat)))
      setEditingCategory(null)
      setNewCategoryName("")
      setNewCategoryColor(PRESET_COLORS[0])
      onCategoriesChanged?.()
    }
  }

  // Handle delete category
  const handleDeleteCategory = async (category: Category) => {
    const inUse = await isCategoryInUse(category.id)
    if (inUse) {
      alert("このカテゴリは使用中のため削除できません。")
      return
    }

    if (confirm(`カテゴリ「${category.name}」を削除しますか？`)) {
      const success = await categoryService.delete(category.id)
      if (success) {
        setCategories((prev) => prev.filter((cat) => cat.id !== category.id))
        onCategoriesChanged?.()
      }
    }
  }

  // Cancel edit
  const handleCancelEdit = () => {
    setEditingCategory(null)
    setNewCategoryName("")
    setNewCategoryColor(PRESET_COLORS[0])
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg font-semibold text-foreground flex items-center gap-2">
              <Palette className="w-5 h-5" />
              カテゴリ管理
            </CardTitle>
            <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
              <DialogTrigger asChild>
                <Button size="sm" className="bg-primary text-primary-foreground hover:bg-primary/90">
                  <Plus className="w-4 h-4 mr-2" />
                  新しいカテゴリ
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>新しいカテゴリを追加</DialogTitle>
                </DialogHeader>
                <div className="space-y-4 pt-4">
                  <div className="space-y-2">
                    <Label htmlFor="categoryName">カテゴリ名</Label>
                    <Input
                      id="categoryName"
                      value={newCategoryName}
                      onChange={(e) => setNewCategoryName(e.target.value)}
                      placeholder="例: デザイン"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>カラー</Label>
                    <div className="grid grid-cols-6 gap-2">
                      {PRESET_COLORS.map((color) => (
                        <button
                          key={color}
                          type="button"
                          className={`w-8 h-8 rounded-full border-2 transition-all ${
                            newCategoryColor === color ? "border-foreground scale-110" : "border-border hover:scale-105"
                          }`}
                          style={{ backgroundColor: color }}
                          onClick={() => setNewCategoryColor(color)}
                        />
                      ))}
                    </div>
                  </div>
                  <div className="flex justify-end gap-2 pt-4">
                    <Button
                      variant="outline"
                      onClick={() => {
                        setIsAddDialogOpen(false)
                        setNewCategoryName("")
                        setNewCategoryColor(PRESET_COLORS[0])
                      }}
                    >
                      キャンセル
                    </Button>
                    <Button onClick={handleAddCategory} disabled={!newCategoryName.trim()}>
                      追加
                    </Button>
                  </div>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {categories.length === 0 ? (
              <div className="text-center text-muted-foreground py-8">カテゴリがありません</div>
            ) : (
              categories.map((category) => (
                <div
                  key={category.id}
                  className="flex items-center justify-between p-3 border border-border rounded-lg"
                >
                  {editingCategory?.id === category.id ? (
                    // Edit mode
                    <div className="flex items-center gap-3 flex-1">
                      <div
                        className="w-6 h-6 rounded-full border border-border"
                        style={{ backgroundColor: newCategoryColor }}
                      />
                      <Input
                        value={newCategoryName}
                        onChange={(e) => setNewCategoryName(e.target.value)}
                        className="flex-1 max-w-xs"
                      />
                      <div className="grid grid-cols-6 gap-1">
                        {PRESET_COLORS.slice(0, 6).map((color) => (
                          <button
                            key={color}
                            type="button"
                            className={`w-6 h-6 rounded-full border transition-all ${
                              newCategoryColor === color
                                ? "border-foreground scale-110"
                                : "border-border hover:scale-105"
                            }`}
                            style={{ backgroundColor: color }}
                            onClick={() => setNewCategoryColor(color)}
                          />
                        ))}
                      </div>
                      <div className="flex items-center gap-1">
                        <Button size="sm" variant="ghost" onClick={handleSaveEdit}>
                          <Save className="w-4 h-4" />
                        </Button>
                        <Button size="sm" variant="ghost" onClick={handleCancelEdit}>
                          <X className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  ) : (
                    // View mode
                    <>
                      <div className="flex items-center gap-3">
                        <div
                          className="w-6 h-6 rounded-full border border-border"
                          style={{ backgroundColor: category.color }}
                        />
                        <span className="font-medium text-foreground">{category.name}</span>
                        {isCategoryInUse(category.name) && (
                          <Badge variant="secondary" className="text-xs">
                            使用中
                          </Badge>
                        )}
                      </div>
                      <div className="flex items-center gap-1">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => handleEditCategory(category)}
                          className="text-muted-foreground hover:text-foreground"
                        >
                          <Edit2 className="w-4 h-4" />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => handleDeleteCategory(category)}
                          className="text-muted-foreground hover:text-destructive"
                          disabled={isCategoryInUse(category.name)}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </>
                  )}
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>

      {/* Category Usage Summary */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base font-medium text-foreground">カテゴリ使用状況</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {categories.map((category) => {
              const tasks = taskStorage.getAll()
              const usageCount = tasks.filter((task) => task.category === category.name).length
              const totalHours = tasks
                .filter((task) => task.category === category.name)
                .reduce((sum, task) => sum + task.workTime, 0)

              return (
                <div key={category.id} className="flex items-center justify-between text-sm">
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full" style={{ backgroundColor: category.color }} />
                    <span className="text-foreground">{category.name}</span>
                  </div>
                  <div className="flex items-center gap-4 text-muted-foreground">
                    <span>{usageCount}タスク</span>
                    <span>{totalHours.toFixed(1)}時間</span>
                  </div>
                </div>
              )
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
