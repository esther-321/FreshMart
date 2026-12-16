
const API_URL = import.meta.env.VITE_API_URL || '/api';

// Holds the CSRF token for the current browser session.
let csrfToken = null;

export function setCsrfToken(token) {
    csrfToken = token;
}

export function getCsrfToken() {
    return csrfToken;
}

// Shared function for authenticated API requests.
export async function apiFetch(url, options = {}) {
    const method = (options.method || 'GET').toUpperCase();
    const headers = new Headers(options.headers || {});

    // Attach CSRF protection to requests that modify data.
    if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(method) && csrfToken) {
        headers.set('x-csrf-token', csrfToken);
    }

    return fetch(url, {
        ...options,
        credentials: 'include',
        headers
    });
}

export default API_URL;
