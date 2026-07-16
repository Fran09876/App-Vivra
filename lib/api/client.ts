import axios from 'axios';
import { tokenStorage } from '../security/tokenStorage';
import { router } from 'expo-router';

// ─── Base URL ────────────────────────────────────────────────────────────────
// IMPORTANTE: Reemplaza '192.168.1.XX' con la IP local de tu servidor Ubuntu (si estás en la misma red Wi-Fi)
// o por el dominio/IP pública donde tengas alojada la API.
const UBUNTU_SERVER_IP = '192.168.56.103'; 

const BASE_URL = __DEV__
  ? `http://${UBUNTU_SERVER_IP}:8000/api`
  : `http://${UBUNTU_SERVER_IP}:8000/api`; // Cambia a https si ya tiene certificado SSL

// ─── Instancia Axios ─────────────────────────────────────────────────────────
const api = axios.create({
  baseURL: BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
    Accept:         'application/json',
  },
});

// ─── Request Interceptor — adjunta el Bearer Token automáticamente ───────────
api.interceptors.request.use(
  async (config) => {
    const token = await tokenStorage.getToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// ─── Response Interceptor — manejo global de errores ─────────────────────────
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const status = error.response?.status;

    if (status === 401) {
      // Token inválido o expirado → limpiar sesión y redirigir al login
      await tokenStorage.clearAll();
      router.replace('/(onboarding)/auth');
    }

    if (status === 403) {
      // Acceso denegado por rol — el componente mostrará el error
      console.warn('[Vivra API] Acceso denegado (403):', error.response?.data?.error);
    }

    if (status === 429) {
      // Rate limit — el componente puede mostrar un toast
      console.warn('[Vivra API] Rate limit alcanzado (429)');
    }

    if (status >= 500) {
      console.error('[Vivra API] Error del servidor:', status);
    }

    return Promise.reject(error);
  }
);

export default api;

// ─── Helpers de respuesta ─────────────────────────────────────────────────────
export const getErrorMessage = (error: unknown): string => {
  if (axios.isAxiosError(error)) {
    return (
      error.response?.data?.error ||
      error.response?.data?.message ||
      error.message ||
      'Error desconocido'
    );
  }
  return 'Error desconocido';
};
