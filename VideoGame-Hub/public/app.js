const API = "/api/videojuegos";
const grid = document.getElementById("gamesGrid");
const modal = document.getElementById("gameModal");
const form = document.getElementById("gameForm");
const toast = document.getElementById("toast");
let catalogo = [];
let editandoId = null;
let toastTimer;

const money = value => new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN", maximumFractionDigits: 2 }).format(value);

function mostrarToast(message, error = false) {
  toast.textContent = message;
  toast.classList.toggle("error", error);
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 3000);
}

async function apiRequest(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    headers: { ...(options.body ? { "Content-Type": "application/json" } : {}), ...(options.headers || {}) }
  });
  const contentType = response.headers.get("content-type") || "";
  const data = contentType.includes("application/json") ? await response.json() : null;
  if (!response.ok) throw new Error(data?.detalles?.join(" ") || data?.error || "Ocurrió un error al comunicarse con la API.");
  return data;
}

function actualizarEstadisticas(items) {
  document.getElementById("totalGames").textContent = items.length;
  document.getElementById("totalStock").textContent = items.reduce((sum, item) => sum + item.stock, 0).toLocaleString("es-MX");
  document.getElementById("totalValue").textContent = money(items.reduce((sum, item) => sum + item.precio * item.stock, 0));
  document.getElementById("totalPlatforms").textContent = new Set(items.map(item => item.plataforma)).size;
}

function actualizarFiltro(items) {
  const select = document.getElementById("platformFilter");
  const actual = select.value;
  const plataformas = [...new Set(items.map(item => item.plataforma))].sort();
  select.innerHTML = '<option value="">Todas las plataformas</option>' + plataformas.map(p => `<option value="${escapar(p)}">${escapar(p)}</option>`).join("");
  if (plataformas.includes(actual)) select.value = actual;
}

function escapar(value) {
  return String(value).replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
}

function crearTarjeta(game) {
  const card = document.createElement("article");
  card.className = "game-card";
  const cover = document.createElement("div");
  cover.className = "game-cover";
  const platform = document.createElement("span");
  platform.className = "platform-tag";
  platform.textContent = game.plataforma;
  cover.appendChild(platform);

  if (game.imagen) {
    const img = document.createElement("img");
    img.src = game.imagen;
    img.alt = `Portada de ${game.nombre}`;
    img.loading = "lazy";
    img.onerror = () => { img.remove(); const fallback = document.createElement("span"); fallback.className = "cover-fallback"; fallback.textContent = game.nombre.slice(0, 1).toUpperCase(); cover.appendChild(fallback); };
    cover.appendChild(img);
  } else {
    const fallback = document.createElement("span");
    fallback.className = "cover-fallback";
    fallback.textContent = game.nombre.slice(0, 1).toUpperCase();
    cover.appendChild(fallback);
  }

  const info = document.createElement("div");
  info.className = "game-info";
  const title = document.createElement("h3");
  title.className = "game-title";
  title.textContent = game.nombre;
  title.title = game.nombre;
  const genre = document.createElement("div");
  genre.className = "game-genre";
  genre.textContent = game.genero;
  const meta = document.createElement("div");
  meta.className = "game-meta";
  const price = document.createElement("strong");
  price.className = "game-price";
  price.textContent = money(game.precio);
  const stock = document.createElement("span");
  stock.className = `stock ${game.stock <= 3 ? "low" : ""}`;
  stock.textContent = `${game.stock} en stock`;
  meta.append(price, stock);
  const actions = document.createElement("div");
  actions.className = "card-actions";
  const edit = document.createElement("button");
  edit.type = "button";
  edit.textContent = "✎ Editar";
  edit.addEventListener("click", () => abrirEdicion(game.id));
  const del = document.createElement("button");
  del.type = "button";
  del.className = "delete-btn";
  del.textContent = "⌫ Eliminar";
  del.addEventListener("click", () => eliminarJuego(game.id, game.nombre));
  actions.append(edit, del);
  info.append(title, genre, meta, actions);
  card.append(cover, info);
  return card;
}

function renderizar(items) {
  grid.replaceChildren(...items.map(crearTarjeta));
  document.getElementById("resultCount").textContent = `${items.length} ${items.length === 1 ? "título" : "títulos"}`;
  document.getElementById("emptyState").hidden = items.length !== 0;
}

