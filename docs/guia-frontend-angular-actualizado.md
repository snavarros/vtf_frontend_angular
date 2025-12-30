# Guía para Implementación del Frontend Angular - Sistema VTF

## Tabla de Contenidos
1. [Introducción](#introducción)
2. [Información del Backend](#información-del-backend)
3. [Endpoints API REST](#endpoints-api-rest)
4. [Modelos TypeScript](#modelos-typescript)
5. [Servicios Angular Recomendados](#servicios-angular-recomendados)
6. [Autenticación y Seguridad](#autenticación-y-seguridad)
7. [Estructura de Proyecto Recomendada](#estructura-de-proyecto-recomendada)
8. [Consideraciones de UX](#consideraciones-de-ux)
9. [Ejemplos de Implementación](#ejemplos-de-implementación)

---

## Introducción

Este documento proporciona toda la información necesaria para implementar el frontend en Angular del Sistema VTF (Vinculación con el Territorio y Familia). El backend está desarrollado en Rust con arquitectura hexagonal y expone una API REST completa documentada con OpenAPI/Swagger.

### Información General del Backend

- **URL Base**: `http://localhost:8080` (desarrollo)
- **Documentación Swagger**: `http://localhost:8080/swagger-ui/`
- **Especificación OpenAPI**: `http://localhost:8080/api-docs/openapi.json`
- **Formato de respuesta**: JSON
- **Autenticación**: JWT Bearer Token
- **CORS**: Configurado (verificar headers permitidos)
- **Almacenamiento de archivos**: MinIO (S3-compatible) como prioridad, con fallback a Azure Blob Storage o disco local

---

## Información del Backend

### Arquitectura del Backend

El backend sigue **Arquitectura Hexagonal (Ports & Adapters)** con los siguientes módulos:

1. **Usuario** - Autenticación y gestión de usuarios
2. **Territorio** - Regiones, Provincias y Comunas
3. **Programa** - Programas educativos
4. **Modalidad** - Modalidades de establecimientos
5. **Establecimiento** - Centros educativos
6. **Entidad** - Entidades ejecutoras (ONG, Fundaciones, etc.)
7. **EntidadRegional** - Asignación de entidades a regiones
8. **Convenio** - Acuerdos entre entidades y establecimientos
9. **Funcionario** - Personal que trabaja en el sistema
10. **Contrato** - Contratos de funcionarios
11. **Documentación** - Gestión de archivos y documentos
12. **FormacionInicial** - Títulos y formación académica de funcionarios
13. **DatosLaborales** - Datos laborales y distribución horaria de funcionarios
14. **ReconocimientoOficial** - Sistema de reconocimiento oficial para establecimientos (con máquina de estados)
15. **RegistroMensual** - Registros mensuales de asistencia
16. **Nivel** - Niveles educativos
17. **Grupo** - Grupos o cursos dentro de establecimientos

### Características de Seguridad Implementadas

- ✅ JWT con Access Token + Refresh Token
- ✅ Rate Limiting por email/usuario (protección contra fuerza bruta)
- ✅ Password hashing con Argon2
- ✅ Validación de RUT chileno
- ✅ **Sistema RBAC completo basado en permisos de BD**
  - Perfiles definidos en base de datos
  - Permisos granulares en formato "recurso:accion"
  - Scope por región, programa, entidad o establecimiento
- ✅ Tokens de recuperación de contraseña con expiración
- ⚠️ Registro de usuarios deprecado (se hace desde panel admin o BD)

---

## Endpoints API REST

### 1. Autenticación (`/api/auth`)

#### POST `/api/auth/login`
**Descripción**: Iniciar sesión

**Request Body**:
```json
{
  "email": "usuario@example.com",
  "password": "contraseña123"
}
```

**Response 200**:
```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "refresh_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "token_type": "Bearer",
  "expires_in": 3600
}
```

**Errores**:
- `401`: Credenciales inválidas
- `429`: Demasiados intentos (rate limiting)
- `500`: Error interno

---

#### ~~POST `/api/auth/register`~~ ⚠️ DEPRECADO
**Estado**: Este endpoint ha sido deprecado

**Descripción**: Este endpoint ya no está disponible. Los usuarios deben crearse a través del panel de administración o directamente en la base de datos usando el sistema RBAC.

**Response 410 Gone**:
```json
{
  "error": "Este endpoint ha sido deprecado. Los usuarios deben crearse a través del panel de administración o directamente en la base de datos usando el sistema RBAC."
}
```

**Alternativa**:
- Los administradores deben crear usuarios directamente en la base de datos
- Usar inserts en la tabla `usuarios` y asignar perfiles en `usuarios_por_perfil`
- Consultar la documentación RBAC en `docs/rbac/` para más detalles

---

#### POST `/api/auth/refresh`
**Descripción**: Renovar access token

**Request Body**:
```json
{
  "refresh_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**Response 200**: Igual que login

---

#### GET `/api/auth/me`
**Descripción**: Obtener perfil del usuario autenticado con sistema RBAC completo

**Headers**: `Authorization: Bearer {access_token}`

**Response 200**:
```json
{
  "id": "550e8400-e29b-41d4-a716-446655440000",
  "rut": "12345678-9",
  "email": "usuario@example.com",
  "nombre": "Juan",
  "primer_apellido": "Pérez",
  "segundo_apellido": "González",
  "telefono": "+56912345678",
  "rol": "ENCARGADO_DIRNAC",
  "rol_info": {
    "permisos": [
      "usuarios:leer",
      "usuarios:crear",
      "usuarios:actualizar",
      "usuarios:eliminar",
      "regiones:leer",
      "regiones:crear",
      "establecimientos:leer",
      "establecimientos:crear",
      "contratos:leer",
      "contratos:crear"
    ],
    "scope": {
      "region_id": null,
      "programa_id": null,
      "entidad_id": null,
      "establecimiento_codigo": null
    }
  },
  "activo": true,
  "email_verificado": false,
  "fecha_creacion": "2025-01-15T10:30:00",
  "ultima_conexion": "2025-01-15T14:20:00"
}
```

**Roles disponibles en el sistema RBAC**:
- `ENCARGADO_DIRNAC`: Administrador nacional con acceso completo
- `COORDINADOR_REGIONAL`: Coordinador con acceso a una región específica
- `USUARIO_REGIONAL`: Usuario con acceso de lectura a una región
- `ENCARGADO_ENTIDAD`: Usuario con acceso completo a una entidad
- `USUARIO_ENTIDAD`: Usuario con acceso de lectura a una entidad
- `ENCARGADO_ESTABLECIMIENTO`: Usuario con acceso completo a un establecimiento
- `USUARIO_ESTABLECIMIENTO`: Usuario con acceso de lectura a un establecimiento

**Nota**: El campo `rol_info.scope` define el alcance del usuario:
- Si `region_id` es `null`, tiene acceso a todas las regiones (solo ENCARGADO_DIRNAC)
- Si `entidad_id` tiene valor, solo puede acceder a esa entidad específica
- Si `establecimiento_codigo` tiene valor, solo puede acceder a ese establecimiento

---

#### POST `/api/auth/forgot-password`
**Descripción**: Solicitar recuperación de contraseña

**Request Body**:
```json
{
  "email": "usuario@example.com"
}
```

**Response 200**: Siempre retorna éxito por seguridad
```json
{
  "message": "Si el email existe, recibirás un correo con instrucciones..."
}
```

---

#### POST `/api/auth/reset-password`
**Descripción**: Restablecer contraseña con token

**Request Body**:
```json
{
  "token": "abc123def456...",
  "nueva_password": "NuevaContraseña123!"
}
```

**Response 200**:
```json
{
  "message": "Contraseña restablecida exitosamente"
}
```

**Errores**:
- `400`: Token inválido, expirado o ya usado
- `429`: Demasiados intentos con tokens inválidos

---

### 2. Territorio

#### Regiones (`/api/regiones`)

**GET `/api/regiones`** - Listar todas las regiones
```json
[
  {
    "codigo": 1,
    "correlativo": 1,
    "nombre": "Región de Tarapacá",
    "abreviacion": "I"
  }
]
```

**GET `/api/regiones/{codigo}`** - Obtener región por código

**POST `/api/regiones`** - Crear región (admin)

**PUT `/api/regiones/{codigo}`** - Actualizar región (admin)

**DELETE `/api/regiones/{codigo}`** - Eliminar región (admin)

---

#### Provincias (`/api/provincias`)

**GET `/api/provincias`** - Listar todas

**GET `/api/provincias/{id}`** - Obtener por ID

**GET `/api/regiones/{region_codigo}/provincias`** - Listar por región

**POST `/api/provincias`** - Crear (admin)

**PUT `/api/provincias/{id}`** - Actualizar (admin)

**DELETE `/api/provincias/{id}`** - Eliminar (admin)

**Response**:
```json
{
  "id": 1,
  "codigo": "011",
  "nombre": "Iquique",
  "region_codigo": 1,
  "region_nombre": "Región de Tarapacá"
}
```

---

#### Comunas (`/api/comunas`)

**GET `/api/comunas`** - Listar todas

**GET `/api/comunas/{id}`** - Obtener por ID

**GET `/api/provincias/{provincia_id}/comunas`** - Listar por provincia

**POST `/api/comunas`** - Crear (admin)

**PUT `/api/comunas/{id}`** - Actualizar (admin)

**DELETE `/api/comunas/{id}`** - Eliminar (admin)

**Response**:
```json
{
  "id": 1,
  "codigo": "01101",
  "nombre": "Iquique",
  "provincia_id": 1,
  "provincia_nombre": "Iquique",
  "region_codigo": 1,
  "region_nombre": "Región de Tarapacá"
}
```

---

### 3. Programas y Modalidades

#### Programas (`/api/programas`)

**GET `/api/programas`** - Listar todos

**GET `/api/programas/{id}`** - Obtener por ID

**POST `/api/programas`** - Crear programa

**PUT `/api/programas/{id}`** - Actualizar programa

**DELETE `/api/programas/{id}`** - Eliminar programa

**Response**:
```json
{
  "id": 1,
  "nombre": "Programa Jardín Infantil"
}
```

---

#### Modalidades (`/api/modalidades`)

**GET `/api/modalidades`** - Listar todas

**GET `/api/modalidades/{id}`** - Obtener por ID

**GET `/api/programas/{programa_id}/modalidades`** - Listar por programa

**POST `/api/modalidades`** - Crear modalidad

**PUT `/api/modalidades/{id}`** - Actualizar modalidad

**DELETE `/api/modalidades/{id}`** - Eliminar modalidad

**Response**:
```json
{
  "id": 1,
  "nombre": "Sala Cuna",
  "programa_id": 1,
  "programa_nombre": "Programa Jardín Infantil"
}
```

---

### 4. Establecimientos (`/api/establecimientos`)

**GET `/api/establecimientos`** - Listar todos los establecimientos

**GET `/api/establecimientos/activos`** - Listar solo establecimientos activos

**GET `/api/establecimientos/{codigo}`** - Obtener por código

**GET `/api/entidades-regionales/{id}/establecimientos`** - Listar establecimientos por entidad regional

**GET `/api/regiones/{codigo}/establecimientos`** - Listar establecimientos por región

**GET `/api/programas/{id}/establecimientos`** - Listar establecimientos por programa

**GET `/api/modalidades/{id}/establecimientos`** - Listar establecimientos por modalidad

**GET `/api/convenios/{id}/establecimientos`** - Listar establecimientos por convenio

**GET `/api/contratos/{id}/establecimiento`** - Obtener establecimiento asociado a un contrato (retorna un solo establecimiento)

**POST `/api/establecimientos`** - Crear establecimiento

**PUT `/api/establecimientos/{codigo}`** - Actualizar establecimiento

**DELETE `/api/establecimientos/{codigo}`** - Eliminar establecimiento

**Response**:
```json
{
  "codigo": "EST001",
  "rbd": "12345",
  "nombre": "Jardín Infantil Los Peques",
  "direccion": "Avenida Libertad",
  "direccion_numero": 1234,
  "latitud": -33.4569,
  "longitud": -70.6483,
  "ruralidad": "Urbano",
  "zona_extrema": false,
  "estado": "Activo",
  "fecha_creacion": "2025-01-15T10:00:00",
  "fecha_apertura": "2025-01-15T10:00:00",
  "telefono": "+56912345678",
  "email": "jardin@example.com",
  "comuna": 1,
  "comuna_nombre": "Santiago",
  "modalidad": 1,
  "modalidad_nombre": "Sala Cuna",
  "dependencia": "JUNJI",
  "jornada": "Completa",
  "administracion": "Directa",
  "financiamiento": "Público",
  "capacidad_sala_cuna": 40,
  "capacidad_medio_menor": 30,
  "capacidad_medio_mayor": 30,
  "capacidad_transicion_menor": 25,
  "capacidad_transicion_mayor": 25
}
```

**Request Body (Crear)**:
```json
{
  "codigo": "EST001",
  "rbd": "12345",
  "nombre": "Jardín Infantil Los Peques",
  "direccion": "Avenida Libertad",
  "direccion_numero": 1234,
  "latitud": -33.4569,
  "longitud": -70.6483,
  "ruralidad": "Urbano",
  "zona_extrema": false,
  "estado": "Activo",
  "fecha_creacion": "2025-01-15 10:00:00",
  "fecha_apertura": "2025-01-15 10:00:00",
  "telefono": "+56912345678",
  "email": "jardin@example.com",
  "comuna": 1,
  "modalidad": 1,
  "dependencia": "JUNJI",
  "jornada": "Completa",
  "administracion": "Directa",
  "financiamiento": "Público",
  "capacidad_sala_cuna": 40,
  "capacidad_medio_menor": 30,
  "capacidad_medio_mayor": 30,
  "capacidad_transicion_menor": 25,
  "capacidad_transicion_mayor": 25
}
```

---

### 5. Entidades (`/api/entidades`)

**GET `/api/entidades`** - Listar todas

**GET `/api/entidades/activas`** - Listar solo activas

**GET `/api/entidades/{id}`** - Obtener por ID

**GET `/api/regiones/{region_codigo}/entidades`** - Listar por región

**POST `/api/entidades`** - Crear entidad

**PUT `/api/entidades/{id}`** - Actualizar entidad

**DELETE `/api/entidades/{id}`** - Eliminar entidad

**Response**:
```json
{
  "id": 1,
  "rut": "76123456-7",
  "nombre": "Fundación Integra",
  "tipo": "Fundación",
  "comuna_id": 1,
  "comuna_nombre": "Santiago",
  "rut_representante": "12345678-9",
  "nombre_representante": "María González",
  "email_representante": "maria@fundacion.cl",
  "telefono_representante": "+56912345678",
  "activa": true,
  "fecha_creacion": "2025-01-15"
}
```

**Tipos de Entidad**:
- `ONG`
- `Fundación`
- `Corporación`
- `Municipal`
- `Otra`

---

### 6. Entidades Regionales (`/api/entidades-regionales`)

Relaciona entidades con las regiones donde operan.

**GET `/api/entidades-regionales`** - Listar todas

**GET `/api/entidades-regionales/{id}`** - Obtener por ID

**GET `/api/entidades/{entidad_id}/regiones`** - Regiones de una entidad

**GET `/api/regiones/{region_codigo}/entidades-regionales`** - Entidades en una región

**POST `/api/entidades-regionales`** - Crear relación

**PUT `/api/entidades-regionales/{id}`** - Actualizar relación

**DELETE `/api/entidades-regionales/{id}`** - Eliminar relación

**Response**:
```json
{
  "id": 1,
  "entidad_id": 1,
  "entidad_nombre": "Fundación Integra",
  "region_codigo": 13,
  "region_nombre": "Región Metropolitana",
  "fecha_inicio": "2025-01-01",
  "fecha_termino": null,
  "activa": true
}
```

---

### 7. Convenios (`/api/convenios`)

Acuerdos entre entidades y establecimientos.

**GET `/api/convenios`** - Listar todos

**GET `/api/convenios/{id}`** - Obtener por ID

**GET `/api/convenios/activos`** - Listar solo activos

**GET `/api/entidades/{entidad_id}/convenios`** - Convenios de una entidad

**GET `/api/establecimientos/{codigo}/convenios`** - Convenios de un establecimiento

**POST `/api/convenios`** - Crear convenio

**PUT `/api/convenios/{id}`** - Actualizar convenio

**DELETE `/api/convenios/{id}`** - Eliminar convenio

**Response**:
```json
{
  "id": "550e8400-e29b-41d4-a716-446655440000",
  "entidad_id": 1,
  "entidad_nombre": "Fundación Integra",
  "establecimiento_codigo": "EST001",
  "establecimiento_nombre": "Jardín Infantil Los Peques",
  "fecha_inicio": "2025-01-01",
  "fecha_termino": "2025-12-31",
  "activo": true,
  "fecha_creacion": "2025-01-01T00:00:00"
}
```

---

### 8. Funcionarios (`/api/funcionarios`)

**GET `/api/funcionarios`** - Listar todos

**GET `/api/funcionarios/{id}`** - Obtener por ID (UUID)

**GET `/api/funcionarios/rut/{rut}`** - Obtener por RUT

**POST `/api/funcionarios`** - Crear funcionario

**PUT `/api/funcionarios/{id}`** - Actualizar funcionario

**DELETE `/api/funcionarios/{id}`** - Eliminar funcionario

**Response**:
```json
{
  "id": "550e8400-e29b-41d4-a716-446655440000",
  "rut": "12345678-9",
  "nombre": "Juan",
  "primer_apellido": "Pérez",
  "segundo_apellido": "González",
  "email": "juan.perez@example.com",
  "telefono": "+56912345678",
  "direccion": "Calle Principal",
  "direccion_numero": 123,
  "comuna_id": 1,
  "comuna_nombre": "Santiago",
  "fecha_nacimiento": "1990-05-15",
  "sexo": "Masculino",
  "nacionalidad": "Chilena",
  "etnia": null,
  "estado_civil": "Soltero"
}
```

---

### 9. Contratos (`/api/contratos`)

**GET `/api/contratos`** - Listar todos

**GET `/api/contratos/{id}`** - Obtener por ID (UUID)

**GET `/api/contratos/activos`** - Listar solo activos

**GET `/api/funcionarios/{funcionario_id}/contratos`** - Contratos de un funcionario

**GET `/api/establecimientos/{codigo}/contratos`** - Contratos de un establecimiento

**POST `/api/contratos`** - Crear contrato

**PUT `/api/contratos/{id}`** - Actualizar contrato

**DELETE `/api/contratos/{id}`** - Eliminar contrato

**Response**:
```json
{
  "id": "550e8400-e29b-41d4-a716-446655440000",
  "funcionario_id": "650e8400-e29b-41d4-a716-446655440000",
  "funcionario_nombre": "Juan Pérez González",
  "establecimiento_codigo": "EST001",
  "establecimiento_nombre": "Jardín Infantil Los Peques",
  "entidad_id": 1,
  "entidad_nombre": "Fundación Integra",
  "fecha_inicio": "2025-01-01",
  "fecha_termino": "2025-12-31",
  "sueldo_bruto": 800000,
  "tipo_contrato": "Plazo Fijo",
  "cargo": "Educadora de Párvulos",
  "horas_semanales": 44,
  "activo": true,
  "fecha_creacion": "2025-01-01T00:00:00"
}
```

**Tipos de Contrato**:
- `Indefinido`
- `Plazo Fijo`
- `Honorarios`
- `Reemplazo`

---

### 10. Documentación (`/api/documentos`)

#### POST `/api/documentos/upload`
**Descripción**: Subir archivo con metadatos

**Content-Type**: `multipart/form-data`

**Form Fields**:
- `archivo` (file, requerido): Archivo binario
- `tipo` (string, requerido): Tipo de documento (ej: "contrato", "convenio")
- `descripcion` (string, opcional): Descripción del documento
- `usuario_id` (number, opcional): ID del usuario
- `visibilidad` (string, opcional): "Publico", "Privado" (default), "Restringido"
- `usuarios_con_acceso` (JSON array, opcional): `[123, 456]` para visibilidad restringida
- `tipo_almacenamiento` (string, opcional): "DiscoDuro" (default)

**Response 201**:
```json
{
  "id": 1,
  "tipo": "contrato",
  "nombre": "contrato_juan_perez.pdf",
  "descripcion": "Contrato de prestación de servicios",
  "ruta_almacenamiento": "/storage/contratos/contrato_juan_perez.pdf",
  "fecha_subida": "2025-01-15T10:30:00",
  "usuario_id": 123,
  "hash": "a1b2c3d4e5f6...",
  "version": 1,
  "visibilidad": "Privado",
  "tipo_almacenamiento": "DiscoDuro",
  "usuarios_con_acceso": null
}
```

**Ejemplo con curl**:
```bash
curl -X POST http://localhost:8080/api/documentos/upload \
  -H "Authorization: Bearer {token}" \
  -F "archivo=@/path/to/documento.pdf" \
  -F "tipo=contrato" \
  -F "descripcion=Contrato de prestación de servicios" \
  -F "usuario_id=123" \
  -F "visibilidad=Privado"
```

---

#### Otros Endpoints de Documentación

**GET `/api/documentos`** - Listar todos

**GET `/api/documentos/{id}`** - Obtener por ID

**PUT `/api/documentos/{id}`** - Actualizar metadatos

**DELETE `/api/documentos/{id}`** - Eliminar documento

**POST `/api/documentos`** - Crear solo metadatos (sin archivo)

---

### 11. Formación Inicial (`/api/formacion-inicial`)

Gestión de títulos académicos y formación inicial de los funcionarios.

**GET `/api/formacion-inicial`** - Listar toda la formación inicial

**GET `/api/formacion-inicial/{id}`** - Obtener formación inicial por ID (UUID)

**GET `/api/formacion-inicial/funcionario/{funcionario_id}`** - Listar formación inicial de un funcionario

**POST `/api/formacion-inicial`** - Crear formación inicial

**PUT `/api/formacion-inicial/{id}`** - Actualizar formación inicial

**DELETE `/api/formacion-inicial/{id}`** - Eliminar formación inicial

**Response**:
```json
{
  "id": "550e8400-e29b-41d4-a716-446655440000",
  "anio_titulacion": 2020,
  "titulo": "Educadora de Párvulos",
  "tipo_titulo": "Profesional",
  "especialidad": "Primera Infancia",
  "institucion": "Universidad de Chile",
  "tipo_institucion": "Universidad",
  "duracion_carrera_semestral": 10,
  "modalidad_estudios": "Presencial",
  "mencion": "Educación Parvularia",
  "fecha_titulacion": "2020-12-15",
  "validado": true,
  "pais_titulacion": "Chile",
  "es_predeterminado": true,
  "funcionario": {
    "id": "650e8400-e29b-41d4-a716-446655440000",
    "rut": "12345678-9",
    "nombre": "María",
    "primer_apellido": "González",
    "segundo_apellido": "López",
    "email": "maria.gonzalez@example.com"
  }
}
```

**Request Body (Crear)**:
```json
{
  "anio_titulacion": 2020,
  "titulo": "Educadora de Párvulos",
  "tipo_titulo": "Profesional",
  "especialidad": "Primera Infancia",
  "institucion": "Universidad de Chile",
  "tipo_institucion": "Universidad",
  "duracion_carrera_semestral": 10,
  "modalidad_estudios": "Presencial",
  "mencion": "Educación Parvularia",
  "fecha_titulacion": "2020-12-15",
  "validado": true,
  "pais_titulacion": "Chile",
  "es_predeterminado": true,
  "funcionario_id": "650e8400-e29b-41d4-a716-446655440000"
}
```

**Validaciones de Negocio**:
- `titulo`, `tipo_titulo`, `institucion`, `tipo_institucion`, `modalidad_estudios` y `pais_titulacion` no pueden estar vacíos
- `anio_titulacion` debe estar entre 1900 y 2100
- `duracion_carrera_semestral` debe ser mayor a 0

---

### 12. Datos Laborales (`/api/datos-laborales`)

Gestión de datos laborales y distribución horaria de funcionarios.

**GET `/api/datos-laborales`** - Listar todos los datos laborales

**GET `/api/datos-laborales/{id}`** - Obtener datos laborales por ID (UUID)

**GET `/api/datos-laborales/funcionario/{funcionario_id}`** - Listar datos laborales de un funcionario

**POST `/api/datos-laborales`** - Crear datos laborales

**PUT `/api/datos-laborales/{id}`** - Actualizar datos laborales

**DELETE `/api/datos-laborales/{id}`** - Eliminar datos laborales

**Response**:
```json
{
  "id": "550e8400-e29b-41d4-a716-446655440000",
  "funcion_principal": "Educadora",
  "contrato": {
    "id": "750e8400-e29b-41d4-a716-446655440000",
    "funcionario_id": "650e8400-e29b-41d4-a716-446655440000",
    "establecimiento_codigo": "EST001",
    "fecha_inicio": "2025-01-01",
    "tipo_contrato": "Indefinido",
    "cargo": "Educadora de Párvulos"
  },
  "horas_directivas": 10,
  "horas_tecnico_pedagogicas": 14,
  "horas_aula": 20,
  "total_horas": 44,
  "remuneracion_promedio_ultimos_12_meses": 1200000.0,
  "acreditacion_brp": "Acreditada"
}
```

**Request Body (Crear)**:
```json
{
  "funcion_principal": "Educadora",
  "contrato_id": "750e8400-e29b-41d4-a716-446655440000",
  "horas_directivas": 10,
  "horas_tecnico_pedagogicas": 14,
  "horas_aula": 20,
  "remuneracion_promedio_ultimos_12_meses": 1200000.0,
  "acreditacion_brp": "Acreditada"
}
```

**Validaciones de Negocio**:
- **IMPORTANTE**: El total de horas (`horas_directivas` + `horas_tecnico_pedagogicas` + `horas_aula`) NO puede superar 44 horas semanales
- `funcion_principal` y `acreditacion_brp` no pueden estar vacíos
- `remuneracion_promedio_ultimos_12_meses` no puede ser negativa

---

### 13. Reconocimiento Oficial (`/api/reconocimientos-oficiales`)

Sistema de reconocimiento oficial para establecimientos con máquina de estados.

**Estados posibles**: `Solicitado` → `Aprobado` / `Rechazado` / `Revocado`

**GET `/api/reconocimientos-oficiales`** - Listar todos

**GET `/api/reconocimientos-oficiales/{id}`** - Obtener por ID (UUID)

**GET `/api/reconocimientos-oficiales/establecimiento/{establecimiento_codigo}`** - Listar por establecimiento

**POST `/api/reconocimientos-oficiales`** - Crear solicitud (estado inicial: Solicitado)

**DELETE `/api/reconocimientos-oficiales/{id}`** - Eliminar reconocimiento

**POST `/api/reconocimientos-oficiales/{id}/aprobar`** - Aprobar reconocimiento

**POST `/api/reconocimientos-oficiales/{id}/revocar`** - Revocar reconocimiento aprobado

**POST `/api/reconocimientos-oficiales/{id}/rechazar`** - Rechazar solicitud

**Response**:
```json
{
  "id": "550e8400-e29b-41d4-a716-446655440000",
  "establecimiento": {
    "codigo": "EST001",
    "nombre": "Jardín Infantil Los Peques",
    "rbd": "12345"
  },
  "fecha_solicitud": "2025-01-15",
  "fecha_emision": "2025-02-01",
  "estado": "Aprobado",
  "fecha_revocacion": null,
  "observaciones": "Cumple con todos los requisitos",
  "razon_revocacion": null,
  "activo": true
}
```

**Request Body (Crear)**:
```json
{
  "establecimiento_codigo": "EST001",
  "fecha_solicitud": "2025-01-15",
  "observaciones": "Solicitud de reconocimiento oficial"
}
```

**Request Body (Aprobar)**:
```json
{
  "fecha_emision": "2025-02-01"
}
```

**Request Body (Revocar)**:
```json
{
  "fecha_revocacion": "2025-06-01",
  "razon": "No cumple con los estándares de calidad"
}
```

**Máquina de Estados y Validaciones**:
1. **Solicitado** (estado inicial):
   - Puede pasar a: `Aprobado`, `Rechazado`
   - Validación: Solo se puede crear en estado Solicitado

2. **Aprobado**:
   - Requiere: `fecha_emision` (no puede ser anterior a `fecha_solicitud`)
   - Puede pasar a: `Revocado`
   - Acción: `POST /api/reconocimientos-oficiales/{id}/aprobar`

3. **Revocado**:
   - Requiere: `fecha_revocacion` (no puede ser anterior a `fecha_emision`) y `razon_revocacion`
   - Solo se puede revocar si está en estado `Aprobado`
   - Acción: `POST /api/reconocimientos-oficiales/{id}/revocar`
   - Al revocar: `activo` pasa a `false`

4. **Rechazado**:
   - Solo se puede rechazar si está en estado `Solicitado`
   - Acción: `POST /api/reconocimientos-oficiales/{id}/rechazar`
   - Al rechazar: `activo` pasa a `false`

---

## Modelos TypeScript

### Interfaces para el Frontend

```typescript
// ============= AUTENTICACIÓN =============

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  access_token: string;
  refresh_token: string;
  token_type: string;
  expires_in: number;
}

// DEPRECADO: Ya no se usa registro vía API
// export interface RegisterRequest { ... }

export interface Usuario {
  id: string; // UUID
  rut: string;
  email: string;
  nombre: string;
  primer_apellido: string;
  segundo_apellido: string;
  telefono?: string;
  rol: string; // Ejemplo: "ENCARGADO_DIRNAC", "COORDINADOR_REGIONAL", etc.
  rol_info: RolInfo;
  activo: boolean;
  email_verificado: boolean;
  fecha_creacion: string;
  ultima_conexion?: string;
}

export interface RolInfo {
  permisos: string[]; // Array de permisos en formato "recurso:accion"
  scope: UserScope;
}

export interface UserScope {
  region_id: number | null;
  programa_id: number | null;
  entidad_id: number | null;
  establecimiento_codigo: string | null;
}

export type Permiso = string; // Formato: "recurso:accion" (ej: "usuarios:leer", "contratos:crear")

// Tipos de roles disponibles
export type RolTipo =
  | 'ENCARGADO_DIRNAC'
  | 'COORDINADOR_REGIONAL'
  | 'USUARIO_REGIONAL'
  | 'ENCARGADO_ENTIDAD'
  | 'USUARIO_ENTIDAD'
  | 'ENCARGADO_ESTABLECIMIENTO'
  | 'USUARIO_ESTABLECIMIENTO';

// ============= TERRITORIO =============

export interface Region {
  codigo: number;
  correlativo: number;
  nombre: string;
  abreviacion: string;
}

export interface Provincia {
  id: number;
  codigo: string;
  nombre: string;
  region_codigo: number;
  region_nombre: string;
}

export interface Comuna {
  id: number;
  codigo: string;
  nombre: string;
  provincia_id: number;
  provincia_nombre: string;
  region_codigo: number;
  region_nombre: string;
}

// ============= PROGRAMA Y MODALIDAD =============

export interface Programa {
  id: number;
  nombre: string;
}

export interface Modalidad {
  id: number;
  nombre: string;
  programa_id: number;
  programa_nombre: string;
}

// ============= ESTABLECIMIENTO =============

export interface Establecimiento {
  codigo: string;
  rbd: string;
  nombre: string;
  direccion: string;
  direccion_numero: number;
  latitud?: number;
  longitud?: number;
  ruralidad: string;
  zona_extrema: boolean;
  estado: string;
  fecha_creacion: string;
  fecha_apertura: string;
  telefono?: string;
  email?: string;
  comuna: number;
  comuna_nombre: string;
  modalidad: number;
  modalidad_nombre: string;
  dependencia: string;
  jornada: string;
  administracion: string;
  financiamiento: string;
  capacidad_sala_cuna?: number;
  capacidad_medio_menor?: number;
  capacidad_medio_mayor?: number;
  capacidad_transicion_menor?: number;
  capacidad_transicion_mayor?: number;
}

export interface CrearEstablecimientoRequest {
  codigo: string;
  rbd: string;
  nombre: string;
  direccion: string;
  direccion_numero: number;
  latitud?: number;
  longitud?: number;
  ruralidad: string;
  zona_extrema: boolean;
  estado: string;
  fecha_creacion: string; // "YYYY-MM-DD HH:MM:SS"
  fecha_apertura: string; // "YYYY-MM-DD HH:MM:SS"
  telefono?: string;
  email?: string;
  comuna: number;
  modalidad: number;
  dependencia: string;
  jornada: string;
  administracion: string;
  financiamiento: string;
  capacidad_sala_cuna?: number;
  capacidad_medio_menor?: number;
  capacidad_medio_mayor?: number;
  capacidad_transicion_menor?: number;
  capacidad_transicion_mayor?: number;
}

// ============= ENTIDAD =============

export interface Entidad {
  id: number;
  rut: string;
  nombre: string;
  tipo: TipoEntidad;
  comuna_id: number;
  comuna_nombre: string;
  rut_representante: string;
  nombre_representante: string;
  email_representante: string;
  telefono_representante: string;
  activa: boolean;
  fecha_creacion: string;
}

export type TipoEntidad = 'ONG' | 'Fundación' | 'Corporación' | 'Municipal' | 'Otra';

export interface EntidadRegional {
  id: number;
  entidad_id: number;
  entidad_nombre: string;
  region_codigo: number;
  region_nombre: string;
  fecha_inicio: string;
  fecha_termino?: string;
  activa: boolean;
}

// ============= CONVENIO =============

export interface Convenio {
  id: string; // UUID
  entidad_id: number;
  entidad_nombre: string;
  establecimiento_codigo: string;
  establecimiento_nombre: string;
  fecha_inicio: string;
  fecha_termino?: string;
  activo: boolean;
  fecha_creacion: string;
}

export interface CrearConvenioRequest {
  entidad_id: number;
  establecimiento_codigo: string;
  fecha_inicio: string; // "YYYY-MM-DD"
  fecha_termino?: string; // "YYYY-MM-DD"
  activo: boolean;
}

// ============= FUNCIONARIO =============

export interface Funcionario {
  id: string; // UUID
  rut: string;
  nombre: string;
  primer_apellido: string;
  segundo_apellido: string;
  email: string;
  telefono?: string;
  direccion: string;
  direccion_numero: number;
  comuna_id: number;
  comuna_nombre: string;
  fecha_nacimiento?: string;
  sexo?: string;
  nacionalidad?: string;
  etnia?: string;
  estado_civil?: string;
}

export interface CrearFuncionarioRequest {
  rut: string;
  nombre: string;
  primer_apellido: string;
  segundo_apellido: string;
  email: string;
  telefono?: string;
  direccion: string;
  direccion_numero: number;
  comuna_id: number;
  fecha_nacimiento?: string; // "YYYY-MM-DD"
  sexo?: string;
  nacionalidad?: string;
  etnia?: string;
  estado_civil?: string;
}

// ============= CONTRATO =============

export interface Contrato {
  id: string; // UUID
  funcionario_id: string; // UUID
  funcionario_nombre: string;
  establecimiento_codigo: string;
  establecimiento_nombre: string;
  entidad_id: number;
  entidad_nombre: string;
  fecha_inicio: string;
  fecha_termino?: string;
  sueldo_bruto: number;
  tipo_contrato: TipoContrato;
  cargo: string;
  horas_semanales: number;
  activo: boolean;
  fecha_creacion: string;
}

export type TipoContrato = 'Indefinido' | 'Plazo Fijo' | 'Honorarios' | 'Reemplazo';

export interface CrearContratoRequest {
  funcionario_id: string; // UUID
  establecimiento_codigo: string;
  entidad_id: number;
  fecha_inicio: string; // "YYYY-MM-DD"
  fecha_termino?: string; // "YYYY-MM-DD"
  sueldo_bruto: number;
  tipo_contrato: TipoContrato;
  cargo: string;
  horas_semanales: number;
  activo: boolean;
}

// ============= DOCUMENTACIÓN =============

export interface Documentacion {
  id: number;
  tipo: string;
  nombre: string;
  descripcion?: string;
  ruta_almacenamiento: string;
  fecha_subida: string;
  usuario_id?: number;
  hash?: string;
  version: number;
  visibilidad: Visibilidad;
  tipo_almacenamiento: TipoAlmacenamiento;
  usuarios_con_acceso?: number[];
}

export type Visibilidad = 'Publico' | 'Privado' | 'Restringido';
export type TipoAlmacenamiento = 'DiscoDuro' | 'AzureBlobStorage' | 'MinIO';

// ============= FORMACIÓN INICIAL =============

export interface FormacionInicial {
  id: string; // UUID
  anio_titulacion: number;
  titulo: string;
  tipo_titulo: string;
  especialidad?: string;
  institucion: string;
  tipo_institucion: string;
  duracion_carrera_semestral: number;
  modalidad_estudios: string;
  mencion?: string;
  fecha_titulacion?: string; // "YYYY-MM-DD"
  validado: boolean;
  pais_titulacion: string;
  es_predeterminado: boolean;
  funcionario: Funcionario;
}

export interface CrearFormacionInicialRequest {
  anio_titulacion: number;
  titulo: string;
  tipo_titulo: string;
  especialidad?: string;
  institucion: string;
  tipo_institucion: string;
  duracion_carrera_semestral: number;
  modalidad_estudios: string;
  mencion?: string;
  fecha_titulacion?: string; // "YYYY-MM-DD"
  validado?: boolean;
  pais_titulacion?: string;
  es_predeterminado?: boolean;
  funcionario_id: string; // UUID
}

export interface ActualizarFormacionInicialRequest {
  anio_titulacion?: number;
  titulo?: string;
  tipo_titulo?: string;
  especialidad?: string;
  institucion?: string;
  tipo_institucion?: string;
  duracion_carrera_semestral?: number;
  modalidad_estudios?: string;
  mencion?: string;
  fecha_titulacion?: string;
  validado?: boolean;
  pais_titulacion?: string;
  es_predeterminado?: boolean;
}

// ============= DATOS LABORALES =============

export interface DatosLaborales {
  id: string; // UUID
  funcion_principal: string;
  contrato: Contrato;
  horas_directivas: number;
  horas_tecnico_pedagogicas: number;
  horas_aula: number;
  total_horas: number; // Calculado: suma de las 3 horas anteriores (máximo 44)
  remuneracion_promedio_ultimos_12_meses: number;
  acreditacion_brp: string;
}

export interface CrearDatosLaboralesRequest {
  funcion_principal: string;
  contrato_id: string; // UUID
  horas_directivas: number;
  horas_tecnico_pedagogicas: number;
  horas_aula: number; // IMPORTANTE: total no puede superar 44 horas
  remuneracion_promedio_ultimos_12_meses: number;
  acreditacion_brp: string;
}

export interface ActualizarDatosLaboralesRequest {
  funcion_principal?: string;
  horas_directivas?: number;
  horas_tecnico_pedagogicas?: number;
  horas_aula?: number;
  remuneracion_promedio_ultimos_12_meses?: number;
  acreditacion_brp?: string;
}

// ============= RECONOCIMIENTO OFICIAL =============

export type EstadoReconocimiento = 'Solicitado' | 'Aprobado' | 'Revocado' | 'Rechazado';

export interface ReconocimientoOficial {
  id: string; // UUID
  establecimiento: Establecimiento;
  fecha_solicitud: string; // "YYYY-MM-DD"
  fecha_emision?: string; // "YYYY-MM-DD"
  estado: EstadoReconocimiento;
  fecha_revocacion?: string; // "YYYY-MM-DD"
  observaciones?: string;
  razon_revocacion?: string;
  activo: boolean;
}

export interface CrearReconocimientoOficialRequest {
  establecimiento_codigo: string;
  fecha_solicitud: string; // "YYYY-MM-DD"
  observaciones?: string;
}

export interface AprobarReconocimientoRequest {
  fecha_emision: string; // "YYYY-MM-DD"
}

export interface RevocarReconocimientoRequest {
  fecha_revocacion: string; // "YYYY-MM-DD"
  razon: string;
}

// ============= ERROR =============

export interface ErrorResponse {
  error: string;
}
```

---

## Servicios Angular Recomendados

### 1. AuthService

```typescript
import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable, BehaviorSubject, tap } from 'rxjs';
import { Router } from '@angular/router';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private apiUrl = 'http://localhost:8080/api/auth';
  private currentUserSubject = new BehaviorSubject<Usuario | null>(null);
  public currentUser$ = this.currentUserSubject.asObservable();

  constructor(
    private http: HttpClient,
    private router: Router
  ) {
    // Cargar usuario desde localStorage al iniciar
    const token = this.getAccessToken();
    if (token && !this.isTokenExpired(token)) {
      this.loadUserProfile();
    }
  }

  login(email: string, password: string): Observable<LoginResponse> {
    return this.http.post<LoginResponse>(`${this.apiUrl}/login`, { email, password })
      .pipe(
        tap(response => {
          this.saveTokens(response);
          this.loadUserProfile();
        })
      );
  }

  // NOTA: El endpoint de registro ha sido deprecado
  // Los usuarios deben crearse desde el panel de administración

  logout(): void {
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
    this.currentUserSubject.next(null);
    this.router.navigate(['/login']);
  }

  refreshToken(): Observable<LoginResponse> {
    const refreshToken = this.getRefreshToken();
    return this.http.post<LoginResponse>(`${this.apiUrl}/refresh`, { refresh_token: refreshToken })
      .pipe(
        tap(response => this.saveTokens(response))
      );
  }

  loadUserProfile(): void {
    this.http.get<Usuario>(`${this.apiUrl}/me`).subscribe({
      next: (user) => this.currentUserSubject.next(user),
      error: () => this.logout()
    });
  }

  forgotPassword(email: string): Observable<any> {
    return this.http.post(`${this.apiUrl}/forgot-password`, { email });
  }

  resetPassword(token: string, nueva_password: string): Observable<any> {
    return this.http.post(`${this.apiUrl}/reset-password`, { token, nueva_password });
  }

  getAccessToken(): string | null {
    return localStorage.getItem('access_token');
  }

  getRefreshToken(): string | null {
    return localStorage.getItem('refresh_token');
  }

  isAuthenticated(): boolean {
    const token = this.getAccessToken();
    return token !== null && !this.isTokenExpired(token);
  }

  private saveTokens(response: LoginResponse): void {
    localStorage.setItem('access_token', response.access_token);
    localStorage.setItem('refresh_token', response.refresh_token);
  }

  private isTokenExpired(token: string): boolean {
    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      return payload.exp < Date.now() / 1000;
    } catch {
      return true;
    }
  }
}
```

### 2. HTTP Interceptor para JWT

```typescript
import { Injectable } from '@angular/core';
import { HttpInterceptor, HttpRequest, HttpHandler, HttpEvent, HttpErrorResponse } from '@angular/common/http';
import { Observable, throwError, BehaviorSubject } from 'rxjs';
import { catchError, filter, take, switchMap } from 'rxjs/operators';
import { AuthService } from './auth.service';

@Injectable()
export class AuthInterceptor implements HttpInterceptor {
  private isRefreshing = false;
  private refreshTokenSubject = new BehaviorSubject<string | null>(null);

  constructor(private authService: AuthService) {}

  intercept(req: HttpRequest<any>, next: HttpHandler): Observable<HttpEvent<any>> {
    // Agregar token a la petición
    const token = this.authService.getAccessToken();
    if (token) {
      req = this.addToken(req, token);
    }

    return next.handle(req).pipe(
      catchError((error: HttpErrorResponse) => {
        // Si es 401, intentar refresh token
        if (error.status === 401 && !req.url.includes('/auth/refresh')) {
          return this.handle401Error(req, next);
        }
        return throwError(() => error);
      })
    );
  }

  private addToken(req: HttpRequest<any>, token: string): HttpRequest<any> {
    return req.clone({
      setHeaders: {
        Authorization: `Bearer ${token}`
      }
    });
  }

  private handle401Error(req: HttpRequest<any>, next: HttpHandler): Observable<HttpEvent<any>> {
    if (!this.isRefreshing) {
      this.isRefreshing = true;
      this.refreshTokenSubject.next(null);

      return this.authService.refreshToken().pipe(
        switchMap((response: LoginResponse) => {
          this.isRefreshing = false;
          this.refreshTokenSubject.next(response.access_token);
          return next.handle(this.addToken(req, response.access_token));
        }),
        catchError((error) => {
          this.isRefreshing = false;
          this.authService.logout();
          return throwError(() => error);
        })
      );
    } else {
      return this.refreshTokenSubject.pipe(
        filter(token => token !== null),
        take(1),
        switchMap(token => next.handle(this.addToken(req, token!)))
      );
    }
  }
}
```

### 3. TerritorioService

```typescript
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class TerritorioService {
  private apiUrl = 'http://localhost:8080/api';

  constructor(private http: HttpClient) {}

  // Regiones
  getRegiones(): Observable<Region[]> {
    return this.http.get<Region[]>(`${this.apiUrl}/regiones`);
  }

  getRegion(codigo: number): Observable<Region> {
    return this.http.get<Region>(`${this.apiUrl}/regiones/${codigo}`);
  }

  // Provincias
  getProvincias(): Observable<Provincia[]> {
    return this.http.get<Provincia[]>(`${this.apiUrl}/provincias`);
  }

  getProvinciasByRegion(regionCodigo: number): Observable<Provincia[]> {
    return this.http.get<Provincia[]>(`${this.apiUrl}/regiones/${regionCodigo}/provincias`);
  }

  // Comunas
  getComunas(): Observable<Comuna[]> {
    return this.http.get<Comuna[]>(`${this.apiUrl}/comunas`);
  }

  getComunasByProvincia(provinciaId: number): Observable<Comuna[]> {
    return this.http.get<Comuna[]>(`${this.apiUrl}/provincias/${provinciaId}/comunas`);
  }
}
```

### 4. EstablecimientoService

```typescript
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class EstablecimientoService {
  private apiUrl = 'http://localhost:8080/api';

  constructor(private http: HttpClient) {}

  getEstablecimientos(): Observable<Establecimiento[]> {
    return this.http.get<Establecimiento[]>(`${this.apiUrl}/establecimientos`);
  }

  getEstablecimientosActivos(): Observable<Establecimiento[]> {
    return this.http.get<Establecimiento[]>(`${this.apiUrl}/establecimientos/activos`);
  }

  getEstablecimiento(codigo: string): Observable<Establecimiento> {
    return this.http.get<Establecimiento>(`${this.apiUrl}/establecimientos/${codigo}`);
  }

  getEstablecimientosPorEntidadRegional(entidadRegionalId: string): Observable<Establecimiento[]> {
    return this.http.get<Establecimiento[]>(`${this.apiUrl}/entidades-regionales/${entidadRegionalId}/establecimientos`);
  }

  getEstablecimientosPorRegion(regionCodigo: number): Observable<Establecimiento[]> {
    return this.http.get<Establecimiento[]>(`${this.apiUrl}/regiones/${regionCodigo}/establecimientos`);
  }

  getEstablecimientosPorPrograma(programaId: number): Observable<Establecimiento[]> {
    return this.http.get<Establecimiento[]>(`${this.apiUrl}/programas/${programaId}/establecimientos`);
  }

  getEstablecimientosPorModalidad(modalidadId: number): Observable<Establecimiento[]> {
    return this.http.get<Establecimiento[]>(`${this.apiUrl}/modalidades/${modalidadId}/establecimientos`);
  }

  getEstablecimientosPorConvenio(convenioId: string): Observable<Establecimiento[]> {
    return this.http.get<Establecimiento[]>(`${this.apiUrl}/convenios/${convenioId}/establecimientos`);
  }

  getEstablecimientoPorContrato(contratoId: string): Observable<Establecimiento> {
    return this.http.get<Establecimiento>(`${this.apiUrl}/contratos/${contratoId}/establecimiento`);
  }

  crearEstablecimiento(data: CrearEstablecimientoRequest): Observable<void> {
    return this.http.post<void>(`${this.apiUrl}/establecimientos`, data);
  }

  actualizarEstablecimiento(codigo: string, data: CrearEstablecimientoRequest): Observable<void> {
    return this.http.put<void>(`${this.apiUrl}/establecimientos/${codigo}`, data);
  }

  eliminarEstablecimiento(codigo: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/establecimientos/${codigo}`);
  }
}
```

### 5. DocumentacionService

```typescript
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class DocumentacionService {
  private apiUrl = 'http://localhost:8080/api/documentos';

  constructor(private http: HttpClient) {}

  getDocumentos(): Observable<Documentacion[]> {
    return this.http.get<Documentacion[]>(this.apiUrl);
  }

  getDocumento(id: number): Observable<Documentacion> {
    return this.http.get<Documentacion>(`${this.apiUrl}/${id}`);
  }

  uploadDocumento(
    archivo: File,
    tipo: string,
    descripcion?: string,
    usuarioId?: number,
    visibilidad?: Visibilidad,
    usuariosConAcceso?: number[]
  ): Observable<Documentacion> {
    const formData = new FormData();
    formData.append('archivo', archivo);
    formData.append('tipo', tipo);
    if (descripcion) formData.append('descripcion', descripcion);
    if (usuarioId) formData.append('usuario_id', usuarioId.toString());
    if (visibilidad) formData.append('visibilidad', visibilidad);
    if (usuariosConAcceso) formData.append('usuarios_con_acceso', JSON.stringify(usuariosConAcceso));

    return this.http.post<Documentacion>(`${this.apiUrl}/upload`, formData);
  }

  eliminarDocumento(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }
}
```

### 6. FormacionInicialService

```typescript
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class FormacionInicialService {
  private apiUrl = 'http://localhost:8080/api/formacion-inicial';

  constructor(private http: HttpClient) {}

  getAll(): Observable<FormacionInicial[]> {
    return this.http.get<FormacionInicial[]>(this.apiUrl);
  }

  getById(id: string): Observable<FormacionInicial> {
    return this.http.get<FormacionInicial>(`${this.apiUrl}/${id}`);
  }

  getByFuncionario(funcionarioId: string): Observable<FormacionInicial[]> {
    return this.http.get<FormacionInicial[]>(`${this.apiUrl}/funcionario/${funcionarioId}`);
  }

  crear(data: CrearFormacionInicialRequest): Observable<void> {
    return this.http.post<void>(this.apiUrl, data);
  }

  actualizar(id: string, data: ActualizarFormacionInicialRequest): Observable<void> {
    return this.http.put<void>(`${this.apiUrl}/${id}`, data);
  }

  eliminar(id: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }
}
```

### 7. DatosLaboralesService

```typescript
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class DatosLaboralesService {
  private apiUrl = 'http://localhost:8080/api/datos-laborales';

  constructor(private http: HttpClient) {}

  getAll(): Observable<DatosLaborales[]> {
    return this.http.get<DatosLaborales[]>(this.apiUrl);
  }

  getById(id: string): Observable<DatosLaborales> {
    return this.http.get<DatosLaborales>(`${this.apiUrl}/${id}`);
  }

  getByFuncionario(funcionarioId: string): Observable<DatosLaborales[]> {
    return this.http.get<DatosLaborales[]>(`${this.apiUrl}/funcionario/${funcionarioId}`);
  }

  crear(data: CrearDatosLaboralesRequest): Observable<void> {
    // Validación en el cliente antes de enviar
    const totalHoras = data.horas_directivas + data.horas_tecnico_pedagogicas + data.horas_aula;
    if (totalHoras > 44) {
      return throwError(() => new Error(`El total de horas (${totalHoras}) no puede superar 44 horas semanales`));
    }
    return this.http.post<void>(this.apiUrl, data);
  }

  actualizar(id: string, data: ActualizarDatosLaboralesRequest): Observable<void> {
    return this.http.put<void>(`${this.apiUrl}/${id}`, data);
  }

  eliminar(id: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }
}
```

### 8. ReconocimientoOficialService

```typescript
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class ReconocimientoOficialService {
  private apiUrl = 'http://localhost:8080/api/reconocimientos-oficiales';

  constructor(private http: HttpClient) {}

  getAll(): Observable<ReconocimientoOficial[]> {
    return this.http.get<ReconocimientoOficial[]>(this.apiUrl);
  }

  getById(id: string): Observable<ReconocimientoOficial> {
    return this.http.get<ReconocimientoOficial>(`${this.apiUrl}/${id}`);
  }

  getByEstablecimiento(establecimientoCodigo: string): Observable<ReconocimientoOficial[]> {
    return this.http.get<ReconocimientoOficial[]>(`${this.apiUrl}/establecimiento/${establecimientoCodigo}`);
  }

  crear(data: CrearReconocimientoOficialRequest): Observable<void> {
    return this.http.post<void>(this.apiUrl, data);
  }

  aprobar(id: string, data: AprobarReconocimientoRequest): Observable<void> {
    return this.http.post<void>(`${this.apiUrl}/${id}/aprobar`, data);
  }

  revocar(id: string, data: RevocarReconocimientoRequest): Observable<void> {
    return this.http.post<void>(`${this.apiUrl}/${id}/revocar`, data);
  }

  rechazar(id: string): Observable<void> {
    return this.http.post<void>(`${this.apiUrl}/${id}/rechazar`, {});
  }

  eliminar(id: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }
}
```

---

## Autenticación y Seguridad

### Flujo de Autenticación Recomendado

1. **Login**: Usuario ingresa email y password
2. **Backend valida** credenciales
3. **Backend retorna**: `access_token` (válido 1h) + `refresh_token` (válido 7 días)
4. **Frontend guarda** tokens en localStorage
5. **Interceptor agrega** `Authorization: Bearer {access_token}` a todas las peticiones
6. **Si 401 (token expirado)**: Interceptor usa `refresh_token` para obtener nuevo `access_token`
7. **Si refresh falla**: Redirigir a login

### Protección de Rutas

```typescript
import { Injectable } from '@angular/core';
import { CanActivate, Router } from '@angular/router';
import { AuthService } from './auth.service';

@Injectable({
  providedIn: 'root'
})
export class AuthGuard implements CanActivate {
  constructor(
    private authService: AuthService,
    private router: Router
  ) {}

  canActivate(): boolean {
    if (this.authService.isAuthenticated()) {
      return true;
    }
    this.router.navigate(['/login']);
    return false;
  }
}
```

### Protección por Permisos (Sistema RBAC)

```typescript
import { Injectable } from '@angular/core';
import { CanActivate, ActivatedRouteSnapshot, Router } from '@angular/router';
import { AuthService } from './auth.service';

@Injectable({
  providedIn: 'root'
})
export class PermissionGuard implements CanActivate {
  constructor(
    private authService: AuthService,
    private router: Router
  ) {}

  canActivate(route: ActivatedRouteSnapshot): boolean {
    const requiredPermission = route.data['permission'] as string; // Formato: "recurso:accion"
    const currentUser = this.authService.currentUserSubject.value;

    if (currentUser && this.hasPermission(currentUser, requiredPermission)) {
      return true;
    }

    this.router.navigate(['/unauthorized']);
    return false;
  }

  private hasPermission(user: Usuario, permission: string): boolean {
    return user.rol_info.permisos.includes(permission);
  }
}
```

**Guard para múltiples permisos (cualquiera)**:
```typescript
@Injectable({
  providedIn: 'root'
})
export class AnyPermissionGuard implements CanActivate {
  constructor(
    private authService: AuthService,
    private router: Router
  ) {}

  canActivate(route: ActivatedRouteSnapshot): boolean {
    const requiredPermissions = route.data['permissions'] as string[]; // Array de permisos
    const currentUser = this.authService.currentUserSubject.value;

    if (currentUser && this.hasAnyPermission(currentUser, requiredPermissions)) {
      return true;
    }

    this.router.navigate(['/unauthorized']);
    return false;
  }

  private hasAnyPermission(user: Usuario, permissions: string[]): boolean {
    return permissions.some(permission =>
      user.rol_info.permisos.includes(permission)
    );
  }
}
```

**Uso en routing**:
```typescript
// Protección por un permiso específico
{
  path: 'admin/usuarios',
  component: UsuariosComponent,
  canActivate: [AuthGuard, PermissionGuard],
  data: { permission: 'usuarios:leer' }
}

// Protección por múltiples permisos (cualquiera)
{
  path: 'contratos/crear',
  component: CrearContratoComponent,
  canActivate: [AuthGuard, AnyPermissionGuard],
  data: {
    permissions: ['contratos:crear', 'contratos:gestionar']
  }
}
```

**Helper para verificar permisos en componentes**:
```typescript
// En AuthService
hasPermission(permission: string): boolean {
  const user = this.currentUserSubject.value;
  return user ? user.rol_info.permisos.includes(permission) : false;
}

hasAnyPermission(permissions: string[]): boolean {
  const user = this.currentUserSubject.value;
  return user ? permissions.some(p => user.rol_info.permisos.includes(p)) : false;
}

// Uso en template
<button *ngIf="authService.hasPermission('usuarios:crear')">
  Crear Usuario
</button>
```

### Directivas de Permisos

Crear una directiva personalizada para simplificar la verificación de permisos en templates:

```typescript
import { Directive, Input, TemplateRef, ViewContainerRef, OnInit } from '@angular/core';
import { AuthService } from './auth.service';

@Directive({
  selector: '[hasPermission]'
})
export class HasPermissionDirective implements OnInit {
  @Input() hasPermission!: string; // Permiso requerido

  constructor(
    private templateRef: TemplateRef<any>,
    private viewContainer: ViewContainerRef,
    private authService: AuthService
  ) {}

  ngOnInit() {
    if (this.authService.hasPermission(this.hasPermission)) {
      this.viewContainer.createEmbeddedView(this.templateRef);
    } else {
      this.viewContainer.clear();
    }
  }
}
```

**Uso en templates**:
```html
<!-- Mostrar botón solo si tiene permiso -->
<button *hasPermission="'usuarios:crear'" (click)="crearUsuario()">
  Crear Usuario
</button>

<!-- Mostrar sección completa -->
<div *hasPermission="'contratos:leer'">
  <h2>Contratos</h2>
  <!-- contenido -->
</div>
```

**Directiva para múltiples permisos**:
```typescript
@Directive({
  selector: '[hasAnyPermission]'
})
export class HasAnyPermissionDirective implements OnInit {
  @Input() hasAnyPermission!: string[]; // Array de permisos

  constructor(
    private templateRef: TemplateRef<any>,
    private viewContainer: ViewContainerRef,
    private authService: AuthService
  ) {}

  ngOnInit() {
    if (this.authService.hasAnyPermission(this.hasAnyPermission)) {
      this.viewContainer.createEmbeddedView(this.templateRef);
    } else {
      this.viewContainer.clear();
    }
  }
}
```

**Uso**:
```html
<button *hasAnyPermission="['contratos:crear', 'contratos:gestionar']">
  Nueva Acción
</button>
```

---

## Estructura de Proyecto Recomendada

```
src/
├── app/
│   ├── core/
│   │   ├── guards/
│   │   │   ├── auth.guard.ts
│   │   │   ├── permission.guard.ts
│   │   │   └── any-permission.guard.ts
│   │   ├── interceptors/
│   │   │   └── auth.interceptor.ts
│   │   ├── services/
│   │   │   ├── auth.service.ts
│   │   │   ├── territorio.service.ts
│   │   │   ├── establecimiento.service.ts
│   │   │   ├── entidad.service.ts
│   │   │   ├── convenio.service.ts
│   │   │   ├── funcionario.service.ts
│   │   │   ├── contrato.service.ts
│   │   │   ├── documentacion.service.ts
│   │   │   ├── formacion-inicial.service.ts
│   │   │   ├── datos-laborales.service.ts
│   │   │   └── reconocimiento-oficial.service.ts
│   │   └── models/
│   │       ├── usuario.model.ts
│   │       ├── territorio.model.ts
│   │       ├── establecimiento.model.ts
│   │       ├── entidad.model.ts
│   │       ├── convenio.model.ts
│   │       ├── funcionario.model.ts
│   │       ├── contrato.model.ts
│   │       ├── documentacion.model.ts
│   │       ├── formacion-inicial.model.ts
│   │       ├── datos-laborales.model.ts
│   │       └── reconocimiento-oficial.model.ts
│   │
│   ├── shared/
│   │   ├── components/
│   │   │   ├── header/
│   │   │   ├── sidebar/
│   │   │   ├── loading-spinner/
│   │   │   ├── error-message/
│   │   │   └── confirm-dialog/
│   │   ├── directives/
│   │   │   ├── has-permission.directive.ts
│   │   │   └── has-any-permission.directive.ts
│   │   └── pipes/
│   │       ├── rut.pipe.ts
│   │       └── date-format.pipe.ts
│   │
│   ├── features/
│   │   ├── auth/
│   │   │   ├── login/
│   │   │   ├── forgot-password/
│   │   │   └── reset-password/
│   │   │   # Nota: registro se hace desde panel admin, no hay componente público
│   │   │
│   │   ├── dashboard/
│   │   │   └── dashboard.component.ts
│   │   │
│   │   ├── establecimientos/
│   │   │   ├── list/
│   │   │   ├── detail/
│   │   │   ├── create/
│   │   │   └── edit/
│   │   │
│   │   ├── entidades/
│   │   │   ├── list/
│   │   │   ├── detail/
│   │   │   ├── create/
│   │   │   └── edit/
│   │   │
│   │   ├── convenios/
│   │   │   ├── list/
│   │   │   ├── detail/
│   │   │   └── create/
│   │   │
│   │   ├── funcionarios/
│   │   │   ├── list/
│   │   │   ├── detail/
│   │   │   ├── create/
│   │   │   └── edit/
│   │   │
│   │   ├── contratos/
│   │   │   ├── list/
│   │   │   ├── detail/
│   │   │   └── create/
│   │   │
│   │   ├── documentos/
│   │   │   ├── list/
│   │   │   ├── upload/
│   │   │   └── viewer/
│   │   │
│   │   ├── formacion-inicial/
│   │   │   ├── list/
│   │   │   ├── detail/
│   │   │   ├── create/
│   │   │   └── edit/
│   │   │
│   │   ├── datos-laborales/
│   │   │   ├── list/
│   │   │   ├── create/
│   │   │   └── edit/
│   │   │
│   │   └── reconocimientos-oficiales/
│   │       ├── list/
│   │       ├── detail/
│   │       ├── solicitar/
│   │       └── gestionar/ (aprobar, rechazar, revocar)
│   │
│   ├── app.component.ts
│   ├── app.routes.ts
│   └── app.config.ts
│
└── environments/
    ├── environment.ts
    └── environment.prod.ts
```

---

## Consideraciones de UX

### 1. Formularios con Selects en Cascada

Para el registro de establecimientos o funcionarios, implementar selects en cascada:

```typescript
// En el componente
regiones: Region[] = [];
provincias: Provincia[] = [];
comunas: Comuna[] = [];

ngOnInit() {
  this.territorioService.getRegiones().subscribe(data => this.regiones = data);
}

onRegionChange(regionCodigo: number) {
  this.provincias = [];
  this.comunas = [];
  this.form.patchValue({ provincia_id: null, comuna_id: null });

  this.territorioService.getProvinciasByRegion(regionCodigo)
    .subscribe(data => this.provincias = data);
}

onProvinciaChange(provinciaId: number) {
  this.comunas = [];
  this.form.patchValue({ comuna_id: null });

  this.territorioService.getComunasByProvincia(provinciaId)
    .subscribe(data => this.comunas = data);
}
```

### 2. Validación de RUT

```typescript
// rut-validator.ts
export function rutValidator(): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const rut = control.value;
    if (!rut) return null;

    // Remover puntos y guión
    const cleanRut = rut.replace(/\./g, '').replace('-', '');
    const body = cleanRut.slice(0, -1);
    const dv = cleanRut.slice(-1).toUpperCase();

    // Calcular DV
    let sum = 0;
    let multiplier = 2;

    for (let i = body.length - 1; i >= 0; i--) {
      sum += parseInt(body[i]) * multiplier;
      multiplier = multiplier === 7 ? 2 : multiplier + 1;
    }

    const calculatedDv = 11 - (sum % 11);
    const expectedDv = calculatedDv === 11 ? '0' : calculatedDv === 10 ? 'K' : calculatedDv.toString();

    return dv === expectedDv ? null : { invalidRut: true };
  };
}
```

### 3. Manejo de Errores

```typescript
// error-handler.service.ts
@Injectable({
  providedIn: 'root'
})
export class ErrorHandlerService {
  handleError(error: HttpErrorResponse): string {
    if (error.status === 0) {
      return 'Error de conexión con el servidor';
    }

    if (error.error?.error) {
      return error.error.error;
    }

    switch (error.status) {
      case 400: return 'Datos inválidos';
      case 401: return 'No autorizado';
      case 403: return 'Acceso denegado';
      case 404: return 'No encontrado';
      case 409: return 'El recurso ya existe';
      case 429: return 'Demasiadas solicitudes. Intenta más tarde';
      case 500: return 'Error interno del servidor';
      default: return 'Error desconocido';
    }
  }
}
```

### 4. Formato de Fechas

El backend espera fechas en formatos específicos:
- **Fechas simples**: `YYYY-MM-DD` (ej: "2025-01-15")
- **Fechas con hora**: `YYYY-MM-DD HH:MM:SS` (ej: "2025-01-15 10:30:00")

```typescript
// date-utils.ts
export function formatDate(date: Date): string {
  return date.toISOString().split('T')[0]; // "YYYY-MM-DD"
}

export function formatDateTime(date: Date): string {
  const pad = (n: number) => n.toString().padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ` +
         `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}
```

### 5. Upload de Archivos con Progress

```typescript
uploadArchivo(archivo: File, metadata: any) {
  const formData = new FormData();
  formData.append('archivo', archivo);
  Object.keys(metadata).forEach(key => {
    formData.append(key, metadata[key]);
  });

  return this.http.post<Documentacion>(`${this.apiUrl}/upload`, formData, {
    reportProgress: true,
    observe: 'events'
  }).pipe(
    map(event => {
      if (event.type === HttpEventType.UploadProgress && event.total) {
        const progress = Math.round(100 * event.loaded / event.total);
        return { status: 'progress', progress };
      } else if (event.type === HttpEventType.Response) {
        return { status: 'complete', data: event.body };
      }
      return { status: 'pending' };
    })
  );
}
```

---

## Ejemplos de Implementación

### Componente de Login

```typescript
import { Component } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-login',
  templateUrl: './login.component.html'
})
export class LoginComponent {
  loginForm: FormGroup;
  loading = false;
  error = '';

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private router: Router
  ) {
    this.loginForm = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
      password: ['', Validators.required]
    });
  }

  onSubmit() {
    if (this.loginForm.invalid) return;

    this.loading = true;
    this.error = '';

    const { email, password } = this.loginForm.value;

    this.authService.login(email, password).subscribe({
      next: () => {
        this.router.navigate(['/dashboard']);
      },
      error: (err) => {
        this.loading = false;
        if (err.status === 429) {
          this.error = err.error.error; // Mensaje de rate limiting
        } else if (err.status === 401) {
          this.error = 'Credenciales inválidas';
        } else {
          this.error = 'Error al iniciar sesión';
        }
      }
    });
  }
}
```

### Componente de Crear Establecimiento

```typescript
import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { EstablecimientoService } from '../../core/services/establecimiento.service';
import { TerritorioService } from '../../core/services/territorio.service';
import { ProgramaService } from '../../core/services/programa.service';

@Component({
  selector: 'app-crear-establecimiento',
  templateUrl: './crear-establecimiento.component.html'
})
export class CrearEstablecimientoComponent implements OnInit {
  form: FormGroup;
  loading = false;

  regiones: Region[] = [];
  provincias: Provincia[] = [];
  comunas: Comuna[] = [];
  programas: Programa[] = [];
  modalidades: Modalidad[] = [];

  constructor(
    private fb: FormBuilder,
    private establecimientoService: EstablecimientoService,
    private territorioService: TerritorioService,
    private programaService: ProgramaService,
    private router: Router
  ) {
    this.form = this.fb.group({
      codigo: ['', Validators.required],
      rbd: ['', Validators.required],
      nombre: ['', Validators.required],
      direccion: ['', Validators.required],
      direccion_numero: [null, Validators.required],
      region_codigo: [null, Validators.required],
      provincia_id: [null, Validators.required],
      comuna: [null, Validators.required],
      programa_id: [null, Validators.required],
      modalidad: [null, Validators.required],
      dependencia: ['', Validators.required],
      jornada: ['', Validators.required],
      // ... otros campos
    });
  }

  ngOnInit() {
    this.territorioService.getRegiones().subscribe(data => this.regiones = data);
    this.programaService.getProgramas().subscribe(data => this.programas = data);
  }

  onRegionChange(regionCodigo: number) {
    this.provincias = [];
    this.comunas = [];
    this.territorioService.getProvinciasByRegion(regionCodigo)
      .subscribe(data => this.provincias = data);
  }

  onProvinciaChange(provinciaId: number) {
    this.comunas = [];
    this.territorioService.getComunasByProvincia(provinciaId)
      .subscribe(data => this.comunas = data);
  }

  onProgramaChange(programaId: number) {
    this.modalidades = [];
    this.programaService.getModalidadesByPrograma(programaId)
      .subscribe(data => this.modalidades = data);
  }

  onSubmit() {
    if (this.form.invalid) return;

    this.loading = true;

    const data: CrearEstablecimientoRequest = {
      ...this.form.value,
      fecha_creacion: formatDateTime(new Date()),
      fecha_apertura: formatDateTime(new Date()),
      ruralidad: 'Urbano',
      zona_extrema: false,
      estado: 'Activo'
    };

    this.establecimientoService.crearEstablecimiento(data).subscribe({
      next: () => {
        this.router.navigate(['/establecimientos']);
      },
      error: (err) => {
        this.loading = false;
        alert('Error al crear establecimiento: ' + err.error.error);
      }
    });
  }
}
```

### Componente de Upload de Documentos

```typescript
import { Component } from '@angular/core';
import { DocumentacionService } from '../../core/services/documentacion.service';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-upload-documento',
  templateUrl: './upload-documento.component.html'
})
export class UploadDocumentoComponent {
  selectedFile: File | null = null;
  uploadProgress = 0;
  uploading = false;
  tipo = '';
  descripcion = '';
  visibilidad: Visibilidad = 'Privado';

  constructor(
    private documentacionService: DocumentacionService,
    private authService: AuthService
  ) {}

  onFileSelected(event: Event) {
    const target = event.target as HTMLInputElement;
    if (target.files && target.files.length > 0) {
      this.selectedFile = target.files[0];
    }
  }

  onUpload() {
    if (!this.selectedFile || !this.tipo) {
      alert('Selecciona un archivo y especifica el tipo');
      return;
    }

    this.uploading = true;
    const usuarioId = this.authService.currentUserSubject.value?.id;

    this.documentacionService.uploadDocumento(
      this.selectedFile,
      this.tipo,
      this.descripcion,
      usuarioId ? parseInt(usuarioId) : undefined,
      this.visibilidad
    ).subscribe({
      next: (event) => {
        if (event.status === 'progress') {
          this.uploadProgress = event.progress;
        } else if (event.status === 'complete') {
          alert('Documento subido exitosamente');
          this.resetForm();
        }
      },
      error: (err) => {
        this.uploading = false;
        alert('Error al subir documento: ' + err.error.error);
      }
    });
  }

  resetForm() {
    this.selectedFile = null;
    this.uploadProgress = 0;
    this.uploading = false;
    this.tipo = '';
    this.descripcion = '';
    this.visibilidad = 'Privado';
  }
}
```

---

## Configuración de Ambiente

### environment.ts

```typescript
export const environment = {
  production: false,
  apiUrl: 'http://localhost:8080/api',
  swaggerUrl: 'http://localhost:8080/swagger-ui/'
};
```

### environment.prod.ts

```typescript
export const environment = {
  production: true,
  apiUrl: 'https://api.vtf.gob.cl/api',
  swaggerUrl: 'https://api.vtf.gob.cl/swagger-ui/'
};
```

---

## Checklist de Implementación

### Fase 1: Autenticación y Autorización
- [ ] Implementar AuthService (login, refresh, logout, forgot/reset password)
- [ ] Implementar AuthInterceptor con manejo de refresh token automático
- [ ] Crear componentes de login, forgot-password, reset-password
- [ ] Implementar AuthGuard para rutas autenticadas
- [ ] Implementar PermissionGuard y AnyPermissionGuard para sistema RBAC
- [ ] Agregar helpers en AuthService: hasPermission(), hasAnyPermission()
- [ ] Probar flujo completo de autenticación y autorización

### Fase 2: Navegación y Layout
- [ ] Crear layout principal con header y sidebar
- [ ] Implementar menú de navegación dinámico según permisos del usuario
- [ ] Mostrar/ocultar opciones de menú usando hasPermission()
- [ ] Crear dashboard inicial personalizado según rol y scope

### Fase 3: Módulos Core
- [ ] Implementar módulo de Territorio (regiones, provincias, comunas)
- [ ] Implementar módulo de Programas y Modalidades
- [ ] Implementar módulo de Establecimientos
- [ ] Implementar módulo de Entidades

### Fase 4: Módulos de Gestión
- [ ] Implementar módulo de Convenios
- [ ] Implementar módulo de Funcionarios
- [ ] Implementar módulo de Contratos

### Fase 5: Documentación
- [ ] Implementar upload de documentos
- [ ] Implementar listado de documentos
- [ ] Implementar visualizador de documentos

### Fase 6: Módulos de Funcionarios Avanzados
- [ ] Implementar módulo de Formación Inicial
  - [ ] Listado de títulos por funcionario
  - [ ] Crear/Editar títulos académicos
  - [ ] Validar año de titulación y duración de carrera
- [ ] Implementar módulo de Datos Laborales
  - [ ] Visualización de distribución horaria
  - [ ] Validación de total de horas (máximo 44)
  - [ ] Gráfico de distribución (directivas, técnico-pedagógicas, aula)

### Fase 7: Reconocimiento Oficial
- [ ] Implementar módulo de Reconocimiento Oficial
  - [ ] Formulario de solicitud
  - [ ] Listado por establecimiento
  - [ ] Gestión de estados (aprobar, rechazar, revocar)
  - [ ] Visualización de máquina de estados
  - [ ] Validaciones de fechas según estado

### Fase 8: Optimización y Testing
- [ ] Implementar loading spinners
- [ ] Implementar manejo de errores global
- [ ] Agregar validaciones en formularios
- [ ] Testing unitario de servicios
- [ ] Testing E2E de flujos críticos

---

## Permisos Disponibles en el Sistema

A continuación se listan los permisos más comunes disponibles en el sistema RBAC. Los permisos siguen el formato `recurso:accion`.

### Usuarios
- `usuarios:leer` - Ver listado y detalles de usuarios
- `usuarios:crear` - Crear nuevos usuarios
- `usuarios:actualizar` - Editar usuarios existentes
- `usuarios:eliminar` - Eliminar usuarios

### Regiones, Provincias y Comunas
- `regiones:leer` - Ver regiones
- `regiones:crear` - Crear regiones (admin)
- `regiones:actualizar` - Editar regiones (admin)
- `regiones:eliminar` - Eliminar regiones (admin)
- `provincias:leer` - Ver provincias
- `comunas:leer` - Ver comunas

### Establecimientos
- `establecimientos:leer` - Ver listado de establecimientos
- `establecimientos:crear` - Crear nuevos establecimientos
- `establecimientos:actualizar` - Editar establecimientos
- `establecimientos:eliminar` - Eliminar establecimientos

### Entidades
- `entidades:leer` - Ver listado de entidades
- `entidades:crear` - Crear nuevas entidades
- `entidades:actualizar` - Editar entidades
- `entidades:eliminar` - Eliminar entidades

### Convenios
- `convenios:leer` - Ver convenios
- `convenios:crear` - Crear convenios
- `convenios:actualizar` - Editar convenios
- `convenios:eliminar` - Eliminar convenios

### Funcionarios
- `funcionarios:leer` - Ver funcionarios
- `funcionarios:crear` - Crear funcionarios
- `funcionarios:actualizar` - Editar funcionarios
- `funcionarios:eliminar` - Eliminar funcionarios

### Contratos
- `contratos:leer` - Ver contratos
- `contratos:crear` - Crear contratos
- `contratos:actualizar` - Editar contratos
- `contratos:eliminar` - Eliminar contratos
- `contratos:gestionar` - Permiso especial para gestión completa

### Documentos
- `documentos:leer` - Ver y descargar documentos
- `documentos:crear` - Subir nuevos documentos
- `documentos:actualizar` - Editar metadatos de documentos
- `documentos:eliminar` - Eliminar documentos

**Nota**: Para verificar los permisos exactos disponibles en tu instalación, consulta la tabla `permisos` en la base de datos o revisa la documentación RBAC en `docs/rbac/`.

---

## Recursos Adicionales

### Documentación del Backend
- **Swagger UI**: http://localhost:8080/swagger-ui/
- **OpenAPI JSON**: http://localhost:8080/api-docs/openapi.json
- **Docs del proyecto**: `docs/` en el repositorio

### Librerías Recomendadas para Angular
- **Angular Material**: Para componentes UI
- **ngx-charts**: Para gráficos y visualizaciones
- **leaflet**: Para mapas (establecimientos con coordenadas)
- **ngx-mask**: Para máscaras en inputs (RUT, teléfono)
- **date-fns**: Para manejo de fechas

### Convenciones de Código
- Usar `OnPush` change detection cuando sea posible
- Desuscribirse de observables en `ngOnDestroy`
- Usar reactive forms para formularios complejos
- Lazy loading para módulos de features

---

## Historial de Cambios

### 2025-12-05
- ✅ **Nuevos módulos documentados**:
  - **Formación Inicial**: Gestión de títulos académicos y formación de funcionarios
  - **Datos Laborales**: Distribución horaria y datos laborales con validación de 44 horas máximas
  - **Reconocimiento Oficial**: Sistema de reconocimiento con máquina de estados (Solicitado → Aprobado/Rechazado/Revocado)
- ✅ Actualización de arquitectura del backend (17 módulos)
- ✅ Nuevos modelos TypeScript para los 3 módulos
- ✅ Nuevos servicios Angular: `FormacionInicialService`, `DatosLaboralesService`, `ReconocimientoOficialService`
- ✅ Actualización de almacenamiento: MinIO (S3-compatible) como prioridad
- ✅ Actualización de estructura de proyecto con nuevos módulos
- ✅ Actualización del checklist de implementación (Fases 6-8)
- ✅ Documentación completa de endpoints, validaciones y máquina de estados

### 2025-10-10
- ✅ Actualización completa para sistema RBAC basado en permisos de BD
- ⚠️ Endpoint `/api/auth/register` deprecado (HTTP 410)
- ✅ Actualización de estructura de `Usuario` y `RolInfo` con permisos y scope
- ✅ Nuevos guards: `PermissionGuard` y `AnyPermissionGuard`
- ✅ Nuevas directivas: `hasPermission` y `hasAnyPermission`
- ✅ Documentación de permisos disponibles en el sistema

### 2025-10-07
- Versión inicial de la guía

---

**Última actualización**: 2025-12-05
**Versión del Backend**: 1.2.0 (Módulos de Formación, Datos Laborales y Reconocimiento Oficial)
**Autor**: Sistema VTF Backend Team
