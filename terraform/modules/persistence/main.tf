# Tabla de perfiles
resource "aws_dynamodb_table" "profiles" {
  name         = "Profiles"
  billing_mode = "PAY_PER_REQUEST"
  hash_key     = "user_id"

  attribute {
    name = "user_id"
    type = "S"
  }

  server_side_encryption {
    enabled = true
  }

  tags = {
    Name    = "Profiles"
    Project = var.project_name
  }
}

# Tabla de partidas
resource "aws_dynamodb_table" "games" {
  name         = "Games"
  billing_mode = "PAY_PER_REQUEST"
  hash_key     = "game_id"

  attribute {
    name = "game_id"
    type = "S"
  }

  # Clave utilizada por el indice secundario global
  attribute {
    name = "user_id"
    type = "S"
  }

  global_secondary_index {
    name = "UserIdIndex"
    key_schema {
      attribute_name = "user_id"
      key_type       = "HASH"
    }
    projection_type = "ALL"
  }

  server_side_encryption {
    enabled = true
  }

  tags = {
    Name    = "Games"
    Project = var.project_name
  }
}

# Tabla de respuestas
resource "aws_dynamodb_table" "game_responses" {
  name         = "GameResponses"
  billing_mode = "PAY_PER_REQUEST"
  hash_key     = "user_id"
  range_key    = "response_id"

  attribute {
    name = "user_id"
    type = "S"
  }

  attribute {
    name = "response_id"
    type = "S"
  }

  server_side_encryption {
    enabled = true
  }

  tags = {
    Name    = "GameResponses"
    Project = var.project_name
  }
}