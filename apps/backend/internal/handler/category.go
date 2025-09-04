package handler

import (
	"net/http"
	"strconv"

	"github.com/gin-gonic/gin"
	"local.package/main/ent"
	"local.package/main/ent/category"
)

type CategoryHandler struct {
	Client *ent.Client
}

func NewCategoryHandler(client *ent.Client) *CategoryHandler {
	return &CategoryHandler{Client: client}
}

func (h *CategoryHandler) RegisterRoutes(r *gin.Engine) {
	group := r.Group("/categories")
	group.POST("", h.Create)
	group.GET("", h.List)
	group.GET("/:id", h.Get)
	group.PUT("/:id", h.Update)
	group.DELETE("/:id", h.Delete)
}

func (h *CategoryHandler) Create(c *gin.Context) {
	var input struct {
		Name        string `json:"name" binding:"required"`
		Color       string `json:"color"`
		Description string `json:"description"`
		SortOrder   int    `json:"sort_order"`
		IsActive    bool   `json:"is_active"`
	}

	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	category, err := h.Client.Category.Create().
		SetName(input.Name).
		SetColor(input.Color).
		SetDescription(input.Description).
		SetSortOrder(input.SortOrder).
		SetIsActive(input.IsActive).
		Save(c.Request.Context())

	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusCreated, category)
}

func (h *CategoryHandler) List(c *gin.Context) {
	categories, err := h.Client.Category.Query().
		Order(ent.Asc(category.FieldSortOrder, category.FieldID)).
		All(c.Request.Context())
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, categories)
}

func (h *CategoryHandler) Get(c *gin.Context) {
	id, _ := strconv.Atoi(c.Param("id"))
	category, err := h.Client.Category.Get(c.Request.Context(), id)
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "not found"})
		return
	}
	c.JSON(http.StatusOK, category)
}

func (h *CategoryHandler) Update(c *gin.Context) {
	id, _ := strconv.Atoi(c.Param("id"))
	var input struct {
		Name        string `json:"name"`
		Color       string `json:"color"`
		Description string `json:"description"`
		SortOrder   int    `json:"sort_order"`
		IsActive    bool   `json:"is_active"`
	}
	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	category, err := h.Client.Category.UpdateOneID(id).
		SetName(input.Name).
		SetColor(input.Color).
		SetDescription(input.Description).
		SetSortOrder(input.SortOrder).
		SetIsActive(input.IsActive).
		Save(c.Request.Context())
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, category)
}

func (h *CategoryHandler) Delete(c *gin.Context) {
	id, _ := strconv.Atoi(c.Param("id"))
	if err := h.Client.Category.DeleteOneID(id).Exec(c.Request.Context()); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.Status(http.StatusNoContent)
}
