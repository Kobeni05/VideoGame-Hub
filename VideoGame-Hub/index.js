const express = require("express");
const swaggerUi = require("swagger-ui-express");
const fs = require("fs");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;
const DATA_FILE = path.join(__dirname, "videojuegos.json");

app.disable("x-powered-by");
app.use(express.json({ limit: "100kb" }));

const datosIniciales = [
  { id: 1, nombre: "Elden Ring", plataforma: "PlayStation 5", genero: "Acción RPG", precio: 999, stock: 8, imagen: "https://images.igdb.com/igdb/image/upload/t_cover_big/co4jni.jpg" },
  { id: 2, nombre: "Minecraft", plataforma: "PC", genero: "Sandbox", precio: 599, stock: 15, imagen: "https://images.igdb.com/igdb/image/upload/t_cover_big/co49x5.jpg" },
  { id: 3, nombre: "The Legend of Zelda: Tears of the Kingdom", plataforma: "Nintendo Switch", genero: "Aventura", precio: 1199, stock: 6, imagen: "https://images.igdb.com/igdb/image/upload/t_cover_big/co5vmg.jpg" },
  { id: 4, nombre: "God of War Ragnarök", plataforma: "PlayStation 5", genero: "Acción Aventura", precio: 1099, stock: 4, imagen: "https://images.igdb.com/igdb/image/upload/t_cover_big/co5s5v.jpg" },
  { id: 5, nombre: "Cyberpunk 2077", plataforma: "PC", genero: "RPG", precio: 799, stock: 10, imagen: "https://images.igdb.com/igdb/image/upload/t_cover_big/co2lbd.jpg" },
  { id: 6, nombre: "Super Mario Bros. Wonder", plataforma: "Nintendo Switch", genero: "Plataformas", precio: 999, stock: 7, imagen: "https://images.igdb.com/igdb/image/upload/t_cover_big/co6b3f.jpg" }
];

function cargarDatos() {
  try {
    if (!fs.existsSync(DATA_FILE)) {
      fs.writeFileSync(DATA_FILE, JSON.stringify(datosIniciales, null, 2), "utf8");
      return [...datosIniciales];
    }
    const contenido = JSON.parse(fs.readFileSync(DATA_FILE, "utf8"));
    return Array.isArray(contenido) ? contenido : [...datosIniciales];
  } catch (error) {
    console.error("No se pudo leer videojuegos.json:", error.message);
    return [...datosIniciales];
  }
}

let videojuegos = cargarDatos();
let siguienteId = videojuegos.reduce((max, item) => Math.max(max, item.id), 0) + 1;

function guardarDatos() {
  fs.writeFileSync(DATA_FILE, JSON.stringify(videojuegos, null, 2), "utf8");
}

function validarVideojuego(body) {
  const errores = [];
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return ["El cuerpo de la solicitud debe ser un objeto JSON."];
  }
  if (typeof body.nombre !== "string" || !body.nombre.trim()) errores.push("El nombre es obligatorio.");
  if (typeof body.plataforma !== "string" || !body.plataforma.trim()) errores.push("La plataforma es obligatoria.");
  if (typeof body.genero !== "string" || !body.genero.trim()) errores.push("El género es obligatorio.");
  if (typeof body.precio !== "number" || !Number.isFinite(body.precio) || body.precio < 0) errores.push("El precio debe ser un número mayor o igual a cero.");
  if (!Number.isInteger(body.stock) || body.stock < 0) errores.push("El stock debe ser un entero mayor o igual a cero.");
  if (body.imagen !== undefined && (typeof body.imagen !== "string" || body.imagen.length > 1000)) errores.push("La imagen debe ser una URL en formato texto.");
  return errores;
}

const schemaVideojuego = {
  type: "object",
  required: ["nombre", "plataforma", "genero", "precio", "stock"],
  properties: {
    id: { type: "integer", readOnly: true, example: 7 },
    nombre: { type: "string", example: "Hogwarts Legacy" },
    plataforma: { type: "string", example: "PC" },
    genero: { type: "string", example: "Aventura" },
    precio: { type: "number", minimum: 0, example: 899 },
    stock: { type: "integer", minimum: 0, example: 12 },
    imagen: { type: "string", example: "https://ejemplo.com/portada.jpg" }
  }
};

