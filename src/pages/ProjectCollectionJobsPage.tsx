import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { RefreshCw, Upload } from 'lucide-react';
import { useReviewLens } from '@/lib/reviewlens-store';

export function ProjectCollectionJobsPage() {
  const { activeProject, activeCollectionJobs, runCollectionForSource } = useReviewLens();
  const [retryingId, setRetryingId] = useState<string | null>(null);

  if (!activeProject) {
    return (
      <div className="trace-card p-8 text-center text-xs text-slate-500">
        Select or create a <Link to="/projects" className="underline">project</Link> first.
      </div>
    );
  }

  const handleRetry = async (sourceId: string, jobId: string) => {
    setRetryingId(jobId);
    await runCollectionForSource(sourceId, 50);
    setRetryingId(null);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-white">
            Collection Jobs
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Track retrieved records, duplicates, failures, and retries.
          </p>
        </div>
        <Link to="/project/imports" className="trace-pill inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium">
          <Upload className="w-3.5 h-3.5" />
          Import File
        </Link>
      </div>

      {activeCollectionJobs.length === 0 ? (
        <div className="trace-card p-10 text-center text-xs text-slate-500">
          No collection jobs yet. Start collection from <Link to="/project/sources" className="underline">Sources</Link>.
        </div>
      ) : (
        <div className="trace-card overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="border-b border-slate-200/60 dark:border-white/10 text-left text-slate-500">
              <tr>
                <th className="px-5 py-3.5 font-medium">Source</th>
                <th className="px-4 py-3.5 font-medium">Status</th>
                <th className="px-4 py-3.5 font-medium">Retrieved</th>
                <th className="px-4 py-3.5 font-medium">Duplicates</th>
                <th className="px-4 py-3.5 font-medium">Failed</th>
                <th className="px-4 py-3.5 font-medium">Started</th>
                <th className="px-5 py-3.5 font-medium text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/50 dark:divide-white/8">
              {activeCollectionJobs.map((job) => (
                <tr key={job.id} className="align-top">
                  <td className="px-5 py-3.5 max-w-xs">
                    <div className="font-medium text-slate-900 dark:text-white truncate">
                      {job.sourceLabel || job.platform}
                    </div>
                    {job.errorDetails && Boolean(job.errorDetails.message) && (
                      <div className="text-[11px] text-rose-600 dark:text-rose-400 mt-0.5">
                        {String(job.errorDetails.message)}
                      </div>
                    )}
                  </td>
                  <td className="px-4 py-3.5 whitespace-nowrap">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-medium ${
                        job.status === 'completed'
                          ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                          : job.status === 'failed'
                          ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                          : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                      }`}
                    >
                      {job.status}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 font-mono">{job.recordsRetrieved}</td>
                  <td className="px-4 py-3.5 font-mono">{job.duplicateRecords}</td>
                  <td className="px-4 py-3.5 font-mono">{job.failedRecords}</td>
                  <td className="px-4 py-3.5 font-mono text-slate-500 whitespace-nowrap">
                    {job.startedAt ? job.startedAt.slice(0, 16).replace('T', ' ') : '—'}
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    {job.status === 'failed' && (
                      <button
                        disabled={retryingId === job.id}
                        onClick={() => handleRetry(job.sourceId, job.id)}
                        className="trace-pill inline-flex items-center gap-1 px-3 py-1 text-[11px] font-medium"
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
