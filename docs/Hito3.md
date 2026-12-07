# Hito 3: Aprovisionamiento con Infraestructura como Código (IaC) y Reconciler Pattern

## 1. Introducción

En este hito se ha aprovisionado la infraestructura necesaria para desplegar la aplicación Trivial Quiz en AWS utilizando Terraform como herramienta de Infraestructura como Código (IaC).

El objetivo es definir la infraestructura de forma declarativa y modular, gestionar el estado mediante un backend remoto y comprobar el funcionamiento del patrón Reconciler mediante un experimento de detección y corrección de desviaciones (*drift*).

La infraestructura se ha desplegado en la región `eu-north-1` (Estocolmo), utilizando servicios de AWS y procurando mantener los costes reducidos. Se ha decidido usar AWS debido a su gran presencia en el mercado laboral y debido a que ya había aprendido un poco de él.

## 2. Arquitectura de la infraestructura

La infraestructura desplegada está formada por tres capas principales:

- **Red:** VPC, subred pública, subred privada, tablas de enrutamiento, Internet Gateway y grupo de seguridad.
- **Cómputo:** una instancia EC2 que ejecuta los microservicios de la aplicación mediante Docker Compose.
- **Persistencia:** tres tablas de Amazon DynamoDB para almacenar perfiles, partidas y respuestas.

Además, se utiliza Amazon Cognito para la autenticación de usuarios, reutilizando el User Pool creado en el hito anterior.

### 2.1. Descripción de los componentes

| Componente | Configuración |
|---|---|
| Región | `eu-north-1` |
| VPC | `10.0.0.0/16` |
| Subred pública | `10.0.1.0/24` |
| Subred privada | `10.0.2.0/24` |
| Cómputo | EC2 `t3.micro` |
| Sistema de contenedores | Docker y Docker Compose |
| Base de datos | Amazon DynamoDB |
| Autenticación | Amazon Cognito |

La instancia EC2 se encuentra en la subred pública y dispone de conectividad a Internet mediante un Internet Gateway. La subred privada también se crea como parte de la infraestructura, aunque no aloja servicios en este despliegue.
Se usa `t3.micro` porque es una opción económica y suficiente para las necesidades del proyecto.

El grupo de seguridad aplica restricciones de acceso: SSH y los puertos de los microservicios se limitan a la dirección IP autorizada, mientras que las reglas HTTP y HTTPS permiten el acceso correspondiente.

### 2.2. Estructura de la infraestructura

La arquitectura sigue el siguiente esquema lógico:

```text
                    Internet
                       |
                Internet Gateway
                       |
                Subred pública
                       |
                Grupo de seguridad
                       |
                  Instancia EC2
                       |
                 Docker Compose
                       |
          +------------+------------+
          |            |            |
        Login         Game       Statistics     
        :5003         :5004        :5005
          |                      
       Profile           
        :5002               
        
                       |
                  AWS DynamoDB
                       |
          +------------+------------+
          |            |            |
       Profiles      Games     GameResponses

              Amazon Cognito
           Autenticación de usuarios
```

## 3. Organización del proyecto Terraform

La infraestructura se ha organizado en módulos para separar responsabilidades y facilitar su mantenimiento.

La estructura principal es:

```text
terraform/
├── main.tf
├── variables.tf
├── outputs.tf
├── providers.tf
├── terraform.tfvars
└── modules/
    ├── network/
    │   ├── main.tf
    │   ├── variables.tf
    │   └── outputs.tf
    ├── compute/
    │   ├── main.tf
    │   ├── variables.tf
    │   └── outputs.tf
    └── persistence/
        ├── main.tf
        ├── variables.tf
        └── outputs.tf
```

Los módulos tienen las siguientes responsabilidades:

- **network:** crea la VPC, las subredes públicas y privadas, el Internet Gateway, las tablas de rutas y el grupo de seguridad.
- **compute:** crea la instancia EC2, su rol IAM y los permisos necesarios para acceder a DynamoDB y Cognito.
- **persistence:** crea las tablas de DynamoDB utilizadas por la aplicación.

Los archivos principales del directorio raíz coordinan los módulos, declaran las variables, configuran el proveedor AWS y definen las salidas.

## 4. Gestión del estado remoto y seguridad

### 4.1. Backend remoto

Terraform utiliza un backend remoto de tipo S3 para almacenar el archivo de estado (`terraform.tfstate`).

Se ha configurado:

- Almacenamiento del estado en un bucket S3.
- Cifrado del estado en reposo.
- Versionado del bucket para conservar versiones anteriores.
- Bloqueo del estado mediante `use_lockfile = true`, evitando modificaciones concurrentes durante las operaciones de Terraform.

Esta configuración permite mantener el estado fuera del equipo local y reducir el riesgo de corrupción o conflictos.

### 4.2. Gestión de credenciales y variables

Las credenciales de AWS se gestionan mediante la configuración local de AWS CLI, sin incluir claves de acceso en el código Terraform.

Los valores de configuración específicos del despliegue se proporcionan mediante `terraform.tfvars`, pudiendo ver un ejemplo de su estructura en `terraform.tfvars.example`.

### 4.3. Permisos IAM

La instancia EC2 utiliza un rol IAM asociado mediante un perfil de instancia.

Este rol proporciona los permisos necesarios para que los microservicios accedan a las tablas DynamoDB y realicen las operaciones administrativas de Cognito requeridas por la aplicación, evitando almacenar claves de AWS dentro de los contenedores.

## 5. Despliegue de la infraestructura

