# Hito 4. Despliegue continuo, reconciliación automática y seguridad

## 1. Introducción

En este hito se ha completado la automatización del despliegue de la
aplicación Trivial Quiz en AWS y se han incorporado comprobaciones para
detectar cambios no previstos en la infraestructura. También se han
revisado distintas medidas de seguridad y aspectos relacionados con la
protección de datos.

La solución mantiene una arquitectura de bajo coste basada en una única
instancia EC2 que ejecuta los servicios de la aplicación mediante Docker
Compose.

## 2. Despliegue continuo (CD)

### 2.1. Integración con CI

El flujo de despliegue se inicia cuando se suben cambios a la rama
`main` del repositorio de GitHub. Antes de desplegar, se ejecuta el
workflow de integración continua (CI), que comprueba los servicios y el
frontend mediante sus pruebas y verificaciones correspondientes.

El workflow de CI incluye, entre otras tareas:

-   Instalación de las dependencias de los servicios.
-   Ejecución de las pruebas automatizadas de Python.
-   Comprobaciones de calidad del código.
-   Instalación de dependencias y ejecución de verificaciones del
    frontend.
-   Comprobación de los Dockerfiles.
-   Construcción de las imágenes Docker de los distintos componentes.

Las imágenes generadas se publican en GitHub Container Registry (GHCR)
cuando el evento corresponde a una subida a la rama principal. Se
etiquetan con el identificador del commit, lo que permite desplegar una
versión concreta de la aplicación.

### 2.2. Workflow de despliegue

Se ha creado un workflow de CD que se ejecuta cuando finaliza
correctamente el workflow de CI asociado a la rama `main`.

El proceso se divide en dos trabajos:

1.  **Auditoría de infraestructura:** se inicializa Terraform y se
    ejecuta un plan para comprobar si la infraestructura existente
    coincide con la configuración declarada.
2.  **Despliegue de la aplicación:** si la auditoría termina
    correctamente, GitHub Actions envía una orden a la instancia EC2
    mediante AWS Systems Manager (SSM).

Durante el despliegue, la instancia descarga las imágenes
correspondientes al commit que ha superado las comprobaciones y
actualiza los contenedores mediante Docker Compose. Se utiliza el
archivo `compose.aws.yaml` para definir los servicios y sus imágenes.

La configuración sensible de cada servicio se mantiene en archivos
`.env.aws` almacenados en la instancia EC2. Estos archivos no se
incluyen en el repositorio (aunque se añaden ejemplos `.env.aws.example`) ni se sustituyen durante el despliegue.

El uso del identificador del commit permite relacionar la versión
desplegada con el código que ha superado CI. La instancia se administra
mediante SSM, por lo que el workflow no necesita conectarse por SSH para
ejecutar el despliegue.

**Consideración sobre disponibilidad:** la aplicación se ejecuta en una
única instancia EC2. La actualización de los contenedores puede producir
una interrupción breve mientras se sustituyen los servicios. Por tanto,
esta solución automatiza el despliegue, pero no proporciona alta
disponibilidad ni garantiza una actualización sin interrupciones. Para
conseguirlo sería necesario utilizar varias instancias y un balanceador
de carga, lo que aumentaría el coste.

## 3. Reconciliación automática y detección de desviaciones

### 3.1. Comprobación con Terraform

La infraestructura se gestiona mediante Terraform y su estado se
almacena de forma remota en un bucket de Amazon S3. Se utiliza el
bloqueo del estado para evitar modificaciones simultáneas incompatibles.

Antes de desplegar la aplicación, el workflow de CD ejecuta:

``` bash
terraform plan -input=false -detailed-exitcode -no-color
```

Se utiliza el código de salida de Terraform para interpretar el
resultado:

-   `0`: no se detectan cambios; la infraestructura coincide con la
    configuración declarada.
-   `2`: Terraform detecta cambios pendientes.
-   Cualquier otro código: se ha producido un error durante la
    comprobación.

Si se detectan cambios pendientes, el trabajo de auditoría falla y el
despliegue de la aplicación no se ejecuta. De este modo, se evita
desplegar una nueva versión mientras existe una desviación de
infraestructura que debe revisarse.

Para que GitHub Actions interprete correctamente los códigos de salida
de Terraform, se ha desactivado el wrapper de `setup-terraform` mediante
la opción `terraform_wrapper: false`.

### 3.2. Prueba de detección de drift

Para comprobar el funcionamiento se realizó una prueba controlada:

1.  Se comprobó que Terraform no detectaba cambios en la
    infraestructura.
    ![Antes del Drift Manual](../img/hito4/AntesDriftManual.PNG)
3.  Se añadió manualmente a la instancia EC2 una etiqueta denominada
    `DriftTest` con valor `manual`, sin modificar los archivos de
    Terraform.
    ![Añadida etiqueta](../img/hito4/DespuesDeAñadirEtiqueta.PNG)
5.  Se ejecutó el plan de Terraform y se detectó que la etiqueta no
    estaba declarada en la configuración.
6.  Se lanzó el flujo de CD y la auditoría detectó la desviación. El
    trabajo de despliegue quedó omitido.
    ![Error en CD](../img/hito4/ConCambioManual.PNG)
8.  Se eliminó la etiqueta manual y se volvió a ejecutar el plan.
    Terraform volvió a indicar que no había cambios pendientes.
    ![Quitada la etiqueta](../img/hito4/QuitadaEtiqueta.PNG)

La prueba demuestra que el workflow detecta una modificación externa y
evita continuar con el despliegue mientras la infraestructura no
coincide con el estado esperado.

## 4. Medidas de seguridad

### 4.1. Autenticación de GitHub Actions mediante OIDC

