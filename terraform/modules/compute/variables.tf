variable "project_name" {
  description = "Nombre del proyecto"
  type        = string
}

variable "instance_type" {
  description = "Tipo de instancia EC2"
  type        = string
}

variable "key_name" {
  description = "Nombre del par de claves SSH de AWS"
  type        = string
}

variable "subnet_id" {
  description = "Identificador de la subred donde se desplegara EC2"
  type        = string
}

variable "security_group_id" {
  description = "Identificador del grupo de seguridad"
  type        = string
}

variable "profiles_table_arn" {
  description = "ARN de la tabla Profiles"
  type        = string
}

variable "games_table_arn" {
  description = "ARN de la tabla Games"
  type        = string
}

variable "game_responses_table_arn" {
  description = "ARN de la tabla GameResponses"
  type        = string
}

variable "cognito_user_pool_arn" {
  description = "ARN del User Pool de Cognito"
  type        = string
}