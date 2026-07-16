// Vivra API — Endpoints reales del backend Laravel
export const API_ENDPOINTS = {
  // ─── Auth ───────────────────────────────────────────────────────────
  registro:           '/registro',
  login:              '/login',

  // ─── Experiencias (públicas) ────────────────────────────────────────
  experiencias:       '/experiencias',
  experiencia:        (id: string) => `/experiencias/${id}`,
  resenas:            (id: string) => `/experiencias/${id}/resenas`,

  // ─── Mis Experiencias (prestador) ──────────────────────────────────
  misExperiencias:    '/mis-experiencias',

  // ─── Reseñas ────────────────────────────────────────────────────────
  crearResena:        (expId: string) => `/experiencias/${expId}/resenas`,
  editarResena:       (id: string) => `/resenas/${id}`,
  eliminarResena:     (id: string) => `/resenas/${id}`,
  respuestaResena:    (id: string) => `/resenas/${id}/respuesta`,

  // ─── Booking ────────────────────────────────────────────────────────
  carritoComprar:     '/carrito-comprar',

  // ─── Admin ──────────────────────────────────────────────────────────
  usuarios:           '/usuarios',
  usuario:            (id: string) => `/usuarios/${id}`,
} as const;