GitHub Actions accede a AWS mediante OpenID Connect (OIDC). Se ha
configurado un proveedor de identidad para GitHub y un rol IAM
específico para los workflows.

La política de confianza del rol limita la identidad autorizada al
repositorio del proyecto y a la rama `main`, y comprueba la audiencia
`sts.amazonaws.com`.

Este mecanismo permite que GitHub Actions obtenga credenciales
temporales de AWS sin almacenar claves de acceso permanentes de AWS en
los secretos del repositorio.

### 4.2. Permisos IAM de mínimo privilegio

Se han separado los permisos del workflow de despliegue y los de la
propia aplicación.

El rol utilizado por GitHub Actions dispone de permisos para consultar
la infraestructura necesaria, acceder al estado remoto de Terraform y
ejecutar comandos SSM sobre la instancia EC2 correspondiente. Los
permisos de acceso al estado de Terraform están limitados al bucket y a
los objetos utilizados por el proyecto.

Por su parte, la instancia EC2 utiliza el perfil
`trivial-quiz-ec2-profile`, asociado al rol `trivial-quiz-ec2-role`.
Este rol incluye:

-   La política administrada `AmazonSSMManagedInstanceCore`, necesaria
    para la administración mediante Systems Manager.
-   Una política propia que limita las operaciones de DynamoDB a las
    tablas `Profiles`, `Games` y `GameResponses`.
-   Permisos de Cognito limitados al User Pool utilizado por la
    aplicación.

No se conceden permisos administrativos generales a estos roles. Para
las operaciones transaccionales de DynamoDB, la política utiliza las
acciones IAM correspondientes a las operaciones individuales, en lugar
de una acción `dynamodb:TransactWriteItems`.

### 4.3. Acceso de red a la instancia

El grupo de seguridad de la instancia EC2 aplica las siguientes reglas
de entrada:

  -----------------------------------------------------------------------
  Puerto            Protocolo         Origen            Finalidad
  ----------------- ----------------- ----------------- -----------------
  80                TCP               `0.0.0.0/0`       Acceso HTTP a la
                                                        aplicación

  443               TCP               `0.0.0.0/0`       Acceso HTTPS

  22                TCP               Dirección IP      Administración
                                      administrativa    mediante SSH
                                      autorizada        
                                      (`/32`)           
  -----------------------------------------------------------------------

El acceso SSH está restringido a una única dirección IP pública
autorizada, en lugar de permitir conexiones desde cualquier origen. Los
puertos HTTP y HTTPS se mantienen accesibles públicamente para permitir
el acceso de los usuarios.

### 4.4. Protección del servicio de metadatos EC2

Se ha configurado el servicio de metadatos de la instancia para exigir
el uso de IMDSv2. La opción `HttpTokens` está establecida en `required`,
por lo que no se permiten solicitudes que utilicen únicamente el
mecanismo IMDSv1.

También se ha configurado el límite de saltos de respuesta en `2` para
permitir el acceso desde los contenedores Docker que necesitan obtener
credenciales del rol de instancia. La opción de metadatos IPv6 está
deshabilitada.

### 4.5. Gestión de información sensible

Los archivos `.env.aws` que contienen la configuración de los servicios
se mantienen en la instancia EC2 y están excluidos del control de
versiones mediante `.gitignore`.

Se ha comprobado que los archivos de entorno, las claves privadas y los
archivos `terraform.tfvars` no están incluidos entre los archivos
versionados del repositorio.

Las credenciales de AWS no se almacenan como claves permanentes en
GitHub: el workflow utiliza OIDC para obtener credenciales temporales.
Los valores de configuración necesarios para Terraform se proporcionan
mediante variables de GitHub.

## 5. Protección de datos y consideraciones sobre GDPR

Los principales recursos de infraestructura y servicios de datos de la
aplicación se han desplegado en la región `eu-north-1` de AWS
(Estocolmo), dentro de la Unión Europea. Se ha comprobado la región de
la instancia EC2, las tablas de DynamoDB y el User Pool de Amazon
Cognito.

La elección de una región europea contribuye a controlar la ubicación de
los datos tratados por estos servicios. Además, se han aplicado medidas
técnicas como la limitación de permisos IAM, la protección de
credenciales, el acceso restringido a la instancia y el uso de
conexiones seguras cuando están configuradas.

Por tanto, las medidas implementadas constituyen una base técnica de
seguridad y protección de datos, pero no certifican un cumplimiento integral del RGPD.

## 6. Pruebas y resultados

Se han realizado las siguientes comprobaciones para validar el
funcionamiento del hito:

| Prueba | Resultado esperado | Resultado obtenido |
| :--- | :--- | :--- |
| Ejecución de CI al subir cambios a `main` | Pruebas y comprobaciones completadas correctamente | Correcto |
| Publicación de imágenes Docker | Imágenes publicadas en GHCR | Correcto |
| Ejecución de CD tras CI satisfactorio | Despliegue automático mediante SSM | Correcto |
| Comprobación de Terraform sin desviaciones | Código de salida `0` | Correcto |
| Modificación manual de una etiqueta EC2 | Terraform detecta cambios | Correcto |
| CD con desviación de infraestructura | Auditoría fallida y despliegue omitido | Correcto |
| Eliminación de la modificación manual | Terraform vuelve a indicar que no hay cambios | Correcto |
| Exclusión de archivos sensibles | Archivos `.env.aws` y `terraform.tfvars` no versionados | Correcto |
| Revisión de permisos de la instancia | Rol limitado a los recursos de la aplicación y SSM | Correcto |
| Comprobación de región | EC2, DynamoDB y Cognito en `eu-north-1` | Correcto |
