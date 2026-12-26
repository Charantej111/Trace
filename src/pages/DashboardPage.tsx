import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowUpRight,
  Check,
  Loader2,
  Plus,
  X,
  Globe,
  Star,
  Download,
  Search,
} from 'lucide-react';
import { useReviewLens } from '@/lib/reviewlens-store';

type LiveStep = 0 | 1 | 2 | 3 | 4 | 5;

const RESEARCH_STEPS = [
  { step: 1, title: 'Resolve subject', detail: 'Identifying product type, official site, and aliases' },
  { step: 2, title: 'Plan queries', detail: 'Generating targeted searches for this category' },
  { step: 3, title: 'Discover sources', detail: 'Searching Firecrawl, Exa, Tavily, and app stores' },
  { step: 4, title: 'Collect & clean', detail: 'Extracting feedback, redacting PII, removing duplicates' },
  { step: 5, title: 'Dataset ready', detail: 'All records verified, attributed, and ready for analysis' },
];

export function DashboardPage() {
  const navigate = useNavigate();
  const {
    projects,
    reviews,
    sources,
    activeProject,
    activeReviews,
    activeSources,
    activeAnalysisReport,
    activeLastRun,
    createProject,
    addSourcesFromUrls,
    setActiveProjectId,
    runAutoResearchForProject,
  } = useReviewLens();

  const [query, setQuery] = useState('');
  const [website, setWebsite] = useState('');
  const [extraLinks, setExtraLinks] = useState<string[]>(['']);
  const [showExtras, setShowExtras] = useState(false);

  const [running, setRunning] = useState(false);
  const [liveStep, setLiveStep] = useState<LiveStep>(0);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [lastSummary, setLastSummary] = useState<{
    subject: string;
    added: number;
    duplicates: number;
  } | null>(null);

  useEffect(() => {
    if (!running) return;
    const started = Date.now();
    const interval = setInterval(() => {
      setElapsedSec((Date.now() - started) / 1000);
    }, 100);
    return () => clearInterval(interval);
  }, [running]);

  const avgRating = useMemo(() => {
    const rated = activeReviews.filter((r) => typeof r.rating === 'number');
    if (rated.length === 0) return null;
    return (rated.reduce((s, r) => s + (r.rating || 0), 0) / rated.length).toFixed(2);
  }, [activeReviews]);

  const uniqueRate = useMemo(() => {
    if (activeReviews.length === 0) return 0;
    const unique = activeReviews.filter((r) => !r.isDuplicate).length;
    return Math.round((unique / activeReviews.length) * 100);
  }, [activeReviews]);

  const handleStartResearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const subject = query.trim();
    if (!subject) return;

    setRunning(true);
    setElapsedSec(0);
    setError(null);
    setLastSummary(null);
    setLiveStep(1);

    const t1 = setTimeout(() => setLiveStep(2), 650);
    const t2 = setTimeout(() => setLiveStep(3), 1400);
    const t3 = setTimeout(() => setLiveStep(4), 3200);

    try {
      const project = createProject({
        name: subject,
        businessName: subject,
        website: website.trim() || undefined,
      });

      const validExtras = extraLinks.map((l) => l.trim()).filter(Boolean);
      if (validExtras.length > 0) {
        addSourcesFromUrls(project.id, validExtras);
      }

      const res = await runAutoResearchForProject(project.id, subject, {
        limitPerSource: 50,
        country: 'us',
      });

      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
      setLiveStep(5);
      setLastSummary({
        subject,
        added: res.addedCount,
        duplicates: res.duplicateCount,
      });
      setQuery('');
      setWebsite('');
      setExtraLinks(['']);
      setShowExtras(false);
    } catch (err: unknown) {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
      setLiveStep(0);
      setError((err as Error).message || 'Research run failed.');
    } finally {
      setRunning(false);
    }
  };

  const nextAction = useMemo(() => {
    if (!activeProject || activeReviews.length === 0) {
      return {
        status: 'Step 1 of 3',
        title: 'Start your research',
        description: 'Enter any product, app, or company name. Trace discovers sources and builds a clean dataset automatically.',
        label: 'Manage Projects',
        href: '/projects',
        pct: 18,
      };
    }
    if (!activeAnalysisReport) {
      return {
        status: 'Step 2 of 3',
        title: 'Run AI Analysis',
        description: `${activeReviews.length} clean records ready for ${activeProject.businessName}. Synthesize complaints, praises, and themes next.`,
        label: 'Analyze Dataset',
        href: '/project/analysis',
        pct: 66,
      };
    }
    return {
      status: 'Step 3 of 3 · Done',
      title: 'Explore & export report',
      description: `Your evidence-backed report for ${activeProject.businessName} is ready to download.`,
      label: 'Open Exports',
      href: '/project/exports',
      pct: 100,
    };
  }, [activeProject, activeReviews.length, activeAnalysisReport]);

  const recentProjects = projects.filter((p) => !p.archivedAt).slice(0, 5);

  return (
    <div className="space-y-6">
      {/* Top Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Main Search Glass Card */}
        <div className="lg:col-span-2 trace-card p-7 md:p-9 flex flex-col justify-between gap-6">
          <div className="space-y-2">
            <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#0071E3] dark:text-sky-400">
              Trace Research
            </span>
            <h1 className="text-3xl md:text-[34px] font-semibold text-slate-900 dark:text-white leading-[1.12]">
              What would you like to research?
            </h1>
            <p className="text-[13px] text-slate-600 dark:text-slate-400 max-w-lg leading-relaxed">
              Enter a product or company name, add optional websites or links, and let Trace collect and clean customer feedback for you.
            </p>
          </div>

          <form onSubmit={handleStartResearch} className="space-y-3">
            <div className="flex flex-col sm:flex-row gap-2 p-1.5 rounded-full bg-white/85 dark:bg-white/8 border border-white dark:border-white/14 shadow-[0_6px_24px_-12px_rgba(15,23,42,0.16)] backdrop-blur-xl focus-within:ring-2 focus-within:ring-[#0071E3]/25 transition-all">
              <div className="flex items-center gap-2.5 flex-1 pl-4">
                <Search className="w-4 h-4 text-slate-400 shrink-0" />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  disabled={running}
                  placeholder="Notion, Duolingo, JioFinance, Be Relax Spa..."
                  className="w-full bg-transparent py-2.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={running || !query.trim()}
                className="apple-btn-blue inline-flex items-center justify-center gap-2 px-6 py-2.5 text-xs shrink-0 disabled:opacity-45 active:scale-[0.98]"
              >
                {running && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                {running ? 'Researching...' : 'Start Research'}
                {!running && <ArrowUpRight className="w-3.5 h-3.5" />}
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 px-2">
              <button
                type="button"
                onClick={() => setShowExtras((v) => !v)}
                className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-colors"
              >
                <Globe className="w-3.5 h-3.5" />
                {showExtras ? 'Hide optional websites & links' : 'Add optional website & source links'}
              </button>
              <span className="text-[11px] text-slate-400">
                Firecrawl · Exa · Tavily · App Stores · Reddit
              </span>
            </div>

            {/* Smooth Optional Website & Extra Source Links Tray */}
            {showExtras && (
              <div className="p-4 rounded-2xl bg-white/60 dark:bg-white/5 border border-white/85 dark:border-white/10 space-y-3 trace-page-enter">
                <label className="block space-y-1">
                  <span className="text-[11px] font-medium text-slate-600 dark:text-slate-300">
                    Official Website (optional)
                  </span>
                  <input
                    value={website}
                    onChange={(e) => setWebsite(e.target.value)}
                    placeholder="https://example.com"
                    className="w-full px-3.5 py-2 rounded-xl bg-white/90 dark:bg-white/8 border border-slate-200/70 dark:border-white/12 text-xs font-mono text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0071E3]/25"
                  />
                </label>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-medium text-slate-600 dark:text-slate-300">
                      Other Source Links (optional)
                    </span>
                    <button
                      type="button"
                      onClick={() => setExtraLinks((prev) => [...prev, ''])}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-[#0071E3] hover:underline"
                    >
                      <Plus className="w-3 h-3" /> Add link
                    </button>
                  </div>
                  {extraLinks.map((link, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <input
                        value={link}
                        onChange={(e) =>
                          setExtraLinks((prev) => prev.map((v, i) => (i === idx ? e.target.value : v)))
                        }
                        placeholder={
                          idx === 0
                            ? 'Play Store, App Store, Trustpilot, or review URL...'
                            : 'https://...'
                        }
                        className="flex-1 px-3.5 py-2 rounded-xl bg-white/90 dark:bg-white/8 border border-slate-200/70 dark:border-white/12 text-xs font-mono text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0071E3]/25"
                      />
                      {extraLinks.length > 1 && (
                        <button
                          type="button"
                          onClick={() => setExtraLinks((prev) => prev.filter((_, i) => i !== idx))}
                          className="p-2 rounded-full text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </form>

          {/* Crafted Vertical Live Research Progress Timeline */}
          {(running || liveStep > 0) && (
            <div className="pt-4 border-t border-slate-200/60 dark:border-white/10 space-y-3">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-semibold text-slate-800 dark:text-slate-200">
                  {running ? 'Live Research Progress' : 'Research Pipeline Complete'}
                </span>
                <span className="font-mono text-slate-500">
                  {running ? `${elapsedSec.toFixed(1)}s` : activeLastRun ? `${(activeLastRun.durationMs / 1000).toFixed(1)}s` : 'Done'}
                </span>
              </div>

              <div className="space-y-2">
                {RESEARCH_STEPS.map((s) => {
                  const done = liveStep > s.step || liveStep === 5;
                  const active = running && liveStep === s.step;
                  return (
                    <div key={s.step} className="flex items-start gap-3 text-xs">
                      <div
                        className={`mt-0.5 w-5 h-5 rounded-full flex items-center justify-center shrink-0 transition-all ${
                          done
                            ? 'bg-emerald-500 text-white shadow-xs'
                            : active
                            ? 'bg-[#0071E3] text-white shadow-[0_0_12px_rgba(0,113,227,0.45)]'
                            : 'bg-slate-200/70 dark:bg-white/10 text-slate-400'
                        }`}
                      >
                        {done ? (
                          <Check className="w-3 h-3" strokeWidth={2.5} />
                        ) : active ? (
                          <Loader2 className="w-3 h-3 animate-spin" />
                        ) : (
                          <span className="w-1.5 h-1.5 rounded-full bg-current" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <div
                          className={`font-medium leading-tight ${
                            done || active ? 'text-slate-900 dark:text-white' : 'text-slate-400'
                          }`}
                        >
                          {s.title}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          {s.detail}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {error && (
            <div className="px-4 py-3 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-700 dark:text-rose-300 text-xs">
              {error}
            </div>
          )}

          {lastSummary && !running && (
            <div className="px-4 py-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/25 flex flex-wrap items-center justify-between gap-2 text-xs text-emerald-900 dark:text-emerald-300">
              <span>
                Finished <strong>{lastSummary.subject}</strong> —{' '}
                <strong>{lastSummary.added}</strong> clean records saved ({lastSummary.duplicates} duplicates removed).
              </span>
              <Link to="/project/analysis" className="font-semibold underline inline-flex items-center gap-1">
                Next: Run Analysis <ArrowUpRight className="w-3 h-3" />
              </Link>
            </div>
          )}
        </div>

        {/* Right Aurora Obsidian "What's Done / What's Next" Card */}
        <div className="trace-card-teal p-7 md:p-8 flex flex-col justify-between gap-6">
          <div className="space-y-3">
            <span className="inline-flex items-center px-3 py-1 rounded-full bg-white/12 border border-white/15 text-[11px] font-medium text-slate-200">
              {nextAction.status}
            </span>
            <h2 className="text-xl font-semibold text-white leading-snug">
              {nextAction.title}
            </h2>
            <p className="text-xs text-slate-300 leading-relaxed">
              {nextAction.description}
            </p>
          </div>

          <div className="space-y-3.5">
            <div className="h-1.5 w-full rounded-full bg-white/15 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-sky-400 to-emerald-400 transition-all duration-700"
                style={{ width: `${nextAction.pct}%` }}
              />
            </div>
            <Link
              to={nextAction.href}
              className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 rounded-full bg-white text-slate-900 hover:bg-slate-100 active:scale-[0.98] text-xs font-semibold shadow-sm transition-all"
            >
              {nextAction.label}
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </div>

      {/* Metric Bento Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="trace-card-lime p-6 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between text-xs font-medium text-slate-600 dark:text-slate-200">
            <span>{activeProject ? 'Collected Records' : 'All Records'}</span>
            {avgRating && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white/75 dark:bg-white/15 text-[11px] font-mono font-semibold text-slate-900 dark:text-white">
                <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                {avgRating}
              </span>
            )}
          </div>
          <div className="text-4xl font-semibold tracking-tight font-mono-numbers">
            {activeProject ? activeReviews.length : reviews.length}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-300">
            {activeProject ? activeProject.businessName : `${projects.length} project(s) total`}
          </div>
        </div>

        <div className="trace-card p-6 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Clean Unique Rate</span>
            <span className="font-mono font-semibold text-slate-900 dark:text-white">
              {activeReviews.length > 0 ? `${uniqueRate}%` : '—'}
            </span>
          </div>
          <div className="text-4xl font-semibold tracking-tight font-mono-numbers text-slate-900 dark:text-white">
            {activeProject ? activeSources.length : sources.length}
            <span className="text-sm font-normal text-slate-400 ml-2">sources</span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-slate-200/70 dark:bg-white/10 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#0071E3] to-emerald-500 transition-all duration-500"
              style={{ width: `${activeReviews.length > 0 ? uniqueRate : 0}%` }}
            />
          </div>
        </div>

        <div className="trace-card p-6 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Last Run</span>
            <span className="px-2.5 py-0.5 rounded-full bg-white/75 dark:bg-white/10 border border-slate-200/60 dark:border-white/10 text-[10px] font-medium text-slate-700 dark:text-slate-200">
              {activeLastRun ? activeLastRun.entityType.replace(/_/g, ' ') : 'Idle'}
            </span>
          </div>
          {activeLastRun ? (
            <div className="space-y-1.5 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">Provider</span>
                <span className="font-mono font-medium capitalize text-slate-900 dark:text-white">
                  {activeLastRun.searchProvider}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Queries / Pages</span>
                <span className="font-mono text-slate-900 dark:text-white">
                  {activeLastRun.searchQueriesExecuted} / {activeLastRun.pagesExtracted}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Duplicates skipped</span>
                <span className="font-mono text-slate-900 dark:text-white">
                  {activeLastRun.duplicatesRemoved}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Duration</span>
                <span className="font-mono text-slate-900 dark:text-white">
                  {(activeLastRun.durationMs / 1000).toFixed(1)}s
                </span>
              </div>
            </div>
          ) : (
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Run a search above to see provider usage, extraction stats, and speed.
            </p>
          )}
        </div>
      </div>

      {/* Recent Research Glass List */}
      <section className="trace-card p-6 md:p-7 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
            Recent Research
          </h2>
          <Link to="/projects" className="text-xs font-medium text-slate-500 hover:text-slate-900 dark:hover:text-white transition-colors">
            View all
          </Link>
        </div>

        {recentProjects.length === 0 ? (
          <p className="text-xs text-slate-400 py-5 text-center">
            No projects yet. Type a product or company name above to start.
          </p>
        ) : (
          <div className="divide-y divide-slate-200/55 dark:divide-white/8">
            {recentProjects.map((project) => {
              const count = reviews.filter((r) => r.projectId === project.id).length;
              return (
                <button
                  key={project.id}
                  onClick={() => {
                    setActiveProjectId(project.id);
                    navigate('/project/reviews');
                  }}
                  className="w-full py-3.5 flex items-center justify-between text-left group hover:opacity-85 transition-opacity"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="w-10 h-10 rounded-2xl bg-white/80 dark:bg-white/10 border border-white/90 dark:border-white/10 flex items-center justify-center text-xs font-bold text-slate-800 dark:text-white shadow-xs shrink-0">
                      {project.name.slice(0, 1).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                        {project.name}
                      </div>
                      <div className="text-[11px] text-slate-500 font-mono">
                        {count} records · {project.createdAt.slice(0, 10)}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {activeProject?.id === project.id && (
                      <Link
                        to="/project/exports"
                        onClick={(e) => e.stopPropagation()}
                        title="Export dataset"
                        className="w-8 h-8 rounded-full bg-white/70 dark:bg-white/10 border border-white/80 dark:border-white/12 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-white transition-colors"
                      >
                        <Download className="w-3.5 h-3.5" />
                      </Link>
                    )}
                    <span className="w-8 h-8 rounded-full bg-white/70 dark:bg-white/10 border border-white/80 dark:border-white/12 flex items-center justify-center text-slate-900 dark:text-white group-hover:bg-slate-900 group-hover:text-white dark:group-hover:bg-white dark:group-hover:text-slate-900 transition-colors">
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
