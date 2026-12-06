
variable "aws_region" {
  description = "Region de AWS donde se desplegara la infraestructura"
  type        = string
  default     = "eu-north-1"
}

variable "project_name" {
  description = "Nombre del proyecto"
  type        = string
  default     = "trivial-quiz"
}

variable "vpc_cidr" {
  description = "Rango de direcciones de la VPC"
  type        = string
  default     = "10.0.0.0/16"
}

variable "public_subnet_cidr" {
  description = "Rango de la subred publica"
  type        = string
  default     = "10.0.1.0/24"
}

variable "private_subnet_cidr" {
  description = "Rango de la subred privada"
  type        = string
  default     = "10.0.2.0/24"
}

variable "admin_cidr" {
  description = "IP publica autorizada para acceder por SSH"
  type        = string
}

variable "instance_type" {
  description = "Tipo de instancia EC2"
  type        = string
  default     = "t3.micro"
}

variable "ec2_key_name" {
  description = "Nombre del par de claves SSH creado en AWS"
  type        = string
}

variable "cognito_user_pool_arn" {
  description = "ARN del User Pool de Cognito"
  type        = string
}