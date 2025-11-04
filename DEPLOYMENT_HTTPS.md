# Configuración HTTPS para el Frontend

Esta guía explica cómo configurar HTTPS para el frontend Angular mientras el backend permanece en HTTP interno.

## Arquitectura

```
Usuario → HTTPS → Frontend Nginx (puerto 443)
                      ↓ HTTP interno
                  Backend (puerto 8080)
                      ↓
                  PostgreSQL (puerto 5432)
```

**Ventajas:**
- Frontend seguro con HTTPS (usuarios externos)
- Backend en HTTP interno (más simple, sin overhead SSL)
- Comunicación backend-frontend por red Docker (segura)

---

## Opción 1: Con Dominio + Let's Encrypt (Recomendado)

### Pre-requisitos

1. Un dominio apuntando a tu servidor (ej: `vtf.tudominio.cl → 172.16.32.245`)
2. Puertos 80 y 443 abiertos en el servidor

### Paso 1: Instalar nginx-proxy en el Servidor

```bash
# En el servidor Ubuntu
cd ~
mkdir nginx-proxy
cd nginx-proxy
```

Crear `docker-compose.yml`:

```yaml
version: '3.8'

services:
  nginx-proxy:
    image: nginxproxy/nginx-proxy:latest
    container_name: nginx-proxy
    restart: unless-stopped
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - /var/run/docker.sock:/tmp/docker.sock:ro
      - certs:/etc/nginx/certs:ro
      - vhost:/etc/nginx/vhost.d
      - html:/usr/share/nginx/html
      - dhparam:/etc/nginx/dhparam
    labels:
      - "com.github.jrcs.letsencrypt_nginx_proxy_companion.nginx_proxy"
    networks:
      - webproxy

  letsencrypt:
    image: nginxproxy/acme-companion:latest
    container_name: letsencrypt
    restart: unless-stopped
    depends_on:
      - nginx-proxy
    volumes:
      - /var/run/docker.sock:/var/run/docker.sock:ro
      - certs:/etc/nginx/certs:rw
      - vhost:/etc/nginx/vhost.d
      - html:/usr/share/nginx/html
      - acme:/etc/acme.sh
    environment:
      - DEFAULT_EMAIL=sebastian.navarro.saavedra@gmail.com
      - NGINX_PROXY_CONTAINER=nginx-proxy
    networks:
      - webproxy

volumes:
  certs:
  vhost:
  html:
  dhparam:
  acme:

networks:
  webproxy:
    name: webproxy
```

Iniciar nginx-proxy:

```bash
docker compose up -d
```

### Paso 2: Configurar el Frontend

Actualizar `docker-compose.prod.yml` del frontend:

```yaml
version: '3.8'

services:
  frontend:
    build:
      context: .
      dockerfile: Dockerfile.dev
    container_name: vtf_frontend_prod
    restart: unless-stopped
    networks:
      - vtf_network
      - webproxy
    environment:
      - VIRTUAL_HOST=vtf.tudominio.cl
      - LETSENCRYPT_HOST=vtf.tudominio.cl
      - LETSENCRYPT_EMAIL=sebastian.navarro.saavedra@gmail.com
    expose:
      - "80"

networks:
  vtf_network:
    external: true
  webproxy:
    external: true
```

### Paso 3: Desplegar

```bash
# 1. Crear redes (si no existen)
docker network create vtf_network
docker network create webproxy

# 2. Iniciar backend (sin cambios)
cd ~/projects/vtf_backend_rust
docker compose -f docker-compose.dev.yml up -d

# 3. Iniciar frontend con HTTPS
cd ~/projects/vtf_frontend_angular
docker compose -f docker-compose.prod.yml up -d --build
```

### Paso 4: Verificar

```bash
# Ver logs de certificado SSL
docker logs letsencrypt

# El frontend estará disponible en:
# https://vtf.tudominio.cl
```

---

## Opción 2: Sin Dominio (Certificado Autofirmado)

Si no tienes dominio, usa certificado autofirmado (navegador mostrará advertencia).

### Paso 1: Generar Certificado

```bash
cd ~/projects/vtf_frontend_angular
mkdir -p ssl

# Generar certificado autofirmado
openssl req -x509 -nodes -days 365 -newkey rsa:2048 \
  -keyout ssl/nginx.key \
  -out ssl/nginx.crt \
  -subj "/C=CL/ST=Region/L=City/O=VTF/CN=172.16.32.245"
```

### Paso 2: Crear nginx.prod.conf

