import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Trash2, Play, ExternalLink, Compass, Upload } from 'lucide-react';
import { useReviewLens } from '@/lib/reviewlens-store';
import { PLATFORM_REGISTRY } from '@/modules/reviewlens/sources/source-registry';

const STATUS_BADGE: Record<string, string> = {
  supported: 'bg-[#E3F1C5] text-[#222B1A] border-[#C9DF9A]',
  completed: 'bg-[#E3F1C5] text-[#222B1A] border-[#C9DF9A]',
  partial: 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/40 dark:text-amber-400 dark:border-amber-900/50',
  authorization_required: 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/40 dark:text-amber-400 dark:border-amber-900/50',
  pending_approval: 'bg-[#EFF0EA] text-[#5C6355] border-[#DCE0D5] dark:bg-white/10 dark:text-slate-300 dark:border-white/15',
  discovered: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-400 dark:border-blue-900/50',
  collecting: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-400 dark:border-blue-900/50',
  unsupported: 'bg-[#EFF0EA] text-[#6E7466] border-[#DCE0D5] dark:bg-white/5 dark:text-slate-400 dark:border-white/10',
  failed: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-400 dark:border-rose-900/50',
};

export function ProjectSourcesPage() {
  const { activeProject, activeSources, addSourcesFromUrls, deleteSource, runCollectionForSource } =
    useReviewLens();
  const [singleUrl, setSingleUrl] = useState('');
  const [showBulk, setShowBulk] = useState(false);
  const [bulkUrls, setBulkUrls] = useState('');
  const [busySourceId, setBusySourceId] = useState<string | null>(null);
  const [collectLimit, setCollectLimit] = useState<number>(200);
  const [message, setMessage] = useState<string | null>(null);

  if (!activeProject) {
    return (
      <div className="p-8 text-center text-xs text-[#6E7466]">
        Select or create a <Link to="/projects" className="underline">research project</Link> first.
      </div>
    );
  }

  const handleAddSingle = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = singleUrl.trim();
    if (!trimmed) return;
    const created = addSourcesFromUrls(activeProject.id, [trimmed]);
    setSingleUrl('');
    setMessage(`Added "${created[0]?.url || trimmed}" (${PLATFORM_REGISTRY[created[0]?.platform || 'web'].displayName}).`);
  };

  const handleAddBulk = (e: React.FormEvent) => {
    e.preventDefault();
    const lines = bulkUrls.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    if (lines.length === 0) return;
    const created = addSourcesFromUrls(activeProject.id, lines);
    setBulkUrls('');
    setShowBulk(false);
    setMessage(`Added ${created.length} source link(s).`);
  };

  const handleCollect = async (sourceId: string) => {
    setBusySourceId(sourceId);
    setMessage(null);
    const job = await runCollectionForSource(sourceId, collectLimit);
    setBusySourceId(null);
    if (job.status === 'failed') {
      setMessage(`Collection failed: ${String(job.errorDetails?.message || 'See Collection Jobs for details.')}`);
    } else {
      const freshCount = Math.max(0, job.recordsRetrieved - job.duplicateRecords);
      setMessage(
        `Collected ${job.recordsRetrieved} review(s): ${freshCount} new, ${job.duplicateRecords} duplicates skipped.`
      );
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#E5E7DF] dark:border-white/10 pb-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-[#1C2217] dark:text-white">
            Sources
          </h1>
          <p className="text-xs text-[#6E7466] dark:text-[#A4AB9B] mt-1">
            Add review source links (Google Play, App Store, Google Maps, Trustpilot, Amazon, or any web link) to track and collect reviews.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={collectLimit}
            onChange={(e) => setCollectLimit(Number(e.target.value))}
            title="Max reviews per collection run"
            className="px-3 py-2 rounded-full border border-[#D8DBD1] dark:border-white/15 bg-white dark:bg-[#0F120D] text-xs font-medium text-[#1C2217] dark:text-white"
          >
            <option value={50}>Limit: 50</option>
            <option value={100}>Limit: 100</option>
            <option value={200}>Limit: 200</option>
            <option value={500}>Limit: 500</option>
            <option value={1000}>Limit: 1000 (Play)</option>
          </select>
          <button
            type="button"
            onClick={() => setShowBulk((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-[#D8DBD1] dark:border-white/15 text-xs font-medium text-[#1C2217] dark:text-white"
          >
            <Plus className="w-3.5 h-3.5" />
            {showBulk ? 'Hide Bulk Add' : 'Add Multiple Links'}
          </button>
          <Link
            to="/project/discovery"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-[#D8DBD1] dark:border-white/15 text-xs font-medium text-[#1C2217] dark:text-white"
          >
            <Compass className="w-3.5 h-3.5" />
            Discover
          </Link>
          <Link
            to="/project/imports"
            className="trace-btn-lime inline-flex items-center gap-1.5 px-4 py-2 text-xs"
          >
            <Upload className="w-3.5 h-3.5" />
            Import File
          </Link>
        </div>
      </div>

      {/* Quick single URL add bar */}
      <form onSubmit={handleAddSingle} className="trace-card p-4 flex flex-col sm:flex-row gap-2.5">
        <input
          type="text"
          value={singleUrl}
          onChange={(e) => setSingleUrl(e.target.value)}
          placeholder="Paste a review link (e.g. https://play.google.com/store/apps/details?id=com.example.app)"
          className="flex-1 px-3.5 py-2 rounded-full border border-[#DCE0D5] dark:border-white/15 bg-white dark:bg-[#0F120D] text-xs text-[#1C2217] dark:text-white"
        />
        <button
          type="submit"
          className="trace-btn-lime inline-flex items-center justify-center gap-1.5 px-5 py-2 text-xs shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          Add Link
        </button>
      </form>

      {/* Optional bulk URL textarea */}
      {showBulk && (
        <form onSubmit={handleAddBulk} className="trace-card p-4 space-y-3">
          <label className="block text-xs font-medium text-[#1C2217] dark:text-white">
            Paste Multiple Resource Links (one per line)
          </label>
          <textarea
            rows={4}
            value={bulkUrls}
            onChange={(e) => setBulkUrls(e.target.value)}
            placeholder={
              'https://play.google.com/store/apps/details?id=com.example.app\nhttps://apps.apple.com/us/app/example/id123456789\nhttps://www.trustpilot.com/review/example.com'
            }
            className="w-full px-3 py-2 rounded-xl border border-[#DCE0D5] dark:border-white/15 bg-white dark:bg-[#0F120D] text-xs font-mono text-[#1C2217] dark:text-white"
          />
          <div className="flex justify-end">
            <button type="submit" className="trace-btn-lime inline-flex items-center gap-1.5 px-4 py-2 text-xs">
              <Plus className="w-3.5 h-3.5" />
              Validate & Add All
            </button>
          </div>
        </form>
      )}

      {message && (
        <div className="px-4 py-2.5 rounded-xl border border-[#DCE0D5] dark:border-white/15 bg-white dark:bg-white/5 text-xs text-[#1C2217] dark:text-slate-200">
          {message}
        </div>
      )}

      {activeSources.length === 0 ? (
        <div className="trace-card p-8 border-dashed text-center text-xs text-[#6E7466]">
          No sources added yet. Paste a review link above, use <strong>Add Multiple Links</strong>, run <strong>Discover</strong>, or upload a file in <strong>Import File</strong>.
        </div>
      ) : (
        <div className="trace-card overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-[#F4F5EF] dark:bg-white/5 border-b border-[#E5E7DF] dark:border-white/10 text-left text-[#6E7466]">
              <tr>
                <th className="px-4 py-3 font-medium">Platform</th>
                <th className="px-4 py-3 font-medium">Business / URL</th>
                <th className="px-4 py-3 font-medium">Method & Access</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#ECEEE7] dark:divide-white/5">
              {activeSources.map((src) => {
                const descriptor = PLATFORM_REGISTRY[src.platform];
                const validationErr = src.metadata?.validationError as string | null;
                return (
                  <tr key={src.id} className="align-top">
                    <td className="px-4 py-3 font-semibold text-[#1C2217] dark:text-white whitespace-nowrap">
                      {descriptor?.displayName || src.platform}
                      {src.location && <div className="text-[10px] font-normal text-[#7C8274]">{src.location}</div>}
                    </td>
                    <td className="px-4 py-3 max-w-md">
                      <div className="font-medium text-[#1C2217] dark:text-white">
                        {src.businessName || activeProject.businessName}
                      </div>
                      {src.url && (
                        <a
                          href={src.url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-[11px] text-[#6E7466] hover:underline break-all mt-0.5"
                        >
                          {src.url}
                          <ExternalLink className="w-3 h-3 shrink-0" />
                        </a>
                      )}
                      {validationErr && (
                        <p className="text-[11px] text-rose-600 dark:text-rose-400 mt-1">{validationErr}</p>
                      )}
                      <p className="text-[11px] text-[#7C8274] mt-1">{src.capabilities.coverageNote}</p>
                    </td>
                    <td className="px-4 py-3 text-[11px] text-[#5C6355] dark:text-[#A4AB9B]">
                      <div className="font-mono">{src.collectionMethod}</div>
                      {src.accessRequirements.map((req, idx) => (
                        <div key={idx} className="text-[#7C8274] mt-0.5">
                          {req.label}
                        </div>
                      ))}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span
                        className={`px-2.5 py-0.5 rounded-full border text-[10px] font-medium ${
                          STATUS_BADGE[src.status] || STATUS_BADGE.unsupported
                        }`}
                      >
                        {src.status.replace(/_/g, ' ')}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1.5">
                        {src.capabilities.canCollectAutomatically ? (
                          <button
                            disabled={busySourceId === src.id}
                            onClick={() => handleCollect(src.id)}
                            className="trace-btn-lime inline-flex items-center gap-1 px-3 py-1 text-[11px] disabled:opacity-50"
                          >
                            <Play className="w-3 h-3" />
                            {busySourceId === src.id ? 'Collecting...' : 'Collect'}
                          </button>
                        ) : (
                          <Link
                            to="/project/imports"
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border border-[#D8DBD1] dark:border-white/15 text-[11px] font-medium text-[#1C2217] dark:text-white hover:bg-[#F3F4EE] dark:hover:bg-white/10"
                          >
                            <Upload className="w-3 h-3" />
                            Import
                          </Link>
                        )}
                        <button
                          onClick={() => deleteSource(src.id)}
                          title="Remove source"
                          className="p-1.5 rounded-full text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40"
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
