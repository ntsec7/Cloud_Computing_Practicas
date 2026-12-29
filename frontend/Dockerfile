FROM nginx:alpine

# Copiar la configuración de Nginx
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Copiar los archivos del frontend
COPY assets/ /usr/share/nginx/html/assets/
COPY css/ /usr/share/nginx/html/css/
COPY html/ /usr/share/nginx/html/html/
COPY js/ /usr/share/nginx/html/js/

EXPOSE 80
