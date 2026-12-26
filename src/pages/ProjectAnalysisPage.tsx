import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Sparkles,
  Trash2,
  Loader2,
  ThumbsUp,
  ThumbsDown,
  Layers,
  ArrowUpRight,
  X,
  CheckCircle2,
  ExternalLink,
  Star,
} from 'lucide-react';
import { useReviewLens } from '@/lib/reviewlens-store';
import { AIProposedSolution, PersistedAnalysisReport, ReviewRecord } from '@/modules/reviewlens/types';

interface SelectedFinding {
  kind: 'complaint' | 'theme';
  label: string;
  summary: string;
  problemDetail?: string;
  sentiment?: string;
  proposedSolution?: AIProposedSolution;
  supportingReviewIds: string[];
}

export function ProjectAnalysisPage() {
  const {
    activeProject,
    activeReviews,
    activeAnalyses,
    activeAnalysisReport,
    runOptionalAnalysis,
    saveAnalysisReport,
    clearAnalysesForProject,
  } = useReviewLens();
  const [running, setRunning] = useState(false);
  const [engineNote, setEngineNote] = useState<string | null>(null);
  const [selected, setSelected] = useState<SelectedFinding | null>(null);
  const report = activeAnalysisReport;

  useEffect(() => {
    if (!selected) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelected(null);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [selected]);

  const reviewsById = useMemo(() => {
    const map = new Map<string, ReviewRecord>();
    activeReviews.forEach((r) => map.set(r.id, r));
    return map;
  }, [activeReviews]);

  if (!activeProject) {
    return (
      <div className="trace-card p-10 text-center text-xs text-slate-500">
        Select or create a <Link to="/projects" className="underline">project</Link> first.
      </div>
    );
  }

  const nonDuplicate = activeReviews.filter((r) => !r.isDuplicate && r.reviewText.trim().length > 0);

  const handleRunAnalysis = async () => {
    setRunning(true);
    setEngineNote(null);
    runOptionalAnalysis(activeProject.id);

    try {
      const res = await fetch('/api/ai/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          reviews: nonDuplicate.slice(0, 80).map((r) => ({
            id: r.id,
            platform: r.platform,
            rating: r.rating,
            text: r.analysisText || r.reviewText,
          })),
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as Partial<PersistedAnalysisReport>;
        saveAnalysisReport(activeProject.id, {
          projectId: activeProject.id,
          provider: data.provider || 'gemini',
          model: data.model || 'gemini-2.5-flash',
          executiveSummary: data.executiveSummary || '',
          themes: data.themes || [],
          topComplaints: data.topComplaints || [],
          topPraises: data.topPraises || [],
          limitations: data.limitations || [],
          stats: data.stats,
          usage: data.usage,
          createdAt: new Date().toISOString(),
        });
        setEngineNote('Deep analysis complete. Click any complaint or theme to inspect its root cause, evidence, and proposed solution.');
      } else {
        const errPayload = await res.json().catch(() => ({}));
        setEngineNote(
          errPayload.message
            ? `Deep analysis unavailable right now (${errPayload.message}). Showing baseline sentiment and themes.`
            : 'Deep analysis unavailable right now. Showing baseline sentiment and themes.'
        );
      }
    } catch {
      setEngineNote('Could not reach analysis service. Showing baseline sentiment and themes.');
    } finally {
      setRunning(false);
    }
  };

  const localSummaries = activeAnalyses.filter((a) => a.analysisType !== 'sentiment');
  const sentimentRows = activeAnalyses.filter((a) => a.analysisType === 'sentiment');
  const pos = sentimentRows.filter((a) => a.sentiment === 'positive').length;
  const neu = sentimentRows.filter((a) => a.sentiment === 'neutral').length;
  const neg = sentimentRows.filter((a) => a.sentiment === 'negative').length;
  const total = Math.max(1, pos + neu + neg);

  const selectedEvidence = selected
    ? selected.supportingReviewIds
        .map((id) => reviewsById.get(id))
        .filter((r): r is ReviewRecord => Boolean(r))
    : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-white">
            AI Analysis
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Deep data analysis grounded strictly in your collected reviews. Click any finding for its proposed solution.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {(activeAnalyses.length > 0 || report) && (
            <button
              onClick={() => {
                clearAnalysesForProject(activeProject.id);
                setEngineNote(null);
                setSelected(null);
              }}
              className="trace-pill inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Clear
            </button>
          )}
          <button
            disabled={nonDuplicate.length === 0 || running}
            onClick={handleRunAnalysis}
            className="apple-btn-blue inline-flex items-center gap-1.5 px-5 py-2 text-xs disabled:opacity-45"
          >
            {running ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
            {running ? 'Analyzing...' : 'Run Deep Analysis'}
          </button>
        </div>
      </div>

      {engineNote && (
        <div className="px-4 py-2.5 rounded-2xl bg-white/70 dark:bg-white/8 border border-white/85 dark:border-white/12 text-xs text-slate-700 dark:text-slate-200 backdrop-blur-md">
          {engineNote}
        </div>
      )}

      {activeAnalyses.length === 0 && !report ? (
        <div className="trace-card p-12 text-center space-y-2">
          <p className="text-sm font-medium text-slate-900 dark:text-white">No analysis generated yet</p>
          <p className="text-xs text-slate-500">
            {nonDuplicate.length === 0
              ? 'Collect or import reviews first, then click Run Deep Analysis.'
              : `${nonDuplicate.length} unique review(s) ready for deep root-cause and solution analysis.`}
          </p>
        </div>
      ) : (
        <>
          {/* Sentiment Row */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div className="trace-card-lime p-5 flex items-center justify-between">
              <div>
                <div className="text-slate-600 dark:text-slate-200 font-medium">Positive</div>
                <div className="text-[11px] text-slate-500 dark:text-slate-300 mt-0.5">
                  {Math.round((pos / total) * 100)}% of analyzed
                </div>
              </div>
              <div className="text-3xl font-semibold font-mono-numbers">{pos}</div>
            </div>
            <div className="trace-card p-5 flex items-center justify-between">
              <div>
                <div className="text-slate-500 font-medium">Neutral</div>
                <div className="text-[11px] text-slate-400 mt-0.5">
                  {Math.round((neu / total) * 100)}% of analyzed
                </div>
              </div>
              <div className="text-3xl font-semibold font-mono-numbers text-slate-900 dark:text-white">{neu}</div>
            </div>
            <div className="trace-card-teal p-5 flex items-center justify-between">
              <div>
                <div className="text-slate-200 font-medium">Negative</div>
                <div className="text-[11px] text-slate-300 mt-0.5">
                  {Math.round((neg / total) * 100)}% of analyzed
                </div>
              </div>
              <div className="text-3xl font-semibold font-mono-numbers text-white">{neg}</div>
            </div>
          </div>

          {/* Executive Summary */}
          {report?.executiveSummary && (
            <div className="trace-card-teal p-7 space-y-2.5">
              <div className="text-[11px] uppercase tracking-wider text-sky-300 font-semibold">
                Executive Summary
              </div>
              <p className="text-sm text-white leading-relaxed">{report.executiveSummary}</p>
            </div>
          )}

          {/* Top Complaints (clickable for Problem + AI Solution) & Top Praises */}
          {report && (report.topComplaints?.length || report.topPraises?.length) ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <section className="trace-card p-6 space-y-3">
                <h2 className="text-xs font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
                  <ThumbsDown className="w-4 h-4 text-rose-500" />
                  Key Problems & Complaints
                  <span className="text-[10px] font-normal text-slate-400 ml-auto">Click for solution</span>
                </h2>
                <div className="space-y-2.5 text-xs">
                  {(report.topComplaints || []).map((c, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() =>
                        setSelected({
                          kind: 'complaint',
                          label: c.label,
                          summary: c.summary,
                          problemDetail: c.problemDetail,
                          proposedSolution: c.proposedSolution,
                          supportingReviewIds: c.supportingReviewIds,
                        })
                      }
                      className="w-full text-left p-4 rounded-2xl bg-white/70 dark:bg-white/6 hover:bg-white dark:hover:bg-white/12 border border-white/85 dark:border-white/10 transition-all group space-y-1.5 cursor-pointer"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="font-semibold text-slate-900 dark:text-white">{c.label}</span>
                        <ArrowUpRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-[#0071E3] shrink-0 mt-0.5 transition-colors" />
                      </div>
                      <p className="text-slate-600 dark:text-slate-300 leading-relaxed">{c.summary}</p>
                      <div className="flex items-center gap-2 pt-0.5 text-[10px]">
                        <span className="font-mono text-slate-400">
                          {c.supportingReviewIds.length} supporting review(s)
                        </span>
                        {c.proposedSolution && (
                          <span className="px-2 py-0.5 rounded-full bg-[#0071E3]/10 text-[#0071E3] dark:text-sky-300 font-medium">
                            Solution ready
                          </span>
                        )}
                      </div>
                    </button>
                  ))}
                </div>
              </section>

              <section className="trace-card p-6 space-y-3">
                <h2 className="text-xs font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
                  <ThumbsUp className="w-4 h-4 text-emerald-500" />
                  Top Praises
                </h2>
                <div className="space-y-2.5 text-xs">
                  {(report.topPraises || []).map((p, i) => (
                    <div
                      key={i}
                      className="p-4 rounded-2xl bg-white/70 dark:bg-white/6 border border-white/85 dark:border-white/10 space-y-1"
                    >
                      <div className="font-semibold text-slate-900 dark:text-white">{p.label}</div>
                      <p className="text-slate-600 dark:text-slate-300 leading-relaxed">{p.summary}</p>
                      <div className="text-[10px] font-mono text-slate-400">
                        {p.supportingReviewIds.length} supporting review(s)
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          ) : null}

          {/* AI Themes (clickable when deep data exists) */}
          {report?.themes && report.themes.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5" />
                Deep Themes
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {report.themes.map((t, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() =>
                      setSelected({
                        kind: 'theme',
                        label: t.label,
                        summary: t.summary,
                        problemDetail: t.problemDetail,
                        sentiment: t.sentiment,
                        proposedSolution: t.proposedSolution,
                        supportingReviewIds: t.supportingReviewIds,
                      })
                    }
                    className="trace-card p-5 text-left space-y-2 hover:-translate-y-0.5 cursor-pointer group"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-sm font-semibold text-slate-900 dark:text-white">{t.label}</span>
                      <ArrowUpRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-[#0071E3] shrink-0" />
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{t.summary}</p>
                    <div className="flex items-center gap-2 text-[10px]">
                      <span className="px-2 py-0.5 rounded-full bg-white/80 dark:bg-white/10 font-mono text-slate-500">
                        {t.supportingReviewIds.length} review(s)
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-slate-900/5 dark:bg-white/10 capitalize text-slate-600 dark:text-slate-300">
                        {t.sentiment}
                      </span>
                      {t.proposedSolution && (
                        <span className="px-2 py-0.5 rounded-full bg-[#0071E3]/10 text-[#0071E3] dark:text-sky-300 font-medium">
                          View solution
                        </span>
                      )}
                    </div>
                  </button>
                ))}
              </div>
            </section>
          )}

          {/* Fallback grounded topic buckets when no AI report yet */}
          {!report && localSummaries.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5" />
                Grounded Groupings
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {localSummaries.map((item) => (
                  <div key={item.id} className="trace-card p-5 space-y-1.5 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-slate-900 dark:text-white">{item.label}</span>
                      <span className="px-2 py-0.5 rounded-full bg-white/80 dark:bg-white/10 text-[10px] font-mono text-slate-500">
                        {item.supportingReviewIds.length} review(s)
                      </span>
                    </div>
                    {item.summary && (
                      <p className="text-slate-600 dark:text-slate-300 leading-relaxed">{item.summary}</p>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}
        </>
      )}

      {/* Problem & AI Proposed Solution Detail Drawer */}
      {selected && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/35 backdrop-blur-sm flex justify-end"
          onClick={() => setSelected(null)}
        >
          <div
            className="w-full max-w-xl h-full bg-white/90 dark:bg-[#0E131D]/92 backdrop-blur-2xl border-l border-white/80 dark:border-white/12 p-6 md:p-7 overflow-y-auto space-y-6 shadow-2xl trace-page-enter"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-slate-200/60 dark:border-white/10 pb-4">
              <div className="space-y-1">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-[#0071E3] dark:text-sky-400">
                  {selected.kind === 'complaint' ? 'Problem & Proposed Solution' : 'Theme Breakdown'}
                </span>
                <h2 className="text-lg font-semibold text-slate-900 dark:text-white leading-snug">
                  {selected.label}
                </h2>
              </div>
              <button
                onClick={() => setSelected(null)}
                className="w-8 h-8 rounded-full bg-slate-100/80 dark:bg-white/10 flex items-center justify-center hover:bg-slate-200 dark:hover:bg-white/20 transition-colors shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Problem Detail */}
            <div className="space-y-2 text-xs">
              <h3 className="font-semibold uppercase tracking-wider text-[10px] text-slate-400">
                The Problem (Grounded in Data)
              </h3>
              <p className="text-sm text-slate-800 dark:text-slate-200 leading-relaxed">
                {selected.problemDetail || selected.summary}
              </p>
            </div>

            {/* AI Proposed Solution */}
            {selected.proposedSolution ? (
              <div className="trace-card-teal p-6 space-y-4 text-xs">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-sky-300">
                      AI Proposed Solution
                    </span>
                    <h3 className="text-base font-semibold text-white mt-0.5">
                      {selected.proposedSolution.headline}
                    </h3>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full bg-white/15 text-[10px] font-medium capitalize text-white shrink-0">
                    {selected.proposedSolution.confidence} confidence
                  </span>
                </div>

                {selected.proposedSolution.rationale && (
                  <p className="text-slate-200 leading-relaxed">
                    {selected.proposedSolution.rationale}
                  </p>
                )}

                {selected.proposedSolution.actionSteps.length > 0 && (
                  <div className="space-y-2">
                    <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-300">
                      Recommended Action Steps
                    </div>
                    <ul className="space-y-2">
                      {selected.proposedSolution.actionSteps.map((step, idx) => (
                        <li key={idx} className="flex items-start gap-2.5 text-slate-100 leading-relaxed">
                          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                          <span>{step}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {selected.proposedSolution.expectedImpact && (
                  <div className="pt-3 border-t border-white/12 text-[11px] text-slate-300">
                    <span className="font-semibold text-white">Expected Impact: </span>
                    {selected.proposedSolution.expectedImpact}
                  </div>
                )}
              </div>
            ) : (
              <div className="p-4 rounded-2xl bg-slate-100/70 dark:bg-white/5 text-xs text-slate-500">
                No solution generated for this item. Re-run deep analysis to generate evidence-backed recommendations.
              </div>
            )}

            {/* Supporting Verbatim Customer Evidence */}
            <div className="space-y-3">
              <h3 className="font-semibold uppercase tracking-wider text-[10px] text-slate-400">
                Supporting Reviews ({selectedEvidence.length})
              </h3>
              {selectedEvidence.length === 0 ? (
                <p className="text-xs text-slate-500">No linked review records found in current dataset.</p>
              ) : (
                <div className="space-y-2.5">
                  {selectedEvidence.map((rev) => (
                    <div
                      key={rev.id}
                      className="p-4 rounded-2xl bg-white/80 dark:bg-white/6 border border-slate-200/60 dark:border-white/10 space-y-2 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500">
                        <span className="font-medium capitalize">{rev.platform.replace(/_/g, ' ')}</span>
                        <div className="flex items-center gap-2">
                          {rev.rating !== undefined && (
                            <span className="inline-flex items-center gap-0.5 font-mono">
                              <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                              {rev.rating}
                            </span>
                          )}
                          {rev.originalUrl && (
                            <a
                              href={rev.originalUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 hover:text-[#0071E3]"
                            >
                              Source <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                        </div>
                      </div>
                      <p className="text-slate-800 dark:text-slate-200 leading-relaxed">{rev.reviewText}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
