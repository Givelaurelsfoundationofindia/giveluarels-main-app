import axios from "axios";
import { Capacitor } from '@capacitor/core';
import { devLog, devError } from '../utils/logger';

// ===============================
// Backend API URL
// ===============================
const isLocalHostname = (hostname) =>
  hostname === "localhost" ||
  hostname === "127.0.0.1" ||
  hostname.startsWith("192.168.") ||
  hostname.startsWith("10.") ||
  hostname.startsWith("172.") ||
  hostname === "0.0.0.0";

// Inside the packaged Android/iOS app, Capacitor serves the bundle from
// https://localhost — there is no real origin that maps to the live
// domain, so window.location.origin can never be used there (unlike on
// the actual deployed website, where frontend and backend share one
// origin). Without this check, the native app happened to still resolve
// correctly today only because Capacitor's hostname also happens to be
// "localhost", which isLocalHostname() below was written to mean "local
// dev machine" — an accidental, fragile overlap. Checking
// Capacitor.isNativePlatform() first makes the native path explicit
// instead of relying on that coincidence; the resolved value is
// unchanged (still REACT_APP_API_URL / REACT_APP_FRONTEND_URL baked in
// at build time from frontend/.env.production). No effect on the
// website: isNativePlatform() is always false in a browser.
const isNative = () => Capacitor.isNativePlatform();

export const getBaseUrl = () => {
  const hostname = window.location.hostname;

  // Native app, or local development -> use the configured API URL
  // (REACT_APP_API_URL), never window.location.origin.
  if (isNative() || isLocalHostname(hostname)) {
    return process.env.REACT_APP_API_URL || "http://localhost:8080/api";
  }

  // Any deployed domain (vercel.app preview or the custom domain):
  // the backend is served from the SAME origin under /api.
  return `${window.location.origin}/api`;
};

// ===============================
// ✅ FIXED: Frontend URL - For user-facing pages
// ===============================
export const getFrontendUrl = () => {
  if (isNative() || isLocalHostname(window.location.hostname)) {
    return process.env.REACT_APP_FRONTEND_URL || "http://localhost:3000";
  }
  // Any deployed domain: the site itself is the frontend origin.
  return window.location.origin;
};

// ===============================
// Get Current URL with Path
// ===============================
export const getCurrentUrl = () => {
  return window.location.href;
};

// ===============================
// Get Payment Return URL
// ===============================
export const getPaymentReturnUrl = () => {
  const frontendUrl = getFrontendUrl();
  return `${frontendUrl}/payment-response`;
};

// ===============================
// Get Payment Success URL
// ===============================
export const getPaymentSuccessUrl = () => {
  const frontendUrl = getFrontendUrl();
  return `${frontendUrl}/payment-success`;
};

// ===============================
// Get Payment Failure URL
// ===============================
export const getPaymentFailureUrl = () => {
  const frontendUrl = getFrontendUrl();
  return `${frontendUrl}/payment-failure`;
};

// ===============================
// Axios Instance (For API calls)
// ===============================
const axiosInstance = axios.create({
  baseURL: getBaseUrl(),  // ✅ Returns "https://givelaurelsfoundation.com/api"
  timeout: 30000,
  headers: {
    "Content-Type": "application/json",
    Accept: "application/json",
  },
  withCredentials: true,
});

// Log configuration for debugging
devLog('🚀 API BaseURL:', axiosInstance.defaults.baseURL);
devLog('🌐 Frontend URL:', getFrontendUrl());
devLog('📌 Payment Return URL:', getPaymentReturnUrl());
devLog('📌 Payment Success URL:', getPaymentSuccessUrl());
devLog('📌 Payment Failure URL:', getPaymentFailureUrl());

// ===============================
// Request Interceptor
// ===============================
axiosInstance.interceptors.request.use(
  (config) => {
    const token = sessionStorage.getItem("authToken");

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    devLog(
      `📤 ${config.method?.toUpperCase()} ${config.baseURL}${config.url}`
    );

    return config;
  },
  (error) => Promise.reject(error)
);

// ===============================
// Response Interceptor
// ===============================
axiosInstance.interceptors.response.use(
  (response) => response,
  (error) => {
    // 404s are expected states in this app ("not registered yet",
    // "no payment yet") — don't spam the console with them.
    if (error.response?.status !== 404) {
      devError('❌ Response Error:', error.response?.status, error.response?.data?.message || error.message);
    }
    return Promise.reject(error);
  }
);

export default axiosInstance;