# VTF Frontend Angular

Sistema de gestión administrativa para el programa VTF, desarrollado con Angular 20 y Tailwind CSS.

## Descripción

Aplicación web para la administración y gestión de:

- **Entidades y Entidades Regionales**: Gestión de organizaciones y sus datos
- **Establecimientos**: Administración de centros, capacidades y ubicaciones
- **Convenios y Contratos**: Gestión documental y seguimiento
- **Funcionarios**: Control de personal y asignaciones
- **Usuarios**: Sistema de autenticación y control de accesos basado en roles
- **Grupos**: Organización de establecimientos
- **Documentación**: Gestión centralizada de documentos

## Características

- Sistema de autenticación con JWT (Access Token y Refresh Token)
- Control de accesos basado en permisos y roles
- Gestión completa de CRUD para todas las entidades
- Integración con Google Maps para ubicaciones
- Exportación de datos a Excel
- Validación de RUT chileno
- Interfaz responsive con Tailwind CSS
- Notificaciones y mensajes toast
- Manejo centralizado de errores

## Tecnologías

- **Angular 20**: Framework principal
- **TypeScript 5.9**: Lenguaje de programación
- **Tailwind CSS 4**: Framework de estilos
- **RxJS 7**: Programación reactiva
- **Angular Google Maps**: Integración de mapas
- **XLSX**: Exportación de datos

## Requisitos

- Node.js 20 o superior
- npm o yarn
- Docker y Docker Compose (para producción)

## Instalación y Desarrollo

### 1. Clonar el repositorio

```bash
git clone <repository-url>
cd vtf-angular
```

### 2. Instalar dependencias

```bash
npm install
```

### 3. Configurar variables de entorno

Edita el archivo `src/environments/environment.ts` para desarrollo:

```typescript
export const environment = {
  production: false,
  apiUrl: 'http://localhost:8000/api'
};
```

### 4. Ejecutar en modo desarrollo

```bash
npm start
```

La aplicación estará disponible en `http://localhost:4200`

### 5. Otros comandos útiles

```bash
# Compilar para producción
npm run build

# Ejecutar tests
npm test

# Modo watch para desarrollo
npm run watch
```

## Despliegue en Producción

**IMPORTANTE**: Esta aplicación frontend requiere el backend corriendo en `api.vtf.snavarros.cl`.
Asegúrate de actualizar el `docker-compose.prod.yml` del backend para usar:
```yaml
environment:
  VIRTUAL_HOST: api.vtf.snavarros.cl
  LETSENCRYPT_HOST: api.vtf.snavarros.cl
  CORS_ALLOWED_ORIGINS: https://vtf.snavarros.cl
```

### Requisitos previos

1. Servidor con Docker y Docker Compose instalados
2. Dominios apuntando a la IP del servidor:
   - vtf.snavarros.cl (frontend)
   - api.vtf.snavarros.cl (backend API)

### Configuración de nginx-proxy (primera vez)

Si no tienes nginx-proxy configurado en tu servidor, crea el siguiente `docker-compose.proxy.yml`:

```yaml
version: '3.8'

services:
  nginx-proxy:
    image: nginxproxy/nginx-proxy
    container_name: nginx-proxy
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - /var/run/docker.sock:/tmp/docker.sock:ro
      - certs:/etc/nginx/certs
      - vhost:/etc/nginx/vhost.d
      - html:/usr/share/nginx/html
    networks:
      - webproxy
    restart: unless-stopped

  letsencrypt:
    image: nginxproxy/acme-companion
    container_name: letsencrypt
    volumes:
      - /var/run/docker.sock:/var/run/docker.sock:ro
      - certs:/etc/nginx/certs
      - vhost:/etc/nginx/vhost.d
      - html:/usr/share/nginx/html
      - acme:/etc/acme.sh
    environment:
      - DEFAULT_EMAIL=sebastian.navarro.saavedra@gmail.com
    depends_on:
      - nginx-proxy
    networks:
      - webproxy
    restart: unless-stopped

volumes:
  certs:
  vhost:
  html:
  acme:

networks:
  webproxy:
    name: webproxy
```

Levanta el proxy:

```bash
# Crear la red (solo primera vez)
docker network create webproxy

# Levantar nginx-proxy
docker-compose -f docker-compose.proxy.yml up -d
```

### Despliegue de la aplicación

1. **Clonar el repositorio en el servidor**:

```bash
git clone <repository-url>
cd vtf-angular
```

2. **Configurar el entorno de producción**:

Edita `src/environments/environment.prod.ts`:

