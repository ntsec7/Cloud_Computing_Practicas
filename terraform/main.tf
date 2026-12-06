# Obtener las zonas de disponibilidad disponibles en AWS
data "aws_availability_zones" "available" {
  state = "available"
}

module "network" {
  source = "./modules/network"

  project_name = var.project_name

  vpc_cidr            = var.vpc_cidr
  public_subnet_cidr  = var.public_subnet_cidr
  private_subnet_cidr = var.private_subnet_cidr

  availability_zone = data.aws_availability_zones.available.names[0]

  admin_cidr = var.admin_cidr
}

# Modulo encargado de crear la instancia EC2
module "compute" {
  source = "./modules/compute"

  project_name  = var.project_name
  instance_type = var.instance_type
  key_name      = var.ec2_key_name

  # Utilizar los recursos creados por el modulo de red
  subnet_id         = module.network.public_subnet_id
  security_group_id = module.network.security_group_id

  # ARN de las tablas DynamoDB
  profiles_table_arn       = module.persistence.profiles_table_arn
  games_table_arn          = module.persistence.games_table_arn
  game_responses_table_arn = module.persistence.game_responses_table_arn

  # ARN del User Pool de Cognito
  cognito_user_pool_arn = var.cognito_user_pool_arn

}

# Modulo encargado de crear las tablas DynamoDB
module "persistence" {
  source = "./modules/persistence"

  project_name = var.project_name
}