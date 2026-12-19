import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  BookOpen,
  Briefcase,
  CheckCircle2,
  Compass,
  Cpu,
  ExternalLink,
  GitCompareArrows,
  GraduationCap,
  Landmark,
  Layers,
  MessageSquareHeart,
  Mic,
  Palette,
  Scale,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  TrendingUp,
  Wrench,
} from 'lucide-react';

const QUICK_MATCH_PATHS = {
  after_10th: {
    label: 'After 10th',
    paths: [
      { title: 'Polytechnic Diploma in Engineering', slug: 'polytechnic-diploma-engineering', duration: '3 Yrs' },
      { title: 'ITI Trades & National Apprenticeship', slug: 'iti-trades-national-apprenticeship', duration: '1–2 Yrs' },
      { title: 'Digital Marketing & E-Commerce', slug: 'digital-marketing-ecommerce', duration: '6 Mos' },
    ],
  },
  after_12th: {
    label: 'After 12th',
    paths: [
      { title: 'Software Engineering & CS', slug: 'software-engineering-computer-science', duration: '3–4 Yrs' },
      { title: 'Medicine & Surgery (MBBS)', slug: 'medicine-surgery-mbbs', duration: '5.5 Yrs' },
      { title: 'Chartered Accountancy (CA)', slug: 'chartered-accountancy-ca', duration: '4.5–5 Yrs' },
    ],
  },
  graduation: {
    label: 'Graduation',
    paths: [
      { title: 'Data Science, AI & ML', slug: 'data-science-ai-ml', duration: '2 Yrs PG' },
      { title: 'Civil Services (UPSC CSE)', slug: 'civil-services-upsc', duration: '1–2 Yrs Prep' },
      { title: 'Management & MBA', slug: 'management-business-administration-mba', duration: '2 Yrs' },
    ],
  },
  skill_based: {
    label: 'Skill-Based',
    paths: [
      { title: 'Cybersecurity & Cloud Ops', slug: 'cybersecurity-cloud-operations', duration: '6–12 Mos' },
      { title: 'UI/UX & Product Design', slug: 'ui-ux-product-design', duration: '1–2 Yrs' },
      { title: 'ITI Trades & Apprenticeship', slug: 'iti-trades-national-apprenticeship', duration: '1–2 Yrs' },
    ],
  },
};

const DISCIPLINES = [
  { name: 'Engineering & Technology', icon: Cpu, tint: 'text-[#5B52F6] bg-[#5B52F6]/10' },
  { name: 'Medicine & Healthcare', icon: Stethoscope, tint: 'text-emerald-600 bg-emerald-500/10' },
  { name: 'Commerce & Finance', icon: TrendingUp, tint: 'text-sky-600 bg-sky-500/10' },
  { name: 'Law & Public Policy', icon: Scale, tint: 'text-amber-600 bg-amber-500/10' },
  { name: 'Design & Creative Arts', icon: Palette, tint: 'text-pink-600 bg-pink-500/10' },
  { name: 'Management & Business', icon: Briefcase, tint: 'text-violet-600 bg-violet-500/10' },
  { name: 'Science & Research', icon: BookOpen, tint: 'text-cyan-600 bg-cyan-500/10' },
  { name: 'Vocational & Skill-Based', icon: Wrench, tint: 'text-orange-600 bg-orange-500/10' },
];

const STAGE_USE_CASES = [
  {
    stage: 'after_10th',
    title: 'After Class 10th',
    desc: 'Discover Polytechnic diplomas, ITI NCVT trades, paid apprenticeships, and early vocational pathways with low fees.',
    icon: Layers,
  },
  {
    stage: 'after_12th',
    title: 'After Class 12th',
    desc: 'Compare B.Tech, MBBS, CA, Integrated Law, Nursing, and Design entrances across Science, Commerce, and Arts.',
    icon: GraduationCap,
  },
  {
    stage: 'graduation',
    title: 'During & After Graduation',
    desc: 'Pivot into Data Science, MBA, Banking/RBI, Civil Services, or 3-year Law with clear Plan-B strategies.',
    icon: Briefcase,
  },
  {
    stage: 'post_graduation',
    title: 'Post-Graduation & Ph.D.',
    desc: 'Navigate UGC-NET, CSIR-NET, GATE fellowships, M.Des, and research or university teaching careers.',
    icon: Award,
  },
  {
    stage: 'skill_based',
    title: 'Skill-Based & Fast Track',
    desc: 'Hands-on routes into Cloud Security, UI/UX portfolios, Digital Marketing, and Skill India certifications.',
    icon: Wrench,
  },
];

