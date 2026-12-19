import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  Clock,
  Compass,
  Filter,
  GitCompareArrows,
  Search,
  Sparkles,
  Wallet,
  X,
} from 'lucide-react';
import { http } from '../../api/http';
import { useAuth } from '../../context/AuthContext';
import { formatStage, getDemandBadgeClasses } from '../../utils/careerHelpers';

export default function ExplorerPage() {
  const { user, isAuthenticated, refreshUser } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [careers, setCareers] = useState([]);
  const [facets, setFacets] = useState({ stages: [], categories: [], streams: [], budgetLevels: [] });
  const [filters, setFilters] = useState({
    q: searchParams.get('q') || '',
    stage: searchParams.get('stage') || '',
    category: searchParams.get('category') || '',
    stream: searchParams.get('stream') || '',
    budget: searchParams.get('budget') || '',
    sort: searchParams.get('sort') || 'title',
  });
  const [searchInput, setSearchInput] = useState(searchParams.get('q') || '');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [compareSlugs, setCompareSlugs] = useState([]);
  const [savingId, setSavingId] = useState('');

  // Sync URL query params when navigating from Home or Footer links
  useEffect(() => {
    const urlStage = searchParams.get('stage') || '';
    const urlCategory = searchParams.get('category') || '';
    setFilters((prev) => {
      if (prev.stage === urlStage && prev.category === urlCategory) return prev;
      return { ...prev, stage: urlStage, category: urlCategory };
    });
  }, [searchParams]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setFilters((prev) => ({ ...prev, q: searchInput }));
    }, 250);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    let active = true;
    async function fetchCareers() {
      setLoading(true);
      setError('');
      try {
        const params = new URLSearchParams();
        Object.entries(filters).forEach(([k, v]) => {
          if (v) params.set(k, v);
        });
        const { data } = await http.get(`/careers?${params.toString()}`);
        if (active) {
          setCareers(data.careers || []);
          if (data.facets) setFacets(data.facets);
        }
      } catch (err) {
        if (active) setError(err.message);
      } finally {
        if (active) setLoading(false);
      }
    }
    fetchCareers();
    return () => {
      active = false;
    };
  }, [filters]);

  const savedSet = new Set((user?.savedCareers || []).map((id) => String(id)));

  const updateFilter = (key, value) => {
    setFilters((prev) => {
      const next = { ...prev, [key]: value };
      const params = new URLSearchParams();
      if (next.stage) params.set('stage', next.stage);
      if (next.category) params.set('category', next.category);
      setSearchParams(params, { replace: true });
      return next;
    });
  };

  const toggleCompare = (slug) => {
    setCompareSlugs((prev) => {
      if (prev.includes(slug)) return prev.filter((s) => s !== slug);
      if (prev.length >= 3) return [...prev.slice(1), slug];
      return [...prev, slug];
    });
  };

  const handleSaveToggle = async (careerId) => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    setSavingId(careerId);
    try {
      await http.post(`/careers/${careerId}/save`);
      await refreshUser();
    } catch (err) {
      setError(err.message);
    } finally {
      setSavingId('');
    }
  };

  const clearFilters = () => {
    setSearchInput('');
    setFilters({ q: '', stage: '', category: '', stream: '', budget: '', sort: 'title' });
    setSearchParams({}, { replace: true });
  };

  const hasActiveFilters = Boolean(
    filters.q || filters.stage || filters.category || filters.stream || filters.budget
  );

  return (
    <div className="bg-white pb-28">
      {/* Dark Atmospheric Header Banner */}
      <section className="orbiz-dark-mesh pb-14 pt-10 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/12 bg-white/8 px-3 py-1 text-xs font-medium text-slate-200">
                <Compass className="h-3.5 w-3.5 text-[#8B84FF]" />
                Verified Career Database
              </span>
              <h1 className="font-display mt-3 text-3xl font-semibold tracking-tight text-white sm:text-4xl">
                Career Explorer
              </h1>
              <p className="mt-2 max-w-2xl text-sm text-slate-400">
                Filter verified careers across education stages, streams, and budgets. Select up
                to 3 pathways to compare side-by-side.
              </p>
            </div>
            <Link
              to="/counselor"
              className="orbiz-btn-primary inline-flex items-center gap-2 self-start px-5 py-2.5 text-xs font-semibold"
            >
              <Sparkles className="h-4 w-4" />
              Ask AI Counselor
            </Link>
          </div>

          {/* Stage Quick Pills inside dark hero */}
          <div className="mt-7 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => updateFilter('stage', '')}
              className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                filters.stage === ''
                  ? 'bg-[#5B52F6] text-white shadow-[0_6px_18px_-4px_rgba(91,82,246,0.7)]'
                  : 'border border-white/12 bg-white/6 text-slate-300 hover:bg-white/12 hover:text-white'
              }`}
            >
              All Stages
            </button>
            {(facets.stages.length > 0
              ? facets.stages
              : [
                  { value: 'after_10th', label: 'After 10th' },
                  { value: 'after_12th', label: 'After 12th' },
                  { value: 'graduation', label: 'Graduation' },
                  { value: 'post_graduation', label: 'Post-Graduation' },
                  { value: 'skill_based', label: 'Skill-Based' },
                ]
            ).map((s) => (
              <button
                key={s.value}
                type="button"
                onClick={() => updateFilter('stage', filters.stage === s.value ? '' : s.value)}
                className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                  filters.stage === s.value
                    ? 'bg-[#5B52F6] text-white shadow-[0_6px_18px_-4px_rgba(91,82,246,0.7)]'
                    : 'border border-white/12 bg-white/6 text-slate-300 hover:bg-white/12 hover:text-white'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Search and Faceted Filters Card (Overlapping dark header) */}
        <div className="-mt-7 rounded-2xl border border-[#E5E7F0] bg-white p-4 shadow-[0_14px_40px_-15px_rgba(13,14,20,0.12)]">
          <div className="grid gap-3 md:grid-cols-12">
            <div className="relative md:col-span-4">
              <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search careers, skills, exams, roles..."
                className="w-full rounded-xl border border-[#E2E5F0] bg-[#F9FAFD] py-2.5 pl-10 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#5B52F6] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#5B52F6]/15"
              />
            </div>

            <div className="md:col-span-2">
              <select
                value={filters.category}
                onChange={(e) => updateFilter('category', e.target.value)}
                className="w-full rounded-xl border border-[#E2E5F0] bg-[#F9FAFD] px-3 py-2.5 text-sm text-slate-800 focus:border-[#5B52F6] focus:bg-white focus:outline-none"
              >
                <option value="">All Categories</option>
                {facets.categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <select
                value={filters.stream}
                onChange={(e) => updateFilter('stream', e.target.value)}
                className="w-full rounded-xl border border-[#E2E5F0] bg-[#F9FAFD] px-3 py-2.5 text-sm text-slate-800 focus:border-[#5B52F6] focus:bg-white focus:outline-none"
              >
                <option value="">All Streams</option>
                {facets.streams.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <select
                value={filters.budget}
                onChange={(e) => updateFilter('budget', e.target.value)}
                className="w-full rounded-xl border border-[#E2E5F0] bg-[#F9FAFD] px-3 py-2.5 text-sm text-slate-800 focus:border-[#5B52F6] focus:bg-white focus:outline-none"
              >
                <option value="">Any Budget</option>
                {facets.budgetLevels.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <select
                value={filters.sort}
                onChange={(e) => updateFilter('sort', e.target.value)}
                className="w-full rounded-xl border border-[#E2E5F0] bg-[#F9FAFD] px-3 py-2.5 text-sm text-slate-800 focus:border-[#5B52F6] focus:bg-white focus:outline-none"
              >
                <option value="title">Sort: A–Z</option>
                <option value="demand">Sort: Demand</option>
                <option value="newest">Sort: Newest</option>
              </select>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
            <span className="inline-flex items-center gap-1.5">
              <Filter className="h-3.5 w-3.5 text-[#5B52F6]" />
              Showing <strong className="text-slate-900">{careers.length}</strong> career path
              {careers.length === 1 ? '' : 's'}
            </span>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex items-center gap-1 font-semibold text-[#5B52F6] hover:underline"
              >
                <X className="h-3.5 w-3.5" />
                Reset filters
              </button>
            )}
          </div>
        </div>

        {error && (
          <div className="mt-6 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {error}
          </div>
        )}

        {/* Results Grid */}
        {loading ? (
          <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div key={n} className="h-72 animate-pulse rounded-3xl border border-[#E5E7F0] bg-[#F7F8FC] p-6" />
            ))}
          </div>
        ) : careers.length === 0 ? (
          <div className="mt-8 rounded-3xl border border-[#E5E7F0] bg-[#F7F8FC] p-12 text-center">
            <p className="font-display text-lg font-bold text-slate-900">No matching careers found</p>
            <p className="mt-1 text-sm text-slate-500">
              Try clearing some filters or ask our AI Career Counselor for personalized suggestions.
            </p>
            <button
              type="button"
              onClick={clearFilters}
              className="orbiz-btn-primary mt-5 px-5 py-2.5 text-sm font-semibold"
            >
              Show All Careers
            </button>
          </div>
        ) : (
          <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {careers.map((career) => {
              const isCompared = compareSlugs.includes(career.slug);
              const isSaved = savedSet.has(String(career._id));
              return (
                <article
                  key={career._id}
                  className={`flex flex-col justify-between rounded-3xl border bg-white p-6 transition-all hover:-translate-y-0.5 hover:shadow-lg ${
                    isCompared
                      ? 'border-[#5B52F6] ring-2 ring-[#5B52F6]/15 shadow-md'
                      : 'border-[#E5E7F0] shadow-xs'
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-[#5B52F6]">
                        {career.category}
                      </span>
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${getDemandBadgeClasses(
                          career.futureScope?.demandTrend
                        )}`}
                      >
                        {career.futureScope?.demandTrend || 'Steady Demand'}
                      </span>
                    </div>

                    <h2 className="font-display mt-2.5 text-lg font-bold text-slate-900">
                      <Link to={`/explorer/${career.slug}`} className="hover:text-[#5B52F6]">
                        {career.title}
                      </Link>
                    </h2>
                    <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-slate-500">
                      {career.shortSummary}
                    </p>

                    <div className="mt-4 flex flex-wrap gap-1.5">
                      {(career.educationStages || []).map((stage) => (
                        <span
                          key={stage}
                          className="rounded-full border border-[#E6E8F0] bg-[#F7F8FC] px-2.5 py-0.5 text-[11px] font-medium text-slate-700"
                        >
                          {formatStage(stage)}
                        </span>
                      ))}
                    </div>

                    <div className="mt-4 space-y-1.5 rounded-2xl bg-[#F8F9FC] p-3 text-xs text-slate-600">
                      <div className="flex items-center gap-1.5">
                        <Clock className="h-3.5 w-3.5 text-[#5B52F6]" />
                        <span>Duration: {career.estimatedTotalDuration || 'Varies'}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Wallet className="h-3.5 w-3.5 text-[#5B52F6]" />
                        <span>Entry Pay (Est.): {career.salaryRange?.entryLevel}</span>
                      </div>
                    </div>
                  </div>

                  <div className="mt-5 flex items-center justify-between gap-2 border-t border-slate-100 pt-4">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => toggleCompare(career.slug)}
                        className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                          isCompared
                            ? 'bg-[#5B52F6] text-white'
                            : 'border border-[#E2E5F0] bg-white text-slate-700 hover:bg-[#F7F8FC]'
                        }`}
                      >
                        <GitCompareArrows className="h-3.5 w-3.5" />
                        {isCompared ? 'Added' : 'Compare'}
                      </button>

                      <button
                        type="button"
                        disabled={savingId === career._id}
                        onClick={() => handleSaveToggle(career._id)}
                        title={isSaved ? 'Remove bookmark' : 'Save career'}
                        className={`rounded-full border p-1.5 transition ${
                          isSaved
                            ? 'border-[#5B52F6]/30 bg-[#5B52F6]/10 text-[#5B52F6]'
                            : 'border-[#E2E5F0] text-slate-500 hover:bg-[#F7F8FC]'
                        }`}
                      >
                        {isSaved ? (
                          <BookmarkCheck className="h-4 w-4" />
                        ) : (
                          <Bookmark className="h-4 w-4" />
                        )}
                      </button>
                    </div>

                    <Link
                      to={`/explorer/${career.slug}`}
                      className="inline-flex items-center gap-1 text-xs font-bold text-[#5B52F6] hover:underline"
                    >
                      View Guide
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Sticky Compare Bar (Orbiz Dark Floating Pill Bar) */}
      {compareSlugs.length > 0 && (
        <div className="fixed bottom-5 left-1/2 z-40 w-[94%] max-w-2xl -translate-x-1/2 rounded-full border border-white/15 bg-[#0B0C10]/95 px-6 py-3 text-white shadow-[0_20px_50px_rgba(9,10,15,0.45)] backdrop-blur-xl">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-sm">
              <div className="flex h-7 w-7 items-center justify-center rounded-full bg-[#5B52F6]/25 text-[#8B84FF]">
                <GitCompareArrows className="h-4 w-4" />
              </div>
              <span className="font-medium">
                <strong>{compareSlugs.length}</strong>/3 selected
              </span>
              <span className="hidden text-xs text-slate-400 sm:inline">
                ({compareSlugs.length < 2 ? 'Select at least 2' : 'Ready to compare'})
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setCompareSlugs([])}
                className="rounded-full px-3 py-1.5 text-xs font-medium text-slate-300 hover:bg-white/10"
              >
                Clear
              </button>
              <button
                type="button"
                disabled={compareSlugs.length < 2}
                onClick={() => navigate(`/explorer/compare?slugs=${compareSlugs.join(',')}`)}
                className="orbiz-btn-primary px-5 py-1.5 text-xs font-semibold disabled:cursor-not-allowed disabled:opacity-50"
              >
                Compare Now
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