```nginx
server {
    listen 80;
    server_name _;
    return 301 https://$host$request_uri;
}

server {
    listen 443 ssl http2;
    server_name _;

    ssl_certificate /etc/nginx/ssl/nginx.crt;
    ssl_certificate_key /etc/nginx/ssl/nginx.key;
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers HIGH:!aNULL:!MD5;

    root /usr/share/nginx/html;
    index index.html;

    # Gzip compression
    gzip on;
    gzip_vary on;
    gzip_min_length 1024;
    gzip_types text/plain text/css text/xml text/javascript application/x-javascript application/xml+rss application/json application/javascript;

    # Security headers
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header X-XSS-Protection "1; mode=block" always;
    add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;

    # Proxy para el backend API
    location /api {
        proxy_pass http://vtf_backend_dev:8080;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }

    # Proxy para Swagger UI
    location /swagger-ui {
        proxy_pass http://vtf_backend_dev:8080;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    # Cache static assets
    location ~* \.(jpg|jpeg|png|gif|ico|css|js|svg|woff|woff2|ttf|eot)$ {
        expires 1y;
        add_header Cache-Control "public, immutable";
    }

    # Angular routing
    location / {
        try_files $uri $uri/ /index.html;
    }

    # Disable access to hidden files
    location ~ /\. {
        deny all;
    }
}
```

### Paso 3: Crear Dockerfile.prod

```dockerfile
# Stage 1: Build
FROM node:20-alpine AS builder

WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

# Stage 2: Production
FROM nginx:alpine

# Copy SSL certificates
COPY ssl/ /etc/nginx/ssl/

# Copy nginx config with SSL
COPY nginx.prod.conf /etc/nginx/conf.d/default.conf

# Copy built app
COPY --from=builder /app/dist/vtf-angular/browser /usr/share/nginx/html

# Expose HTTPS port
EXPOSE 443
EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
```

### Paso 4: Crear docker-compose.ssl.yml

```yaml
version: '3.8'

services:
  frontend:
    build:
      context: .
      dockerfile: Dockerfile.prod
    container_name: vtf_frontend_https
    restart: unless-stopped
    ports:
      - "443:443"
      - "80:80"
    networks:
      - vtf_network

networks:
  vtf_network:
    external: true
```

### Paso 5: Desplegar

```bash
# Crear red (si no existe)
docker network create vtf_network

# Iniciar backend
cd ~/projects/vtf_backend_rust
docker compose -f docker-compose.dev.yml up -d

# Iniciar frontend con HTTPS
cd ~/projects/vtf_frontend_angular
docker compose -f docker-compose.ssl.yml up -d --build
```

### Paso 6: Acceder

```
https://172.16.32.245

⚠️ El navegador mostrará advertencia (certificado autofirmado)
Hacer clic en "Avanzado" → "Continuar al sitio"
```

---

## Opción 3: Cloudflare (Gratis, más fácil)

Si tienes un dominio:

1. **Registra tu dominio en Cloudflare** (gratis)
2. **Configura DNS**: `vtf.tudominio.cl → 172.16.32.245`
3. **Activa SSL/TLS en Cloudflare**:
   - Panel Cloudflare → SSL/TLS → Modo: **Flexible**
4. **Usa docker-compose.dev.yml normal** (sin cambios)
5. **Accede**: `https://vtf.tudominio.cl`

Cloudflare maneja todo el SSL automáticamente.

---

## Actualizar CORS del Backend

Para cualquier opción, actualiza el CORS del backend:

```yaml
# En vtf_backend_rust/docker-compose.dev.yml
environment:
  CORS_ALLOWED_ORIGINS: "https://vtf.tudominio.cl,https://172.16.32.245"
```

O si usas HTTP+HTTPS:
```yaml
CORS_ALLOWED_ORIGINS: "http://172.16.32.245:8000,https://vtf.tudominio.cl"
```

---

## Recomendaciones

| Escenario | Solución Recomendada |
|-----------|---------------------|
| Tienes dominio | **Opción 1**: nginx-proxy + Let's Encrypt |
| No tienes dominio | **Opción 2**: Certificado autofirmado |
| Quieres lo más fácil | **Opción 3**: Cloudflare |
| Solo pruebas internas | HTTP está bien (sin HTTPS) |

---

## Testing

```bash
# Verificar certificado SSL
openssl s_client -connect vtf.tudominio.cl:443 -showcerts

# Ver logs del frontend
docker logs vtf_frontend_prod -f

# Probar desde el navegador
https://vtf.tudominio.cl
```

---

## Troubleshooting

### Error: "NET::ERR_CERT_AUTHORITY_INVALID"
- Certificado autofirmado → Normal, aceptar excepción
- Let's Encrypt → Verificar DNS apunta al servidor

### Error: "Mixed Content"
- Frontend en HTTPS pero llama HTTP
- Verificar que nginx hace proxy correcto
- CORS debe incluir HTTPS en allowed origins

### Frontend no carga
```bash
# Ver logs
docker logs vtf_frontend_prod

# Verificar nginx config
docker exec vtf_frontend_prod cat /etc/nginx/conf.d/default.conf

# Verificar conectividad al backend
docker exec vtf_frontend_prod ping vtf_backend_dev
```
