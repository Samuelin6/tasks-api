# Tasks API

API REST para gestionar tareas (CRUD) con validaciones, manejo de errores en JSON, pruebas automatizadas, documentación OpenAPI/Swagger, Dockerfile y pipeline de CI.

## Stack y por qué

| Pieza | Elección | Motivo |
|---|---|---|
| Lenguaje | **Node.js 22 (JavaScript)** | Arranque rápido, ecosistema maduro para APIs y el que más uso en mis proyectos. |
| Framework | **Express 5** | Minimalista y estándar de facto. La v5 captura automáticamente los errores lanzados en los handlers, así el manejo de errores queda centralizado en un solo middleware. |
| Persistencia | **SQLite integrado de Node** (`node:sqlite`) | Base de datos real en un solo archivo, sin infraestructura y sin dependencias nativas que compilar. En las pruebas se usa SQLite **en memoria**, así cada prueba arranca limpia. |
| Pruebas | **Jest + Supertest** | Prueban la API de punta a punta por HTTP sin levantar un puerto. |
| Documentación | **OpenAPI 3 + Swagger UI** | Contrato de la API navegable en `/api-docs`. |

## Estructura (separación por capas)

```
src/
├── app.js                  # Arma la app e inyecta dependencias capa por capa
├── server.js               # Punto de entrada (levanta el puerto)
├── config/database.js      # Conexión SQLite y creación del esquema
├── routes/                 # Rutas → controlador
├── controllers/            # Capa HTTP: lee la petición y decide el código de estado
├── services/               # Lógica de negocio: valida y decide errores de dominio
├── repositories/           # Acceso a datos: único lugar con SQL
├── validators/             # Validación y normalización del body y del id
├── errors/                 # AppError, ValidationError, NotFoundError
└── middlewares/            # 404 de rutas y manejador global de errores
docs/openapi.yaml           # Especificación OpenAPI 3
tests/tasks.test.js         # Pruebas automatizadas (15 casos)
```

El flujo es `route → controller → service → repository`. Cada capa recibe la siguiente por parámetro (inyección de dependencias), lo que permite cambiar SQLite por otra base de datos tocando solo el repositorio.

## Endpoints

| Método | Ruta | Descripción | Éxito | Errores |
|---|---|---|---|---|
| GET | `/api/tasks` | Lista todas las tareas | 200 | — |
| GET | `/api/tasks/{id}` | Obtiene una tarea | 200 | 400, 404 |
| POST | `/api/tasks` | Crea una tarea | 201 + header `Location` | 400 |
| PUT | `/api/tasks/{id}` | Reemplaza una tarea | 200 | 400, 404 |
| DELETE | `/api/tasks/{id}` | Elimina una tarea | 204 (sin cuerpo) | 400, 404 |
| GET | `/health` | Estado del servicio | 200 | — |

Documentación interactiva: **http://localhost:3000/api-docs** (JSON en `/api-docs.json`).

### Modelo

```json
{
  "id": 1,
  "title": "Preparar la demo",
  "description": "Revisar endpoints y pruebas",
  "isCompleted": false,
  "createdAt": "2026-12-11T23:40:15.707Z",
  "updatedAt": "2026-12-11T23:40:15.707Z"
}
```

### Reglas de validación

- `title`: **obligatorio**, texto, no vacío (ni solo espacios), máximo 200 caracteres. Se guarda sin espacios al inicio ni al final.
- `description`: opcional, texto o `null`, máximo 1000 caracteres.
- `isCompleted`: opcional, booleano (por defecto `false`).
- Campos no definidos en el modelo se rechazan con 400.
- El `id` de la ruta debe ser un entero positivo (si no, 400).
- `PUT` es un reemplazo completo: `title` es obligatorio y los campos omitidos vuelven a su valor por defecto.

### Formato de errores

Todos los errores responden con la misma forma:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "El cuerpo de la petición no es válido",
    "details": [
      { "field": "title", "message": "title no puede estar vacío" }
    ]
  }
}
```

| Código HTTP | `code` | Cuándo |
|---|---|---|
| 400 | `VALIDATION_ERROR` | Body o id inválido (con `details` por campo) |
| 400 | `INVALID_JSON` | El body no es JSON válido |
| 404 | `NOT_FOUND` | La tarea o la ruta no existe |
| 500 | `INTERNAL_ERROR` | Error inesperado (sin exponer detalles internos) |

### Ejemplos con curl

```bash
# Crear
curl -i -X POST http://localhost:3000/api/tasks \
  -H "Content-Type: application/json" \
  -d '{"title":"Preparar la demo","description":"Revisar endpoints"}'

# Listar
curl http://localhost:3000/api/tasks

# Obtener
curl http://localhost:3000/api/tasks/1

# Actualizar
curl -X PUT http://localhost:3000/api/tasks/1 \
  -H "Content-Type: application/json" \
  -d '{"title":"Preparar la demo","isCompleted":true}'

# Eliminar
curl -i -X DELETE http://localhost:3000/api/tasks/1
```

## Correr localmente

Requisitos: Node.js 22.13 o superior (incluye el módulo `node:sqlite`; se recomienda Node 24 LTS).

```bash
npm install
npm start          # http://localhost:3000
npm run dev        # modo desarrollo con recarga automática
npm test           # corre las pruebas
```

Variables de entorno (opcionales):

| Variable | Por defecto | Descripción |
|---|---|---|
| `PORT` | `3000` | Puerto HTTP |
| `DB_PATH` | `./data/tasks.db` | Archivo SQLite (`:memory:` para no persistir) |

## Correr con Docker

```bash
docker build -t tasks-api .
docker run -d --name tasks-api -p 3000:3000 -v tasks-data:/app/data tasks-api
```

- Imagen multi-etapa sobre `node:22-alpine`, solo con dependencias de producción y sin herramientas de compilación.
- Corre con el usuario `node` (sin root) y tiene `HEALTHCHECK` contra `/health`.
- El volumen `tasks-data` conserva la base de datos entre reinicios del contenedor.

## Pruebas

`npm test` ejecuta 15 casos con una base SQLite en memoria nueva por prueba. Cubren, entre otros:

- Creación exitosa (201 + `Location`)
- Validación fallida: falta `title`, `title` vacío, tipos incorrectos, JSON mal formado
- 404 al obtener, actualizar o eliminar una tarea inexistente
- 400 con un id no numérico
- Listado, actualización y eliminación (204)

## CI

`.github/workflows/ci.yml` corre en cada push y en cada PR hacia `main`:

1. Instala dependencias y corre las pruebas en Node 22 y 24.
2. Construye la imagen Docker y hace un smoke test del contenedor (`/health` y `/api/tasks`).

## Flujo de Git

El desarrollo se hizo en la rama `feature/tasks-api` con commits pequeños, y se integra a `main` mediante Pull Request.
