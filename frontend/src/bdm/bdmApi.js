// Axios instance for the BDM Portal. Mirrors frontend/src/admin/adminApi.js
// exactly, but with its own token key (glf_bdm_token) so a BDM session, an
// admin session (glf_admin_token) and a student session (sessionStorage
// authToken) can never collide or be confused for one another.
import axios from 'axios';
import { getBaseUrl } from '../services/axiosConfig';

const bdmApi = axios.create({
  baseURL: getBaseUrl(),
  timeout: 30000,
  headers: { 'Content-Type': 'application/json' },
});

bdmApi.interceptors.request.use((config) => {
  const token = localStorage.getItem('glf_bdm_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

bdmApi.interceptors.response.use(
  (res) => res,
  (error) => {
    if (error.response?.status === 401 && window.location.pathname.startsWith('/bdm')) {
      localStorage.removeItem('glf_bdm_token');
      localStorage.removeItem('glf_bdm_name');
      localStorage.removeItem('glf_bdm_code');
      localStorage.removeItem('glf_bdm_cash_enabled');
      if (window.location.pathname !== '/bdm/login') {
        window.location.href = '/bdm/login';
      }
    }
    return Promise.reject(error);
  }
);

export const bdmLoggedIn = () => Boolean(localStorage.getItem('glf_bdm_token'));

export const bdmLogout = () => {
  localStorage.removeItem('glf_bdm_token');
  localStorage.removeItem('glf_bdm_name');
  localStorage.removeItem('glf_bdm_code');
  localStorage.removeItem('glf_bdm_cash_enabled');
};

export default bdmApi;
