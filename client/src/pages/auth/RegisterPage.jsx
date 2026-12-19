import { Compass } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    educationStage: 'after_12th',
    preferredLanguage: 'English',
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await register({
        name: form.name,
        email: form.email,
        password: form.password,
        profile: {
          educationStage: form.educationStage,
          preferredLanguage: form.preferredLanguage,
        },
      });
      navigate('/profile');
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
          <div className="orbiz-brand-tile mx-auto flex h-12 w-12 items-center justify-center rounded-2xl text-white">
            <Compass className="h-6 w-6" />
          </div>
          <h1 className="font-display mt-5 text-2xl font-bold text-slate-900">
            Create your PathFinder account
          </h1>
          <p className="mt-1.5 text-sm text-slate-500">
            Personalize your career exploration and AI counseling experience.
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
              Full Name
            </label>
            <input
              type="text"
              required
              minLength={2}
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="mt-1.5 w-full rounded-xl border border-[#E2E5F0] bg-[#F9FAFD] px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#5B52F6] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#5B52F6]/15"
              placeholder="Aarav Sharma"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
              Email
            </label>
            <input
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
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
              minLength={6}
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              className="mt-1.5 w-full rounded-xl border border-[#E2E5F0] bg-[#F9FAFD] px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#5B52F6] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#5B52F6]/15"
              placeholder="At least 6 characters"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
                Stage
              </label>
              <select
                value={form.educationStage}
                onChange={(e) => setForm({ ...form, educationStage: e.target.value })}
                className="mt-1.5 w-full rounded-xl border border-[#E2E5F0] bg-[#F9FAFD] px-3 py-2.5 text-sm text-slate-800 focus:border-[#5B52F6] focus:bg-white focus:outline-none"
              >
                <option value="after_10th">After 10th</option>
                <option value="after_12th">After 12th</option>
                <option value="graduation">Graduation</option>
                <option value="post_graduation">Post-Graduation</option>
                <option value="skill_based">Skill-Based</option>
                <option value="working_professional">Working</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
                Language
              </label>
              <select
                value={form.preferredLanguage}
                onChange={(e) => setForm({ ...form, preferredLanguage: e.target.value })}
                className="mt-1.5 w-full rounded-xl border border-[#E2E5F0] bg-[#F9FAFD] px-3 py-2.5 text-sm text-slate-800 focus:border-[#5B52F6] focus:bg-white focus:outline-none"
              >
                <option value="English">English</option>
                <option value="Hindi">Hindi</option>
                <option value="Hinglish">Hinglish</option>
              </select>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="orbiz-btn-primary mt-2 w-full py-3 text-sm font-semibold disabled:opacity-60"
          >
            {submitting ? 'Creating account...' : 'Create Account'}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-500">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-[#5B52F6] hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
