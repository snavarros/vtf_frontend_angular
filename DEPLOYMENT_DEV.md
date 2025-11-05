# Despliegue del Frontend - Ambiente de Desarrollo

Este documento explica cómo desplegar el frontend Angular con Docker para el ambiente de desarrollo.

## Pre-requisitos

1. Docker y Docker Compose instalados
2. El backend debe estar corriendo (ver `vtf_backend_rust/DEPLOYMENT_DEV.md`)
3. La red Docker `vtf_network` debe existir

## Crear la Red Docker (si no existe)

```bash
docker network create vtf_network
```

**Nota**: Esta red es compartida con el backend. El backend debe crearla primero o puedes crearla manualmente.

## Estructura de Archivos

```
vtf_frontend_angular/
├── docker-compose.dev.yml    # Configuración de Docker Compose para desarrollo
├── Dockerfile.dev             # Dockerfile para desarrollo
├── nginx.dev.conf             # Configuración de Nginx con proxy al backend
└── src/                       # Código fuente de Angular
```

## Configuración

### nginx.dev.conf

El archivo `nginx.dev.conf` está configurado para:
- Servir la aplicación Angular en el puerto 80 (dentro del contenedor)
- Hacer proxy de `/api` al backend (`http://vtf_backend_dev:8080/api`)
- Hacer proxy de `/docs` al backend (Swagger UI)
- Hacer proxy de `/api-docs` al backend (OpenAPI JSON spec)
- Comprimir respuestas con gzip
- Agregar headers de seguridad
- Manejar rutas de Angular (SPA)

### docker-compose.dev.yml

Configura:
- Nombre del contenedor: `vtf_frontend_dev`
- Puerto expuesto: `8000:80` (puerto 8000 en el host, puerto 80 en el contenedor)
- Red: `vtf_network` (externa, compartida con el backend)

## Despliegue

### 1. Asegurarse de que el backend esté corriendo

```bash
# Verificar que el backend esté corriendo
docker ps --filter "name=vtf_backend_dev"
```

Si no está corriendo, inicia el backend primero (ver `vtf_backend_rust/DEPLOYMENT_DEV.md`).

### 2. Construir e iniciar el frontend

```bash
cd ~/projects/vtf_frontend_angular

# Construir e iniciar
docker compose -f docker-compose.dev.yml up -d --build
```

### 3. Verificar el estado

```bash
# Ver estado del contenedor
docker compose -f docker-compose.dev.yml ps

# Ver logs
docker compose -f docker-compose.dev.yml logs -f
```

### 4. Acceder a la aplicación

Abre tu navegador en:
- **Aplicación**: http://SERVIDOR_IP:8000
- **API (vía proxy)**: http://SERVIDOR_IP:8000/api
- **Swagger UI (vía proxy)**: http://SERVIDOR_IP:8000/docs

## Comandos Útiles

### Detener el frontend

```bash
docker compose -f docker-compose.dev.yml down
```

### Reiniciar el frontend

```bash
docker compose -f docker-compose.dev.yml restart
```

### Ver logs

```bash
# Logs en tiempo real
docker compose -f docker-compose.dev.yml logs -f

# Ver logs de nginx dentro del contenedor
docker exec -it vtf_frontend_dev cat /var/log/nginx/access.log
docker exec -it vtf_frontend_dev cat /var/log/nginx/error.log
```

### Reconstruir el frontend

```bash
docker compose -f docker-compose.dev.yml up -d --build
```

### Acceder al contenedor

```bash
docker exec -it vtf_frontend_dev sh
```

## Actualizar el Frontend

```bash
# 1. Obtener últimos cambios
git pull

# 2. Reconstruir y reiniciar
docker compose -f docker-compose.dev.yml up -d --build
```

## Troubleshooting

### Error: "network vtf_network not found"

La red compartida no existe. Créala manualmente:

```bash
docker network create vtf_network
```

Luego reinicia el frontend:

```bash
docker compose -f docker-compose.dev.yml up -d
```

### Error 502 Bad Gateway al acceder a /api

El frontend no puede conectarse al backend. Verifica:

1. **Backend está corriendo:**
   ```bash
   docker ps --filter "name=vtf_backend_dev"
   ```

2. **Ambos están en la misma red:**
   ```bash
   docker network inspect vtf_network
   ```

   Deberías ver `vtf_backend_dev` y `vtf_frontend_dev` en la lista.

