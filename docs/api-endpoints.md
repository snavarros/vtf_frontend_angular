# API Endpoints - VTF Backend

Documentación completa de todos los endpoints disponibles en el backend VTF.

**Base URL:** `/api`

---

## 1. AUTENTICACIÓN

### Auth Controller
| Método | Ruta | Descripción | Auth | Permisos |
|--------|------|-------------|------|----------|
| POST | `/auth/login` | Login con email/password | No | - |
| POST | `/auth/register` | Registrar usuario (DEPRECATED) | Sí | - |
| POST | `/auth/refresh` | Refrescar token JWT | No | - |
| GET | `/auth/me` | Obtener perfil del usuario autenticado | Sí | Bearer token |
| POST | `/auth/forgot-password` | Solicitar recuperación de contraseña | No | - |
| POST | `/auth/reset-password` | Resetear contraseña usando token | No | - |

---

## 2. FUNCIONARIOS

### Funcionario Controller
| Método | Ruta | Descripción | Parámetros | Auth | Permisos |
|--------|------|-------------|-----------|------|----------|
| POST | `/funcionarios` | Crear funcionario | - | Sí | funcionario:crear |
| GET | `/funcionarios` | Listar todos los funcionarios | - | Sí | funcionario:leer |
| GET | `/funcionarios/{id}` | Obtener funcionario por UUID | id (UUID) | Sí | funcionario:leer |
| GET | `/funcionarios/rut/{rut}` | Obtener funcionario por RUT | rut (String) | No | - |
| PUT | `/funcionarios/{id}` | Actualizar funcionario | id (UUID) | Sí | funcionario:editar |
| DELETE | `/funcionarios/{id}` | Eliminar funcionario | id (UUID) | Sí | funcionario:eliminar |

---

## 3. CONTRATOS

### Contrato Controller
| Método | Ruta | Descripción | Parámetros | Auth | Permisos |
|--------|------|-------------|-----------|------|----------|
| POST | `/contratos` | Crear contrato | - | Sí | contrato:crear |
| GET | `/contratos` | Listar todos los contratos | - | Sí | contrato:leer |
| GET | `/contratos/{id}` | Obtener contrato por ID | id (UUID) | Sí | contrato:leer |
| GET | `/contratos/funcionario/{funcionario_id}` | Obtener contratos por funcionario | funcionario_id (UUID) | No | - |
| GET | `/contratos/entidad-regional/{entidad_regional_id}` | Obtener contratos por entidad regional | entidad_regional_id (UUID) | No | - |
| GET | `/contratos/funcionario/{funcionario_id}/activos` | Obtener contratos activos por funcionario | funcionario_id (UUID) | No | - |
| PUT | `/contratos/{id}` | Actualizar contrato | id (UUID) | Sí | contrato:editar |
| DELETE | `/contratos/{id}` | Eliminar contrato | id (UUID) | Sí | contrato:eliminar |

**Nota:** Para obtener funcionarios de un establecimiento, se puede usar `GET /contratos` y filtrar por `establecimiento_codigo`.

---

## 4. ESTABLECIMIENTOS

### Establecimiento Controller
| Método | Ruta | Descripción | Parámetros | Auth | Permisos |
|--------|------|-------------|-----------|------|----------|
| POST | `/establecimientos` | Crear establecimiento | - | Sí | establecimiento:crear |
| GET | `/establecimientos` | Listar todos los establecimientos | - | Sí | establecimiento:leer |
| GET | `/establecimientos/{codigo}` | Obtener establecimiento por código | codigo (String) | Sí | establecimiento:leer |
| PUT | `/establecimientos/{codigo}` | Actualizar establecimiento | codigo (String) | Sí | establecimiento:editar |
| DELETE | `/establecimientos/{codigo}` | Eliminar establecimiento | codigo (String) | Sí | establecimiento:eliminar |
| GET | `/establecimientos/activos` | Listar establecimientos activos | - | Sí | establecimiento:leer |
| GET | `/entidades-regionales/{id}/establecimientos` | Obtener establecimientos por entidad regional | id (UUID) | Sí | establecimiento:leer |
| GET | `/regiones/{codigo}/establecimientos` | Obtener establecimientos por región | codigo (i32) | Sí | establecimiento:leer |
| GET | `/programas/{id}/establecimientos` | Obtener establecimientos por programa | id (i32) | Sí | establecimiento:leer |
| GET | `/modalidades/{id}/establecimientos` | Obtener establecimientos por modalidad | id (i32) | Sí | establecimiento:leer |
| GET | `/convenios/{id}/establecimientos` | Obtener establecimientos por convenio | id (UUID) | Sí | establecimiento:leer |
| GET | `/contratos/{id}/establecimiento` | Obtener establecimiento por contrato | id (UUID) | Sí | establecimiento:leer |
| GET | `/establecimientos/buscar` | Buscar establecimientos (autocomplete) | q (String), limit (opcional) | Sí | establecimiento:leer |

---

## 5. CONVENIOS

