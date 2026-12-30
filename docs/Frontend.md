# Desarrollo del Frontend

En el parón navideño, se ha aprovechado para crear y adaptar el frontend de la aplicación para permitir un uso más sencillo y atractivo a los usuarios. 
Se ha desarrollado con tecnologías web (HTML, CSS y JavaScript).

Asimismo, se han revisado las llamadas a la API para que el frontend pueda
comunicarse correctamente con los distintos microservicios tanto en el
entorno local como en el despliegue en AWS.

## Dockerización de la aplicación

Se han preparado los archivos `Dockerfile` necesarios para construir las
imágenes del nuevo microservicio frontend.

De esta forma, cada parte de la aplicación puede ejecutarse dentro de su
propio contenedor, facilitando su despliegue y mantenimiento.

Dado que el navegador no puede utilizar directamente los nombres internos de los microservicios de Docker,
se ha utilizado Nginx como intermediario para gestionar y redirigir las peticiones a los servicios correspondientes.

## Configuración de Docker Compose

Se ha actualizado la configuración de Docker Compose para levantar todos
los servicios de forma conjunta y conectarlos mediante una red interna.

También se ha actualizado `compose.aws.yaml`, para
el entorno de AWS. En este despliegue, el frontend se publica a través
del puerto 80 y actúa como punto de entrada a la aplicación,
redirigiendo las peticiones a los microservicios correspondientes.

## Infraestructura con Terraform

Se ha actualizado la configuración de Terraform para que únicamente se exponga públicamente el puerto 80, correspondiente al frontend.
Los microservicios permanecen dentro de la red interna de Docker y no necesitan tener sus puertos accesibles desde Internet.

## Despliegue en AWS

Una vez preparada la infraestructura, se ha accedido a la instancia EC2
mediante SSH, se ha instalado y configurado Docker y se ha descargado el
repositorio del proyecto.

Después, se han configurado las variables de entorno necesarias para los
servicios y se han levantado los contenedores utilizando
`compose.aws.yaml`. Finalmente, se ha comprobado el funcionamiento de la
aplicación desde su dirección pública.

## Pruebas y automatización
Se han incorporado pruebas para comprobar el funcionamiento del frontend, utilizando Vitest,
y se ha utilizado ESLint para revisar la calidad del código JavaScript.

También se ha configurado un flujo de integración continua con GitHub Actions para automatizar
estas verificaciones y la construcción de las imágenes Docker.

