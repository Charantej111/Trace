import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ExternalLink, Plus, Upload } from 'lucide-react';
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
    activeExports,
  } = useReviewLens();

  if (!activeProject) {
    return (
      <div className="p-10 rounded-lg border border-dashed border-slate-300 dark:border-white/15 text-center space-y-3">
        <p className="text-sm font-medium text-slate-800 dark:text-slate-200">No project selected</p>
        <Link
          to="/projects"
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-medium"
        >
          Go to Research Projects
        </Link>
      </div>
    );
  }

  const dupCount = activeReviews.filter((r) => r.isDuplicate).length;
  const approvedSources = activeSources.filter((s) => s.status !== 'pending_approval' && s.status !== 'discovered').length;

  const pipelineSteps = [
    { label: 'Sources Added', value: activeSources.length, href: '/project/sources', detail: `${approvedSources} reviewed` },
    { label: 'Discovery Candidates', value: activeDiscoveryResults.filter((d) => d.status === 'discovered').length, href: '/project/discovery', detail: 'Awaiting approval' },
    { label: 'Collection Jobs', value: activeCollectionJobs.length, href: '/project/jobs', detail: `${activeCollectionJobs.filter((j) => j.status === 'completed').length} completed` },
    { label: 'File Imports', value: activeImports.length, href: '/project/imports', detail: 'CSV / XLSX / JSON' },
    { label: 'Reviews Collected', value: activeReviews.length, href: '/project/reviews', detail: `${dupCount} flagged duplicates` },
    { label: 'AI Analysis (Optional)', value: activeAnalyses.length, href: '/project/analysis', detail: activeAnalyses.length > 0 ? 'Generated' : 'Not run' },
    { label: 'Exports', value: activeExports.length, href: '/project/exports', detail: 'CSV, XLSX, JSON, MD, PDF' },
  ];

  return (
    <div className="space-y-6">
      <div className="border-b border-slate-200 dark:border-white/10 pb-4 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-white">
            {activeProject.name}
          </h1>
          <p className="text-xs text-[#6E7466] dark:text-[#A4AB9B]">
            {activeProject.businessName}
          </p>
          {activeProject.website && (
            <a
              href={activeProject.website.startsWith('http') ? activeProject.website : `https://${activeProject.website}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-slate-900 dark:hover:text-white"
            >
              {activeProject.website}
              <ExternalLink className="w-3 h-3" />
            </a>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Link
            to="/project/sources"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-[#D8DBD1] dark:border-white/15 text-[#1C2217] dark:text-white text-xs font-medium hover:bg-[#EFF0EA] dark:hover:bg-white/10"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Source Links
          </Link>
          <Link
            to="/project/imports"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-[#D8DBD1] dark:border-white/15 text-[#1C2217] dark:text-white text-xs font-medium hover:bg-[#EFF0EA] dark:hover:bg-white/10"
          >
            <Upload className="w-3.5 h-3.5" />
            Import File
          </Link>
          <Link
            to="/project/exports"
            className="trace-btn-lime inline-flex items-center gap-1.5 px-4 py-2 text-xs"
          >
            Export Dataset
          </Link>
        </div>
      </div>

      {(activeProject.description || activeProject.researchObjective) && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {activeProject.description && (
            <div className="p-4 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#12151B]">
              <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wider mb-1">
                Business / Product Context
              </div>
              <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                {activeProject.description}
              </p>
            </div>
          )}
          {activeProject.researchObjective && (
            <div className="p-4 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#12151B]">
              <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wider mb-1">
                Research Objective
              </div>
              <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                {activeProject.researchObjective}
              </p>
            </div>
          )}
        </div>
      )}

      <div>
        <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3">
          Research Pipeline
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {pipelineSteps.map((step) => (
            <Link
              key={step.label}
              to={step.href}
              className="p-4 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#12151B] hover:border-slate-400 dark:hover:border-white/30 transition-colors flex flex-col justify-between gap-2"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-700 dark:text-slate-300">{step.label}</span>
                <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
              </div>
              <div>
                <div className="text-xl font-semibold font-mono text-slate-900 dark:text-white">
                  {step.value}
                </div>
                <div className="text-[11px] text-slate-500 mt-0.5">{step.detail}</div>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
