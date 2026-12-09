import axios from 'axios';

const api = axios.create({
    baseURL: import.meta.env.VITE_API_URL || 'http://localhost:8080',
});

// Hängt bei jedem Request automatisch den JWT-Token an (falls vorhanden)
api.interceptors.request.use((config) => {
    const token = localStorage.getItem('token');
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

// Loggt den Nutzer sauber aus, falls ein Token abgelaufen ist (nicht beim Login selbst)
api.interceptors.response.use(
    (response) => response,
    (error) => {
        const isAuthRequest = error.config?.url?.includes('/api/auth/');
        if (error.response?.status === 401 && !isAuthRequest) {
            localStorage.removeItem('token');
            window.location.href = '/';
        }
        return Promise.reject(error);
    }
);

export const getUserRoleFromToken = (token = localStorage.getItem('token')) => {
    if (!token) return null;
    try {
        const base64Url = token.split('.')[1];
        const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
        const payload = JSON.parse(atob(base64));
        return payload.role || null;
    } catch {
        return null;
    }
};

export const getDashboardPathForRole = (role) => {
    return role === 'OWNER' || role === 'ADMIN' ? '/owner-dashboard' : '/dashboard';
};

export default api;