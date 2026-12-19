import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ExternalLink, GitCompareArrows } from 'lucide-react';
import { http } from '../../api/http';
import { formatStage } from '../../utils/careerHelpers';

export default function ComparePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const slugsParam = searchParams.get('slugs') || '';

  const [allCareers, setAllCareers] = useState([]);
  const [compared, setCompared] = useState([]);
  const [selectedSlugs, setSelectedSlugs] = useState(
    slugsParam
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 3)
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    http
      .get('/careers?limit=50')
      .then(({ data }) => setAllCareers(data.careers || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (selectedSlugs.length < 2) {
      setCompared([]);
      return;
    }
    let active = true;
    setLoading(true);
    setError('');
    http
      .get(`/careers/compare?slugs=${selectedSlugs.join(',')}`)
      .then(({ data }) => {
        if (active) setCompared(data.careers || []);
      })
      .catch((err) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [selectedSlugs]);

  const handleSlotChange = (index, newSlug) => {
    const next = [...selectedSlugs];
    if (!newSlug) {
      next.splice(index, 1);
    } else {
      next[index] = newSlug;
    }
    const deduped = [...new Set(next.filter(Boolean))].slice(0, 3);
    setSelectedSlugs(deduped);
    if (deduped.length > 0) {
      setSearchParams({ slugs: deduped.join(',') });
    } else {
      setSearchParams({});
    }
  };

  return (
    <div className="bg-white pb-16">
      {/* Dark Atmospheric Header */}
      <section className="orbiz-dark-mesh pb-14 pt-8 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Link
            to="/explorer"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-300 hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Career Explorer
          </Link>

          <h1 className="font-display mt-4 flex items-center gap-2.5 text-3xl font-semibold text-white">
            <GitCompareArrows className="h-7 w-7 text-[#8B84FF]" />
            Compare Career Paths
          </h1>
          <p className="mt-1.5 text-sm text-slate-400">
            Select 2 or 3 careers to objectively compare eligibility, duration, cost, exams, skills,
            trade-offs, and official resources.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Career Selector Slots */}
        <div className="-mt-7 grid gap-3 rounded-2xl border border-[#E5E7F0] bg-white p-4 shadow-[0_14px_40px_-15px_rgba(13,14,20,0.12)] md:grid-cols-3">
          {[0, 1, 2].map((idx) => (
            <div key={idx}>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Career {idx + 1} {idx < 2 ? '(Required)' : '(Optional)'}
              </label>
              <select
                value={selectedSlugs[idx] || ''}
                onChange={(e) => handleSlotChange(idx, e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-[#E2E5F0] bg-[#F9FAFD] px-3 py-2.5 text-sm text-slate-800 focus:border-[#5B52F6] focus:bg-white focus:outline-none"
              >
                <option value="">-- Select a career --</option>
                {allCareers.map((c) => (
                  <option key={c.slug} value={c.slug}>
                    {c.title}
                  </option>
                ))}
              </select>
            </div>
          ))}
        </div>

        {error && (
          <div className="mt-5 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {error}
          </div>
        )}

        {selectedSlugs.length < 2 ? (
          <div className="mt-8 rounded-3xl border border-[#E5E7F0] bg-[#F7F8FC] p-12 text-center text-sm text-slate-600">
            Choose at least <strong className="text-slate-900">2 careers</strong> above to see a
            side-by-side comparison.
          </div>
        ) : loading ? (
          <div className="mt-8 h-96 animate-pulse rounded-3xl border border-[#E5E7F0] bg-[#F7F8FC]" />
        ) : (
          <div className="mt-8 overflow-x-auto rounded-3xl border border-[#E5E7F0] bg-white shadow-xs">
            <table className="w-full min-w-[720px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[#E5E7F0] bg-[#F7F8FC]">
                  <th className="w-48 p-5 font-display text-xs font-bold uppercase tracking-wider text-slate-500">
                    Attribute
                  </th>
                  {compared.map((c) => (
                    <th key={c.slug} className="p-5 align-top">
                      <Link
                        to={`/explorer/${c.slug}`}
                        className="font-display text-base font-bold text-[#5B52F6] hover:underline"
                      >
                        {c.title}
                      </Link>
                      <p className="mt-0.5 text-xs font-medium text-slate-500">{c.category}</p>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECEEF5]">
                <tr>
                  <td className="p-5 font-semibold text-slate-800">Education Stages</td>
                  {compared.map((c) => (
                    <td key={c.slug} className="p-5 align-top">
                      <div className="flex flex-wrap gap-1.5">
                        {(c.educationStages || []).map((st) => (
                          <span
                            key={st}
                            className="rounded-full bg-[#F5F6FA] px-2.5 py-0.5 text-xs font-medium text-slate-700"
                          >
                            {formatStage(st)}
                          </span>
                        ))}
                      </div>
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-5 font-semibold text-slate-800">Minimum Eligibility</td>
                  {compared.map((c) => (
                    <td key={c.slug} className="p-5 align-top text-slate-600">
                      {c.eligibility?.minimumQualification}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-5 font-semibold text-slate-800">Typical Duration</td>
                  {compared.map((c) => (
                    <td key={c.slug} className="p-5 align-top font-mono text-xs font-medium text-slate-700">
                      {c.estimatedTotalDuration}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-5 font-semibold text-slate-800">Budget Level</td>
                  {compared.map((c) => (
                    <td key={c.slug} className="p-5 align-top text-slate-600">
                      {c.budgetLevel}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-5 font-semibold text-slate-800">Key Entrance Exams</td>
                  {compared.map((c) => (
                    <td key={c.slug} className="p-5 align-top text-slate-600">
                      <ul className="list-disc space-y-1 pl-4">
                        {(c.entranceExams || []).map((ex, i) => (
                          <li key={i}>{ex.name}</li>
                        ))}
                      </ul>
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-5 font-semibold text-slate-800">Core Skills</td>
                  {compared.map((c) => (
                    <td key={c.slug} className="p-5 align-top text-slate-600">
                      {(c.requiredSkills || []).join(', ')}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-5 font-semibold text-slate-800">Entry / Mid Pay (Est.)</td>
                  {compared.map((c) => (
                    <td key={c.slug} className="p-5 align-top text-slate-600">
                      <div>
                        <strong className="text-slate-800">Entry:</strong> {c.salaryRange?.entryLevel}
                      </div>
                      <div className="mt-1">
                        <strong className="text-slate-800">Mid:</strong> {c.salaryRange?.midLevel}
                      </div>
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-5 font-semibold text-slate-800">Future Scope</td>
                  {compared.map((c) => (
                    <td key={c.slug} className="p-5 align-top text-slate-600">
                      <span className="font-semibold text-slate-900">{c.futureScope?.demandTrend}:</span>{' '}
                      {c.futureScope?.summary}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-5 font-semibold text-slate-800">Key Advantages</td>
                  {compared.map((c) => (
                    <td key={c.slug} className="p-5 align-top text-emerald-800">
                      <ul className="list-disc space-y-1 pl-4 text-xs">
                        {(c.pros || []).map((p, i) => (
                          <li key={i}>{p}</li>
                        ))}
                      </ul>
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-5 font-semibold text-slate-800">Key Trade-offs</td>
                  {compared.map((c) => (
                    <td key={c.slug} className="p-5 align-top text-rose-800">
                      <ul className="list-disc space-y-1 pl-4 text-xs">
                        {(c.cons || []).map((con, i) => (
                          <li key={i}>{con}</li>
                        ))}
                      </ul>
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-5 font-semibold text-slate-800">Official Websites</td>
                  {compared.map((c) => (
                    <td key={c.slug} className="p-5 align-top">
                      <div className="flex flex-col gap-1.5">
                        {(c.officialLinks || []).map((link, i) => (
                          <a
                            key={i}
                            href={link.url}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-xs font-semibold text-[#5B52F6] hover:underline"
                          >
                            {link.label}
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        ))}
                      </div>
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