### Convenio Controller
| Método | Ruta | Descripción | Parámetros | Auth | Permisos |
|--------|------|-------------|-----------|------|----------|
| POST | `/convenios` | Crear convenio | - | Sí | convenio:crear |
| GET | `/convenios` | Listar todos los convenios | - | Sí | convenio:leer |
| GET | `/convenios/{id}` | Obtener convenio por UUID | id (UUID) | Sí | convenio:leer |
| GET | `/convenios/activos` | Listar convenios activos | - | Sí | convenio:leer |
| GET | `/convenios/entidad/{entidad_id}` | Obtener convenios por entidad | entidad_id (UUID) | Sí | convenio:leer |
| GET | `/convenios/establecimiento/{codigo}` | Obtener convenios por establecimiento | codigo (String) | Sí | convenio:leer |
| GET | `/convenios/vigentes` | Listar convenios vigentes | - | Sí | convenio:leer |
| PUT | `/convenios/{id}` | Actualizar convenio | id (UUID) | Sí | convenio:editar |
| DELETE | `/convenios/{id}` | Eliminar convenio | id (UUID) | Sí | convenio:eliminar |
| GET | `/convenios/{id}/documentos` | Listar documentos del convenio | id (UUID) | Sí | documentacion:leer |
| POST | `/convenios/{id}/documentos/{doc_id}` | Asociar documento a convenio | id (UUID), doc_id (UUID) | Sí | documentacion:crear |
| DELETE | `/convenios/{id}/documentos/{doc_id}` | Eliminar documento del convenio | id (UUID), doc_id (UUID) | Sí | documentacion:eliminar |

---

## 6. ENTIDADES

### Entidad Controller
| Método | Ruta | Descripción | Parámetros | Auth | Permisos |
|--------|------|-------------|-----------|------|----------|
| POST | `/entidades` | Crear entidad | - | Sí | entidad:crear |
| GET | `/entidades` | Listar todas las entidades | - | Sí | entidad:leer |
| GET | `/entidades/activas` | Listar entidades activas | - | Sí | entidad:leer |
| GET | `/entidades/{id}` | Obtener entidad por UUID | id (UUID) | Sí | entidad:leer |
| GET | `/regiones/{region_codigo}/entidades` | Obtener entidades por región | region_codigo (i32) | Sí | entidad:leer |
| PUT | `/entidades/{id}` | Actualizar entidad | id (UUID) | Sí | entidad:editar |
| DELETE | `/entidades/{id}` | Eliminar entidad | id (UUID) | Sí | entidad:eliminar |

### Entidad Regional Controller
| Método | Ruta | Descripción | Parámetros | Auth | Permisos |
|--------|------|-------------|-----------|------|----------|
| POST | `/entidades-regionales` | Crear entidad regional | - | Sí | entidad:crear |
| GET | `/entidades-regionales` | Listar todas las entidades regionales | - | Sí | entidad:leer |
| GET | `/entidades-regionales/{id}` | Obtener entidad regional por UUID | id (UUID) | Sí | entidad:leer |
| GET | `/entidades/{entidad_id}/regiones` | Obtener regiones por entidad | entidad_id (UUID) | Sí | entidad:leer |
| GET | `/regiones/{region_codigo}/entidades-regionales` | Obtener entidades regionales por región | region_codigo (i32) | Sí | entidad:leer |
| PUT | `/entidades-regionales/{id}` | Actualizar entidad regional | id (UUID) | Sí | entidad:editar |
| DELETE | `/entidades-regionales/{id}` | Eliminar entidad regional | id (UUID) | Sí | entidad:eliminar |

---

## 7. DOCUMENTACIÓN

### Documentacion Controller
| Método | Ruta | Descripción | Parámetros | Auth | Permisos |
|--------|------|-------------|-----------|------|----------|
| POST | `/documentos` | Crear documento | - | Sí | documentacion:crear |
| GET | `/documentos` | Listar todos los documentos | - | Sí | documentacion:leer |
| GET | `/documentos/{id}` | Obtener documento por UUID | id (UUID) | Sí | documentacion:leer |
| PUT | `/documentos/{id}` | Actualizar documento | id (UUID) | Sí | documentacion:editar |
| DELETE | `/documentos/{id}` | Eliminar documento | id (UUID) | Sí | documentacion:eliminar |
| POST | `/documentos/upload` | Subir archivo (multipart) | - | No | - |

---

## 8. PROGRAMAS Y MODALIDADES

### Programa Controller
| Método | Ruta | Descripción | Parámetros | Auth | Permisos |
|--------|------|-------------|-----------|------|----------|
| POST | `/programas` | Crear programa | - | Sí | programa:crear |
| GET | `/programas` | Listar todos los programas | - | Sí | programa:leer |
| GET | `/programas/{id}` | Obtener programa por ID | id (i32) | Sí | programa:leer |
| PUT | `/programas/{id}` | Actualizar programa | id (i32) | Sí | programa:editar |
| DELETE | `/programas/{id}` | Eliminar programa | id (i32) | Sí | programa:editar |

