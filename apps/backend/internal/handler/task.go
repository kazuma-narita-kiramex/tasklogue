package handler

import (
	"net/http"
	"strconv"
	"time"

	"github.com/gin-gonic/gin"
	"local.package/main/ent"
	"local.package/main/ent/task"
)

type TaskHandler struct {
	Client *ent.Client
}

func NewTaskHandler(client *ent.Client) *TaskHandler {
	return &TaskHandler{Client: client}
}

func (h *TaskHandler) RegisterRoutes(r *gin.Engine) {
	group := r.Group("/tasks")
	group.POST("", h.Create)
	group.GET("", h.List)
	group.GET("/:id", h.Get)
	group.PUT("/:id", h.Update)
	group.DELETE("/:id", h.Delete)
}

func (h *TaskHandler) Create(c *gin.Context) {
	var input struct {
		CategoryID int       `json:"category_id"`
		WorkDate   time.Time `json:"work_date"`
		TaskName   string    `json:"task_name"`
		WorkHours  float64   `json:"work_hours"`
		Memo       string    `json:"memo"`
	}
	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	task, err := h.Client.Task.Create().
		SetCategoryID(input.CategoryID).
		SetWorkDate(input.WorkDate).
		SetTaskName(input.TaskName).
		SetWorkHours(input.WorkHours).
		SetMemo(input.Memo).
		Save(c.Request.Context())
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusCreated, task)
}

func (h *TaskHandler) List(c *gin.Context) {
	query := h.Client.Task.Query()

	// Filter by work_date range if provided
	workDateFrom := c.Query("work_date_from")
	workDateTo := c.Query("work_date_to")

	if workDateFrom != "" {
		if parsedDate, err := time.Parse("2006-01-02", workDateFrom); err == nil {
			query = query.Where(task.WorkDateGTE(parsedDate))
		}
	}

	if workDateTo != "" {
		if parsedDate, err := time.Parse("2006-01-02", workDateTo); err == nil {
			// Add 1 day to include the end date
			parsedDate = parsedDate.AddDate(0, 0, 1)
			query = query.Where(task.WorkDateLT(parsedDate))
		}
	}

	// Filter by single work_date if provided (for backward compatibility)
	if workDate := c.Query("work_date"); workDate != "" {
		if parsedDate, err := time.Parse("2006-01-02", workDate); err == nil {
			query = query.Where(task.WorkDateEQ(parsedDate))
		}
	}

	// Filter by category_id if provided
	if categoryIDStr := c.Query("category_id"); categoryIDStr != "" {
		if categoryID, err := strconv.Atoi(categoryIDStr); err == nil {
			query = query.Where(task.CategoryIDEQ(categoryID))
		}
	}

	tasks, err := query.Order(ent.Asc(task.FieldID)).All(c.Request.Context())
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, tasks)
}

func (h *TaskHandler) Get(c *gin.Context) {
	id, _ := strconv.Atoi(c.Param("id"))
	task, err := h.Client.Task.Get(c.Request.Context(), id)
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "not found"})
		return
	}
	c.JSON(http.StatusOK, task)
}

func (h *TaskHandler) Update(c *gin.Context) {
	id, _ := strconv.Atoi(c.Param("id"))
	var input struct {
		CategoryID int       `json:"category_id"`
		WorkDate   time.Time `json:"work_date"`
		TaskName   string    `json:"task_name"`
		WorkHours  float64   `json:"work_hours"`
		Memo       string    `json:"memo"`
	}
	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	task, err := h.Client.Task.UpdateOneID(id).
		SetCategoryID(input.CategoryID).
		SetWorkDate(input.WorkDate).
		SetTaskName(input.TaskName).
		SetWorkHours(input.WorkHours).
		SetMemo(input.Memo).
		Save(c.Request.Context())
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, task)
}

func (h *TaskHandler) Delete(c *gin.Context) {
	id, _ := strconv.Atoi(c.Param("id"))
	if err := h.Client.Task.DeleteOneID(id).Exec(c.Request.Context()); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.Status(http.StatusNoContent)
}
