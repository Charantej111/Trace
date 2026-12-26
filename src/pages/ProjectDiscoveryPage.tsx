import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Compass, Check, X, ExternalLink, Sparkles, Loader2, ArrowRight } from 'lucide-react';
import { useReviewLens } from '@/lib/reviewlens-store';
import { PLATFORM_REGISTRY } from '@/modules/reviewlens/sources/source-registry';

export function ProjectDiscoveryPage() {
  const {
    activeProject,
    activeDiscoveryResults,
    runSourceDiscovery,
    runAutoResearchForProject,
    approveDiscoveryResult,
    rejectDiscoveryResult,
  } = useReviewLens();

  const [query, setQuery] = useState(activeProject?.businessName || '');
  const [country, setCountry] = useState('in');
  const [limit, setLimit] = useState(50);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [report, setReport] = useState<{
    addedCount: number;
    duplicateCount: number;
    summaries: { platform: string; label: string; status: string; collectedCount: number; note: string; url?: string }[];
  } | null>(null);

  if (!activeProject) {
    return (
      <div className="p-8 text-center text-xs text-[#6E7466]">
        Select or create a <Link to="/projects" className="underline">research project</Link> first.
      </div>
    );
  }

  const handleAutoResearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const target = query.trim() || activeProject.businessName;
    setRunning(true);
    setError(null);
    setReport(null);
    try {
      const res = await runAutoResearchForProject(activeProject.id, target, {
        limitPerSource: limit,
        country,
      });
      setReport(res);
    } catch (err: unknown) {
      const eObj = err as Error;
      setError(eObj.message || 'Auto-research failed.');
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#E5E7DF] dark:border-white/10 pb-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-[#1C2217] dark:text-white">
            Auto-Research & Discovery
          </h1>
          <p className="text-xs text-[#6E7466] dark:text-[#A4AB9B] mt-1">
            Search Google Play, Apple App Store, Reddit, and Hacker News automatically in one click — or inspect manual lookup links below.
          </p>
        </div>
        <button
          onClick={() => runSourceDiscovery(activeProject.id)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-[#D8DBD1] dark:border-white/15 text-xs font-medium text-[#1C2217] dark:text-white"
        >
          <Compass className="w-3.5 h-3.5" />
          Generate Manual Links
        </button>
      </div>

      {/* Autonomous Multi-Source Agent Card */}
      <form onSubmit={handleAutoResearch} className="trace-card-olive p-6 space-y-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#CBE878]">
            <Sparkles className="w-3.5 h-3.5" />
            Autonomous Research Agent
          </div>
          <h2 className="text-base font-semibold text-white">
            Enter a product or business name to collect automatically
          </h2>
          <p className="text-xs text-[#D5DCC6]">
            Automatically searches & pulls real public reviews and discussions from <strong>Google Play</strong>, <strong>Apple App Store</strong>, <strong>Reddit</strong>, and <strong>Hacker News</strong>, deduplicates them, and adds them directly to your project.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={activeProject.businessName}
            className="flex-1 px-4 py-2.5 rounded-full bg-white text-[#1C2217] text-xs font-medium placeholder:text-[#8B9182]"
          />
          <select
            value={country}
            onChange={(e) => setCountry(e.target.value)}
            className="px-3.5 py-2.5 rounded-full bg-white/15 text-white text-xs font-medium border border-white/20"
          >
            <option value="in" className="text-black">Storefront: IN</option>
            <option value="us" className="text-black">Storefront: US</option>
            <option value="gb" className="text-black">Storefront: UK</option>
            <option value="ae" className="text-black">Storefront: UAE</option>
          </select>
          <select
            value={limit}
            onChange={(e) => setLimit(Number(e.target.value))}
            className="px-3.5 py-2.5 rounded-full bg-white/15 text-white text-xs font-medium border border-white/20"
          >
            <option value={25} className="text-black">25 / source</option>
            <option value={50} className="text-black">50 / source</option>
            <option value={100} className="text-black">100 / source</option>
            <option value={200} className="text-black">200 / source</option>
          </select>
          <button
            type="submit"
            disabled={running}
            className="trace-btn-lime inline-flex items-center justify-center gap-1.5 px-5 py-2.5 text-xs shrink-0 disabled:opacity-60"
          >
            {running ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
            {running ? 'Researching...' : 'Run Auto-Research'}
          </button>
        </div>
      </form>

      {error && (
        <div className="px-4 py-3 rounded-xl border border-rose-200 bg-rose-50 text-rose-700 text-xs">
          {error}
        </div>
      )}

      {report && (
        <div className="trace-card p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-[#1C2217] dark:text-white">
                Auto-Research Complete: {report.addedCount} new records added
              </h3>
              <p className="text-[11px] text-[#6E7466]">
                {report.duplicateCount} duplicate record(s) skipped automatically.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Link to="/project/reviews" className="trace-btn-lime inline-flex items-center gap-1.5 px-4 py-1.5 text-xs">
                View Reviews <ArrowRight className="w-3.5 h-3.5" />
              </Link>
              <Link to="/project/analysis" className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-[#D8DBD1] dark:border-white/15 text-xs font-medium">
                Run AI Analysis
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {report.summaries.map((s) => (
              <div
                key={s.platform}
                className="p-3.5 rounded-xl border border-[#E5E7DF] dark:border-white/10 bg-[#F7F8F4] dark:bg-white/5 text-xs space-y-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-[#1C2217] dark:text-white">{s.label}</span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-medium ${
                      s.status === 'completed'
                        ? 'bg-[#E3F1C5] text-[#222B1A]'
                        : s.status === 'failed'
                        ? 'bg-rose-50 text-rose-700'
                        : 'bg-[#EFF0EA] text-[#6E7466]'
                    }`}
                  >
                    {s.collectedCount} found
                  </span>
                </div>
                <p className="text-[11px] text-[#6E7466] dark:text-[#A4AB9B]">{s.note}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Manual lookup candidates */}
      {activeDiscoveryResults.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-[#6E7466]">
            Manual Platform Links (Pending Approval)
          </h2>
          {activeDiscoveryResults.map((item) => {
            const descriptor = PLATFORM_REGISTRY[item.platform];
            return (
              <div
                key={item.id}
                className="trace-card p-4 flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-semibold text-[#1C2217] dark:text-white">{item.title}</span>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#EFF0EA] dark:bg-white/10 text-[#5C6355] dark:text-slate-300">
                      {descriptor?.displayName || item.platform}
                    </span>
                  </div>
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] text-[#6E7466] hover:underline break-all"
                  >
                    {item.url}
                    <ExternalLink className="w-3 h-3 shrink-0" />
                  </a>
                  {item.rationale && <p className="text-[11px] text-[#7C8274]">{item.rationale}</p>}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {item.status === 'discovered' ? (
                    <>
                      <button
                        onClick={() => approveDiscoveryResult(item.id)}
                        className="trace-btn-lime inline-flex items-center gap-1 px-3 py-1.5 text-xs"
                      >
                        <Check className="w-3.5 h-3.5" />
                        Approve
                      </button>
                      <button
                        onClick={() => rejectDiscoveryResult(item.id)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-[#D8DBD1] dark:border-white/15 text-xs text-[#6E7466]"
                      >
                        <X className="w-3.5 h-3.5" />
                        Reject
                      </button>
                    </>
                  ) : (
                    <span className="text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-[#EFF0EA] dark:bg-white/10 text-[#5C6355] dark:text-slate-300">
                      {item.status}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
