output "profiles_table_name" {
  description = "Nombre de la tabla de perfiles"
  value       = module.persistence.profiles_table_name
}

output "games_table_name" {
  description = "Nombre de la tabla de partidas"
  value       = module.persistence.games_table_name
}

output "game_responses_table_name" {
  description = "Nombre de la tabla de respuestas"
  value       = module.persistence.game_responses_table_name
}

output "ec2_public_ip" {
  description = "Direccion IP publica de la instancia EC2"
  value       = module.compute.public_ip
}

output "github_actions_role_arn" {
  description = "ARN del rol IAM utilizado por GitHub Actions mediante OIDC"
  value       = aws_iam_role.github_actions.arn
}