const swaggerDocument = {
  openapi: "3.0.3",
  info: {
    title: "VideoGame Hub API",
    version: "1.0.0",
    description: "API REST para consultar y administrar un catálogo de videojuegos. Incluye operaciones CRUD, validaciones y respuestas HTTP documentadas."
  },
  servers: [{ url: "/", description: "Servidor actual (local o producción)" }],
  tags: [{ name: "Videojuegos", description: "Operaciones CRUD del catálogo" }, { name: "Sistema", description: "Estado del servicio" }],
  paths: {
    "/api/health": {
      get: {
        tags: ["Sistema"], summary: "Comprobar el estado de la API",
        responses: { "200": { description: "La API está disponible." }, "500": { description: "Error interno del servidor." } }
      }
    },
    "/api/videojuegos": {
      get: {
        tags: ["Videojuegos"], summary: "Obtener todos los videojuegos",
        parameters: [
          { name: "buscar", in: "query", required: false, schema: { type: "string" }, description: "Filtra por nombre." },
          { name: "plataforma", in: "query", required: false, schema: { type: "string" }, description: "Filtra por plataforma." }
        ],
        responses: {
          "200": { description: "Listado obtenido.", content: { "application/json": { schema: { type: "array", items: { $ref: "#/components/schemas/Videojuego" } } } } },
          "500": { $ref: "#/components/responses/Error500" }
        }
      },
      post: {
        tags: ["Videojuegos"], summary: "Registrar un videojuego",
        requestBody: { required: true, content: { "application/json": { schema: { $ref: "#/components/schemas/VideojuegoEntrada" } } } },
        responses: {
          "201": { description: "Videojuego creado.", content: { "application/json": { schema: { $ref: "#/components/schemas/RespuestaVideojuego" } } } },
          "400": { $ref: "#/components/responses/Error400" },
          "500": { $ref: "#/components/responses/Error500" }
        }
      }
    },
    "/api/videojuegos/{id}": {
      parameters: [{ name: "id", in: "path", required: true, schema: { type: "integer", minimum: 1 }, description: "Identificador del videojuego." }],
      get: {
        tags: ["Videojuegos"], summary: "Obtener un videojuego por ID",
        responses: {
          "200": { description: "Videojuego encontrado.", content: { "application/json": { schema: { $ref: "#/components/schemas/Videojuego" } } } },
          "400": { $ref: "#/components/responses/Error400" }, "404": { $ref: "#/components/responses/Error404" }, "500": { $ref: "#/components/responses/Error500" }
        }
      },
      put: {
        tags: ["Videojuegos"], summary: "Actualizar un videojuego",
        requestBody: { required: true, content: { "application/json": { schema: { $ref: "#/components/schemas/VideojuegoEntrada" } } } },
        responses: {
          "200": { description: "Videojuego actualizado.", content: { "application/json": { schema: { $ref: "#/components/schemas/RespuestaVideojuego" } } } },
          "400": { $ref: "#/components/responses/Error400" }, "404": { $ref: "#/components/responses/Error404" }, "500": { $ref: "#/components/responses/Error500" }
        }
      },
      delete: {
        tags: ["Videojuegos"], summary: "Eliminar un videojuego",
        responses: {
          "200": { description: "Videojuego eliminado." },
          "400": { $ref: "#/components/responses/Error400" }, "404": { $ref: "#/components/responses/Error404" }, "500": { $ref: "#/components/responses/Error500" }
        }
      }
    }
  },
  components: {
    schemas: {
      Videojuego: schemaVideojuego,
      VideojuegoEntrada: { ...schemaVideojuego, required: ["nombre", "plataforma", "genero", "precio", "stock"], properties: { ...schemaVideojuego.properties, id: undefined } },
      Error: { type: "object", properties: { error: { type: "string", example: "Videojuego no encontrado." }, detalles: { type: "array", items: { type: "string" } } } },
      RespuestaVideojuego: { type: "object", properties: { mensaje: { type: "string" }, videojuego: { $ref: "#/components/schemas/Videojuego" } } }
    },
    responses: {
      Error400: { description: "Solicitud incorrecta o datos inválidos.", content: { "application/json": { schema: { $ref: "#/components/schemas/Error" } } } },
      Error404: { description: "El recurso solicitado no existe.", content: { "application/json": { schema: { $ref: "#/components/schemas/Error" } } } },
      Error500: { description: "Error interno del servidor.", content: { "application/json": { schema: { $ref: "#/components/schemas/Error" } } } }
    }
  }
};

