import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('dropproof_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && !error.config?.url?.includes('/auth/login')) {
      const hasToken = Boolean(localStorage.getItem('dropproof_token'));
      if (hasToken) {
        localStorage.removeItem('dropproof_token');
        localStorage.removeItem('dropproof_user');
        window.dispatchEvent(new Event('dropproof:unauthorized'));
      }
    }
    return Promise.reject(error);
  }
);

export default api;