```typescript
export const environment = {
  production: true,
  apiUrl: 'https://api.vtf.snavarros.cl/api',  // URL de tu API backend
  swaggerUrl: 'https://api.vtf.snavarros.cl/swagger-ui/',
  googleMapsApiKey: ''  // Agregar tu API key de Google Maps
};
```

3. **Construir y desplegar**:

```bash
# Construir la imagen y levantar el contenedor
docker-compose up -d --build

# Ver logs
docker-compose logs -f

# Verificar que está corriendo
docker-compose ps
```

4. **Verificar certificados SSL**:

Los certificados Let's Encrypt se generarán automáticamente. Puedes verificar:

```bash
docker-compose logs letsencrypt
```

### Actualizar la aplicación

Para actualizar la aplicación a una nueva versión:

```bash
# Detener el contenedor actual
docker-compose down

# Obtener los últimos cambios
git pull origin main

# Reconstruir y levantar
docker-compose up -d --build

# Limpiar imágenes antiguas (opcional)
docker image prune -f
```

### Comandos útiles

```bash
# Ver logs de la aplicación
docker-compose logs -f vtf-angular

# Reiniciar la aplicación
docker-compose restart

# Detener la aplicación
docker-compose down

# Ver estado de contenedores
docker-compose ps

# Acceder al contenedor
docker-compose exec vtf-angular sh
```

### Monitoreo

Verifica que la aplicación esté funcionando:

```bash
# Verificar que responde
curl -I https://vtf.snavarros.cl

# Ver logs en tiempo real
docker-compose logs -f
```

### Solución de problemas

**Problema**: Los certificados SSL no se generan

```bash
# Verificar logs de letsencrypt
docker logs letsencrypt

# Verificar que los dominios apuntan al servidor
nslookup vtf.snavarros.cl
nslookup api.vtf.snavarros.cl
```

**Problema**: La aplicación no carga

```bash
# Verificar que el contenedor está corriendo
docker-compose ps

# Ver logs para errores
docker-compose logs vtf-angular

# Verificar que nginx está sirviendo los archivos
docker-compose exec vtf-angular ls -la /usr/share/nginx/html
```

**Problema**: Error 502 Bad Gateway

```bash
# Verificar que el contenedor está en la red correcta
docker network inspect webproxy

# Reiniciar nginx-proxy
docker restart nginx-proxy
```

## Estructura del Proyecto

```
vtf-angular/
├── src/
│   ├── app/
│   │   ├── core/              # Servicios, guards, interceptors, modelos
│   │   ├── features/          # Módulos de funcionalidades
│   │   ├── shared/            # Componentes y directivas compartidas
│   │   └── app.routes.ts      # Configuración de rutas
│   ├── environments/          # Configuración de entornos
│   └── main.ts               # Punto de entrada
├── public/                    # Assets estáticos
├── Dockerfile                # Configuración Docker
├── docker-compose.yml        # Orquestación de contenedores
├── nginx.conf               # Configuración de Nginx
└── package.json             # Dependencias del proyecto
```

## Arquitectura

La aplicación sigue una arquitectura modular:

- **Core**: Servicios compartidos, guards, interceptors y modelos base
- **Features**: Módulos independientes por funcionalidad
- **Shared**: Componentes reutilizables y directivas

### Autenticación

- JWT con Access Token y Refresh Token
- Interceptor HTTP para agregar tokens automáticamente
- Refresh automático de tokens antes de expirar
- Guards para protección de rutas basadas en permisos

### Estado y Datos

- Servicios basados en RxJS para gestión de estado
- Llamadas HTTP centralizadas
- Manejo de errores globalizado

## Variables de Entorno

### Desarrollo (`environment.ts`)

```typescript
export const environment = {
  production: false,
  apiUrl: 'http://localhost:8000/api'
};
```

### Producción (`environment.prod.ts`)

```typescript
export const environment = {
  production: true,
  apiUrl: 'https://api.vtf.snavarros.cl/api',
  swaggerUrl: 'https://api.vtf.snavarros.cl/swagger-ui/',
  googleMapsApiKey: ''  // Agregar tu API key de Google Maps
};
```

## Contribuir

1. Fork el proyecto
2. Crea una rama para tu feature (`git checkout -b feature/nueva-funcionalidad`)
3. Commit tus cambios (`git commit -am 'Agregar nueva funcionalidad'`)
4. Push a la rama (`git push origin feature/nueva-funcionalidad`)
5. Crea un Pull Request

## Licencia

Este proyecto es privado y confidencial.

## Contacto

Para soporte o consultas: sebastian.navarro.saavedra@gmail.com
