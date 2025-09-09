import type { Task, Category, TimeAggregation } from "./types"

const STORAGE_KEYS = {
  TASKS: "tasklogue_tasks",
  CATEGORIES: "tasklogue_categories",
  SETTINGS: "tasklogue_settings",
} as const

// Default categories
const DEFAULT_CATEGORIES: Category[] = [
  { id: "1", name: "実装", color: "#0891b2", createdAt: new Date().toISOString() },
  { id: "2", name: "設計", color: "#ec4899", createdAt: new Date().toISOString() },
  { id: "3", name: "ドキュメント", color: "#d97706", createdAt: new Date().toISOString() },
  { id: "4", name: "テスト", color: "#be123c", createdAt: new Date().toISOString() },
  { id: "5", name: "レビュー", color: "#4b5563", createdAt: new Date().toISOString() },
]

// Task operations
export const taskStorage = {
  getAll(): Task[] {
    if (typeof window === "undefined") return []
    const stored = localStorage.getItem(STORAGE_KEYS.TASKS)
    return stored ? JSON.parse(stored) : []
  },

  save(tasks: Task[]): void {
    if (typeof window === "undefined") return
    localStorage.setItem(STORAGE_KEYS.TASKS, JSON.stringify(tasks))
  },

  add(task: Omit<Task, "id" | "createdAt" | "updatedAt">): Task {
    const newTask: Task = {
      ...task,
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }

    const tasks = this.getAll()
    tasks.push(newTask)
    this.save(tasks)
    return newTask
  },

  update(id: string, updates: Partial<Omit<Task, "id" | "createdAt">>): Task | null {
    const tasks = this.getAll()
    const index = tasks.findIndex((task) => task.id === id)

    if (index === -1) return null

    tasks[index] = {
      ...tasks[index],
      ...updates,
      updatedAt: new Date().toISOString(),
    }

    this.save(tasks)
    return tasks[index]
  },

  delete(id: string): boolean {
    const tasks = this.getAll()
    const filteredTasks = tasks.filter((task) => task.id !== id)

    if (filteredTasks.length === tasks.length) return false

    this.save(filteredTasks)
    return true
  },

  getByDate(date: string): Task[] {
    return this.getAll().filter((task) => task.date === date)
  },

  getByDateRange(startDate: string, endDate: string): Task[] {
    return this.getAll().filter((task) => task.date >= startDate && task.date <= endDate)
  },
}

// Category operations
export const categoryStorage = {
  getAll(): Category[] {
    if (typeof window === "undefined") return DEFAULT_CATEGORIES
    const stored = localStorage.getItem(STORAGE_KEYS.CATEGORIES)
    return stored ? JSON.parse(stored) : DEFAULT_CATEGORIES
  },

  save(categories: Category[]): void {
    if (typeof window === "undefined") return
    localStorage.setItem(STORAGE_KEYS.CATEGORIES, JSON.stringify(categories))
  },

  add(category: Omit<Category, "id" | "createdAt">): Category {
    const newCategory: Category = {
      ...category,
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
    }

    const categories = this.getAll()
    categories.push(newCategory)
    this.save(categories)
    return newCategory
  },

  update(id: string, updates: Partial<Omit<Category, "id" | "createdAt">>): Category | null {
    const categories = this.getAll()
    const index = categories.findIndex((cat) => cat.id === id)

    if (index === -1) return null

    categories[index] = { ...categories[index], ...updates }
    this.save(categories)
    return categories[index]
  },

  delete(id: string): boolean {
    const categories = this.getAll()
    const filteredCategories = categories.filter((cat) => cat.id !== id)

    if (filteredCategories.length === categories.length) return false

    this.save(filteredCategories)
    return true
  },
}

// Time aggregation utilities
export const timeAggregation = {
  getDailyTotal(date: string): TimeAggregation {
    const tasks = taskStorage.getByDate(date)
    const categoryBreakdown: Record<string, number> = {}
    let totalHours = 0

    tasks.forEach((task) => {
      totalHours += task.workTime
      categoryBreakdown[task.category] = (categoryBreakdown[task.category] || 0) + task.workTime
    })

    return { date, totalHours, categoryBreakdown }
  },

  getWeeklyTotal(weekStart: string): {
    weekStart: string
    totalHours: number
    categoryBreakdown: Record<string, number>
  } {
    const startDate = new Date(weekStart)
    const endDate = new Date(startDate)
    endDate.setDate(startDate.getDate() + 6)

    const tasks = taskStorage.getByDateRange(weekStart, endDate.toISOString().split("T")[0])

    const categoryBreakdown: Record<string, number> = {}
    let totalHours = 0

    tasks.forEach((task) => {
      totalHours += task.workTime
      categoryBreakdown[task.category] = (categoryBreakdown[task.category] || 0) + task.workTime
    })

    return { weekStart, totalHours, categoryBreakdown }
  },

  getMonthlyTotal(month: string): { month: string; totalHours: number; categoryBreakdown: Record<string, number> } {
    const [year, monthNum] = month.split("-")
    const startDate = `${year}-${monthNum}-01`
    const endDate = new Date(Number.parseInt(year), Number.parseInt(monthNum), 0).toISOString().split("T")[0]

    const tasks = taskStorage.getByDateRange(startDate, endDate)

    const categoryBreakdown: Record<string, number> = {}
    let totalHours = 0

    tasks.forEach((task) => {
      totalHours += task.workTime
      categoryBreakdown[task.category] = (categoryBreakdown[task.category] || 0) + task.workTime
    })

    return { month, totalHours, categoryBreakdown }
  },
}
