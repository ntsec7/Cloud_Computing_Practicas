terraform {
  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 6.0"
    }
  }
  required_version = ">= 1.10.0"

  # Almacenamiento remoto del estado de Terraform
  backend "s3" {
    bucket       = "trivial-quiz-terraform-state-ntsec7-2026" # donde guardaremos el estado
    key          = "trivial-quiz/terraform.tfstate"           # ruta del archivo del estado dentro del bucket
    region       = "eu-north-1"                               # región donde está creado el bucket
    encrypt      = true                                       # solicita cifrado del estado
    use_lockfile = true                                       # activa el bloqueo nativo del estado mediante un archivo en S3
  }
}

provider "aws" {
  region = var.aws_region
}