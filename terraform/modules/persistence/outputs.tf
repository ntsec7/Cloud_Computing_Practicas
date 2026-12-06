output "profiles_table_name" {
  description = "Nombre de la tabla de perfiles"
  value       = aws_dynamodb_table.profiles.name
}

output "games_table_name" {
  description = "Nombre de la tabla de partidas"
  value       = aws_dynamodb_table.games.name
}

output "game_responses_table_name" {
  description = "Nombre de la tabla de respuestas"
  value       = aws_dynamodb_table.game_responses.name
}

output "profiles_table_arn" {
  description = "ARN de la tabla de perfiles"
  value       = aws_dynamodb_table.profiles.arn
}

output "games_table_arn" {
  description = "ARN de la tabla de partidas"
  value       = aws_dynamodb_table.games.arn
}

output "game_responses_table_arn" {
  description = "ARN de la tabla de respuestas"
  value       = aws_dynamodb_table.game_responses.arn
}