3. **Probar conectividad:**
   ```bash
   docker exec -it vtf_frontend_dev ping vtf_backend_dev
   docker exec -it vtf_frontend_dev wget -O- http://vtf_backend_dev:8080/api/health
   ```

### Puerto 8000 ya está en uso

```bash
# Ver qué proceso está usando el puerto
sudo lsof -i :8000

# Matar el proceso (reemplaza PID)
sudo kill -9 PID

# O cambiar el puerto en docker-compose.dev.yml:
# ports:
#   - "8001:80"
```

### Errores de construcción de Angular

Si hay errores durante la construcción (`npm run build`), verifica:

1. **Dependencias actualizadas:**
   ```bash
   # Reconstruir limpiamente
   docker compose -f docker-compose.dev.yml down
   docker rmi vtf_frontend_angular-frontend
   docker compose -f docker-compose.dev.yml up -d --build
   ```

2. **Ver logs de construcción:**
   ```bash
   docker compose -f docker-compose.dev.yml up --build
   ```

### Error: ERR_BLOCKED_BY_CLIENT o "Failed to load resource"

Si ves errores como:
- `localhost:8080/api/auth/login:1 Failed to load resource: net::ERR_BLOCKED_BY_CLIENT`
- La aplicación intenta conectarse a `localhost:8080` en lugar de usar el proxy

**Causa**: El frontend está usando URLs absolutas en lugar de rutas relativas.

**Solución**: Asegúrate de que el Dockerfile.dev use la configuración `docker`:

```bash
# Verifica que Dockerfile.dev contenga:
RUN npm run build -- --configuration=docker

# Si no, actualízalo y reconstruye:
docker compose -f docker-compose.dev.yml up -d --build
```

**Verificar configuración**:
1. El archivo `src/environments/environment.docker.ts` debe tener:
   ```typescript
   apiUrl: '/api',
   swaggerUrl: '/docs/',
   ```
2. El `Dockerfile.dev` debe compilar con `--configuration=docker`
3. El `nginx.dev.conf` debe tener proxies para `/api` y `/docs`

**Nota**: También puede ser causado por extensiones del navegador (bloqueadores de anuncios). Prueba en modo incógnito o desactiva extensiones temporalmente.

## Comunicación con el Backend

El frontend se comunica con el backend de dos formas:

1. **Directa** (desarrollo local): http://SERVIDOR_IP:8080/api
2. **Vía proxy** (producción/docker): http://SERVIDOR_IP:8000/api

Cuando usas Docker, el nginx del frontend hace proxy a `http://vtf_backend_dev:8080`, resolviendo el nombre del contenedor a través de la red Docker `vtf_network`.

## Configuración de Entornos Angular

El proyecto usa archivos de entorno de Angular:

- `src/environments/environment.ts` - Desarrollo local (apunta a `http://localhost:8080/api`)
- `src/environments/environment.docker.ts` - Docker desarrollo (usa rutas relativas `/api` y `/docs`)
- `src/environments/environment.prod.ts` - Producción (apunta a `https://api.vtf.snavarros.cl/api`)

### ¿Por qué usar rutas relativas en Docker?

Cuando el frontend se ejecuta en Docker y se accede desde una máquina diferente (ej: `http://172.16.32.245:8000`), si Angular usara `http://localhost:8080/api`, el navegador del cliente intentaría conectarse a **su propio localhost**, no al servidor.

La solución es usar **rutas relativas** (`/api` en lugar de `http://localhost:8080/api`). Así:
1. El navegador hace peticiones a `http://172.16.32.245:8000/api`
2. Nginx intercepta estas peticiones y las redirige internamente a `http://vtf_backend_dev:8080/api` (dentro de la red Docker)
3. El backend responde correctamente

El `Dockerfile.dev` usa la configuración `docker` definida en `angular.json`, que reemplaza `environment.ts` con `environment.docker.ts` durante el build.

## Notas Importantes

1. **El backend debe iniciar primero**: El frontend depende del backend para funcionar correctamente.

2. **Red compartida**: Ambos contenedores (frontend y backend) deben estar en la red `vtf_network`.

3. **Nombres de contenedores**: El nginx está configurado para hacer proxy a `vtf_backend_dev`. Si cambias el nombre del contenedor del backend, debes actualizar `nginx.dev.conf`.

4. **CORS**: El backend debe tener configurado CORS para aceptar peticiones desde `http://SERVIDOR_IP:8000`.
