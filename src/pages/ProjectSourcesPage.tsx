import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Trash2, Play, ExternalLink, Compass, Upload } from 'lucide-react';
import { useReviewLens } from '@/lib/reviewlens-store';
import { PLATFORM_REGISTRY } from '@/modules/reviewlens/sources/source-registry';

const STATUS_BADGE: Record<string, string> = {
  supported: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-900/50',
  completed: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-900/50',
  partial: 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/40 dark:text-amber-400 dark:border-amber-900/50',
  authorization_required: 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/40 dark:text-amber-400 dark:border-amber-900/50',
  pending_approval: 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-white/10 dark:text-slate-300 dark:border-white/15',
  discovered: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-400 dark:border-blue-900/50',
  collecting: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-400 dark:border-blue-900/50',
  unsupported: 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-white/5 dark:text-slate-400 dark:border-white/10',
  failed: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-400 dark:border-rose-900/50',
};

export function ProjectSourcesPage() {
  const { activeProject, activeSources, addSourcesFromUrls, deleteSource, runCollectionForSource } = useReviewLens();
  const [urlInput, setUrlInput] = useState('');
  const [busySourceId, setBusySourceId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  if (!activeProject) {
    return (
      <div className="p-8 text-center text-xs text-slate-500">
        Select or create a <Link to="/projects" className="underline">research project</Link> first.
      </div>
    );
  }

  const handleAddUrls = (e: React.FormEvent) => {
    e.preventDefault();
    const lines = urlInput.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    if (lines.length === 0) return;
    const created = addSourcesFromUrls(activeProject.id, lines);
    setUrlInput('');
    setMessage(`Added ${created.length} source(s) after URL validation and platform detection.`);
  };

  const handleCollect = async (sourceId: string) => {
    setBusySourceId(sourceId);
    setMessage(null);
    const job = await runCollectionForSource(sourceId, 50);
    setBusySourceId(null);
    if (job.status === 'failed') {
      setMessage(`Collection failed: ${String(job.errorDetails?.message || 'See Collection Jobs for details.')}`);
    } else {
      setMessage(`Collected ${job.recordsRetrieved} review(s) (${job.duplicateRecords} duplicates flagged).`);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 dark:border-white/10 pb-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-white">Sources</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Add multiple review URLs manually to detect platforms, validate structure, and view collection capabilities.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            to="/project/discovery"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-slate-300 dark:border-white/15 text-xs font-medium text-slate-700 dark:text-slate-200"
          >
            <Compass className="w-3.5 h-3.5" />
            Discover Sources
          </Link>
          <Link
            to="/project/imports"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-medium"
          >
            <Upload className="w-3.5 h-3.5" />
            Import File
          </Link>
        </div>
      </div>

      <form
        onSubmit={handleAddUrls}
        className="p-4 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#12151B] space-y-3"
      >
        <label className="block text-xs font-medium text-slate-800 dark:text-slate-200">
          Add Review Source URLs (one per line)
        </label>
        <textarea
          rows={3}
          value={urlInput}
          onChange={(e) => setUrlInput(e.target.value)}
          placeholder={'https://play.google.com/store/apps/details?id=com.example.app\nhttps://apps.apple.com/us/app/example/id123456789\nhttps://www.trustpilot.com/review/example.com'}
          className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-white/15 bg-white dark:bg-[#0B0C0E] text-xs font-mono text-slate-900 dark:text-white"
        />
        <div className="flex items-center justify-between">
          <span className="text-[11px] text-slate-500">
            Platforms are detected automatically. Unsupported or authorization-required platforms are clearly labeled.
          </span>
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-medium"
          >
            <Plus className="w-3.5 h-3.5" />
            Validate & Add URLs
          </button>
        </div>
      </form>

      {message && (
        <div className="px-4 py-2.5 rounded-md border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 text-xs text-slate-700 dark:text-slate-200">
          {message}
        </div>
      )}

      {activeSources.length === 0 ? (
        <div className="p-8 rounded-lg border border-dashed border-slate-300 dark:border-white/15 text-center text-xs text-slate-500">
          No sources added to this project yet. Paste URLs above, run Source Discovery, or upload a review file.
        </div>
      ) : (
        <div className="rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#12151B] overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 dark:bg-white/5 border-b border-slate-200 dark:border-white/10 text-left text-slate-500">
              <tr>
                <th className="px-4 py-2.5 font-medium">Platform</th>
                <th className="px-4 py-2.5 font-medium">Business / URL</th>
                <th className="px-4 py-2.5 font-medium">Method & Access</th>
                <th className="px-4 py-2.5 font-medium">Status</th>
                <th className="px-4 py-2.5 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-white/5">
              {activeSources.map((src) => {
                const descriptor = PLATFORM_REGISTRY[src.platform];
                const validationErr = src.metadata?.validationError as string | null;
                return (
                  <tr key={src.id} className="align-top">
                    <td className="px-4 py-3 font-medium text-slate-900 dark:text-white whitespace-nowrap">
                      {descriptor?.displayName || src.platform}
                      {src.location && <div className="text-[10px] text-slate-400">{src.location}</div>}
                    </td>
                    <td className="px-4 py-3 max-w-md">
                      <div className="font-medium text-slate-800 dark:text-slate-200">
                        {src.businessName || activeProject.businessName}
                      </div>
                      {src.url && (
                        <a
                          href={src.url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-[11px] text-slate-500 hover:underline break-all mt-0.5"
                        >
                          {src.url}
                          <ExternalLink className="w-3 h-3 shrink-0" />
                        </a>
                      )}
                      {validationErr && (
                        <p className="text-[11px] text-rose-600 dark:text-rose-400 mt-1">{validationErr}</p>
                      )}
                      <p className="text-[11px] text-slate-400 mt-1">{src.capabilities.coverageNote}</p>
                    </td>
                    <td className="px-4 py-3 text-[11px] text-slate-600 dark:text-slate-300">
                      <div className="font-mono">{src.collectionMethod}</div>
                      {src.accessRequirements.map((req, idx) => (
                        <div key={idx} className="text-slate-400 mt-0.5">
                          {req.label}
                        </div>
                      ))}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className={`px-2 py-0.5 rounded border text-[10px] font-medium ${STATUS_BADGE[src.status] || STATUS_BADGE.unsupported}`}>
                        {src.status.replace(/_/g, ' ')}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1.5">
                        {src.capabilities.canCollectAutomatically && (
                          <button
                            disabled={busySourceId === src.id}
                            onClick={() => handleCollect(src.id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-[11px] font-medium disabled:opacity-50"
                          >
                            <Play className="w-3 h-3" />
                            {busySourceId === src.id ? 'Collecting...' : 'Collect'}
                          </button>
                        )}
                        <button
                          onClick={() => deleteSource(src.id)}
                          title="Remove source"
                          className="p-1 rounded text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
