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

// Todo holds the schema definition for the Todo entity.
type Todo struct {
	ent.Schema
}

// Fields of the Todo.
func (Todo) Fields() []ent.Field {
	return append([]ent.Field{
		field.String("title").NotEmpty(),
		field.Bool("done").Default(false).StructTag(`json:"done"`),
		field.Time("created_at").Default(time.Now),
	}, UpdatedAtMixin{}.Fields()...)
}

// Edges of the Todo.
func (Todo) Edges() []ent.Edge {
	return nil
}
