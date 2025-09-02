env "local" {
  url = "postgres://postgres:password@localhost:5432/tasklogue?sslmode=disable"

  migration {
    dir = "file://migrations"
    format = "atlas"
  }
}
