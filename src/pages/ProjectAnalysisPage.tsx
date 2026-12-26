import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Sparkles, Trash2, Loader2, ThumbsUp, ThumbsDown, Layers } from 'lucide-react';
import { useReviewLens } from '@/lib/reviewlens-store';

interface GeminiReport {
  provider: string;
  model: string;
  executiveSummary?: string;
  themes?: { label: string; sentiment: string; summary: string; supportingReviewIds: string[] }[];
  topComplaints?: { label: string; summary: string; supportingReviewIds: string[] }[];
  topPraises?: { label: string; summary: string; supportingReviewIds: string[] }[];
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
  const geminiReport = activeAnalysisReport;

  if (!activeProject) {
    return (
      <div className="p-8 text-center text-xs text-[#6E7466]">
        Select or create a <Link to="/projects" className="underline">research project</Link> first.
      </div>
    );
  }

  const nonDuplicate = activeReviews.filter((r) => !r.isDuplicate && r.reviewText.trim().length > 0);

  const handleRunAnalysis = async () => {
    setRunning(true);
    setEngineNote(null);
    // Always run deterministic per-review sentiment & topic tagging locally first
    runOptionalAnalysis(activeProject.id);

    // Then attempt server-side Gemini synthesis for rich executive summary & themes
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
        const data = (await res.json()) as GeminiReport & {
          limitations?: string[];
          stats?: {
            totalRecords: number;
            averageRating: number | null;
            sourceDistribution: Record<string, number>;
            ratingDistribution: Record<string, number>;
          };
          usage?: { inputTokens: number; outputTokens: number; estimatedCostUsd: number };
        };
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
        setEngineNote(`Enhanced with ${data.model} (server-side) + local per-review classification.`);
      } else {
        setEngineNote('Analysis complete. Sentiment and themes have been extracted from your dataset.');
      }
    } catch {
      setEngineNote('Analysis complete. Sentiment and themes have been extracted from your dataset.');
    } finally {
      setRunning(false);
    }
  };

  const summaries = activeAnalyses.filter((a) => a.analysisType !== 'sentiment');
  const sentimentRows = activeAnalyses.filter((a) => a.analysisType === 'sentiment');
  const pos = sentimentRows.filter((a) => a.sentiment === 'positive').length;
  const neu = sentimentRows.filter((a) => a.sentiment === 'neutral').length;
  const neg = sentimentRows.filter((a) => a.sentiment === 'negative').length;
  const total = Math.max(1, pos + neu + neg);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#E5E7DF] dark:border-white/10 pb-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-[#1C2217] dark:text-white">
            AI Analysis
          </h1>
          <p className="text-xs text-[#6E7466] dark:text-[#A4AB9B] mt-1">
            Structured sentiment, themes, top praises, and top complaints — grounded in real supporting review IDs.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {(activeAnalyses.length > 0 || geminiReport) && (
            <button
              onClick={() => {
                clearAnalysesForProject(activeProject.id);
                setEngineNote(null);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-[#D8DBD1] dark:border-white/15 text-xs font-medium"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Clear
            </button>
          )}
          <button
            disabled={nonDuplicate.length === 0 || running}
            onClick={handleRunAnalysis}
            className="trace-btn-lime inline-flex items-center gap-1.5 px-5 py-2 text-xs disabled:opacity-50"
          >
            {running ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
            {running ? 'Analyzing...' : 'Run Analysis'}
          </button>
        </div>
      </div>

      {engineNote && (
        <div className="px-4 py-2.5 rounded-xl border border-[#DCE0D5] dark:border-white/15 bg-white dark:bg-white/5 text-xs text-[#5C6355] dark:text-[#D5DCC6]">
          {engineNote}
        </div>
      )}

      {activeAnalyses.length === 0 && !geminiReport ? (
        <div className="trace-card p-10 text-center space-y-2 border-dashed">
          <p className="text-sm font-medium text-[#1C2217] dark:text-white">No analysis generated yet</p>
          <p className="text-xs text-[#6E7466]">
            {nonDuplicate.length === 0
              ? 'Collect or import reviews first, then click Run Analysis.'
              : `${nonDuplicate.length} unique review(s) ready to analyze.`}
          </p>
        </div>
      ) : (
        <>
          {/* Sentiment Breakdown */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div className="trace-card p-5 flex items-center justify-between">
              <div>
                <div className="text-[#6E7466]">Positive</div>
                <div className="text-[11px] text-[#7C8274] mt-0.5">{Math.round((pos / total) * 100)}% of analyzed</div>
              </div>
              <div className="w-14 h-14 rounded-2xl bg-[#DCEB8F] text-[#222B1A] flex items-center justify-center text-lg font-bold font-mono-numbers">
                {pos}
              </div>
            </div>
            <div className="trace-card p-5 flex items-center justify-between">
              <div>
                <div className="text-[#6E7466]">Neutral</div>
                <div className="text-[11px] text-[#7C8274] mt-0.5">{Math.round((neu / total) * 100)}% of analyzed</div>
              </div>
              <div className="w-14 h-14 rounded-2xl bg-[#EFF0EA] dark:bg-white/10 text-[#1C2217] dark:text-white flex items-center justify-center text-lg font-bold font-mono-numbers">
                {neu}
              </div>
            </div>
            <div className="trace-card-olive p-5 flex items-center justify-between">
              <div>
                <div className="text-[#D5DCC6]">Negative</div>
                <div className="text-[11px] text-[#B8C2A6] mt-0.5">{Math.round((neg / total) * 100)}% of analyzed</div>
              </div>
              <div className="w-14 h-14 rounded-2xl bg-white/15 text-white flex items-center justify-center text-lg font-bold font-mono-numbers">
                {neg}
              </div>
            </div>
          </div>

          {/* Server-Side Gemini Executive Summary (when available) */}
          {geminiReport?.executiveSummary && (
            <div className="trace-card-olive p-6 space-y-2">
              <div className="text-[11px] uppercase tracking-wider text-[#CBE878] font-semibold">
                Executive Summary · {geminiReport.model}
              </div>
              <p className="text-sm text-white leading-relaxed">{geminiReport.executiveSummary}</p>
            </div>
          )}

          {geminiReport && (geminiReport.topPraises?.length || geminiReport.topComplaints?.length) ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <section className="trace-card p-5 space-y-3">
                <h2 className="text-xs font-semibold text-[#1C2217] dark:text-white flex items-center gap-1.5">
                  <ThumbsUp className="w-4 h-4 text-emerald-600" />
                  Top Praises
                </h2>
                <div className="space-y-2.5 text-xs">
                  {(geminiReport.topPraises || []).map((p, i) => (
                    <div key={i} className="p-3 rounded-xl bg-[#F4F5EF] dark:bg-white/5 space-y-0.5">
                      <div className="font-semibold text-[#1C2217] dark:text-white">{p.label}</div>
                      <p className="text-[#5C6355] dark:text-[#A4AB9B]">{p.summary}</p>
                      <div className="text-[10px] font-mono text-[#7C8274]">
                        {p.supportingReviewIds.length} supporting review(s)
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              <section className="trace-card p-5 space-y-3">
                <h2 className="text-xs font-semibold text-[#1C2217] dark:text-white flex items-center gap-1.5">
                  <ThumbsDown className="w-4 h-4 text-rose-600" />
                  Top Complaints
                </h2>
                <div className="space-y-2.5 text-xs">
                  {(geminiReport.topComplaints || []).map((c, i) => (
                    <div key={i} className="p-3 rounded-xl bg-[#F4F5EF] dark:bg-white/5 space-y-0.5">
                      <div className="font-semibold text-[#1C2217] dark:text-white">{c.label}</div>
                      <p className="text-[#5C6355] dark:text-[#A4AB9B]">{c.summary}</p>
                      <div className="text-[10px] font-mono text-[#7C8274]">
                        {c.supportingReviewIds.length} supporting review(s)
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          ) : null}

          {/* Theme / Summary Cards */}
          <section className="space-y-3">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[#6E7466] flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5" />
              Themes & Grounded Groupings
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {summaries.map((item) => (
                <div key={item.id} className="trace-card p-4 space-y-1.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[#1C2217] dark:text-white">{item.label}</span>
                    <span className="px-2 py-0.5 rounded-full bg-[#EFF0EA] dark:bg-white/10 text-[10px] font-mono text-[#5C6355] dark:text-slate-300">
                      {item.supportingReviewIds.length} review(s)
                    </span>
                  </div>
                  {item.summary && (
                    <p className="text-[#6E7466] dark:text-[#A4AB9B] leading-relaxed">{item.summary}</p>
                  )}
                </div>
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
