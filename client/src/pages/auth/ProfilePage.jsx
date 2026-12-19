import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Bookmark, CheckCircle2, Save, UserCircle2 } from 'lucide-react';
import { http } from '../../api/http';
import { useAuth } from '../../context/AuthContext';

export default function ProfilePage() {
  const { user, updateProfile } = useAuth();
  const [form, setForm] = useState({
    name: '',
    educationStage: '',
    currentQualification: '',
    interests: '',
    preferredDirection: '',
    budgetConstraint: '',
    location: '',
    careerGoals: '',
    preferredLanguage: 'English',
  });
  const [status, setStatus] = useState({ type: '', message: '' });
  const [saving, setSaving] = useState(false);
  const [savedCareers, setSavedCareers] = useState([]);

  useEffect(() => {
    http
      .get('/careers/saved/me')
      .then(({ data }) => setSavedCareers(data.savedCareers || []))
      .catch(() => {});
  }, [user?.savedCareers?.length]);

  useEffect(() => {
    if (user) {
      setForm({
        name: user.name || '',
        educationStage: user.profile?.educationStage || '',
        currentQualification: user.profile?.currentQualification || '',
        interests: (user.profile?.interests || []).join(', '),
        preferredDirection: user.profile?.preferredDirection || '',
        budgetConstraint: user.profile?.budgetConstraint || '',
        location: user.profile?.location || '',
        careerGoals: user.profile?.careerGoals || '',
        preferredLanguage: user.profile?.preferredLanguage || 'English',
      });
    }
  }, [user]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setStatus({ type: '', message: '' });
    try {
      await updateProfile({
        name: form.name,
        profile: {
          educationStage: form.educationStage,
          currentQualification: form.currentQualification,
          interests: form.interests
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
          preferredDirection: form.preferredDirection,
          budgetConstraint: form.budgetConstraint,
          location: form.location,
          careerGoals: form.careerGoals,
          preferredLanguage: form.preferredLanguage,
        },
      });
      setStatus({ type: 'success', message: 'Profile saved. The AI Counselor will use this context.' });
    } catch (err) {
      setStatus({ type: 'error', message: err.message });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="bg-[#F7F8FC] pb-16">
      <section className="orbiz-dark-mesh pb-14 pt-10 text-white">
        <div className="mx-auto max-w-4xl px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="orbiz-brand-tile flex h-11 w-11 items-center justify-center rounded-2xl text-white">
              <UserCircle2 className="h-6 w-6" />
            </div>
            <div>
              <h1 className="font-display text-2xl font-semibold text-white sm:text-3xl">
                Your Career Profile
              </h1>
              <p className="mt-1 text-xs text-slate-400 sm:text-sm">
                Keep your education, interests, budget, and location up to date for personalized AI
                guidance.
              </p>
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto -mt-7 max-w-4xl px-4 sm:px-6">
        <div className="rounded-3xl border border-[#E5E7F0] bg-white p-6 shadow-[0_20px_50px_-20px_rgba(13,14,20,0.12)] sm:p-8">
          {status.message && (
            <div
              className={`mb-5 flex items-center gap-2 rounded-2xl border px-4 py-3 text-sm ${
                status.type === 'success'
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                  : 'border-rose-200 bg-rose-50 text-rose-700'
              }`}
            >
              {status.type === 'success' && <CheckCircle2 className="h-4 w-4 shrink-0" />}
              <span>{status.message}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="mt-1.5 w-full rounded-xl border border-[#E2E5F0] bg-[#F9FAFD] px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#5B52F6] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Preferred Language
                </label>
                <select
                  value={form.preferredLanguage}
                  onChange={(e) => setForm({ ...form, preferredLanguage: e.target.value })}
                  className="mt-1.5 w-full rounded-xl border border-[#E2E5F0] bg-[#F9FAFD] px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#5B52F6] focus:bg-white focus:outline-none"
                >
                  <option value="English">English</option>
                  <option value="Hindi">Hindi</option>
                  <option value="Hinglish">Hinglish</option>
                </select>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Education Stage
                </label>
                <select
                  value={form.educationStage}
                  onChange={(e) => setForm({ ...form, educationStage: e.target.value })}
                  className="mt-1.5 w-full rounded-xl border border-[#E2E5F0] bg-[#F9FAFD] px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#5B52F6] focus:bg-white focus:outline-none"
                >
                  <option value="">Select stage</option>
                  <option value="after_10th">After 10th</option>
                  <option value="after_12th">After 12th</option>
                  <option value="graduation">Graduation</option>
                  <option value="post_graduation">Post-Graduation</option>
                  <option value="skill_based">Skill-Based Education</option>
                  <option value="working_professional">Working Professional</option>
                  <option value="other">Other</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Current Qualification
                </label>
                <input
                  type="text"
                  value={form.currentQualification}
                  onChange={(e) => setForm({ ...form, currentQualification: e.target.value })}
                  placeholder="e.g., 12th PCM, B.Com 2nd Year, ITI Electrician"
                  className="mt-1.5 w-full rounded-xl border border-[#E2E5F0] bg-[#F9FAFD] px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#5B52F6] focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
                Interests (comma-separated)
              </label>
              <input
                type="text"
                value={form.interests}
                onChange={(e) => setForm({ ...form, interests: e.target.value })}
                placeholder="e.g., coding, problem solving, healthcare, finance, design"
                className="mt-1.5 w-full rounded-xl border border-[#E2E5F0] bg-[#F9FAFD] px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#5B52F6] focus:bg-white focus:outline-none"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Budget Constraint
                </label>
                <input
                  type="text"
                  value={form.budgetConstraint}
                  onChange={(e) => setForm({ ...form, budgetConstraint: e.target.value })}
                  placeholder="e.g., Under 1 Lakh/year, Govt colleges only"
                  className="mt-1.5 w-full rounded-xl border border-[#E2E5F0] bg-[#F9FAFD] px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#5B52F6] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Location / Preference
                </label>
                <input
                  type="text"
                  value={form.location}
                  onChange={(e) => setForm({ ...form, location: e.target.value })}
                  placeholder="e.g., Pune, Delhi NCR, Open to relocate"
                  className="mt-1.5 w-full rounded-xl border border-[#E2E5F0] bg-[#F9FAFD] px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#5B52F6] focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
                Career Goals
              </label>
              <textarea
                rows={3}
                value={form.careerGoals}
                onChange={(e) => setForm({ ...form, careerGoals: e.target.value })}
                placeholder="Describe what you hope to achieve in the next 3-5 years..."
                className="mt-1.5 w-full rounded-xl border border-[#E2E5F0] bg-[#F9FAFD] px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#5B52F6] focus:bg-white focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={saving}
              className="orbiz-btn-primary inline-flex items-center gap-2 px-6 py-2.5 text-sm font-semibold disabled:opacity-60"
            >
              <Save className="h-4 w-4" />
              {saving ? 'Saving...' : 'Save Profile'}
            </button>
          </form>
        </div>

        <div className="mt-6 rounded-3xl border border-[#E5E7F0] bg-white p-6 shadow-xs sm:p-8">
          <h2 className="font-display flex items-center gap-2 text-xl font-bold text-slate-900">
            <Bookmark className="h-5 w-5 text-[#5B52F6]" />
            Saved Careers ({savedCareers.length})
          </h2>
          {savedCareers.length === 0 ? (
            <p className="mt-2 text-sm text-slate-500">
              You haven&apos;t bookmarked any careers yet. Browse the{' '}
              <Link to="/explorer" className="font-semibold text-[#5B52F6] hover:underline">
                Career Explorer
              </Link>{' '}
              to save options you want to revisit.
            </p>
          ) : (
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {savedCareers.map((career) => (
                <Link
                  key={career._id}
                  to={`/explorer/${career.slug}`}
                  className="flex items-center justify-between rounded-2xl border border-[#E5E7F0] bg-[#F9FAFD] p-4 transition hover:border-[#5B52F6]/40 hover:bg-white"
                >
                  <div>
                    <p className="font-display font-bold text-slate-900">{career.title}</p>
                    <p className="text-xs text-slate-500">{career.category}</p>
                  </div>
                  <ArrowRight className="h-4 w-4 text-[#5B52F6]" />
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
