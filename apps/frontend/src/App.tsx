import { useState } from "react"
import { TaskEntryForm } from "./components/task-entry-form"
import { TaskList } from "./components/task-list"
import { TimeAggregation } from "./components/time-aggregation"
import { AnalyticsDashboard } from "./components/analytics-dashboard"
import { CategoryManagement } from "./components/category-management"
import type { Task } from "./lib/types"

function App() {
  const [refreshTrigger, setRefreshTrigger] = useState(0)

  const handleTaskAdded = (task: Task) => {
    // Trigger refresh of all components
    setRefreshTrigger((prev) => prev + 1)
  }

  const handleCategoriesChanged = () => {
    // Trigger refresh when categories are modified
    setRefreshTrigger((prev) => prev + 1)
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-card">
        <div className="container mx-auto px-4 py-4">
          <h1 className="text-2xl font-bold text-foreground">Tasklogue</h1>
          <p className="text-sm text-muted-foreground mt-1">作業記録・タスク管理アプリ</p>
        </div>
      </header>

      <main className="container mx-auto px-4 py-6">
        <div className="max-w-6xl mx-auto space-y-8">
          <section>
            <h2 className="text-xl font-semibold text-foreground mb-6">タスク記録</h2>
            <div className="flex justify-center">
              <TaskEntryForm onTaskAdded={handleTaskAdded} />
            </div>
          </section>

          <section>
            <TaskList refreshTrigger={refreshTrigger} />
          </section>

          <section>
            <h2 className="text-xl font-semibold text-foreground mb-6">作業時間集計</h2>
            <TimeAggregation refreshTrigger={refreshTrigger} />
          </section>

          <section>
            <h2 className="text-xl font-semibold text-foreground mb-6">分析ダッシュボード</h2>
            <AnalyticsDashboard refreshTrigger={refreshTrigger} />
          </section>

          <section>
            <h2 className="text-xl font-semibold text-foreground mb-6">カテゴリ管理</h2>
            <CategoryManagement refreshTrigger={refreshTrigger} onCategoriesChanged={handleCategoriesChanged} />
          </section>
        </div>
      </main>
    </div>
  )
}

export default App
