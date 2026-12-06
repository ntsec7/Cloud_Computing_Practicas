
output "vpc_id" {
  description = "Identificador de la VPC"
  value       = aws_vpc.main.id
}

output "public_subnet_id" {
  description = "Identificador de la subred publica"
  value       = aws_subnet.public.id
}

output "private_subnet_id" {
  description = "Identificador de la subred privada"
  value       = aws_subnet.private.id
}

output "security_group_id" {
  description = "Identificador del grupo de seguridad"
  value       = aws_security_group.app.id
}