const GUIDANCE_HIGHLIGHTS = [
  {
    tag: 'Verified Sources',
    title: 'Government & Institutional Grounding',
    text: 'Every career card and RAG lookup prioritizes official statutory portals like AICTE, UGC, NTA, ICAI, NMC, and Skill India—never unverified blogs.',
    icon: Landmark,
  },
  {
    tag: 'Multilingual Voice',
    title: 'English, Hindi & Hinglish Support',
    text: 'Speak naturally using your microphone or type in Hinglish. Our AI Counselor adapts explanations to your education level and language preference.',
    icon: Mic,
  },
  {
    tag: 'Honest Estimates',
    title: 'Realistic Expectations, Zero Hype',
    text: 'We clearly separate general market salary estimates from official government pay matrices and never guarantee admissions or invent exam dates.',
    icon: ShieldCheck,
  },
  {
    tag: 'Budget Aware',
    title: 'Govt Subsidies & Scholarships',
    text: 'Filter careers by budget level and explore low-cost public institutions, NPTEL/SWAYAM free courses, and National Scholarship Portal links.',
    icon: CheckCircle2,
  },
  {
    tag: 'Side-by-Side',
    title: 'Objective 3-Way Comparison',
    text: 'Put 2 or 3 career paths next to each other to weigh eligibility, duration, entrance exams, core skills, advantages, and real trade-offs.',
    icon: GitCompareArrows,
  },
  {
    tag: '10-Point Roadmaps',
    title: 'Structured Action Plans',
    text: 'Get step-by-step career roadmaps covering qualifications, skills to learn, practical projects, expected expenses, and immediate next steps.',
    icon: Compass,
  },
];

const OFFICIAL_PORTAL_MARKS = [
  'AICTE',
  'UGC INDIA',
  'NTA EXAMS',
  'NPTEL',
  'SWAYAM',
  'ICAI',
  'UPSC',
  'SKILL INDIA',
];

