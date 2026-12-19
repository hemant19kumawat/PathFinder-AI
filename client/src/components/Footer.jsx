import { Compass, ExternalLink } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="orbiz-dark-mesh border-t border-white/10 text-white">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        {/* Top CTA Strip (Orbiz Footer Pattern) */}
        <div className="flex flex-col items-start justify-between gap-6 border-b border-white/10 pb-12 md:flex-row md:items-center">
          <div>
            <h2 className="font-display text-3xl font-semibold tracking-tight text-white sm:text-4xl">
              Let&apos;s Simplify Your Career.
            </h2>
            <p className="mt-2 text-sm text-slate-400">
              Explore verified paths or chat with our multilingual AI Career Counselor.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Link to="/explorer" className="orbiz-btn-primary px-6 py-2.5 text-sm font-semibold">
              Get Started
            </Link>
            <Link to="/counselor" className="orbiz-btn-dark px-6 py-2.5 text-sm font-semibold">
              Talk to Counselor
            </Link>
          </div>
        </div>

        {/* Multi-column Navigation */}
        <div className="grid gap-10 py-12 md:grid-cols-12">
          <div className="md:col-span-4">
            <Link to="/" className="inline-flex items-center gap-2.5">
              <div className="orbiz-brand-tile flex h-9 w-9 items-center justify-center rounded-xl text-white">
                <Compass className="h-5 w-5" />
              </div>
              <span className="font-display text-lg font-bold text-white">PathFinder AI</span>
            </Link>
            <p className="mt-3 max-w-xs text-xs leading-relaxed text-slate-400">
              Objective career guidance combining verified Indian educational pathways, entrance
              exam details, and retrieval-augmented AI counseling.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-8 text-xs sm:grid-cols-4 md:col-span-8">
            <div>
              <h3 className="font-display text-xs font-semibold uppercase tracking-wider text-slate-400">
                Explorer
              </h3>
              <ul className="mt-4 space-y-2.5 text-slate-300">
                <li><Link to="/explorer?stage=after_10th" className="hover:text-white">After 10th</Link></li>
                <li><Link to="/explorer?stage=after_12th" className="hover:text-white">After 12th</Link></li>
                <li><Link to="/explorer?stage=graduation" className="hover:text-white">Graduation</Link></li>
                <li><Link to="/explorer?stage=post_graduation" className="hover:text-white">Post-Graduation</Link></li>
                <li><Link to="/explorer?stage=skill_based" className="hover:text-white">Skill-Based</Link></li>
              </ul>
            </div>

            <div>
              <h3 className="font-display text-xs font-semibold uppercase tracking-wider text-slate-400">
                Tools
              </h3>
              <ul className="mt-4 space-y-2.5 text-slate-300">
                <li><Link to="/counselor" className="hover:text-white">AI Career Counselor</Link></li>
                <li><Link to="/explorer/compare" className="hover:text-white">Compare Careers</Link></li>
                <li><Link to="/profile" className="hover:text-white">Career Profile</Link></li>
                <li><Link to="/register" className="hover:text-white">Create Account</Link></li>
              </ul>
            </div>

            <div>
              <h3 className="font-display text-xs font-semibold uppercase tracking-wider text-slate-400">
                Official Portals
              </h3>
              <ul className="mt-4 space-y-2.5 text-slate-300">
                <li>
                  <a href="https://www.ncs.gov.in" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 hover:text-white">
                    NCS Portal <ExternalLink className="h-3 w-3 opacity-60" />
                  </a>
                </li>
                <li>
                  <a href="https://swayam.gov.in" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 hover:text-white">
                    SWAYAM <ExternalLink className="h-3 w-3 opacity-60" />
                  </a>
                </li>
                <li>
                  <a href="https://scholarships.gov.in" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 hover:text-white">
                    NSP Scholarships <ExternalLink className="h-3 w-3 opacity-60" />
                  </a>
                </li>
                <li>
                  <a href="https://www.skillindiadigital.gov.in" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 hover:text-white">
                    Skill India <ExternalLink className="h-3 w-3 opacity-60" />
                  </a>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="font-display text-xs font-semibold uppercase tracking-wider text-slate-400">
                Standards
              </h3>
              <ul className="mt-4 space-y-2.5 text-slate-300">
                <li><span className="text-slate-400">English / Hindi / Hinglish</span></li>
                <li><span className="text-slate-400">Voice &amp; Text Support</span></li>
                <li><span className="text-slate-400">RAG Verified Knowledge</span></li>
                <li><span className="text-slate-400">No Guaranteed Promises</span></li>
              </ul>
            </div>
          </div>
        </div>

        <div className="flex flex-col items-center justify-between gap-3 border-t border-white/10 pt-6 text-xs text-slate-500 sm:flex-row">
          <p>PathFinder AI — Career Guidance &amp; Explorer Platform</p>
          <p>Estimates are clearly labeled; always verify admission dates on official portals.</p>
        </div>
      </div>
    </footer>
  );
}