### Modalidad Controller
| Método | Ruta | Descripción | Parámetros | Auth | Permisos |
|--------|------|-------------|-----------|------|----------|
| POST | `/modalidades` | Crear modalidad | - | Sí | modalidad:crear |
| GET | `/modalidades` | Listar todas las modalidades | - | Sí | modalidad:leer |
| GET | `/modalidades/{id}` | Obtener modalidad por ID | id (i32) | Sí | modalidad:leer |
| GET | `/programas/{id}/modalidades` | Obtener modalidades por programa | id (i32) | Sí | modalidad:leer |
| PUT | `/modalidades/{id}` | Actualizar modalidad | id (i32) | Sí | modalidad:editar |
| DELETE | `/modalidades/{id}` | Eliminar modalidad | id (i32) | Sí | modalidad:eliminar |

---

## 9. NIVELES Y GRUPOS

### Nivel Controller
| Método | Ruta | Descripción | Parámetros | Auth | Permisos |
|--------|------|-------------|-----------|------|----------|
| GET | `/niveles` | Listar todos los niveles educativos | - | No | - |
| GET | `/niveles/{id}` | Obtener nivel por ID | id (i32) | No | - |
| GET | `/niveles/macro/{nivel_macro}` | Obtener niveles por nivel macro | nivel_macro (String) | No | - |

### Grupo Controller
| Método | Ruta | Descripción | Parámetros | Auth | Permisos |
|--------|------|-------------|-----------|------|----------|
| POST | `/grupos` | Crear grupo | - | No | - |
| GET | `/grupos` | Listar todos los grupos | - | No | - |
| GET | `/grupos/{id}` | Obtener grupo por ID | id (i32) | No | - |
| GET | `/grupos/establecimiento/{codigo}` | Obtener grupos por establecimiento | codigo (String) | No | - |
| DELETE | `/grupos/{id}` | Eliminar grupo | id (i32) | No | - |

---

## 10. TERRITORIO

### Region Controller
| Método | Ruta | Descripción | Parámetros | Auth | Permisos |
|--------|------|-------------|-----------|------|----------|
| POST | `/regiones` | Crear región | - | Sí | territorio:crear |
| GET | `/regiones` | Listar todas las regiones | - | Sí | territorio:leer |
| GET | `/regiones/{codigo}` | Obtener región por código | codigo (i32) | Sí | territorio:leer |
| PUT | `/regiones/{codigo}` | Actualizar región | codigo (i32) | Sí | territorio:editar |
| DELETE | `/regiones/{codigo}` | Eliminar región | codigo (i32) | Sí | territorio:eliminar |

### Provincia Controller
| Método | Ruta | Descripción | Parámetros | Auth | Permisos |
|--------|------|-------------|-----------|------|----------|
| POST | `/provincias` | Crear provincia | - | Sí | territorio:crear |
| GET | `/provincias` | Listar todas las provincias | - | Sí | territorio:leer |
| GET | `/provincias/{id}` | Obtener provincia por ID | id (i32) | Sí | territorio:leer |
| GET | `/regiones/{codigo}/provincias` | Obtener provincias por región | codigo (i32) | Sí | territorio:leer |
| PUT | `/provincias/{id}` | Actualizar provincia | id (i32) | Sí | territorio:editar |
| DELETE | `/provincias/{id}` | Eliminar provincia | id (i32) | Sí | territorio:editar |

### Comuna Controller
| Método | Ruta | Descripción | Parámetros | Auth | Permisos |
|--------|------|-------------|-----------|------|----------|
| POST | `/comunas` | Crear comuna | - | Sí | territorio:crear |
| GET | `/comunas` | Listar todas las comunas | - | Sí | territorio:leer |
| GET | `/comunas/{id}` | Obtener comuna por ID | id (i32) | Sí | territorio:leer |
| GET | `/provincias/{id}/comunas` | Obtener comunas por provincia | id (i32) | Sí | territorio:leer |
| PUT | `/comunas/{id}` | Actualizar comuna | id (i32) | Sí | territorio:editar |
| DELETE | `/comunas/{id}` | Eliminar comuna | id (i32) | Sí | territorio:editar |

---

## Notas de Seguridad

1. **Autenticación:** La mayoría de endpoints requieren token Bearer JWT
2. **Alcance:** Usuarios con restricción de alcance regional o por establecimiento son filtrados automáticamente
3. **Permisos:** Sistema RBAC con formato módulo:acción (ej: funcionario:crear)
4. **Endpoints Públicos:** Nivel y Grupo no requieren autenticación

---

## Funcionalidades Especiales

### Obtener Funcionarios por Establecimiento

**No existe endpoint directo**, pero se puede obtener mediante:

1. **Vía Contratos:**
   ```
   GET /api/contratos
   ```
   - Filtrar por `establecimiento_codigo` en la respuesta
   - Extraer `funcionario_id` de cada contrato
   - Obtener funcionarios con `GET /api/funcionarios/{id}`

2. **Alternativa - Todos los contratos:**
   ```
   GET /api/contratos
   ```
   - El backend devuelve contratos con información completa incluyendo funcionario

---

**Total de Endpoints:** 108 endpoints distribuidos en 15 controladores

**Última actualización:** 2025-10-29
