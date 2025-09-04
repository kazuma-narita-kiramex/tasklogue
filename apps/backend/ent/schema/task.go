package schema

import (
	"time"

	"entgo.io/ent"
	"entgo.io/ent/dialect"
	"entgo.io/ent/schema/edge"
	"entgo.io/ent/schema/field"
	"entgo.io/ent/schema/index"
)

// Task holds the schema definition for the Task entity.
type Task struct {
	ent.Schema
}

// Fields of the Task.
func (Task) Fields() []ent.Field {
	return []ent.Field{
		field.Int("category_id").Optional(),
		field.Time("work_date").Default(time.Now).
			SchemaType(map[string]string{
				dialect.Postgres: "date",
			}),
		field.String("task_name").NotEmpty(),
		field.Float("work_hours").Positive().
			SchemaType(map[string]string{
				dialect.Postgres: "numeric",
			}),
		field.String("memo"),
		field.Time("created_at").Default(time.Now),
		field.Time("updated_at").Default(time.Now).
			UpdateDefault(time.Now),
	}
}

// Edges of the Task.
func (Task) Edges() []ent.Edge {
	return []ent.Edge{
		edge.From("category", Category.Type).
			Ref("tasks").Unique().
			Field("category_id"),
	}
}

func (Task) Indexes() []ent.Index {
	return []ent.Index{
		index.Fields("work_date", "category_id"),
	}
}
