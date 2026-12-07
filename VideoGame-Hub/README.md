# VideoGame Hub

Aplicación web con API REST CRUD para administrar un catálogo de videojuegos.

## Requisitos
- Node.js 18 o superior
- npm

## Instalación local
1. Abre una terminal en la carpeta del proyecto.
2. Ejecuta `npm install`.
3. Ejecuta `npm start`.
4. Abre `http://localhost:3000`.

## Rutas
- `GET /api/videojuegos` - lista todos los videojuegos.
- `GET /api/videojuegos/:id` - consulta un videojuego.
- `POST /api/videojuegos` - registra un videojuego.
- `PUT /api/videojuegos/:id` - actualiza un videojuego.
- `DELETE /api/videojuegos/:id` - elimina un videojuego.
- `GET /api/health` - comprueba el estado de la API.
- `GET /api-docs` - documentación Swagger / OpenAPI 3.0.

## Ejemplo JSON para POST y PUT
{
  "nombre": "Hogwarts Legacy",
  "plataforma": "PC",
  "genero": "Aventura",
  "precio": 899,
  "stock": 12,
  "imagen": ""
}

## Códigos HTTP
- 200: operación correcta.
- 201: recurso creado.
- 400: solicitud o datos inválidos.
- 404: recurso o endpoint no encontrado.
- 500: error interno del servidor.

## Publicación en Render
- Crear un Web Service y conectar el repositorio de GitHub.
- Build Command: `npm install`
- Start Command: `npm start`
- Node: 18 o superior.

## Almacenamiento
Los datos se guardan en `videojuegos.json` para conservarlos entre reinicios del proceso en el mismo entorno. En los servicios gratuitos de alojamiento, el sistema de archivos puede ser efímero; para persistencia garantizada en producción se recomienda conectar una base de datos externa.
