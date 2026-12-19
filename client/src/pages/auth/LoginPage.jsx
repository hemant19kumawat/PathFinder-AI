import { Compass } from 'lucide-react';
import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from?.pathname || '/profile';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await login(email, password);
      navigate(from, { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="orbiz-auth-backdrop flex min-h-[82vh] items-center justify-center px-4 py-14">
      <div className="w-full max-w-md rounded-3xl border border-[#E5E7F0] bg-white p-8 shadow-[0_24px_60px_-20px_rgba(13,14,20,0.12)] sm:p-10">
        <div className="text-center">
          <div className="orbiz-icon-3d mx-auto flex h-12 w-12 items-center justify-center rounded-2xl text-white">
            <Compass className="h-6 w-6" />
          </div>
          <h1 className="font-display mt-5 text-2xl font-bold text-slate-900">
            Sign in to PathFinder AI
          </h1>
          <p className="mt-1.5 text-sm text-slate-500">
            Access your saved careers, profile context, and AI counseling history.
          </p>
        </div>

        {error && (
          <div className="mt-5 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
              Email
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-[#E2E5F0] bg-[#F9FAFD] px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#5B52F6] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#5B52F6]/15"
              placeholder="student@example.com"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
              Password
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-[#E2E5F0] bg-[#F9FAFD] px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#5B52F6] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#5B52F6]/15"
              placeholder="••••••••"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="orbiz-btn-primary mt-2 w-full py-3 text-sm font-semibold disabled:opacity-60"
          >
            {submitting ? 'Signing in...' : 'Sign in'}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-500">
          New here?{' '}
          <Link to="/register" className="font-semibold text-[#5B52F6] hover:underline">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}
