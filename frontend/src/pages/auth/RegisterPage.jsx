import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AuthLayout from '../../layouts/AuthLayout';
import { useAuth } from '../../context/AuthContext';
import { Alert } from '../../components/ui/Feedback';
import { getDefaultRouteForRole, getErrorMessage } from '../../utilities/format';
import { UserPlus } from 'lucide-react';

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    role: 'apartment_admin',
    name: '',
    email: '',
    phone: '',
    password: '',
    organizationName: '',
    city: 'Bengaluru',
    address: '',
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const update = (field) => (e) => setForm((prev) => ({ ...prev, [field]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const user = await register(form);
      navigate(getDefaultRouteForRole(user.role), { replace: true });
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Create your DropProof account"
      subtitle="Register as an apartment community or a tanker supplier"
    >
      {error && (
        <Alert type="error" className="mb-4">
          {error}
        </Alert>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-2 p-1 rounded-lg bg-slate-100">
          {[
            { value: 'apartment_admin', label: 'Apartment RWA' },
            { value: 'supplier', label: 'Water Supplier' },
          ].map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => setForm((prev) => ({ ...prev, role: opt.value }))}
              className={`rounded-md py-2 text-xs font-semibold transition ${
                form.role === opt.value
                  ? 'bg-white text-navy-900 shadow-sm'
                  : 'text-slate-500 hover:text-navy-800'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div>
          <label className="dp-label" htmlFor="reg-org">
            {form.role === 'apartment_admin' ? 'Apartment / Community Name' : 'Supplier Company Name'}
          </label>
          <input
            id="reg-org"
            required
            className="dp-input"
            placeholder={
              form.role === 'apartment_admin' ? 'e.g., Sunrise Enclave RWA' : 'e.g., Metro Aqua Tankers'
            }
            value={form.organizationName}
            onChange={update('organizationName')}
          />
        </div>

        <div className="grid sm:grid-cols-2 gap-3">
          <div>
            <label className="dp-label" htmlFor="reg-name">Full Name</label>
            <input
              id="reg-name"
              required
              className="dp-input"
              placeholder="Your name"
              value={form.name}
              onChange={update('name')}
            />
          </div>
          <div>
            <label className="dp-label" htmlFor="reg-phone">Phone</label>
            <input
              id="reg-phone"
              className="dp-input"
              placeholder="+91 98XXXXXXXX"
              value={form.phone}
              onChange={update('phone')}
            />
          </div>
        </div>

        <div>
          <label className="dp-label" htmlFor="reg-email">Email Address</label>
          <input
            id="reg-email"
            type="email"
            required
            className="dp-input"
            placeholder="you@example.com"
            value={form.email}
            onChange={update('email')}
          />
        </div>

        <div>
          <label className="dp-label" htmlFor="reg-password">Password</label>
          <input
            id="reg-password"
            type="password"
            required
            minLength={8}
            className="dp-input"
            placeholder="Min 8 chars, include letter & number"
            value={form.password}
            onChange={update('password')}
          />
        </div>

        <div className="grid sm:grid-cols-2 gap-3">
          <div>
            <label className="dp-label" htmlFor="reg-city">City</label>
            <input
              id="reg-city"
              className="dp-input"
              value={form.city}
              onChange={update('city')}
            />
          </div>
          <div>
            <label className="dp-label" htmlFor="reg-address">Area / Address</label>
            <input
              id="reg-address"
              className="dp-input"
              placeholder="Optional"
              value={form.address}
              onChange={update('address')}
            />
          </div>
        </div>

        <button type="submit" disabled={submitting} className="dp-btn-primary w-full">
          <UserPlus className="h-4 w-4" />
          {submitting ? 'Creating account...' : 'Create Account'}
        </button>
      </form>

      <p className="mt-5 text-center text-sm text-slate-600">
        Already have an account?{' '}
        <Link to="/login" className="font-semibold text-emerald-700 hover:underline">
          Sign in
        </Link>
      </p>
    </AuthLayout>
  );
}
