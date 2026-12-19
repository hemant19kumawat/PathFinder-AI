import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Bookmark,
  BookmarkCheck,
  Briefcase,
  CheckCircle2,
  ExternalLink,
  GraduationCap,
  Map,
  MessageSquareHeart,
  ShieldAlert,
  TrendingUp,
  XCircle,
} from 'lucide-react';
import { http } from '../../api/http';
import { useAuth } from '../../context/AuthContext';
import { formatStage, getDemandBadgeClasses } from '../../utils/careerHelpers';

export default function CareerDetailPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated, refreshUser } = useAuth();

  const [career, setCareer] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError('');
      try {
        const { data } = await http.get(`/careers/${slug}`);
        if (active) setCareer(data.career);
      } catch (err) {
        if (active) setError(err.message);
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [slug]);

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-12">
        <div className="h-96 animate-pulse rounded-3xl border border-[#E5E7F0] bg-[#F7F8FC]" />
      </div>
    );
  }

  if (error || !career) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <p className="font-display text-lg font-bold text-rose-700">{error || 'Career not found'}</p>
        <Link to="/explorer" className="mt-4 inline-block text-sm font-semibold text-[#5B52F6]">
          Back to Career Explorer
        </Link>
      </div>
    );
  }

  const isSaved = (user?.savedCareers || []).some((id) => String(id) === String(career._id));

  const toggleSave = async () => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    setSaving(true);
    try {
      await http.post(`/careers/${career._id}/save`);
      await refreshUser();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="bg-white pb-16">
      {/* Dark Atmospheric Header Banner */}
      <section className="orbiz-dark-mesh pb-14 pt-8 text-white">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <Link
            to="/explorer"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-300 hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Career Explorer
          </Link>

          <div className="mt-5 flex flex-col justify-between gap-6 md:flex-row md:items-start">
            <div className="max-w-3xl">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full border border-[#5B52F6]/40 bg-[#5B52F6]/20 px-3 py-1 text-xs font-semibold text-[#B3AEFF]">
                  {career.category}
                </span>
                <span
                  className={`rounded-full border px-3 py-1 text-xs font-semibold ${getDemandBadgeClasses(
                    career.futureScope?.demandTrend
                  )}`}
                >
                  {career.futureScope?.demandTrend}
                </span>
                <span className="rounded-full border border-white/15 bg-white/8 px-3 py-1 text-xs font-medium text-slate-200">
                  Budget: {career.budgetLevel}
                </span>
              </div>

              <h1 className="font-display mt-4 text-3xl font-semibold tracking-tight text-white sm:text-4xl">
                {career.title}
              </h1>
              <p className="mt-3 text-sm leading-relaxed text-slate-300 sm:text-base">
                {career.overview}
              </p>

              <div className="mt-4 flex flex-wrap gap-2">
                {(career.educationStages || []).map((st) => (
                  <span
                    key={st}
                    className="rounded-full border border-white/12 bg-white/6 px-3 py-1 text-xs font-medium text-slate-200"
                  >
                    {formatStage(st)}
                  </span>
                ))}
              </div>
            </div>

            <div className="flex shrink-0 flex-wrap gap-2.5 md:flex-col md:items-end">
              <Link
                to={`/counselor?topic=${encodeURIComponent(career.title)}`}
                className="orbiz-btn-primary inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold"
              >
                <MessageSquareHeart className="h-4 w-4" />
                Ask AI Counselor
              </Link>

              <button
                type="button"
                disabled={saving}
                onClick={toggleSave}
                className="orbiz-btn-dark inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold"
              >
                {isSaved ? (
                  <BookmarkCheck className="h-4 w-4 text-[#8B84FF]" />
                ) : (
                  <Bookmark className="h-4 w-4" />
                )}
                {isSaved ? 'Saved' : 'Save Career'}
              </button>
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-5xl px-4 pt-8 sm:px-6 lg:px-8">
        {/* Eligibility & Compensation */}
        <section className="grid gap-6 md:grid-cols-2">
          <div className="rounded-3xl border border-[#E5E7F0] bg-white p-6 shadow-xs">
            <div className="flex items-center gap-3">
              <div className="orbiz-icon-3d flex h-10 w-10 items-center justify-center rounded-xl text-white">
                <GraduationCap className="h-5 w-5" />
              </div>
              <h2 className="font-display text-lg font-bold text-slate-900">Eligibility Criteria</h2>
            </div>
            <dl className="mt-5 space-y-3.5 text-sm">
              <div>
                <dt className="font-semibold text-slate-800">Minimum Qualification</dt>
                <dd className="mt-0.5 text-slate-600">{career.eligibility?.minimumQualification}</dd>
              </div>
              <div>
                <dt className="font-semibold text-slate-800">Subjects Required</dt>
                <dd className="mt-0.5 text-slate-600">{career.eligibility?.subjectsRequired}</dd>
              </div>
              <div>
                <dt className="font-semibold text-slate-800">Suitable Streams</dt>
                <dd className="mt-1.5 flex flex-wrap gap-1.5">
                  {(career.streams || []).map((s) => (
                    <span key={s} className="rounded-full bg-[#F5F6FA] px-2.5 py-0.5 text-xs font-medium text-slate-700">
                      {s}
                    </span>
                  ))}
                </dd>
              </div>
              {career.eligibility?.notes && (
                <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-3 text-xs text-amber-900">
                  {career.eligibility.notes}
                </div>
              )}
            </dl>
          </div>

          <div className="rounded-3xl border border-[#E5E7F0] bg-white p-6 shadow-xs">
            <div className="flex items-center gap-3">
              <div className="orbiz-icon-3d flex h-10 w-10 items-center justify-center rounded-xl text-white">
                <TrendingUp className="h-5 w-5" />
              </div>
              <h2 className="font-display text-lg font-bold text-slate-900">
                Compensation &amp; Future Scope
              </h2>
            </div>
            <div className="mt-5 space-y-2.5 text-sm">
              <div className="flex justify-between gap-4 border-b border-slate-100 pb-2">
                <span className="font-medium text-slate-500">Entry Level</span>
                <span className="text-right font-semibold text-slate-900">{career.salaryRange?.entryLevel}</span>
              </div>
              <div className="flex justify-between gap-4 border-b border-slate-100 pb-2">
                <span className="font-medium text-slate-500">Mid Level</span>
                <span className="text-right font-semibold text-slate-900">{career.salaryRange?.midLevel}</span>
              </div>
              <div className="flex justify-between gap-4 border-b border-slate-100 pb-2">
                <span className="font-medium text-slate-500">Senior Level</span>
                <span className="text-right font-semibold text-slate-900">{career.salaryRange?.seniorLevel}</span>
              </div>
              <p className="flex items-start gap-1.5 pt-1 text-xs text-slate-500">
                <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-500" />
                {career.salaryRange?.isEstimateNote}
              </p>
              <p className="pt-2 text-sm leading-relaxed text-slate-600">{career.futureScope?.summary}</p>
            </div>
          </div>
        </section>

        {/* Courses & Entrance Exams */}
        <section className="mt-6 grid gap-6 md:grid-cols-2">
          <div className="rounded-3xl border border-[#E5E7F0] bg-white p-6 shadow-xs">
            <h2 className="font-display text-lg font-bold text-slate-900">Recommended Courses</h2>
            <div className="orbiz-dot-grid mt-4 space-y-3 rounded-2xl border border-[#ECEEF5] p-3.5">
              {(career.courses || []).map((course, idx) => (
                <div key={idx} className="rounded-2xl border border-[#E5E7F0] bg-white p-4 shadow-xs">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-slate-900">{course.name}</h3>
                    <span className="rounded-full bg-[#F5F6FA] px-2.5 py-0.5 font-mono text-[11px] font-medium text-slate-700">
                      {course.duration}
                    </span>
                  </div>
                  <p className="mt-1 text-xs font-semibold text-[#5B52F6]">{course.level}</p>
                  {course.typicalFeesNote && (
                    <p className="mt-1 text-xs text-slate-500">{course.typicalFeesNote}</p>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-3xl border border-[#E5E7F0] bg-white p-6 shadow-xs">
            <h2 className="font-display text-lg font-bold text-slate-900">Entrance &amp; Qualifying Exams</h2>
            <div className="orbiz-dot-grid mt-4 space-y-3 rounded-2xl border border-[#ECEEF5] p-3.5">
              {(career.entranceExams || []).map((exam, idx) => (
                <div key={idx} className="rounded-2xl border border-[#E5E7F0] bg-white p-4 shadow-xs">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">{exam.name}</h3>
                      {exam.fullName && <p className="text-xs text-slate-500">{exam.fullName}</p>}
                    </div>
                    <a
                      href={exam.officialUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#5B52F6]/25 bg-[#5B52F6]/8 px-2.5 py-1 text-xs font-semibold text-[#5B52F6] hover:bg-[#5B52F6]/15"
                    >
                      Official
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                  <p className="mt-2 text-xs text-slate-600">
                    <strong>Conducted by:</strong> {exam.conductingBody}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">{exam.cycleNote}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Skills & Job Roles */}
        <section className="mt-6 grid gap-6 md:grid-cols-2">
          <div className="rounded-3xl border border-[#E5E7F0] bg-white p-6 shadow-xs">
            <h2 className="font-display text-lg font-bold text-slate-900">Required Skills</h2>
            <div className="mt-4 flex flex-wrap gap-2">
              {(career.requiredSkills || []).map((skill) => (
                <span
                  key={skill}
                  className="rounded-full border border-[#5B52F6]/20 bg-[#5B52F6]/8 px-3.5 py-1.5 text-xs font-semibold text-[#4E46E5]"
                >
                  {skill}
                </span>
              ))}
            </div>
          </div>

          <div className="rounded-3xl border border-[#E5E7F0] bg-white p-6 shadow-xs">
            <h2 className="font-display flex items-center gap-2 text-lg font-bold text-slate-900">
              <Briefcase className="h-5 w-5 text-[#5B52F6]" />
              Common Job Roles
            </h2>
            <div className="mt-4 flex flex-wrap gap-2">
              {(career.jobRoles || []).map((role) => (
                <span
                  key={role}
                  className="rounded-full border border-[#E5E7F0] bg-[#F7F8FC] px-3.5 py-1.5 text-xs font-medium text-slate-700"
                >
                  {role}
                </span>
              ))}
            </div>
          </div>
        </section>

        {/* Pros & Cons */}
        <section className="mt-6 grid gap-6 md:grid-cols-2">
          <div className="rounded-3xl border border-emerald-200/80 bg-emerald-50/40 p-6">
            <h2 className="font-display flex items-center gap-2 text-lg font-bold text-emerald-950">
              <CheckCircle2 className="h-5 w-5 text-emerald-600" />
              Advantages
            </h2>
            <ul className="mt-3 space-y-2 text-sm text-slate-700">
              {(career.pros || []).map((pro, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-600" />
                  <span>{pro}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-3xl border border-rose-200/80 bg-rose-50/40 p-6">
            <h2 className="font-display flex items-center gap-2 text-lg font-bold text-rose-950">
              <XCircle className="h-5 w-5 text-rose-600" />
              Challenges &amp; Trade-offs
            </h2>
            <ul className="mt-3 space-y-2 text-sm text-slate-700">
              {(career.cons || []).map((con, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-rose-600" />
                  <span>{con}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Career Roadmap */}
        <section className="mt-6 rounded-3xl border border-[#E5E7F0] bg-[#F7F8FC] p-6 sm:p-8">
          <div className="flex items-center gap-3">
            <div className="orbiz-brand-tile flex h-10 w-10 items-center justify-center rounded-xl text-white">
              <Map className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-xl font-bold text-slate-900">
                Step-by-Step Career Roadmap
              </h2>
              <p className="text-xs text-slate-500">Structured progression with expected expenses</p>
            </div>
          </div>

          <div className="mt-6 space-y-6 border-l-2 border-[#5B52F6]/30 pl-6">
            {(career.roadmapSteps || []).map((step) => (
              <div key={step.stepNumber} className="relative rounded-2xl border border-[#E5E7F0] bg-white p-5 shadow-xs">
                <span className="absolute -left-[37px] top-5 flex h-6 w-6 items-center justify-center rounded-full bg-[#5B52F6] text-xs font-bold text-white shadow-sm">
                  {step.stepNumber}
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#5B52F6]">
                    {step.stage}
                  </span>
                  <span className="rounded-full bg-[#F5F6FA] px-2.5 py-0.5 font-mono text-[11px] text-slate-600">
                    {step.duration}
                  </span>
                </div>
                <h3 className="font-display mt-1.5 text-base font-bold text-slate-900">{step.title}</h3>
                <p className="mt-1 text-sm text-slate-600">{step.description}</p>
                <p className="mt-2 text-xs font-medium text-slate-500">
                  Expected Expense: <span className="text-slate-800">{step.estimatedExpense}</span>
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Official Links */}
        <section className="mt-6 rounded-3xl border border-[#E5E7F0] bg-white p-6 shadow-xs">
          <h2 className="font-display text-lg font-bold text-slate-900">
            Verified Official Websites &amp; Resources
          </h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {(career.officialLinks || []).map((link, idx) => (
              <a
                key={idx}
                href={link.url}
                target="_blank"
                rel="noreferrer"
                className="flex items-center justify-between rounded-2xl border border-[#E5E7F0] bg-[#FAFBFD] p-4 transition hover:border-[#5B52F6]/40 hover:bg-white hover:shadow-sm"
              >
                <div>
                  <p className="text-sm font-bold text-slate-900">{link.label}</p>
                  <p className="text-xs text-slate-500">{link.authority}</p>
                </div>
                <ExternalLink className="h-4 w-4 shrink-0 text-[#5B52F6]" />
              </a>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
