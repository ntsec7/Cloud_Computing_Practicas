output "instance_id" {
  description = "Identificador de la instancia EC2"
  value       = aws_instance.app.id
}

output "public_ip" {
  description = "Direccion IP publica de la instancia"
  value       = aws_instance.app.public_ip
}

output "public_dns" {
  description = "Nombre DNS publico de la instancia"
  value       = aws_instance.app.public_dns
}