Para inicializar Terraform y descargar los proveedores necesarios se ejecuta:

```powershell
terraform init
```

Para comprobar que la configuración es válida:

```powershell
terraform validate
```

Para revisar los cambios que se aplicarán:

```powershell
terraform plan
```

Finalmente, se crea la infraestructura con:

```powershell
terraform apply
```

Tras confirmar la operación, Terraform aprovisiona los recursos definidos en los módulos.

**Evidencias del despliegue:**

- Instancia EC2 creada y en ejecución: 
![Instancia de EC2](../img/hito3/EC2_Instancia.PNG)
- Tablas DynamoDB: 
![Tablas de DynamoDB](../img/hito3/TablasDynamoDB.PNG)
- VPC:
![VPC](../img/hito3/VPC.PNG)

## 6. Despliegue y comprobación de la aplicación

La instancia EC2 ejecuta los microservicios de Trivial Quiz mediante Docker Compose.

Los servicios desplegados son:

| Microservicio | Puerto |
|---|---:|
| Profile | 5002 |
| Login | 5003 |
| Game | 5004 |
| Statistics | 5005 |

La instancia utiliza Docker para ejecutar los contenedores y se comunica con DynamoDB y Cognito mediante los servicios de AWS.

Se realizaron pruebas de los distintos endpoints utilizando Postman, comprobando el funcionamiento de las operaciones de autenticación, perfiles, partidas y estadísticas.

**Evidencias:**

- Contenedores activos: 
![Contenedores activos](../img/hito3/MicroserviciosActivos.PNG)

## 7. Experimento del Reconciler Pattern

El patrón Reconciler consiste en comparar el estado real de la infraestructura con el estado deseado definido en el código y corregir las diferencias detectadas.

Para comprobar su funcionamiento se realizó un experimento de modificación manual de un recurso gestionado por Terraform.

### 7.1. Estado deseado

Inicialmente, la instancia EC2 se encontraba configurada según la definición de Terraform.

Su configuración incluía las etiquetas:

- `Name = trivial-quiz-ec2`
- `Project = trivial-quiz`

Este estado representa la configuración deseada.

### 7.2. Inducción de drift

Para provocar una desviación de configuración, se accedió a la consola web de AWS y se añadió manualmente a la instancia EC2 una etiqueta adicional:

- `DriftTest = manual`

Esta modificación se realizó directamente desde AWS, sin modificar los archivos de Terraform.

### 7.3. Detección del drift

A continuación, se ejecutó:

```powershell
terraform plan
```

Terraform comparó la configuración declarada con el estado real de AWS y detectó que existía una etiqueta que no estaba definida en el código.

En la salida se observó que la etiqueta `DriftTest` se eliminaría para volver a la configuración declarada.

El plan indicó:

```text
Plan: 0 to add, 1 to change, 0 to destroy.
```

Esto demuestra que Terraform detectó correctamente la desviación.

**Evidencia:** 
![Drift detectado](../img/hito3/DetectionDriftTerraform.PNG)

### 7.4. Reconciliación

Una vez detectada la desviación, se ejecutó:

```powershell
terraform apply
```

Tras confirmar la operación, Terraform eliminó la etiqueta añadida manualmente en AWS, restaurando el estado deseado definido en el código.

### 7.5. Verificación del estado final

Por último, se volvió a ejecutar:

```powershell
terraform plan
```

El resultado fue:

```text
No changes. Your infrastructure matches the configuration.
```

Esto confirma que el estado real de la infraestructura vuelve a coincidir con el estado deseado.

**Evidencia:** 
![Sin cambios](../img/hito3/ReconciliacionCompletada.PNG)

## 8. Destrucción de la infraestructura (Teardown Verification)

Para evitar que los recursos de AWS permanezcan activos generando costes una vez finalizadas las pruebas, se comprobó primero qué recursos serían eliminados mediante:

```powershell
terraform plan -destroy
```

Después se ejecutó:

```powershell
terraform destroy
```

Tras confirmar la operación, Terraform eliminó los recursos gestionados por la configuración.

El resultado fue:

```text
Destroy complete! Resources: 16 destroyed.
```

Posteriormente, se ejecutó:

```powershell
terraform state list
```

El comando no devolvió recursos, comprobando que el estado de Terraform quedó vacío.

El bucket S3 utilizado como backend remoto se conservó, ya que se creó manualmente y no forma parte de los recursos gestionados por esta configuración. También se conservaron el User Pool de Cognito y el par de claves EC2, creados fuera de Terraform.

**Evidencias:**

- Plan de destrucción:
![Plan de destrucción](../img/hito3/PlanDestroy.PNG)
- Destrucción completada: 
![Destrucción](../img/hito3/TerraformDestroy.PNG)
- Estado de Terraform vacío:
![Contenedores activos](../img/hito3/EstadoVacio.PNG)

## 9. Conclusiones

En este hito se ha conseguido aprovisionar de forma declarativa y modular la infraestructura necesaria para ejecutar Trivial Quiz en AWS mediante Terraform.

Se han separado las responsabilidades en módulos de red, cómputo y persistencia, y se ha configurado un backend remoto S3 con bloqueo del estado.

El experimento realizado demuestra el funcionamiento del patrón Reconciler: Terraform detectó una modificación manual en la infraestructura, identificó la diferencia respecto al estado deseado y la corrigió mediante `terraform apply`.

Finalmente, se verificó la destrucción de los recursos gestionados por Terraform, evitando mantener infraestructura activa innecesariamente y reduciendo así los posibles costes asociados al despliegue.
