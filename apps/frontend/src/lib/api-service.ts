import { api } from "@/api/client"
import type { Task, Category } from "./types"

// Task API operations
export const taskService = {
  async getAll(filters?: {
    workDate?: string;
    workDateFrom?: string;
    workDateTo?: string;
    categoryId?: string
  }): Promise<Task[]> {
    const queryParams: {
      work_date?: string;
      work_date_from?: string;
      work_date_to?: string;
      category_id?: number
    } = {}

    if (filters?.workDate) {
      queryParams.work_date = filters.workDate
    }
    if (filters?.workDateFrom) {
      queryParams.work_date_from = filters.workDateFrom
    }
    if (filters?.workDateTo) {
      queryParams.work_date_to = filters.workDateTo
    }
    if (filters?.categoryId) {
      queryParams.category_id = Number(filters.categoryId)
    }

    const { data, error } = await api.GET("/tasks", {
      params: { query: queryParams }
    })

    if (error) {
      console.error("Failed to fetch tasks:", error)
      return []
    }

    // API response to frontend Task type conversion
    return (data || []).map(task => ({
      id: String(task.id),
      date: new Date(task.work_date).toISOString().split('T')[0],
      taskName: task.task_name,
      category: task.category_id ? String(task.category_id) : '',
      workTime: task.work_hours,
      memo: task.memo || '',
      createdAt: task.created_at,
      updatedAt: task.updated_at,
    }))
  },

  async add(task: Omit<Task, "id" | "createdAt" | "updatedAt">): Promise<Task | null> {
    const { data, error } = await api.POST("/tasks", {
      body: {
        task_name: task.taskName,
        work_date: new Date(task.date).toISOString(),
        work_hours: task.workTime,
        category_id: task.category ? Number(task.category) : undefined,
        memo: task.memo || undefined,
      }
    })

    if (error) {
      console.error("Failed to create task:", error)
      return null
    }

    if (!data) return null

    return {
      id: String(data.id),
      date: new Date(data.work_date).toISOString().split('T')[0],
      taskName: data.task_name,
      category: data.category_id ? String(data.category_id) : '',
      workTime: data.work_hours,
      memo: data.memo || '',
      createdAt: data.created_at,
      updatedAt: data.updated_at,
    }
  },

  async update(id: string, updates: Partial<Omit<Task, "id" | "createdAt">>): Promise<Task | null> {
    const { data, error } = await api.PUT("/tasks/{id}", {
      params: { path: { id: Number(id) } },
      body: {
        task_name: updates.taskName,
        work_date: updates.date ? new Date(updates.date).toISOString() : undefined,
        work_hours: updates.workTime,
        category_id: updates.category ? Number(updates.category) : undefined,
        memo: updates.memo,
      }
    })

    if (error) {
      console.error("Failed to update task:", error)
      return null
    }

    if (!data) return null

    return {
      id: String(data.id),
      date: new Date(data.work_date).toISOString().split('T')[0],
      taskName: data.task_name,
      category: data.category_id ? String(data.category_id) : '',
      workTime: data.work_hours,
      memo: data.memo || '',
      createdAt: data.created_at,
      updatedAt: data.updated_at,
    }
  },

  async delete(id: string): Promise<boolean> {
    const { error } = await api.DELETE("/tasks/{id}", {
      params: { path: { id: Number(id) } }
    })

    if (error) {
      console.error("Failed to delete task:", error)
      return false
    }

    return true
  },

  async getByDate(date: string): Promise<Task[]> {
    return await this.getAll({ workDate: date })
  },

  async getByDateRange(startDate: string, endDate: string): Promise<Task[]> {
    return await this.getAll({ workDateFrom: startDate, workDateTo: endDate })
  },
}

// Category API operations
export const categoryService = {
  async getAll(): Promise<Category[]> {
    const { data, error } = await api.GET("/categories")
    if (error) {
      console.error("Failed to fetch categories:", error)
      return []
    }

    // API response to frontend Category type conversion
    return (data || []).map(category => ({
      id: String(category.id),
      name: category.name,
      color: category.color || '#3B82F6',
      createdAt: category.created_at,
    }))
  },

  async add(category: Omit<Category, "id" | "createdAt">): Promise<Category | null> {
    const { data, error } = await api.POST("/categories", {
      body: {
        name: category.name,
        color: category.color,
        is_active: true,
      }
    })

    if (error) {
      console.error("Failed to create category:", error)
      return null
    }

    if (!data) return null

    return {
      id: String(data.id),
      name: data.name,
      color: data.color || '#3B82F6',
      createdAt: data.created_at,
    }
  },

  async update(id: string, updates: Partial<Omit<Category, "id" | "createdAt">>): Promise<Category | null> {
    const { data, error } = await api.PUT("/categories/{id}", {
      params: { path: { id: Number(id) } },
      body: {
        name: updates.name,
        color: updates.color,
      }
    })

    if (error) {
      console.error("Failed to update category:", error)
      return null
    }

    if (!data) return null

    return {
      id: String(data.id),
      name: data.name,
      color: data.color || '#3B82F6',
      createdAt: data.created_at,
    }
  },

  async delete(id: string): Promise<boolean> {
    const { error } = await api.DELETE("/categories/{id}", {
      params: { path: { id: Number(id) } }
    })

    if (error) {
      console.error("Failed to delete category:", error)
      return false
    }

    return true
  },
}

// Time aggregation utilities using API data
export const timeAggregationService = {
  async getDailyTotal(date: string) {
    const tasks = await taskService.getByDate(date)
    const categoryBreakdown: Record<string, number> = {}
    let totalHours = 0

    tasks.forEach(task => {
      totalHours += task.workTime
      categoryBreakdown[task.category] = (categoryBreakdown[task.category] || 0) + task.workTime
    })

    return { date, totalHours, categoryBreakdown }
  },

  async getWeeklyTotal(weekStart: string) {
    const startDate = new Date(weekStart)
    const endDate = new Date(startDate)
    endDate.setDate(startDate.getDate() + 6)

    const tasks = await taskService.getByDateRange(weekStart, endDate.toISOString().split('T')[0])

    const categoryBreakdown: Record<string, number> = {}
    let totalHours = 0

    tasks.forEach(task => {
      totalHours += task.workTime
      categoryBreakdown[task.category] = (categoryBreakdown[task.category] || 0) + task.workTime
    })

    return { weekStart, totalHours, categoryBreakdown }
  },

  async getMonthlyTotal(month: string) {
    const [year, monthNum] = month.split('-')
    const startDate = `${year}-${monthNum}-01`
    const endDate = new Date(Number.parseInt(year), Number.parseInt(monthNum), 0).toISOString().split('T')[0]

    const tasks = await taskService.getByDateRange(startDate, endDate)

    const categoryBreakdown: Record<string, number> = {}
    let totalHours = 0

    tasks.forEach(task => {
      totalHours += task.workTime
      categoryBreakdown[task.category] = (categoryBreakdown[task.category] || 0) + task.workTime
    })

    return { month, totalHours, categoryBreakdown }
  },
}
