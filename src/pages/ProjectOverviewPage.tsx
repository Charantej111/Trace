import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, ExternalLink, Plus, Upload } from 'lucide-react';
import { useReviewLens } from '@/lib/reviewlens-store';

export function ProjectOverviewPage() {
  const {
    activeProject,
    activeSources,
    activeDiscoveryResults,
    activeCollectionJobs,
    activeImports,
    activeReviews,
    activeAnalyses,
    activeAnalysisReport,
    activeExports,
    activeLastRun,
  } = useReviewLens();

  if (!activeProject) {
    return (
      <div className="trace-card p-10 text-center space-y-3">
        <p className="text-sm font-medium text-slate-900 dark:text-white">No project selected</p>
        <Link to="/projects" className="apple-btn-blue inline-flex items-center gap-1.5 px-4 py-2 text-xs">
          Go to Projects
        </Link>
      </div>
    );
  }

  const dupCount = activeReviews.filter((r) => r.isDuplicate).length;
  const approvedSources = activeSources.filter(
    (s) => s.status !== 'pending_approval' && s.status !== 'discovered'
  ).length;

  const pipelineSteps = [
    { label: 'Sources', value: activeSources.length, href: '/project/sources', detail: `${approvedSources} reviewed` },
    { label: 'Discovery', value: activeDiscoveryResults.filter((d) => d.status === 'discovered').length, href: '/project/discovery', detail: 'Pending approval' },
    { label: 'Jobs', value: activeCollectionJobs.length, href: '/project/jobs', detail: `${activeCollectionJobs.filter((j) => j.status === 'completed').length} completed` },
    { label: 'Imports', value: activeImports.length, href: '/project/imports', detail: 'CSV / XLSX / JSON' },
    { label: 'Dataset', value: activeReviews.length, href: '/project/reviews', detail: `${dupCount} flagged duplicates` },
    { label: 'Analysis', value: activeAnalysisReport ? 'Ready' : activeAnalyses.length, href: '/project/analysis', detail: activeAnalysisReport ? activeAnalysisReport.model : 'Run AI synthesis' },
    { label: 'Exports', value: activeExports.length, href: '/project/exports', detail: '5 formats' },
  ];

  return (
    <div className="space-y-6">
      <div className="trace-card p-6 md:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1 min-w-0">
          <h1 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-white truncate">
            {activeProject.name}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">{activeProject.businessName}</p>
          {activeProject.website && (
            <a
              href={activeProject.website.startsWith('http') ? activeProject.website : `https://${activeProject.website}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-xs text-[#0071E3] hover:underline"
            >
              {activeProject.website}
              <ExternalLink className="w-3 h-3" />
            </a>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Link to="/project/sources" className="trace-pill inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium">
            <Plus className="w-3.5 h-3.5" />
            Add Links
          </Link>
          <Link to="/project/imports" className="trace-pill inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium">
            <Upload className="w-3.5 h-3.5" />
            Import
          </Link>
          <Link to="/project/exports" className="apple-btn-blue inline-flex items-center gap-1.5 px-4 py-2 text-xs">
            Export
          </Link>
        </div>
      </div>

      {activeLastRun && (
        <div className="trace-card-lime p-5 flex flex-wrap items-center justify-between gap-4 text-xs">
          <div>
            <span className="font-semibold">Last autonomous run:</span>{' '}
            {activeLastRun.canonicalName} ({activeLastRun.entityType.replace(/_/g, ' ')}) via{' '}
            <span className="font-mono">{activeLastRun.searchProvider}</span>
          </div>
          <div className="flex items-center gap-4 font-mono text-[11px]">
            <span>{activeLastRun.searchQueriesExecuted} queries</span>
            <span>{activeLastRun.pagesExtracted} pages</span>
            <span>{activeLastRun.duplicatesRemoved} dupes skipped</span>
            <span>{(activeLastRun.durationMs / 1000).toFixed(1)}s</span>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {pipelineSteps.map((step) => (
          <Link
            key={step.label}
            to={step.href}
            className="trace-card p-5 hover:-translate-y-0.5 flex flex-col justify-between gap-3 group"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-300">{step.label}</span>
              <ArrowUpRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-slate-900 dark:group-hover:text-white transition-colors" />
            </div>
            <div>
              <div className="text-2xl font-semibold font-mono-numbers text-slate-900 dark:text-white">
                {step.value}
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">{step.detail}</div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
