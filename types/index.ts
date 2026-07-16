// Vivra — TypeScript Types (aligned with Laravel/MongoDB backend)

// ─── Auth / User ─────────────────────────────────────────────────────────────
export type UserRole = 'turista' | 'prestador' | 'admin';

export interface AuthUser {
  _id: string;
  email: string;
  role: UserRole;
  person?: Person;
}

export interface Person {
  _id: string;
  name: string;
}

export interface LoginResponse {
  mensaje: string;
  token: string;
  role: UserRole;
}

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
  role?: UserRole;
}

export interface LoginPayload {
  email: string;
  password: string;
}

// ─── Experience ──────────────────────────────────────────────────────────────
export type ExperienceStatus = 'pendiente' | 'activa' | 'inactiva';

export interface Experience {
  _id: string;
  prestador_id: string;
  categoria: string;
  titulo: string;
  descripcion: string;
  precio: number;
  ubicacion: string;
  status: ExperienceStatus;
  imagenes: string[];
  created_at?: string;
  updated_at?: string;
  // Datos relacionados (populados opcionalmente)
  prestador?: Person;
  resenas?: Review[];
}

export interface CreateExperiencePayload {
  categoria: string;
  titulo: string;
  descripcion: string;
  precio: number;
  ubicacion: string;
  imagenes?: string[];
}

export type UpdateExperiencePayload = Partial<CreateExperiencePayload>;

// ─── Review ───────────────────────────────────────────────────────────────────
export interface ReviewReply {
  texto: string;
  prestador_id: string;
  created_at: string;
  updated_at?: string;
}

export interface Review {
  _id: string;
  experience_id: string;
  user_id: string;
  rating: number;       // 1–5
  comment: string;
  respuesta_prestador?: ReviewReply;
  created_at?: string;
  updated_at?: string;
  // Relacionado
  user?: Person;
}

export interface CreateReviewPayload {
  rating: number;
  comment: string;
}

export interface ReplyPayload {
  respuesta: string;
}

// ─── Booking ─────────────────────────────────────────────────────────────────
export type BookingStatus = 'confirmada' | 'cancelada' | 'completada';

export interface Booking {
  _id: string;
  turista_id: string;
  experiencia_id: string;
  titulo_experiencia: string;
  total_pago: number;
  estatus: BookingStatus;
  created_at?: string;
}

// ─── API Responses ────────────────────────────────────────────────────────────
export interface ApiSuccess<T> {
  mensaje?: string;
  data?: T;
}

export interface ApiError {
  error: string;
}

// ─── Categorías (definidas en frontend — el backend usa string libre) ────────
export interface Category {
  id: string;
  nameEs: string;
  nameEn: string;
  icon: string;
  color: string;
  slug: string;
}
