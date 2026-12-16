
import { useEffect, useState } from 'react';
import API_URL, { apiFetch, setCsrfToken } from './api';
import './Login.css';

function Login({ onLogin }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [csrfReady, setCsrfReady] = useState(false);
  const [error, setError] = useState('');
const getCsrfToken = async () => {
  try {
    const response = await fetch(`${API_URL}/auth/csrf-token`, {
      credentials: 'include'
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error('Unable to initialize secure login.');
    }

    setCsrfToken(data.csrfToken);
    setCsrfReady(true);
    setError('');
  } catch (err) {
    setError(err.message || 'Unable to connect securely.');
  }
};

useEffect(() => {
  let cancelled = false;

  fetch(`${API_URL}/auth/csrf-token`, {
    credentials: 'include'
  })
    .then(async (response) => {
      const data = await response.json();

      if (!response.ok) {
        throw new Error('Unable to initialize secure login.');
      }

      return data;
    })
    .then((data) => {
      if (!cancelled) {
        setCsrfToken(data.csrfToken);
        setCsrfReady(true);
        setError('');
      }
    })
    .catch((err) => {
      if (!cancelled) {
        setError(err.message || 'Unable to connect securely.');
      }
    });

  return () => {
    cancelled = true;
  };
}, []);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError('');

    try {
      const response = await apiFetch(`${API_URL}/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ email, password })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Login failed.');
      }

      setCsrfToken(data.csrfToken);
      onLogin(data.user);
    } catch (err) {
      setError(err.message || 'Login failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-card">
        <div className="login-logo">FM</div>

        <h1>FreshMart</h1>
        <p className="login-subtitle">
          Supermarket Management System
        </p>

        <h2>Administrator Login</h2>
        <p className="login-description">
          Sign in to access your management dashboard.
        </p>

        <form onSubmit={handleSubmit}>
          <label htmlFor="email">Email Address</label>
          <input
            id="email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="Enter your email"
            required
          />

          <label htmlFor="password">Password</label>
          <input
            id="password"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="Enter your password"
            required
          />

          {error && <p className="login-error">{error}</p>}
{!csrfReady && !loading && (
  <button
  type="button"
  onClick={() => {
    setError('');
    getCsrfToken();
  }}
>
  Retry Secure Connection
</button>
)}
          <button
            type="submit"
            disabled={loading || !csrfReady}
          >
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <p className="login-footer">
          Secure Administrator Access
        </p>
      </div>
    </div>
  );
}

export default Login;