app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerDocument, {
  customSiteTitle: "VideoGame Hub | Documentación API",
  swaggerOptions: { persistAuthorization: true }
}));

app.get("/api/health", (req, res) => res.status(200).json({ estado: "disponible", servicio: "VideoGame Hub API", version: "1.0.0" }));

app.get("/api/videojuegos", (req, res) => {
  const buscar = String(req.query.buscar || "").toLocaleLowerCase("es");
  const plataforma = String(req.query.plataforma || "").toLocaleLowerCase("es");
  const resultado = videojuegos.filter(v =>
    v.nombre.toLocaleLowerCase("es").includes(buscar) &&
    v.plataforma.toLocaleLowerCase("es").includes(plataforma)
  );
  res.status(200).json(resultado);
});

app.get("/api/videojuegos/:id", (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ error: "El ID debe ser un entero positivo." });
  const videojuego = videojuegos.find(v => v.id === id);
  if (!videojuego) return res.status(404).json({ error: "Videojuego no encontrado." });
  res.status(200).json(videojuego);
});

app.post("/api/videojuegos", (req, res) => {
  const errores = validarVideojuego(req.body);
  if (errores.length) return res.status(400).json({ error: "Los datos enviados no son válidos.", detalles: errores });
  const nuevo = {
    id: siguienteId++,
    nombre: req.body.nombre.trim(),
    plataforma: req.body.plataforma.trim(),
    genero: req.body.genero.trim(),
    precio: req.body.precio,
    stock: req.body.stock,
    imagen: req.body.imagen?.trim() || ""
  };
  videojuegos.push(nuevo);
  guardarDatos();
  res.status(201).json({ mensaje: "Videojuego registrado correctamente.", videojuego: nuevo });
});

app.put("/api/videojuegos/:id", (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ error: "El ID debe ser un entero positivo." });
  const videojuego = videojuegos.find(v => v.id === id);
  if (!videojuego) return res.status(404).json({ error: "Videojuego no encontrado." });
  const errores = validarVideojuego(req.body);
  if (errores.length) return res.status(400).json({ error: "Los datos enviados no son válidos.", detalles: errores });
  Object.assign(videojuego, {
    nombre: req.body.nombre.trim(),
    plataforma: req.body.plataforma.trim(),
    genero: req.body.genero.trim(),
    precio: req.body.precio,
    stock: req.body.stock,
    imagen: req.body.imagen?.trim() || ""
  });
  guardarDatos();
  res.status(200).json({ mensaje: "Videojuego actualizado correctamente.", videojuego });
});

app.delete("/api/videojuegos/:id", (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ error: "El ID debe ser un entero positivo." });
  const indice = videojuegos.findIndex(v => v.id === id);
  if (indice === -1) return res.status(404).json({ error: "Videojuego no encontrado." });
  const [eliminado] = videojuegos.splice(indice, 1);
  guardarDatos();
  res.status(200).json({ mensaje: "Videojuego eliminado correctamente.", videojuego: eliminado });
});

// Panel web
app.use(express.static(path.join(__dirname, "public")));
app.get("/", (req, res) => res.sendFile(path.join(__dirname, "public", "index.html")));

// Ruta inexistente
app.use("/api", (req, res) => res.status(404).json({ error: "Endpoint de API no encontrado." }));
app.use((req, res) => res.status(404).send("Página no encontrada."));

// Errores de JSON y errores inesperados
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  if (err.type === "entity.parse.failed") return res.status(400).json({ error: "El cuerpo enviado no contiene JSON válido." });
  console.error(err);
  res.status(500).json({ error: "Error interno del servidor." });
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`VideoGame Hub disponible en el puerto ${PORT}`);
});
