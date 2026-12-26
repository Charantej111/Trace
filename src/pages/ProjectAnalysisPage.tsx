import React from 'react';
import { Link } from 'react-router-dom';
import { Sparkles, Trash2 } from 'lucide-react';
import { useReviewLens } from '@/lib/reviewlens-store';

export function ProjectAnalysisPage() {
  const { activeProject, activeReviews, activeAnalyses, runOptionalAnalysis, clearAnalysesForProject } =
    useReviewLens();

  if (!activeProject) {
    return (
      <div className="p-8 text-center text-xs text-slate-500">
        Select or create a <Link to="/projects" className="underline">research project</Link> first.
      </div>
    );
  }

  const summaries = activeAnalyses.filter((a) => a.analysisType !== 'sentiment');
  const sentimentRows = activeAnalyses.filter((a) => a.analysisType === 'sentiment');
  const pos = sentimentRows.filter((a) => a.sentiment === 'positive').length;
  const neu = sentimentRows.filter((a) => a.sentiment === 'neutral').length;
  const neg = sentimentRows.filter((a) => a.sentiment === 'negative').length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 dark:border-white/10 pb-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-white">
            AI Analysis (Optional)
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            ReviewLens works completely without AI. Run optional local sentiment & theme extraction grounded in your real reviews.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {activeAnalyses.length > 0 && (
            <button
              onClick={() => clearAnalysesForProject(activeProject.id)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-slate-300 dark:border-white/15 text-xs"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Clear
            </button>
          )}
          <button
            disabled={activeReviews.length === 0}
            onClick={() => runOptionalAnalysis(activeProject.id)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-medium disabled:opacity-50"
          >
            <Sparkles className="w-3.5 h-3.5" />
            Run Local Analysis
          </button>
        </div>
      </div>

      {activeAnalyses.length === 0 ? (
        <div className="p-10 rounded-lg border border-dashed border-slate-300 dark:border-white/15 text-center space-y-2">
          <p className="text-sm font-medium text-slate-800 dark:text-slate-200">No analysis generated</p>
          <p className="text-xs text-slate-500">
            This step is optional. Run local analysis to classify sentiment, extract topics, and group complaints/expectations with direct review references.
          </p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-3 gap-4 text-xs">
            <div className="p-4 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#12151B]">
              <div className="text-slate-500">Positive</div>
              <div className="text-2xl font-mono font-semibold text-emerald-600 mt-1">{pos}</div>
            </div>
            <div className="p-4 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#12151B]">
              <div className="text-slate-500">Neutral</div>
              <div className="text-2xl font-mono font-semibold text-slate-600 dark:text-slate-300 mt-1">{neu}</div>
            </div>
            <div className="p-4 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#12151B]">
              <div className="text-slate-500">Negative</div>
              <div className="text-2xl font-mono font-semibold text-rose-600 mt-1">{neg}</div>
            </div>
          </div>

          <div className="space-y-3">
            {summaries.map((item) => (
              <div
                key={item.id}
                className="p-4 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#12151B] space-y-1.5 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-slate-900 dark:text-white">{item.label}</span>
                  <span className="text-[10px] font-mono text-slate-400">
                    {item.analysisType} · {item.supportingReviewIds.length} review(s) · {item.model}
                  </span>
                </div>
                {item.summary && <p className="text-slate-600 dark:text-slate-300">{item.summary}</p>}
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
