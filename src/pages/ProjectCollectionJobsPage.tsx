import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { RefreshCw, Upload } from 'lucide-react';
import { useReviewLens } from '@/lib/reviewlens-store';

export function ProjectCollectionJobsPage() {
  const { activeProject, activeCollectionJobs, runCollectionForSource } = useReviewLens();
  const [retryingId, setRetryingId] = useState<string | null>(null);

  if (!activeProject) {
    return (
      <div className="p-8 text-center text-xs text-slate-500">
        Select or create a <Link to="/projects" className="underline">research project</Link> first.
      </div>
    );
  }

  const handleRetry = async (sourceId: string, jobId: string) => {
    setRetryingId(jobId);
    await runCollectionForSource(sourceId, 50);
    setRetryingId(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 dark:border-white/10 pb-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-white">
            Collection Jobs
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Track collection runs, retrieved records, duplicates, errors, pagination progress, and coverage limits.
          </p>
        </div>
        <Link
          to="/project/imports"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-slate-300 dark:border-white/15 text-xs font-medium text-slate-700 dark:text-slate-200"
        >
          <Upload className="w-3.5 h-3.5" />
          Import Previously Collected Data
        </Link>
      </div>

      {activeCollectionJobs.length === 0 ? (
        <div className="p-10 rounded-lg border border-dashed border-slate-300 dark:border-white/15 text-center space-y-2">
          <p className="text-sm font-medium text-slate-800 dark:text-slate-200">No collection jobs yet</p>
          <p className="text-xs text-slate-500">
            Start collection from an approved supported source in <Link to="/project/sources" className="underline">Sources</Link>.
          </p>
        </div>
      ) : (
        <div className="rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#12151B] overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 dark:bg-white/5 border-b border-slate-200 dark:border-white/10 text-left text-slate-500">
              <tr>
                <th className="px-4 py-2.5 font-medium">Source</th>
                <th className="px-4 py-2.5 font-medium">Status</th>
                <th className="px-4 py-2.5 font-medium">Retrieved</th>
                <th className="px-4 py-2.5 font-medium">Skipped</th>
                <th className="px-4 py-2.5 font-medium">Duplicates</th>
                <th className="px-4 py-2.5 font-medium">Failed</th>
                <th className="px-4 py-2.5 font-medium">Pages</th>
                <th className="px-4 py-2.5 font-medium">Started</th>
                <th className="px-4 py-2.5 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-white/5">
              {activeCollectionJobs.map((job) => (
                <tr key={job.id} className="align-top">
                  <td className="px-4 py-3 max-w-xs">
                    <div className="font-medium text-slate-900 dark:text-white truncate">
                      {job.sourceLabel || job.platform}
                    </div>
                    {job.coverageLimitations && (
                      <div className="text-[11px] text-slate-400 mt-0.5">{job.coverageLimitations}</div>
                    )}
                    {job.errorDetails && Boolean(job.errorDetails.message) && (
                      <div className="text-[11px] text-rose-600 dark:text-rose-400 mt-1">
                        {String(job.errorDetails.message)}
                      </div>
                    )}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-medium ${
                        job.status === 'completed'
                          ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400'
                          : job.status === 'failed'
                          ? 'bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-400'
                          : job.status === 'partial'
                          ? 'bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-400'
                          : 'bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-400'
                      }`}
                    >
                      {job.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-mono">{job.recordsRetrieved}</td>
                  <td className="px-4 py-3 font-mono">{job.recordsSkipped}</td>
                  <td className="px-4 py-3 font-mono">{job.duplicateRecords}</td>
                  <td className="px-4 py-3 font-mono">{job.failedRecords}</td>
                  <td className="px-4 py-3 font-mono">{job.pagesFetched}</td>
                  <td className="px-4 py-3 font-mono text-slate-500 whitespace-nowrap">
                    {job.startedAt ? job.startedAt.slice(0, 19).replace('T', ' ') : '—'}
                  </td>
                  <td className="px-4 py-3 text-right">
                    {job.status === 'failed' && (
                      <button
                        disabled={retryingId === job.id}
                        onClick={() => handleRetry(job.sourceId, job.id)}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded border border-slate-300 dark:border-white/15 text-[11px] font-medium"
                      >
                        <RefreshCw className="w-3 h-3" />
                        Retry
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
