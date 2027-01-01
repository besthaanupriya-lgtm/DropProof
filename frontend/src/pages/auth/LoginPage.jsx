import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AuthLayout from '../../layouts/AuthLayout';
import { useAuth } from '../../context/AuthContext';
import { Alert } from '../../components/ui/Feedback';
import { getDefaultRouteForRole, getErrorMessage } from '../../utilities/format';
import { LogIn } from 'lucide-react';

const DEMO_ACCOUNTS = [
  { label: 'Apartment Admin', email: 'apartment@dropproof.demo', pass: 'Demo@1234' },
  { label: 'Water Supplier', email: 'supplier@dropproof.demo', pass: 'Demo@1234' },
  { label: 'Platform Admin', email: 'admin@dropproof.demo', pass: 'Demo@1234' },
];

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const user = await login(email, password);
      navigate(getDefaultRouteForRole(user.role), { replace: true });
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (acc) => {
    setEmail(acc.email);
    setPassword(acc.pass);
    setError('');
  };

  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Sign in to access your DropProof workspace"
    >
      {error && (
        <Alert type="error" className="mb-4">
          {error}
        </Alert>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="dp-label" htmlFor="login-email">Email Address</label>
          <input
            id="login-email"
            type="email"
            required
            className="dp-input"
            placeholder="you@community.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>

        <div>
          <label className="dp-label" htmlFor="login-password">Password</label>
          <input
            id="login-password"
            type="password"
            required
            className="dp-input"
            placeholder="Enter your password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>

        <button type="submit" disabled={submitting} className="dp-btn-primary w-full">
          <LogIn className="h-4 w-4" />
          {submitting ? 'Signing in...' : 'Sign In'}
        </button>
      </form>

      <div className="mt-6 pt-5 border-t border-slate-100">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-2.5">
          Quick Demo Credentials (password: Demo@1234)
        </p>
        <div className="grid grid-cols-3 gap-2">
          {DEMO_ACCOUNTS.map((acc) => (
            <button
              key={acc.email}
              type="button"
              onClick={() => fillDemo(acc)}
              className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-2 text-[11px] font-semibold text-navy-800 hover:border-emerald-400 hover:bg-emerald-50 transition"
            >
              {acc.label}
            </button>
          ))}
        </div>
      </div>

      <p className="mt-5 text-center text-sm text-slate-600">
        New to DropProof?{' '}
        <Link to="/register" className="font-semibold text-emerald-700 hover:underline">
          Create an account
        </Link>
      </p>
    </AuthLayout>
  );
}
