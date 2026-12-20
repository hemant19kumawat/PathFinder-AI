import axios from 'axios';

export const TOKEN_KEY = 'pathfinder_jwt_token';
export const GUEST_SESSION_KEY = 'pathfinder_guest_session';

export const http = axios.create({
  baseURL: '/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

http.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  const guestSession = localStorage.getItem(GUEST_SESSION_KEY);
  if (guestSession) {
    config.headers['x-guest-session'] = guestSession;
  }
  return config;
});

http.interceptors.response.use(
  (response) => response,
  (error) => {
    const serverMsg = error.response?.data?.message;
    const status = error.response?.status;
    const message =
      serverMsg ||
      (status >= 500
        ? `Server error (${status}): Please ensure the backend server is running on port 5000 and check its logs.`
        : error.message) ||
      'Request failed';
    return Promise.reject(new Error(message));
  }
);
