variable "project_name" {
  description = "Nombre del proyecto"
  type        = string
}

variable "vpc_cidr" {
  description = "Rango de direcciones de la VPC"
  type        = string
}

variable "public_subnet_cidr" {
  description = "Rango de la subred publica"
  type        = string
}

variable "private_subnet_cidr" {
  description = "Rango de la subred privada"
  type        = string
}

variable "availability_zone" {
  description = "Zona de disponibilidad"
  type        = string
}

variable "admin_cidr" {
  description = "Direccion IP publica autorizada para SSH"
  type        = string
}