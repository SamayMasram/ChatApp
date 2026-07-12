import { useState } from 'react';
import { useAuth } from '../context/AuthContext';

export default function Login({ onSwitchToSignup }) {
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [validationError, setValidationError] = useState('');
  const { login, error: apiError, isLoggingIn } = useAuth();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setValidationError('');

    const trimmed = name.trim();
    if (!trimmed) {
      setValidationError('Username is required');
      return;
    }
    if (!password) {
      setValidationError('Password is required');
      return;
    }

    await login(trimmed, password);
  };

  const error = validationError || apiError;

  return (
    <div className="login-screen">
      <div className="login-card">
        <div className="login-mark" aria-hidden="true">
          <span className="login-mark-dot" />
        </div>
        <h1 className="login-title">ChatLogs</h1>
        <p className="login-subtitle">Sign in to your account to join the chat room.</p>

        <form onSubmit={handleSubmit} className="login-form">
          <label htmlFor="username" className="login-label">
            Username
          </label>
          <input
            id="username"
            className="login-input"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Enter your username"
            maxLength={30}
            autoFocus
          />

          <label htmlFor="password" className="login-label" style={{ marginTop: '12px' }}>
            Password
          </label>
          <input
            id="password"
            className="login-input"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter your password"
          />

          {error && <p className="login-error" style={{ marginTop: '8px' }}>{error}</p>}
          <button type="submit" className="login-button" disabled={isLoggingIn || !name.trim() || !password}>
            {isLoggingIn ? 'Signing in…' : 'Sign in'}
          </button>
        </form>

        <p style={{ marginTop: '20px', fontSize: '14px', color: 'var(--ink-soft)' }}>
          Don't have an account?{' '}
          <button
            type="button"
            onClick={onSwitchToSignup}
            style={{
              background: 'none',
              border: 'none',
              color: 'var(--teal)',
              fontWeight: 600,
              padding: 0,
              fontSize: 'inherit'
            }}
          >
            Create one
          </button>
        </p>
      </div>
    </div>
  );
}