export default function HomePage() {
  const navigate = useNavigate();
  const [previewStage, setPreviewStage] = useState('after_12th');
  const activePreview = QUICK_MATCH_PATHS[previewStage];

  return (
    <div className="bg-white">
      {/* 1. ORBIZ DARK ATMOSPHERIC HERO + OVERLAPPING MOCKUP */}
      <section className="relative overflow-hidden">
        {/* Top Dark Canvas */}
        <div className="orbiz-dark-mesh pb-48 pt-14 text-white sm:pb-56 sm:pt-20">
          <div className="mx-auto max-w-5xl px-4 text-center sm:px-6">
            {/* Announcement Pill */}
            <Link
              to="/counselor"
              className="inline-flex items-center gap-2 rounded-full border border-white/12 bg-white/6 px-3.5 py-1.5 text-xs font-medium text-slate-200 backdrop-blur transition hover:border-white/25 hover:bg-white/10"
            >
              <span className="inline-flex h-2 w-2 rounded-full bg-[#6D65FF] shadow-[0_0_10px_#6D65FF]" />
              AI Career Counselor + 15 Verified Indian Pathways
              <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
            </Link>

            <h1 className="font-display mx-auto mt-6 max-w-3xl text-4xl font-semibold tracking-tight text-white sm:text-6xl sm:leading-[1.08]">
              Simplifying Career Decisions for Your Future
            </h1>

            <p className="mx-auto mt-5 max-w-2xl text-sm leading-relaxed text-slate-400 sm:text-base">
              Explore structured career pathways after 10th, 12th, graduation, and skill-based
              education—or talk in English, Hindi, or Hinglish with a RAG-grounded AI Counselor.
            </p>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5">
              <Link
                to="/explorer"
                className="orbiz-btn-primary inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold"
              >
                Explore Careers
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/counselor"
                className="orbiz-btn-dark inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold"
              >
                <MessageSquareHeart className="h-4 w-4 text-[#8B84FF]" />
                Talk to AI Counselor
              </Link>
            </div>
          </div>
        </div>

        {/* Overlapping Interactive Browser Window Mockup (Straddles Dark Hero & White Surface) */}
        <div className="relative z-10 mx-auto -mt-36 max-w-5xl px-4 sm:-mt-44 sm:px-6">
          <div className="rounded-3xl border border-[#E2E5F0] bg-white p-2 shadow-[0_30px_80px_-20px_rgba(11,12,16,0.28)] sm:p-3">
            {/* Browser Top Chrome */}
            <div className="flex items-center justify-between border-b border-slate-100 px-3 pb-2.5 pt-1">
              <div className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-slate-200" />
                <span className="h-2.5 w-2.5 rounded-full bg-slate-200" />
                <span className="h-2.5 w-2.5 rounded-full bg-slate-200" />
              </div>
              <div className="rounded-full bg-[#F5F6FA] px-4 py-1 font-mono text-[11px] text-slate-500">
                pathfinder.ai / interactive-career-matcher
              </div>
              <span className="hidden text-[11px] font-medium text-[#5B52F6] sm:inline">
                Live Explorer
              </span>
            </div>

            {/* Inner Workspace Canvas */}
            <div className="orbiz-dot-grid mt-2 grid gap-4 rounded-2xl p-4 sm:p-6 lg:grid-cols-12">
              {/* Left Mini-Widget Tiles */}
              <div className="flex flex-col justify-between gap-3 lg:col-span-3">
                <div className="grid grid-cols-2 gap-2.5">
                  {Object.entries(QUICK_MATCH_PATHS).map(([key, item]) => {
                    const active = previewStage === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setPreviewStage(key)}
                        className={`rounded-2xl border p-3 text-left transition-all ${
                          active
                            ? 'border-[#5B52F6] bg-white shadow-md ring-2 ring-[#5B52F6]/15'
                            : 'border-[#E5E7F0] bg-white/90 hover:border-slate-300'
                        }`}
                      >
                        <div
                          className={`flex h-7 w-7 items-center justify-center rounded-lg text-xs font-bold ${
                            active
                              ? 'bg-[#5B52F6] text-white'
                              : 'bg-[#F3F4FA] text-slate-600'
                          }`}
                        >
                          {item.label.slice(0, 2)}
                        </div>
                        <p className="mt-2 text-xs font-semibold text-slate-900">{item.label}</p>
                      </button>
                    );
                  })}
                </div>

                {/* Floating Stat Card (mirrors Orbiz "$31,850.00" floating card) */}
                <div className="rounded-2xl border border-[#E5E7F0] bg-white p-3.5 shadow-sm">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-display text-lg font-bold text-slate-900">15 Paths</p>
                      <p className="text-[11px] text-slate-500">19 Verified RAG Sources</p>
                    </div>
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
                      <ShieldCheck className="h-4 w-4" />
                    </div>
                  </div>
                </div>
              </div>

              {/* Center Interactive Career Matcher Card */}
              <div className="rounded-2xl border border-[#E5E7F0] bg-white p-5 shadow-md lg:col-span-6">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="orbiz-icon-3d flex h-8 w-8 items-center justify-center rounded-lg text-white">
                      <Compass className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="font-display text-sm font-bold text-slate-900">
                        Quick Path Finder — {activePreview.label}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        Click any verified track to inspect full roadmap
                      </p>
                    </div>
                  </div>
                  <span className="rounded-full bg-[#5B52F6]/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#5B52F6]">
                    Verified
                  </span>
                </div>

                <div className="mt-4 space-y-2.5">
                  {activePreview.paths.map((p) => (
                    <Link
                      key={p.slug}
                      to={`/explorer/${p.slug}`}
                      className="flex items-center justify-between rounded-xl border border-[#E6E8F0] bg-[#FAFBFD] px-3.5 py-2.5 text-left transition hover:border-[#5B52F6]/50 hover:bg-white"
                    >
                      <span className="text-xs font-semibold text-slate-800">{p.title}</span>
                      <span className="inline-flex items-center gap-1 font-mono text-[11px] font-medium text-[#5B52F6]">
                        {p.duration}
                        <ArrowRight className="h-3 w-3" />
                      </span>
                    </Link>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => navigate(`/explorer?stage=${previewStage}`)}
                  className="orbiz-btn-primary mt-4 flex w-full items-center justify-center gap-2 py-2.5 text-xs font-semibold"
                >
                  Explore All {activePreview.label} Careers
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>

              {/* Right Mini Analytics & Counselor Preview */}
              <div className="flex flex-col justify-between gap-3 lg:col-span-3">
                <div className="rounded-2xl border border-[#E5E7F0] bg-white p-4 shadow-sm">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-500">Career Insights</span>
                    <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                      Official Links
                    </span>
                  </div>
                  <p className="font-display mt-2 text-lg font-bold text-slate-900">10-Step</p>
                  <p className="text-[11px] text-slate-500">Structured Roadmap Generator</p>
                  {/* Simple SVG Sparkline */}
                  <svg viewBox="0 0 180 44" className="mt-3 h-10 w-full">
                    <defs>
                      <linearGradient id="orbizSpark" x1="0" x2="0" y1="0" y2="1">
                        <stop offset="0%" stopColor="#5B52F6" stopOpacity="0.28" />
                        <stop offset="100%" stopColor="#5B52F6" stopOpacity="0" />
                      </linearGradient>
                    </defs>
                    <path
                      d="M0 36 L30 28 L60 32 L90 18 L120 22 L150 8 L180 12 L180 44 L0 44 Z"
                      fill="url(#orbizSpark)"
                    />
                    <path
                      d="M0 36 L30 28 L60 32 L90 18 L120 22 L150 8 L180 12"
                      fill="none"
                      stroke="#5B52F6"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                    />
                  </svg>
                </div>

                <Link
                  to="/counselor"
                  className="group rounded-2xl border border-[#E5E7F0] bg-white p-3.5 shadow-sm transition hover:border-[#5B52F6]/40"
                >
                  <div className="flex items-center gap-2.5">
                    <div className="orbiz-brand-tile flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-white">
                      <Mic className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-slate-900 group-hover:text-[#5B52F6]">
                        Voice + Text AI
                      </p>
                      <p className="text-[11px] text-slate-500">EN • HI • Hinglish</p>
                    </div>
                  </div>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. VERIFIED INSTITUTIONAL SOURCES STRIP */}
      <section className="mx-auto max-w-6xl px-4 py-14 text-center sm:px-6">
        <p className="text-xs font-medium text-slate-400">
          Grounded in verified government &amp; institutional education portals
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-x-10 gap-y-4">
          {OFFICIAL_PORTAL_MARKS.map((mark) => (
            <span
              key={mark}
              className="font-display text-sm font-bold tracking-wider text-slate-400 transition-colors hover:text-slate-700 sm:text-base"
            >
              {mark}
            </span>
          ))}
        </div>
      </section>

      {/* 3. BENTO FEATURES SECTION ("Everything You Need to Plan Your Career") */}
      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E5E7F0] bg-white px-3 py-1 text-xs font-semibold text-slate-700 shadow-xs">
              <Sparkles className="h-3.5 w-3.5 text-[#5B52F6]" />
              Features
            </span>
            <h2 className="font-display mt-4 max-w-md text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">
              Everything You Need to Choose Your Career
            </h2>
          </div>

          <div className="max-w-md">
            <p className="text-sm leading-relaxed text-slate-500">
              From Class 10 vocational diplomas to postgraduate fellowships, explore accurate
              requirements, compare options objectively, and build a realistic roadmap.
            </p>
            <Link
              to="/explorer"
              className="orbiz-btn-primary mt-4 inline-flex items-center gap-1.5 px-5 py-2 text-xs font-semibold"
            >
              Get Started
            </Link>
          </div>
        </div>

        {/* 4 Bento Cards with Dotted Inner Mockups */}
        <div className="mt-10 grid gap-6 md:grid-cols-2">
          {/* Card 1: Career Explorer */}
          <div className="rounded-3xl border border-[#E5E7F0] bg-white p-6 shadow-xs transition hover:shadow-md">
            <h3 className="font-display text-lg font-bold text-slate-900">
              Stage-Wise Career Explorer
            </h3>
            <p className="mt-1.5 text-sm text-slate-500">
              Filter verified paths after 10th, 12th, graduation, post-graduation, and skill-based
              education with budget &amp; stream facets.
            </p>
            <div className="orbiz-dot-grid mt-5 rounded-2xl border border-[#ECEEF5] p-5">
              <div className="mx-auto max-w-xs rounded-2xl border border-[#E5E7F0] bg-white p-4 shadow-sm">
                <div className="flex items-center justify-between">
                  <span className="rounded-full bg-[#5B52F6]/10 px-2.5 py-0.5 text-[10px] font-semibold text-[#5B52F6]">
                    After 12th • Commerce / Any
                  </span>
                  <span className="text-[11px] font-semibold text-emerald-600">Low Budget</span>
                </div>
                <p className="font-display mt-2.5 text-base font-bold text-slate-900">
                  Chartered Accountancy (CA)
                </p>
                <div className="mt-3 space-y-1.5 border-t border-slate-100 pt-2.5 text-[11px] text-slate-500">
                  <div className="flex justify-between">
                    <span>Conducting Body</span>
                    <span className="font-semibold text-slate-800">ICAI (icai.org)</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Typical Duration</span>
                    <span className="font-semibold text-slate-800">4.5 – 5 Years</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Card 2: AI Counselor Chat & Voice */}
          <div className="rounded-3xl border border-[#E5E7F0] bg-white p-6 shadow-xs transition hover:shadow-md">
            <h3 className="font-display text-lg font-bold text-slate-900">
              AI Career Counselor (Text &amp; Voice)
            </h3>
            <p className="mt-1.5 text-sm text-slate-500">
              LangGraph.js workflow remembers your education, budget, and location—responding in
              English, Hindi, or Hinglish with RAG citations.
            </p>
            <div className="orbiz-dot-grid mt-5 rounded-2xl border border-[#ECEEF5] p-5">
              <div className="space-y-2.5">
                <div className="ml-auto max-w-[82%] rounded-2xl bg-[#5B52F6] px-3.5 py-2 text-xs text-white shadow-xs">
                  Mujhe 10th ke baad low budget technical path batao.
                </div>
                <div className="max-w-[90%] rounded-2xl border border-[#E5E7F0] bg-white p-3 text-xs text-slate-700 shadow-xs">
                  <p className="font-semibold text-slate-900">
                    2 strong affordable paths after Class 10:
                  </p>
                  <p className="mt-1 text-[11px] text-slate-500">
                    1) Govt Polytechnic Diploma (3 yrs) • 2) ITI NCVT + Paid Apprenticeship
                  </p>
                  <div className="mt-2 inline-flex items-center gap-1 rounded-md bg-[#F5F6FA] px-2 py-0.5 text-[10px] font-medium text-[#5B52F6]">
                    dgt.gov.in <ExternalLink className="h-2.5 w-2.5" />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Card 3: Objective Career Comparison */}
          <div className="rounded-3xl border border-[#E5E7F0] bg-white p-6 shadow-xs transition hover:shadow-md">
            <h3 className="font-display text-lg font-bold text-slate-900">
              Side-by-Side Career Comparison
            </h3>
            <p className="mt-1.5 text-sm text-slate-500">
              Compare up to 3 careers objectively across eligibility, entrance exams, skills, salary
              estimates, and advantages vs. trade-offs.
            </p>
            <div className="orbiz-dot-grid mt-5 rounded-2xl border border-[#ECEEF5] p-5">
              <div className="mx-auto max-w-sm rounded-2xl border border-[#E5E7F0] bg-white p-4 shadow-sm">
                <div className="flex items-center justify-between rounded-xl border border-[#5B52F6]/30 bg-[#5B52F6]/5 px-3 py-2 text-xs">
                  <span className="font-semibold text-slate-900">Software Engineering</span>
                  <span className="font-mono text-[11px] text-[#5B52F6]">3–4 Yrs</span>
                </div>
                <div className="mt-2 flex items-center justify-between rounded-xl border border-slate-200 px-3 py-2 text-xs">
                  <span className="font-semibold text-slate-900">Data Science &amp; AI</span>
                  <span className="font-mono text-[11px] text-slate-600">3–4 Yrs / PG</span>
                </div>
                <Link
                  to="/explorer/compare?slugs=software-engineering-computer-science,data-science-ai-ml"
                  className="orbiz-btn-primary mt-3 block w-full py-2 text-center text-xs font-semibold"
                >
                  Compare Selected Paths
                </Link>
              </div>
            </div>
          </div>

          {/* Card 4: 10-Step Career Roadmaps */}
          <div className="rounded-3xl border border-[#E5E7F0] bg-white p-6 shadow-xs transition hover:shadow-md">
            <h3 className="font-display text-lg font-bold text-slate-900">
              Actionable 10-Point Roadmaps
            </h3>
            <p className="mt-1.5 text-sm text-slate-500">
              Every roadmap breaks down current position, skills, free/verified courses, projects,
              expected expenses, and immediate next steps.
            </p>
            <div className="orbiz-dot-grid mt-5 rounded-2xl border border-[#ECEEF5] p-5">
              <div className="space-y-2.5">
                <div className="flex items-center justify-between rounded-xl border border-[#E5E7F0] bg-white px-3.5 py-2.5 shadow-xs">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#5B52F6] text-[11px] font-bold text-white">
                      1
                    </span>
                    <span className="text-xs font-semibold text-slate-900">
                      Qualifications &amp; Entrance Exams
                    </span>
                  </div>
                  <span className="text-[11px] font-medium text-emerald-600">Verified</span>
                </div>
                <div className="flex items-center justify-between rounded-xl border border-[#E5E7F0] bg-white px-3.5 py-2.5 shadow-xs">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#0D0E14] text-[11px] font-bold text-white">
                      2
                    </span>
                    <span className="text-xs font-semibold text-slate-900">
                      Skills, Projects &amp; Official Portals
                    </span>
                  </div>
                  <span className="text-[11px] font-medium text-[#5B52F6]">Actionable</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. ECOSYSTEM DISCIPLINE CLOUD (Orbiz Screenshot 4 Integration Grid) */}
      <section className="mx-auto max-w-5xl px-4 py-16 text-center sm:px-6">
        <div className="mx-auto grid max-w-2xl grid-cols-2 gap-3 sm:grid-cols-4">
          {DISCIPLINES.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.name}
                to={`/explorer?category=${encodeURIComponent(item.name)}`}
                className="group flex flex-col items-center rounded-2xl border border-[#ECEEF5] bg-white p-4 shadow-xs transition hover:-translate-y-0.5 hover:border-[#5B52F6]/40 hover:shadow-md"
              >
                <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${item.tint}`}>
                  <Icon className="h-5 w-5" />
                </div>
                <span className="mt-2.5 text-xs font-semibold text-slate-800 group-hover:text-[#5B52F6]">
                  {item.name}
                </span>
              </Link>
            );
          })}
        </div>

        <span className="mt-10 inline-flex items-center gap-1.5 rounded-full border border-[#E5E7F0] bg-white px-3 py-1 text-xs font-semibold text-slate-700 shadow-xs">
          <Compass className="h-3.5 w-3.5 text-[#5B52F6]" />
          Career Disciplines
        </span>
        <h2 className="font-display mx-auto mt-4 max-w-lg text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">
          Explore Pathways Across Every Major Discipline
        </h2>
        <p className="mx-auto mt-3 max-w-xl text-sm text-slate-500">
          Jump straight into any career field or ask the AI Counselor to compare multiple tracks
          for your stream and budget.
        </p>
        <Link
          to="/explorer"
          className="orbiz-btn-primary mt-6 inline-flex items-center gap-2 px-6 py-2.5 text-sm font-semibold"
        >
          Browse All Disciplines
        </Link>
      </section>

      {/* 5. USE CASE STAGE SECTION (Orbiz Screenshot 5 — Light Panel + 3D Glossy Dark Icons) */}
      <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="rounded-[2rem] border border-[#ECEEF5] bg-[#F7F8FC] px-6 py-14 sm:px-12">
          <div className="text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E5E7F0] bg-white px-3 py-1 text-xs font-semibold text-slate-700 shadow-xs">
              <GraduationCap className="h-3.5 w-3.5 text-[#5B52F6]" />
              Education Stages
            </span>
            <h2 className="font-display mx-auto mt-4 max-w-lg text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">
              Career Evolution for Every Stage
            </h2>
            <p className="mx-auto mt-2.5 max-w-xl text-sm text-slate-500">
              Whether you just completed Class 10 or hold a Master&apos;s degree, explore verified
              next steps designed around your academic eligibility.
            </p>
          </div>

          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {STAGE_USE_CASES.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.stage}
                  to={`/explorer?stage=${item.stage}`}
                  className="group rounded-2xl border border-[#E6E8F0] bg-white p-6 shadow-xs transition-all hover:-translate-y-0.5 hover:border-[#5B52F6]/40 hover:shadow-md"
                >
                  <div className="orbiz-icon-3d flex h-11 w-11 items-center justify-center rounded-xl text-white">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="font-display mt-5 text-lg font-bold text-slate-900 group-hover:text-[#5B52F6]">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-500">{item.desc}</p>
                </Link>
              );
            })}

            {/* 6th card invites directly to AI Counselor */}
            <Link
              to="/counselor"
              className="group flex flex-col justify-between rounded-2xl border border-[#5B52F6]/25 bg-gradient-to-br from-[#5B52F6]/8 to-white p-6 shadow-xs transition-all hover:-translate-y-0.5 hover:border-[#5B52F6] hover:shadow-md"
            >
              <div>
                <div className="orbiz-brand-tile flex h-11 w-11 items-center justify-center rounded-xl text-white">
                  <MessageSquareHeart className="h-5 w-5" />
                </div>
                <h3 className="font-display mt-5 text-lg font-bold text-slate-900">
                  Unsure Where You Fit?
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  Chat or speak with our AI Career Counselor to get tailored guidance based on your
                  interests, budget, and location.
                </p>
              </div>
              <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-[#5B52F6]">
                Start AI Session
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </span>
            </Link>
          </div>
        </div>
      </section>

      {/* 6. GUIDANCE STANDARDS SECTION (Orbiz Screenshot 6 3-Col Clean Grid) */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E5E7F0] bg-white px-3 py-1 text-xs font-semibold text-slate-700 shadow-xs">
            <ShieldCheck className="h-3.5 w-3.5 text-[#5B52F6]" />
            Responsible Guidance
          </span>
          <h2 className="font-display mx-auto mt-4 max-w-lg text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">
            Built for Accuracy, Clarity &amp; Trust
          </h2>
          <p className="mx-auto mt-2.5 max-w-xl text-sm text-slate-500">
            Designed to help students and learners make well-informed decisions without misleading
            claims.
          </p>
        </div>

        <div className="mt-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
          {GUIDANCE_HIGHLIGHTS.map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.title} className="rounded-2xl border border-[#ECEEF5] bg-white p-6">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#5B52F6]">
                  <Icon className="h-4 w-4" />
                  {item.tag}
                </div>
                <h3 className="font-display mt-3 text-base font-bold text-slate-900">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{item.text}</p>
              </div>
            );
          })}
        </div>

        <div className="mt-10 text-center">
          <Link
            to="/counselor"
            className="orbiz-btn-primary inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold"
          >
            Start Your Career Session
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>
    </div>
  );
}
