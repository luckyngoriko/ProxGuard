import axios from 'axios';
import { getActiveToken, getActiveEndpoint } from '../profiles/profileStore';

/**
 * T-436: API Client with Profile-based Endpoint + Token Injection
 * Uses active profile from Zustand store for dynamic endpoint switching.
 */

// Create Axios instance with dynamic baseURL
export const apiClient = axios.create({
    headers: {
        'Content-Type': 'application/json',
    },
});

// Request interceptor - inject auth token and endpoint from active profile
apiClient.interceptors.request.use(
    (config) => {
        // Get active profile endpoint
        const endpoint = getActiveEndpoint();
        if (endpoint) {
            // Set base URL to profile endpoint
            config.baseURL = endpoint.replace(/\/$/, '') + '/api/v1';
        } else {
            // Fallback to relative path
            config.baseURL = '/api/v1';
        }

        // Inject auth token
        const token = getActiveToken();
        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }

        return config;
    },
    (error) => Promise.reject(error)
);

// Response interceptor for error handling
apiClient.interceptors.response.use(
    (response) => response,
    (error) => {
        // Don't log token in error - security precaution
        console.error('API Error:', error.response?.status || error.message);
        return Promise.reject(error);
    }
);
