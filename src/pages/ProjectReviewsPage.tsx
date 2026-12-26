import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, Download, X, ExternalLink, Star } from 'lucide-react';
import { useReviewLens } from '@/lib/reviewlens-store';
import { ReviewAnalysis, ReviewRecord } from '@/modules/reviewlens/types';

const PAGE_SIZE = 25;

export function ProjectReviewsPage() {
  const { activeProject, activeReviews, activeAnalyses, exportDataset } = useReviewLens();

  const [search, setSearch] = useState('');
  const [platform, setPlatform] = useState('all');
  const [rating, setRating] = useState('all');
  const [location, setLocation] = useState('all');
  const [language, setLanguage] = useState('all');
  const [sentiment, setSentiment] = useState('all');
  const [hideDuplicates, setHideDuplicates] = useState(false);
  const [sortBy, setSortBy] = useState<'date_desc' | 'date_asc' | 'rating_desc' | 'rating_asc'>('date_desc');
  const [page, setPage] = useState(1);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [detailReview, setDetailReview] = useState<ReviewRecord | null>(null);

  const analysisMap = useMemo(() => {
    const map = new Map<string, ReviewAnalysis>();
    activeAnalyses.forEach((a) => {
      if (a.reviewId && a.analysisType === 'sentiment') map.set(a.reviewId, a);
    });
    return map;
  }, [activeAnalyses]);

  const platforms = useMemo(
    () => Array.from(new Set(activeReviews.map((r) => r.platform))).sort(),
    [activeReviews]
  );
  const locations = useMemo(
    () => Array.from(new Set(activeReviews.map((r) => r.location).filter(Boolean) as string[])).sort(),
    [activeReviews]
  );
  const languages = useMemo(
    () => Array.from(new Set(activeReviews.map((r) => r.language).filter(Boolean) as string[])).sort(),
    [activeReviews]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = activeReviews.filter((r) => {
      if (hideDuplicates && r.isDuplicate) return false;
      if (platform !== 'all' && r.platform !== platform) return false;
      if (rating !== 'all' && Math.round(r.rating ?? -1) !== Number(rating)) return false;
      if (location !== 'all' && (r.location || '') !== location) return false;
      if (language !== 'all' && (r.language || '') !== language) return false;
      if (sentiment !== 'all' && (analysisMap.get(r.id)?.sentiment || '') !== sentiment) return false;
      if (q) {
        const hay = `${r.reviewTitle || ''} ${r.reviewText} ${r.authorName || ''} ${r.businessName || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return list.sort((a, b) => {
      if (sortBy === 'date_desc') return (b.reviewDate || b.collectedAt).localeCompare(a.reviewDate || a.collectedAt);
      if (sortBy === 'date_asc') return (a.reviewDate || a.collectedAt).localeCompare(b.reviewDate || b.collectedAt);
      if (sortBy === 'rating_desc') return (b.rating ?? -1) - (a.rating ?? -1);
      return (a.rating ?? 99) - (b.rating ?? 99);
    });
  }, [activeReviews, search, platform, rating, location, language, sentiment, hideDuplicates, sortBy, analysisMap]);

  if (!activeProject) {
    return (
      <div className="p-8 text-center text-xs text-slate-500">
        Select or create a <Link to="/projects" className="underline">research project</Link> first.
      </div>
    );
  }

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageRows = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleAllVisible = () => {
    const allSelected = pageRows.every((r) => selectedIds.has(r.id));
    setSelectedIds((prev) => {
      const next = new Set(prev);
      pageRows.forEach((r) => (allSelected ? next.delete(r.id) : next.add(r.id)));
      return next;
    });
  };

  const handleBulkExport = () => {
    const targets = selectedIds.size > 0
      ? filtered.filter((r) => selectedIds.has(r.id))
      : filtered;
    exportDataset({
      projectId: activeProject.id,
      format: 'csv',
      scope: selectedIds.size > 0 ? 'selected_reviews' : 'filtered_reviews',
      reviews: targets,
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 dark:border-white/10 pb-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
            Review Explorer
            <span className="text-xs font-mono font-normal px-2 py-0.5 rounded bg-slate-100 dark:bg-white/10 text-slate-600 dark:text-slate-300">
              {filtered.length}
            </span>
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Search, filter, inspect verbatim review text, and export selected records.
          </p>
        </div>
        <button
          onClick={handleBulkExport}
          disabled={filtered.length === 0}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-medium disabled:opacity-50"
        >
          <Download className="w-3.5 h-3.5" />
          Export {selectedIds.size > 0 ? `Selected (${selectedIds.size})` : 'Filtered'} CSV
        </button>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 md:grid-cols-6 gap-2 text-xs">
        <div className="md:col-span-2 relative">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
          <input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search reviews, titles, authors..."
            className="w-full pl-8 pr-3 py-2 rounded-md border border-slate-300 dark:border-white/15 bg-white dark:bg-[#12151B]"
          />
        </div>
        <select value={platform} onChange={(e) => { setPlatform(e.target.value); setPage(1); }} className="px-2.5 py-2 rounded-md border border-slate-300 dark:border-white/15 bg-white dark:bg-[#12151B]">
          <option value="all">All Platforms</option>
          {platforms.map((p) => <option key={p} value={p}>{p}</option>)}
        </select>
        <select value={rating} onChange={(e) => { setRating(e.target.value); setPage(1); }} className="px-2.5 py-2 rounded-md border border-slate-300 dark:border-white/15 bg-white dark:bg-[#12151B]">
          <option value="all">All Ratings</option>
          {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} Stars</option>)}
        </select>
        <select value={location} onChange={(e) => { setLocation(e.target.value); setPage(1); }} className="px-2.5 py-2 rounded-md border border-slate-300 dark:border-white/15 bg-white dark:bg-[#12151B]">
          <option value="all">All Locations</option>
          {locations.map((loc) => <option key={loc} value={loc}>{loc}</option>)}
        </select>
        <select value={sortBy} onChange={(e) => setSortBy(e.target.value as typeof sortBy)} className="px-2.5 py-2 rounded-md border border-slate-300 dark:border-white/15 bg-white dark:bg-[#12151B]">
          <option value="date_desc">Newest First</option>
          <option value="date_asc">Oldest First</option>
          <option value="rating_desc">Highest Rating</option>
          <option value="rating_asc">Lowest Rating</option>
        </select>
      </div>

      <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600 dark:text-slate-400">
        {languages.length > 0 && (
          <select value={language} onChange={(e) => setLanguage(e.target.value)} className="px-2 py-1 rounded border border-slate-300 dark:border-white/15 bg-white dark:bg-[#12151B]">
            <option value="all">All Languages</option>
            {languages.map((lang) => <option key={lang} value={lang}>{lang}</option>)}
          </select>
        )}
        {analysisMap.size > 0 && (
          <select value={sentiment} onChange={(e) => setSentiment(e.target.value)} className="px-2 py-1 rounded border border-slate-300 dark:border-white/15 bg-white dark:bg-[#12151B]">
            <option value="all">All Sentiments</option>
            <option value="positive">Positive</option>
            <option value="neutral">Neutral</option>
            <option value="negative">Negative</option>
          </select>
        )}
        <label className="inline-flex items-center gap-1.5 cursor-pointer">
          <input type="checkbox" checked={hideDuplicates} onChange={(e) => setHideDuplicates(e.target.checked)} />
          Hide flagged duplicates
        </label>
      </div>

      {filtered.length === 0 ? (
        <div className="p-10 rounded-lg border border-dashed border-slate-300 dark:border-white/15 text-center text-xs text-slate-500">
          No reviews match your current filters. Collect from a <Link to="/project/sources" className="underline">source</Link> or <Link to="/project/imports" className="underline">import a file</Link>.
        </div>
      ) : (
        <div className="rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#12151B] overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 dark:bg-white/5 border-b border-slate-200 dark:border-white/10 text-left text-slate-500">
              <tr>
                <th className="px-3 py-2.5 w-8">
                  <input type="checkbox" checked={pageRows.length > 0 && pageRows.every((r) => selectedIds.has(r.id))} onChange={toggleAllVisible} />
                </th>
                <th className="px-3 py-2.5 font-medium">Review</th>
                <th className="px-3 py-2.5 font-medium">Rating</th>
                <th className="px-3 py-2.5 font-medium">Platform</th>
                <th className="px-3 py-2.5 font-medium">Date</th>
                <th className="px-3 py-2.5 font-medium">Location</th>
                {analysisMap.size > 0 && <th className="px-3 py-2.5 font-medium">Sentiment</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-white/5">
              {pageRows.map((r) => {
                const a = analysisMap.get(r.id);
                return (
                  <tr
                    key={r.id}
                    className="hover:bg-slate-50 dark:hover:bg-white/5 cursor-pointer align-top"
                    onClick={() => setDetailReview(r)}
                  >
                    <td className="px-3 py-3" onClick={(e) => e.stopPropagation()}>
                      <input type="checkbox" checked={selectedIds.has(r.id)} onChange={() => toggleSelect(r.id)} />
                    </td>
                    <td className="px-3 py-3 max-w-xl">
                      {r.reviewTitle && <div className="font-semibold text-slate-900 dark:text-white mb-0.5">{r.reviewTitle}</div>}
                      <p className="text-slate-700 dark:text-slate-300 line-clamp-2">{r.reviewText}</p>
                      <div className="flex items-center gap-2 mt-1 text-[10px] text-slate-400">
                        {r.authorName && <span>{r.authorName}</span>}
                        {r.isDuplicate && (
                          <span className="px-1.5 py-0.2 rounded bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400">
                            duplicate
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-3 py-3 whitespace-nowrap font-mono">
                      {r.rating !== undefined ? (
                        <span className="inline-flex items-center gap-0.5">
                          <Star className="w-3 h-3 text-amber-500 fill-amber-500" />
                          {r.rating}
                        </span>
                      ) : '—'}
                    </td>
                    <td className="px-3 py-3 whitespace-nowrap text-slate-600 dark:text-slate-300">{r.platform}</td>
                    <td className="px-3 py-3 whitespace-nowrap font-mono text-slate-500">
                      {(r.reviewDate || r.collectedAt).slice(0, 10)}
                    </td>
                    <td className="px-3 py-3 whitespace-nowrap text-slate-500">{r.location || '—'}</td>
                    {analysisMap.size > 0 && (
                      <td className="px-3 py-3 whitespace-nowrap">
                        {a?.sentiment ? (
                          <span className={`px-1.5 py-0.5 rounded text-[10px] font-medium ${
                            a.sentiment === 'positive'
                              ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400'
                              : a.sentiment === 'negative'
                              ? 'bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-400'
                              : 'bg-slate-100 text-slate-600 dark:bg-white/10 dark:text-slate-300'
                          }`}>
                            {a.sentiment}
                          </span>
                        ) : '—'}
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>

          <div className="px-4 py-2.5 border-t border-slate-200 dark:border-white/10 flex items-center justify-between text-xs text-slate-500">
            <span>
              Page {currentPage} of {totalPages}
            </span>
            <div className="flex items-center gap-2">
              <button
                disabled={currentPage <= 1}
                onClick={() => setPage((p) => p - 1)}
                className="px-2.5 py-1 rounded border border-slate-300 dark:border-white/15 disabled:opacity-40"
              >
                Previous
              </button>
              <button
                disabled={currentPage >= totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="px-2.5 py-1 rounded border border-slate-300 dark:border-white/15 disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Detail Drawer */}
      {detailReview && (
        <div className="fixed inset-0 z-50 bg-black/40 flex justify-end" onClick={() => setDetailReview(null)}>
          <div
            className="w-full max-w-lg bg-white dark:bg-[#0E1013] h-full p-6 overflow-y-auto border-l border-slate-200 dark:border-white/10 space-y-5 text-xs"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-white/10 pb-3">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Review Details</h2>
              <button onClick={() => setDetailReview(null)} className="p-1 rounded hover:bg-slate-100 dark:hover:bg-white/10">
                <X className="w-4 h-4" />
              </button>
            </div>

            {detailReview.reviewTitle && (
              <div className="text-sm font-semibold text-slate-900 dark:text-white">{detailReview.reviewTitle}</div>
            )}
            <div className="p-4 rounded-md bg-slate-50 dark:bg-white/5 text-slate-800 dark:text-slate-200 leading-relaxed whitespace-pre-wrap">
              {detailReview.reviewText}
            </div>

            <dl className="grid grid-cols-2 gap-3 text-[11px]">
              <div><dt className="text-slate-400">Platform</dt><dd className="font-medium mt-0.5">{detailReview.platform}</dd></div>
              <div><dt className="text-slate-400">Rating</dt><dd className="font-mono mt-0.5">{detailReview.rating ?? '—'}</dd></div>
              <div><dt className="text-slate-400">Author</dt><dd className="mt-0.5">{detailReview.authorName || '—'}</dd></div>
              <div><dt className="text-slate-400">Location</dt><dd className="mt-0.5">{detailReview.location || '—'}</dd></div>
              <div><dt className="text-slate-400">Language</dt><dd className="mt-0.5">{detailReview.language || '—'}</dd></div>
              <div><dt className="text-slate-400">Review Date</dt><dd className="font-mono mt-0.5">{detailReview.reviewDate ? detailReview.reviewDate.slice(0, 10) : '—'}</dd></div>
              <div className="col-span-2"><dt className="text-slate-400">Collected At</dt><dd className="font-mono mt-0.5">{detailReview.collectedAt}</dd></div>
              {detailReview.originalUrl && (
                <div className="col-span-2">
                  <dt className="text-slate-400">Original Source URL</dt>
                  <dd className="mt-0.5">
                    <a href={detailReview.originalUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 underline break-all">
                      {detailReview.originalUrl} <ExternalLink className="w-3 h-3 shrink-0" />
                    </a>
                  </dd>
                </div>
              )}
            </dl>
          </div>
        </div>
      )}
    </div>
  );
}
