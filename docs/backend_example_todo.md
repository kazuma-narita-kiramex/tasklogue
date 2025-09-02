# TODO CRUD API 実装手順（Ent + Atlas + Gin）

このドキュメントでは、Ent を用いて updated_at フィールドを持つ TODO エンティティを定義し、Gin を使って REST API（CRUD）として提供する手順を解説します。

対象構成：

- Golang (1.22+)
- Gin（Webフレームワーク）
- Ent（ORM & スキーマ管理）
- Atlas（マイグレーション）
- PostgreSQL
- モノレポ構成（apps/backend）

---

## 1. Todo スキーマの作成（updated_at対応）

まず、ent スキーマを定義します。

```bash
cd apps/backend
go run -mod=mod entgo.io/ent/cmd/ent new Todo
```

生成された ent/schema/todo.go を編集：

```go
package schema

import (
	"time"
	"entgo.io/ent"
	"entgo.io/ent/schema/field"
	"entgo.io/ent/schema/mixin"
)

// UpdatedAtMixin defines an updated_at timestamp that auto-updates
type UpdatedAtMixin struct {
	mixin.Schema
}

func (UpdatedAtMixin) Fields() []ent.Field {
	return []ent.Field{
		field.Time("updated_at").
			Default(time.Now).
			UpdateDefault(time.Now),
	}
}

type Todo struct {
	ent.Schema
}

func (Todo) Fields() []ent.Field {
	return append([]ent.Field{
		field.String("title").NotEmpty(),
		field.Bool("done").Default(false),
		field.Time("created_at").Default(time.Now),
	}, UpdatedAtMixin{}.Fields()...)
}
```

📝 created_at は初回作成時に保存され、updated_at は更新時に自動で上書きされます。

---

## 2. ORMコードを生成（ent generate）

```bash
ent generate ./ent/schema
```

生成されたコードは ent/ 配下に保存されます（client.go 等）。

---

## 3. マイグレーション生成（Atlas）

差分マイグレーションファイルを生成：

```bash
atlas migrate diff add_todo_updated_at \
  --dir "file://migrations" \
  --to "ent://ent/schema" \
  --dev-url "postgres://postgres:password@localhost:5432/tasklogue_dev?sslmode=disable"
```

☑️ dev-url は空のDB（cleanな dev DB）を使用してください

---

## 4. マイグレーションの適用

```bash
atlas migrate apply --env local
```

または URL 指定：

```bash
atlas migrate apply \
  --dir "file://migrations" \
  --url "postgres://postgres:password@localhost:5432/tasklogue"
```

---

## 5. Handler の実装（internal/handler/todo.go）

```go
package handler

import (
	"net/http"
	"strconv"
	"time"

	"apps/backend/ent"
	"github.com/gin-gonic/gin"
)

type TodoHandler struct {
	Client *ent.Client
}

func NewTodoHandler(client *ent.Client) *TodoHandler {
	return &TodoHandler{Client: client}
}

func (h *TodoHandler) RegisterRoutes(r *gin.Engine) {
	group := r.Group("/todos")
	group.POST("", h.Create)
	group.GET("", h.List)
	group.GET("/:id", h.Get)
	group.PUT("/:id", h.Update)
	group.DELETE("/:id", h.Delete)
}

// POST /todos
func (h *TodoHandler) Create(c *gin.Context) {
	var input struct {
		Title string `json:"title" binding:"required"`
	}

	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	todo, err := h.Client.Todo.Create().
		SetTitle(input.Title).
		Save(c.Request.Context())

	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusCreated, todo)
}

// GET /todos
func (h *TodoHandler) List(c *gin.Context) {
	todos, err := h.Client.Todo.Query().All(c.Request.Context())
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, todos)
}

// GET /todos/:id
func (h *TodoHandler) Get(c *gin.Context) {
	id, _ := strconv.Atoi(c.Param("id"))
	todo, err := h.Client.Todo.Get(c.Request.Context(), id)
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "not found"})
		return
	}
	c.JSON(http.StatusOK, todo)
}

// PUT /todos/:id
func (h *TodoHandler) Update(c *gin.Context) {
	id, _ := strconv.Atoi(c.Param("id"))

	var input struct {
		Title string `json:"title"`
		Done  bool   `json:"done"`
	}
	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	todo, err := h.Client.Todo.UpdateOneID(id).
		SetTitle(input.Title).
		SetDone(input.Done).
		Save(c.Request.Context())

	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, todo)
}

// DELETE /todos/:id
func (h *TodoHandler) Delete(c *gin.Context) {
	id, _ := strconv.Atoi(c.Param("id"))

	if err := h.Client.Todo.DeleteOneID(id).Exec(c.Request.Context()); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.Status(http.StatusNoContent)
}
```

📝 updated_at は Ent の UpdateDefault により自動更新されるので、特別な対応は不要です。

---

## 6. ルーティング登録（internal/handler/routes.go）

```go
package handler

import (
	"apps/backend/ent"
	"github.com/gin-gonic/gin"
)

func RegisterRoutes(r *gin.Engine, client *ent.Client) {
	todoHandler := NewTodoHandler(client)
	todoHandler.RegisterRoutes(r)

	r.GET("/health", func(c *gin.Context) {
		c.JSON(http.StatusOK, gin.H{"status": "ok"})
	})
}
```

---

## 7. 実行方法（例）

```bash
go build -o bin/server ./cmd/server
DATABASE_URL=postgres://postgres:password@localhost:5432/tasklogue ./bin/server
```

### curl 動作確認

- 作成（POST）：

```bash
curl -X POST http://localhost:8080/todos \
  -H "Content-Type: application/json" \
  -d '{"title": "買い物に行く"}'
```

- 更新（PUT）：

```bash
curl -X PUT http://localhost:8080/todos/1 \
  -H "Content-Type: application/json" \
  -d '{"title": "郵便局に行く", "done": true}'
```

レスポンスに updated_at が含まれていることを確認してください。

---

## まとめ

| 項目               | 対応内容                               |
|--------------------|----------------------------------------|
| スキーマ定義        | created_at + updated_at を保持          |
| マイグレーション     | Atlas で差分生成 + 適用                  |
| API 機能           | Create / List / Get / Update / Delete 全対応 |
| updated_at 調整    | Ent の UpdateDefault() による自動更新     |

---

## 補足リンク

- Ent Docs: https://entgo.io/docs/
- Gin Docs: https://gin-gonic.com/docs/
- Atlas Docs: https://atlasgo.io/
