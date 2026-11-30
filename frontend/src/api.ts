import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';

// URL base da API: lê VITE_API_URL do ambiente; usa URL relativa em dev local
const VITE_API_URL = (import.meta.env.VITE_API_URL || import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');
const API_BASE = (VITE_API_URL || (window.location.hostname.endsWith('onrender.com') ? window.location.origin : 'https://gym-management-api-3mo0.onrender.com')).replace(/\/$/, '');

const api = axios.create({
  baseURL: API_BASE,
  timeout: 70000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Anexa o token JWT a cada requisição, quando existir
api.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Tratamento centralizado de 401: limpa o token e redireciona para o login
api.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      if (typeof window !== 'undefined' && window.location.pathname !== '/login') {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export default api;
export { API_BASE };
