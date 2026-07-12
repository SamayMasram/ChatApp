import { useState } from 'react';
import { useAuth } from '../context/AuthContext';

export default function Signup({ onSwitchToLogin }) {
  const [name, setName] = useState('');
  const [tag, setTag] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [validationError, setValidationError] = useState('');
  const { register, error: apiError, isLoggingIn } = useAuth();

  const handleTagChange = (e) => {
    // Automatically sanitize: lowercase and alphanumeric/underscore only
    const rawVal = e.target.value.toLowerCase().replace(/^@/, '');
    const sanitized = rawVal.replace(/[^a-z0-9_]/g, '');
    setTag(sanitized);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setValidationError('');

    const trimmedName = name.trim();
    const cleanTag = tag.trim().replace(/^@/, '');

    if (!trimmedName) {
      setValidationError('Username is required');
      return;
    }
    if (trimmedName.length < 2 || trimmedName.length > 30) {
      setValidationError('Username must be between 2 and 30 characters');
      return;
    }
    if (!cleanTag) {
      setValidationError('Tagname is required');
      return;
    }
    if (cleanTag.length < 3 || cleanTag.length > 20) {
      setValidationError('Tagname must be between 3 and 20 characters');
      return;
    }
    if (!/^[a-z0-9_]+$/.test(cleanTag)) {
      setValidationError('Tagname can only contain lowercase letters, numbers, and underscores');
      return;
    }
    if (!password) {
      setValidationError('Password is required');
      return;
    }
    if (password.length < 6) {
      setValidationError('Password must be at least 6 characters');
      return;
    }
    if (password !== confirmPassword) {
      setValidationError('Passwords do not match');
      return;
    }

    await register(trimmedName, password, cleanTag);
  };

  const error = validationError || apiError;

  return (
    <div className="login-screen">
      <div className="login-card">
        <div className="login-mark" aria-hidden="true">
          <span className="login-mark-dot" />
        </div>
        <h1 className="login-title">ChatLogs</h1>
        <p className="login-subtitle">Create a new account to join the chat room.</p>

        <form onSubmit={handleSubmit} className="login-form">
          <label htmlFor="username" className="login-label">
            Display Name
          </label>
          <input
            id="username"
            className="login-input"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. John Doe"
            maxLength={30}
            autoFocus
          />

          <label htmlFor="tagname" className="login-label" style={{ marginTop: '12px' }}>
            Unique Tagname (e.g. @john_doe)
          </label>
          <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
            <span style={{
              position: 'absolute',
              left: '14px',
              color: 'var(--ink-soft)',
              fontSize: '15px',
              userSelect: 'none'
            }}>@</span>
            <input
              id="tagname"
              className="login-input"
              type="text"
              value={tag}
              onChange={handleTagChange}
              placeholder="username"
              maxLength={20}
              style={{ paddingLeft: '28px', width: '100%' }}
            />
          </div>

          <label htmlFor="password" className="login-label" style={{ marginTop: '12px' }}>
            Password
          </label>
          <input
            id="password"
            className="login-input"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="At least 6 characters"
          />

          <label htmlFor="confirmPassword" className="login-label" style={{ marginTop: '12px' }}>
            Confirm Password
          </label>
          <input
            id="confirmPassword"
            className="login-input"
            type="password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Repeat password"
          />

          {error && <p className="login-error" style={{ marginTop: '8px' }}>{error}</p>}
          <button 
            type="submit" 
            className="login-button" 
            disabled={isLoggingIn || !name.trim() || !tag.trim() || !password || !confirmPassword}
          >
            {isLoggingIn ? 'Creating account…' : 'Sign up'}
          </button>
        </form>

        <p style={{ marginTop: '20px', fontSize: '14px', color: 'var(--ink-soft)' }}>
          Already have an account?{' '}
          <button
            type="button"
            onClick={onSwitchToLogin}
            style={{
              background: 'none',
              border: 'none',
              color: 'var(--teal)',
              fontWeight: 600,
              padding: 0,
              fontSize: 'inherit'
            }}
          >
            Sign in
          </button>
        </p>
      </div>
    </div>
  );
}
