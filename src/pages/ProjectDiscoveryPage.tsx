import React from 'react';
import { Link } from 'react-router-dom';
import { Compass, Check, X, ExternalLink } from 'lucide-react';
import { useReviewLens } from '@/lib/reviewlens-store';
import { PLATFORM_REGISTRY } from '@/modules/reviewlens/sources/source-registry';

export function ProjectDiscoveryPage() {
  const {
    activeProject,
    activeDiscoveryResults,
    runSourceDiscovery,
    approveDiscoveryResult,
    rejectDiscoveryResult,
  } = useReviewLens();

  if (!activeProject) {
    return (
      <div className="p-8 text-center text-xs text-slate-500">
        Select or create a <Link to="/projects" className="underline">research project</Link> first.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 dark:border-white/10 pb-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-white">
            Source Discovery
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Generate candidate review sources using project context ({activeProject.businessName}
            {activeProject.geography ? ` · ${activeProject.geography}` : ''}). Results require manual approval.
          </p>
        </div>
        <button
          onClick={() => runSourceDiscovery(activeProject.id)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-medium"
        >
          <Compass className="w-3.5 h-3.5" />
          Discover Sources
        </button>
      </div>

      <div className="px-4 py-3 rounded-md border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 text-xs text-slate-600 dark:text-slate-300">
        ReviewLens never auto-collects from discovered websites and never treats search result snippets as customer reviews.
        Approve only the exact sources you want tracked in your project.
      </div>

      {activeDiscoveryResults.length === 0 ? (
        <div className="p-10 rounded-lg border border-dashed border-slate-300 dark:border-white/15 text-center space-y-2">
          <p className="text-sm font-medium text-slate-800 dark:text-slate-200">No discovery candidates yet</p>
          <p className="text-xs text-slate-500">
            Click "Discover Sources" to generate review-platform lookup candidates for {activeProject.businessName}.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {activeDiscoveryResults.map((item) => {
            const descriptor = PLATFORM_REGISTRY[item.platform];
            return (
              <div
                key={item.id}
                className="p-4 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#12151B] flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-semibold text-slate-900 dark:text-white">{item.title}</span>
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 dark:bg-white/10 text-slate-600 dark:text-slate-300">
                      {descriptor?.displayName || item.platform}
                    </span>
                    <span className="text-[10px] font-mono text-slate-400">{item.collectionMethod}</span>
                  </div>
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] text-slate-500 hover:underline break-all"
                  >
                    {item.url}
                    <ExternalLink className="w-3 h-3 shrink-0" />
                  </a>
                  {item.rationale && <p className="text-[11px] text-slate-500">{item.rationale}</p>}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {item.status === 'discovered' ? (
                    <>
                      <button
                        onClick={() => approveDiscoveryResult(item.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-medium"
                      >
                        <Check className="w-3.5 h-3.5" />
                        Approve
                      </button>
                      <button
                        onClick={() => rejectDiscoveryResult(item.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-slate-300 dark:border-white/15 text-xs text-slate-600 dark:text-slate-300"
                      >
                        <X className="w-3.5 h-3.5" />
                        Reject
                      </button>
                    </>
                  ) : (
                    <span
                      className={`text-[11px] font-medium px-2 py-0.5 rounded ${
                        item.status === 'approved'
                          ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400'
                          : 'bg-slate-100 text-slate-500 dark:bg-white/10'
                      }`}
                    >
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
