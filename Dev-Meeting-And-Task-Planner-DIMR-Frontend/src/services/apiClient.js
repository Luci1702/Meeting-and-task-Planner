import axios from 'axios';
import { toast } from 'react-toastify';

/**
 * API Centralized Configuration
 * 
 * This module creates a unified Axios instance for all backend communication.
 */

const BASE_URL = import.meta.env.VITE_API_URL || '/api';

const apiClient = axios.create({
  baseURL: BASE_URL,
  withCredentials: true,
  xsrfCookieName: 'XSRF-TOKEN',
  xsrfHeaderName: 'X-XSRF-TOKEN',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Flag to prevent multiple refresh calls simultaneously
let isRefreshing = false;
let failedQueue = [];

const processQueue = (error, token = null) => {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(token);
    }
  });
  failedQueue = [];
};

/**
 * Response Interceptor
 * Global error handling and automatic token refresh logic.
 */
apiClient.interceptors.response.use(
  (response) => {
    return response;
  },
  async (error) => {
    const originalRequest = error.config;
    const status = error.response?.status;
    const data = error.response?.data;
    const message = data?.message || data?.error || 'System communication failure';

    // 1. Handle Authentication (401)
    if (status === 401 && !originalRequest._retry) {
      const requestUrl = originalRequest.url || '';
      const isAuthRequest = requestUrl.includes('/auth/login') || requestUrl.includes('/auth/logout') || requestUrl.includes('/auth/refreshtoken');
      
      // If it's an auth request (except me), don't retry to avoid infinite loops
      if (isAuthRequest && !requestUrl.includes('/auth/me')) {
        return Promise.reject(error);
      }

      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        })
          .then(() => {
            originalRequest._retry = true;
            return apiClient(originalRequest);
          })
          .catch((err) => {
            return Promise.reject(err);
          });
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        // Attempt to refresh the token using the refresh_token cookie (handled by backend)
        // We use a separate axios instance or a direct call to avoid the interceptor on THIS call
        await axios.post(`${BASE_URL}/auth/refreshtoken`, {}, {
          withCredentials: true,
          xsrfCookieName: 'XSRF-TOKEN',
          xsrfHeaderName: 'X-XSRF-TOKEN',
        });
        
        isRefreshing = false;
        processQueue(null);
        
        // Retry the original request
        return apiClient(originalRequest);
      } catch (refreshError) {
        isRefreshing = false;
        processQueue(refreshError);
        
        // If refresh fails, redirect to login
        const isLoginPage = window.location.pathname.includes('/login');
        if (!isLoginPage) {
          toast.error('Session expired. Please log in again.');
          setTimeout(() => {
            window.location.href = '/login?expired=true';
          }, 1000);
        }
        return Promise.reject(refreshError);
      }
    } 
    else if (originalRequest?.skipGlobalErrorToast) {
      return Promise.reject(error);
    }
    // 2. Handle Validation Errors (400)
    else if (status === 400) {
      const isLoginRequest = originalRequest.url?.includes('/auth/login');
      if (!isLoginRequest) {
        toast.warning(message);
      }
    }
    // 3. Handle Forbidden (403)
    else if (status === 403) {
      toast.error('Access denied: You do not have permission for this action.');
    }
    // 4. Handle Server Errors (500)
    else if (status === 500) {
      toast.error(message || 'Server error.');
    }
    // 5. Handle Network Errors
    else if (!error.response) {
      toast.error('Server unreachable. Check your connection.');
    }

    return Promise.reject(error);
  }
);

export default apiClient;
