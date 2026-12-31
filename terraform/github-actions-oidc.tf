
# Proveedor OIDC de GitHub Actions
resource "aws_iam_openid_connect_provider" "github" {
  url = "https://token.actions.githubusercontent.com"

  client_id_list = [
    "sts.amazonaws.com"
  ]
}

# Rol exclusivo para GitHub Actions
resource "aws_iam_role" "github_actions" {
  name = "${var.project_name}-github-actions-role"

  assume_role_policy = jsonencode({
    Version = "2012-10-17"

    Statement = [
      {
        Effect = "Allow"

        Principal = {
          Federated = aws_iam_openid_connect_provider.github.arn
        }

        Action = "sts:AssumeRoleWithWebIdentity"

        Condition = {
          StringEquals = {
            "token.actions.githubusercontent.com:aud" = "sts.amazonaws.com"
            "token.actions.githubusercontent.com:sub" = "repo:ntsec7@145757419/Cloud_Computing_Practicas@1406851766:ref:refs/heads/main"
          }
        }
      }
    ]
  })
}

# Permisos para auditar Terraform y desplegar mediante SSM
resource "aws_iam_role_policy" "github_actions_deploy" {
  name = "${var.project_name}-github-actions-deploy"
  role = aws_iam_role.github_actions.id

  policy = jsonencode({
    Version = "2012-10-17"

    Statement = [
      # Acceso al estado remoto y al archivo de bloqueo de Terraform
      {
        Sid    = "TerraformStateAccess"
        Effect = "Allow"

        Action = [
          "s3:GetBucketLocation",
          "s3:ListBucket"
        ]

        Resource = "arn:aws:s3:::trivial-quiz-terraform-state-ntsec7-2026"
      },
      {
        Sid    = "TerraformStateObjects"
        Effect = "Allow"

        Action = [
          "s3:GetObject",
          "s3:PutObject",
          "s3:DeleteObject"
        ]

        Resource = [
          "arn:aws:s3:::trivial-quiz-terraform-state-ntsec7-2026/trivial-quiz/terraform.tfstate",
          "arn:aws:s3:::trivial-quiz-terraform-state-ntsec7-2026/trivial-quiz/terraform.tfstate.tflock"
        ]
      },

      # Consultar recursos EC2 y red
      {
        Sid    = "ReadEC2AndNetwork"
        Effect = "Allow"

        Action = [
          "ec2:DescribeAvailabilityZones",
          "ec2:DescribeImages",
          "ec2:DescribeInstances",
          "ec2:DescribeVpcs",
          "ec2:DescribeSubnets",
          "ec2:DescribeInternetGateways",
          "ec2:DescribeRouteTables",
          "ec2:DescribeSecurityGroups",
          "ec2:DescribeVpcAttribute",
          "ec2:DescribeInstanceTypes",
          "ec2:DescribeTags",
          "ec2:DescribeInstanceAttribute",
          "ec2:DescribeVolumes",
          "ec2:DescribeInstanceCreditSpecifications",
        ]

        Resource = "*"
      },

      # Consultar recursos IAM administrados por Terraform
      {
        Sid    = "ReadIAMResources"
        Effect = "Allow"

        Action = [
          "iam:GetRole",
          "iam:GetRolePolicy",
          "iam:ListRolePolicies",
          "iam:ListAttachedRolePolicies",
          "iam:GetInstanceProfile",
          "iam:GetOpenIDConnectProvider",
          "iam:GetPolicy",
          "iam:GetPolicyVersion"
        ]

        Resource = "*"
      },

      # Consultar las tablas DynamoDB
      {
        Sid    = "ReadDynamoDB"
        Effect = "Allow"

        Action = [
          "dynamodb:DescribeTable",
          "dynamodb:DescribeContinuousBackups",
          "dynamodb:DescribeTimeToLive",
          "dynamodb:ListTagsOfResource"
        ]

        Resource = "*"
      },

      # Consultar el User Pool de Cognito
      {
        Sid    = "ReadCognito"
        Effect = "Allow"

        Action = [
          "cognito-idp:DescribeUserPool"
        ]

        Resource = var.cognito_user_pool_arn
      },

      # Enviar comandos a nuestra instancia EC2 mediante SSM
      {
        Sid    = "SendCommandsToApplicationEC2"
        Effect = "Allow"

        Action = [
          "ssm:SendCommand"
        ]

        Resource = [
          "arn:aws:ec2:${var.aws_region}:755611554830:instance/i-0d5753616e2b79308",
          "arn:aws:ssm:${var.aws_region}::document/AWS-RunShellScript"
        ]
      },

      # Consultar el resultado de los comandos SSM
      {
        Sid    = "ReadCommandResults"
        Effect = "Allow"

        Action = [
          "ssm:GetCommandInvocation",
          "ssm:ListCommandInvocations",
          "ssm:DescribeInstanceInformation"
        ]

        Resource = "*"
      }
    ]
  })
} 