function aplicarFiltros() {
  const term = document.getElementById("searchInput").value.trim().toLocaleLowerCase("es");
  const platform = document.getElementById("platformFilter").value;
  const filtrados = catalogo.filter(game =>
    game.nombre.toLocaleLowerCase("es").includes(term) &&
    (!platform || game.plataforma === platform)
  );
  renderizar(filtrados);
}

async function cargarCatalogo() {
  document.getElementById("loadingState").hidden = false;
  document.getElementById("errorState").hidden = true;
  try {
    catalogo = await apiRequest(API);
    actualizarEstadisticas(catalogo);
    actualizarFiltro(catalogo);
    aplicarFiltros();
    document.getElementById("loadingState").hidden = true;
  } catch (error) {
    document.getElementById("loadingState").hidden = true;
    const errorBox = document.getElementById("errorState");
    errorBox.textContent = error.message;
    errorBox.hidden = false;
    mostrarToast("No se pudo cargar el catálogo.", true);
  }
}

function abrirModal() {
  modal.hidden = false;
  document.body.style.overflow = "hidden";
  setTimeout(() => form.elements.nombre.focus(), 50);
}
function cerrarModal() {
  modal.hidden = true;
  document.body.style.overflow = "";
  form.reset();
  editandoId = null;
  document.getElementById("modalTitle").textContent = "Agregar videojuego";
  document.getElementById("saveBtn").textContent = "Guardar videojuego";
}
function abrirEdicion(id) {
  const game = catalogo.find(item => item.id === id);
  if (!game) return;
  editandoId = id;
  document.getElementById("modalTitle").textContent = "Editar videojuego";
  document.getElementById("saveBtn").textContent = "Guardar cambios";
  form.elements.nombre.value = game.nombre;
  form.elements.plataforma.value = game.plataforma;
  form.elements.genero.value = game.genero;
  form.elements.precio.value = game.precio;
  form.elements.stock.value = game.stock;
  form.elements.imagen.value = game.imagen || "";
  abrirModal();
}

form.addEventListener("submit", async event => {
  event.preventDefault();
  if (!form.reportValidity()) return;
  const data = new FormData(form);
  const payload = {
    nombre: String(data.get("nombre")).trim(),
    plataforma: String(data.get("plataforma")).trim(),
    genero: String(data.get("genero")).trim(),
    precio: Number(data.get("precio")),
    stock: Number(data.get("stock")),
    imagen: String(data.get("imagen") || "").trim()
  };
  const button = document.getElementById("saveBtn");
  button.disabled = true;
  button.textContent = "Guardando...";
  try {
    if (editandoId === null) {
      await apiRequest(API, { method: "POST", body: JSON.stringify(payload) });
      mostrarToast("Videojuego agregado correctamente.");
    } else {
      await apiRequest(`${API}/${editandoId}`, { method: "PUT", body: JSON.stringify(payload) });
      mostrarToast("Videojuego actualizado correctamente.");
    }
    cerrarModal();
    await cargarCatalogo();
  } catch (error) {
    mostrarToast(error.message, true);
  } finally {
    button.disabled = false;
    button.textContent = editandoId === null ? "Guardar videojuego" : "Guardar cambios";
  }
});

async function eliminarJuego(id, nombre) {
  if (!window.confirm(`¿Seguro que deseas eliminar "${nombre}" del catálogo?`)) return;
  try {
    await apiRequest(`${API}/${id}`, { method: "DELETE" });
    mostrarToast("Videojuego eliminado correctamente.");
    await cargarCatalogo();
  } catch (error) {
    mostrarToast(error.message, true);
  }
}

document.getElementById("openCreate").addEventListener("click", () => { cerrarModal(); abrirModal(); });
document.getElementById("emptyAdd").addEventListener("click", () => { cerrarModal(); abrirModal(); });
document.getElementById("closeModal").addEventListener("click", cerrarModal);
document.getElementById("cancelModal").addEventListener("click", cerrarModal);
modal.addEventListener("click", event => { if (event.target === modal) cerrarModal(); });
document.addEventListener("keydown", event => { if (event.key === "Escape" && !modal.hidden) cerrarModal(); });
document.getElementById("searchInput").addEventListener("input", aplicarFiltros);
document.getElementById("platformFilter").addEventListener("change", aplicarFiltros);
document.getElementById("refreshBtn").addEventListener("click", cargarCatalogo);
document.getElementById("todayDate").textContent = new Intl.DateTimeFormat("es-MX", { weekday: "short", day: "2-digit", month: "short", year: "numeric" }).format(new Date()).toUpperCase();

cargarCatalogo();
