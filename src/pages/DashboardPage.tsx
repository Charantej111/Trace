import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Plus, FolderKanban, Globe, MessageSquareText, CheckCircle2, AlertCircle, Download, ArrowRight } from 'lucide-react';
import { useReviewLens } from '@/lib/reviewlens-store';

export function DashboardPage() {
  const navigate = useNavigate();
  const {
    projects,
    sources,
    reviews,
    collectionJobs,
    exports: exportRecords,
    setActiveProjectId,
  } = useReviewLens();

  const completedJobs = collectionJobs
    .filter((j) => j.status === 'completed' || j.status === 'partial')
    .slice(0, 5);
  const failedJobs = collectionJobs
    .filter((j) => j.status === 'failed')
    .slice(0, 5);
  const recentExports = exportRecords.slice(0, 5);
  const recentProjects = projects.filter((p) => !p.archivedAt).slice(0, 5);

  const openProject = (id: string) => {
    setActiveProjectId(id);
    navigate('/project/overview');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 dark:border-white/10 pb-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-white">
            Dashboard
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Overview of your review research projects, sources, collection jobs, and exports.
          </p>
        </div>
        <Link
          to="/projects"
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-medium hover:opacity-90 transition-opacity"
        >
          <Plus className="w-3.5 h-3.5" />
          New Research Project
        </Link>
      </div>

      {/* Real counts only — no artificial metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-4 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#12151B]">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Total Projects</span>
            <FolderKanban className="w-4 h-4 text-slate-400" />
          </div>
          <div className="text-2xl font-semibold text-slate-900 dark:text-white mt-2 font-mono">
            {projects.length}
          </div>
        </div>
        <div className="p-4 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#12151B]">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Total Sources</span>
            <Globe className="w-4 h-4 text-slate-400" />
          </div>
          <div className="text-2xl font-semibold text-slate-900 dark:text-white mt-2 font-mono">
            {sources.length}
          </div>
        </div>
        <div className="p-4 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#12151B]">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Collected Reviews</span>
            <MessageSquareText className="w-4 h-4 text-slate-400" />
          </div>
          <div className="text-2xl font-semibold text-slate-900 dark:text-white mt-2 font-mono">
            {reviews.length}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Projects */}
        <section className="rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#12151B]">
          <div className="px-4 py-3 border-b border-slate-200 dark:border-white/10 flex items-center justify-between">
            <h2 className="text-xs font-semibold text-slate-900 dark:text-white">Recent Projects</h2>
            <Link to="/projects" className="text-[11px] text-slate-500 hover:text-slate-900 dark:hover:text-white">
              View all
            </Link>
          </div>
          {recentProjects.length === 0 ? (
            <div className="p-6 text-center text-xs text-slate-500">
              No research projects yet. Create one to start adding review sources or importing datasets.
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-white/5">
              {recentProjects.map((project) => {
                const count = reviews.filter((r) => r.projectId === project.id).length;
                return (
                  <button
                    key={project.id}
                    onClick={() => openProject(project.id)}
                    className="w-full px-4 py-3 flex items-center justify-between text-left hover:bg-slate-50 dark:hover:bg-white/5 transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-medium text-slate-900 dark:text-white truncate">
                        {project.name}
                      </div>
                      <div className="text-[11px] text-slate-500 truncate">
                        {project.businessName}
                        {project.geography ? ` · ${project.geography}` : ''}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0 text-[11px] text-slate-500 font-mono">
                      <span>{count} reviews</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* Recent Exports */}
        <section className="rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#12151B]">
          <div className="px-4 py-3 border-b border-slate-200 dark:border-white/10 flex items-center justify-between">
            <h2 className="text-xs font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
              <Download className="w-3.5 h-3.5 text-slate-400" />
              Recent Exports
            </h2>
          </div>
          {recentExports.length === 0 ? (
            <div className="p-6 text-center text-xs text-slate-500">
              No exports generated yet.
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-white/5">
              {recentExports.map((exp) => (
                <div key={exp.id} className="px-4 py-3 flex items-center justify-between text-xs">
                  <div className="min-w-0">
                    <div className="font-medium text-slate-900 dark:text-white truncate">{exp.fileName}</div>
                    <div className="text-[11px] text-slate-500">
                      {exp.format.toUpperCase()} · {exp.recordCount} reviews
                    </div>
                  </div>
                  <span className="text-[10px] font-mono text-slate-400">
                    {exp.createdAt.slice(0, 10)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Completed Collection Jobs */}
        <section className="rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#12151B]">
          <div className="px-4 py-3 border-b border-slate-200 dark:border-white/10">
            <h2 className="text-xs font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              Recently Completed Collection Jobs
            </h2>
          </div>
          {completedJobs.length === 0 ? (
            <div className="p-6 text-center text-xs text-slate-500">No completed collection jobs yet.</div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-white/5">
              {completedJobs.map((job) => (
                <div key={job.id} className="px-4 py-3 flex items-center justify-between text-xs">
                  <div className="min-w-0">
                    <div className="font-medium text-slate-900 dark:text-white truncate">
                      {job.sourceLabel || job.platform}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {job.recordsRetrieved} retrieved · {job.duplicateRecords} duplicates
                    </div>
                  </div>
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 font-medium">
                    {job.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Failed / Incomplete Jobs */}
        <section className="rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#12151B]">
          <div className="px-4 py-3 border-b border-slate-200 dark:border-white/10">
            <h2 className="text-xs font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
              <AlertCircle className="w-3.5 h-3.5 text-rose-600" />
              Failed or Incomplete Jobs
            </h2>
          </div>
          {failedJobs.length === 0 ? (
            <div className="p-6 text-center text-xs text-slate-500">No failed jobs.</div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-white/5">
              {failedJobs.map((job) => (
                <div key={job.id} className="px-4 py-3 text-xs space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-slate-900 dark:text-white truncate">
                      {job.sourceLabel || job.platform}
                    </span>
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-400 font-medium">
                      failed
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500">
                    {String(job.errorDetails?.message || 'Collection failed.')}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
