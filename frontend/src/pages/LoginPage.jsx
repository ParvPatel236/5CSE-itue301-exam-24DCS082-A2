import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { loginUser, registerUser } from '../services/api';

export default function LoginPage() {
  const { token, user, role, login } = useAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setMessage('');

    if (!email.trim() || !password.trim()) {
      setError('Please enter your email and password.');
      return;
    }

    if (mode === 'register') {
      if (!name.trim()) {
        setError('Please enter your full name.');
        return;
      }
      if (!/^\d{10}$/.test(phone.trim())) {
        setError('Phone number must be exactly 10 digits.');
        return;
      }
    }

    setSubmitting(true);
    try {
      if (mode === 'register') {
        await registerUser({
          name: name.trim(),
          email: email.trim(),
          phone: phone.trim(),
          password,
        });
        setMessage('Registration successful. Please log in with your credentials.');
        setMode('login');
        setPassword('');
        return;
      }

      const data = await loginUser({
        email: email.trim(),
        password,
      });

      login(data.user, data.token);
      navigate(data.user?.role === 'doctor' ? '/doctor' : '/my-appointments');
    } catch (err) {
      setError(err.message || 'Authentication failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="page-container auth-layout">
      <div className="hero-card">
        <span className="eyebrow">MediSlot Multi-Speciality Clinic</span>
        <h1>Book and track clinic appointments without the queue.</h1>
        <p>
          Schedule in-person or video consultations, monitor your visit status in real time, and
          avoid double-booked time slots.
        </p>

        <ul className="feature-list">
          <li>Instant slot visibility from 09:00 to 12:30</li>
          <li>20% lower fee on video consultations</li>
          <li>Live status tracking from booking to completion</li>
        </ul>

        {token && (
          <div className="info-banner">
            Signed in as <strong>{user?.name}</strong> ({role}).{' '}
            <Link to={role === 'doctor' ? '/doctor' : '/my-appointments'} className="inline-link">
              Go to your workspace
            </Link>
          </div>
        )}
      </div>

      <div className="card auth-card">
        <div className="tab-group" role="tablist" aria-label="Authentication mode">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'login'}
            className={mode === 'login' ? 'tab-btn tab-btn-active' : 'tab-btn'}
            onClick={() => {
              setMode('login');
              setError('');
              setMessage('');
            }}
          >
            Login
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'register'}
            className={mode === 'register' ? 'tab-btn tab-btn-active' : 'tab-btn'}
            onClick={() => {
              setMode('register');
              setError('');
              setMessage('');
            }}
          >
            Register
          </button>
        </div>

        <h2>{mode === 'login' ? 'Sign in to MediSlot' : 'Create Patient Account'}</h2>

        <form onSubmit={handleSubmit} className="form-stack" noValidate>
          {mode === 'register' && (
            <div className="form-field">
              <label htmlFor="auth-name">Full Name</label>
              <input
                id="auth-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Aarav Patel"
              />
            </div>
          )}

          <div className="form-field">
            <label htmlFor="auth-email">Email Address</label>
            <input
              id="auth-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
            />
          </div>

          {mode === 'register' && (
            <div className="form-field">
              <label htmlFor="auth-phone">Phone Number (10 digits)</label>
              <input
                id="auth-phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="9876543210"
                maxLength={10}
              />
            </div>
          )}

          <div className="form-field">
            <label htmlFor="auth-password">Password</label>
            <input
              id="auth-password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
            />
          </div>

          {error && (
            <p className="alert alert-error" role="alert">
              {error}
            </p>
          )}
          {message && (
            <p className="alert alert-success" role="status">
              {message}
            </p>
          )}

          <button type="submit" className="btn btn-primary btn-block" disabled={submitting}>
            {submitting
              ? mode === 'login'
                ? 'Signing in...'
                : 'Creating account...'
              : mode === 'login'
                ? 'Login'
                : 'Register'}
          </button>
        </form>
      </div>
    </section>
  );
}
