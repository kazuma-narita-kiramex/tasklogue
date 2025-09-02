package handler

import (
	"net/http"

	"github.com/gin-gonic/gin"
	"local.package/main/ent"
)

func RegisterRoutes(r *gin.Engine, client *ent.Client) {
	TodoHandler := NewTodoHandler(client)
	TodoHandler.RegisterRoutes(r)

	r.GET("/health", func(c *gin.Context) {
		c.JSON(http.StatusOK, gin.H{"status": "ok"})
	})
}
