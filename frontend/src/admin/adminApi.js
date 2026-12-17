// Axios instance for the admin dashboard. Token lives in localStorage under
// its own key so admin and student sessions never collide.
import axios from 'axios';
import { getBaseUrl } from '../services/axiosConfig';

const adminApi = axios.create({
  baseURL: getBaseUrl(),
  timeout: 30000,
  headers: { 'Content-Type': 'application/json' },
});

adminApi.interceptors.request.use((config) => {
  const token = localStorage.getItem('glf_admin_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

adminApi.interceptors.response.use(
  (res) => res,
  (error) => {
    if (error.response?.status === 401 && window.location.pathname.startsWith('/admin')) {
      localStorage.removeItem('glf_admin_token');
      if (window.location.pathname !== '/admin/login') {
        window.location.href = '/admin/login';
      }
    }
    return Promise.reject(error);
  }
);

export const adminLoggedIn = () => Boolean(localStorage.getItem('glf_admin_token'));

export const adminLogout = () => {
  localStorage.removeItem('glf_admin_token');
  localStorage.removeItem('glf_admin_name');
};

export default adminApi;
