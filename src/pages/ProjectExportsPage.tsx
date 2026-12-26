import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Download } from 'lucide-react';
import { useReviewLens } from '@/lib/reviewlens-store';
import { ExportFormat, ExportScope } from '@/modules/reviewlens/types';

const FORMATS: { format: ExportFormat; label: string; description: string }[] = [
  { format: 'csv', label: 'CSV', description: 'Standard spreadsheet-ready comma-separated values.' },
  { format: 'xlsx', label: 'Excel (XLSX / XLS)', description: 'Formatted workbook readable directly in Excel.' },
  { format: 'json', label: 'JSON', description: 'Full structured dataset with metadata and source attribution.' },
  { format: 'markdown', label: 'Markdown', description: 'Research report document ready for Notion or docs.' },
  { format: 'pdf', label: 'PDF Report', description: 'Printable clean research report with coverage limitations.' },
];

export function ProjectExportsPage() {
  const { activeProject, activeReviews, activeAnalyses, activeExports, exportDataset } = useReviewLens();
  const [scope, setScope] = useState<ExportScope>('all_reviews');
  const [hideDuplicates, setHideDuplicates] = useState(false);

  if (!activeProject) {
    return (
      <div className="p-8 text-center text-xs text-slate-500">
        Select or create a <Link to="/projects" className="underline">research project</Link> first.
      </div>
    );
  }

  const targetReviews = hideDuplicates ? activeReviews.filter((r) => !r.isDuplicate) : activeReviews;

  const handleExport = (format: ExportFormat) => {
    exportDataset({
      projectId: activeProject.id,
      format,
      scope,
      reviews: targetReviews,
      filters: { hideDuplicates },
    });
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-slate-200 dark:border-white/10 pb-4">
        <h1 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-white">
          Export Center
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          Download your clean, traceable review dataset with source attribution and coverage limitations.
        </p>
      </div>

      <div className="p-4 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#12151B] flex flex-wrap items-center gap-6 text-xs">
        <label className="space-y-1">
          <span className="text-slate-500 block">Export Scope</span>
          <select
            value={scope}
            onChange={(e) => setScope(e.target.value as ExportScope)}
            className="px-2.5 py-1.5 rounded-md border border-slate-300 dark:border-white/15 bg-white dark:bg-[#0B0C0E]"
          >
            <option value="all_reviews">All Reviews ({targetReviews.length})</option>
            {activeAnalyses.length > 0 && (
              <option value="ai_enriched">AI-Enriched Reviews ({targetReviews.length})</option>
            )}
            <option value="source_summary">Source Summary</option>
            <option value="collection_report">Collection Report</option>
          </select>
        </label>
        <label className="inline-flex items-center gap-2 cursor-pointer mt-4">
          <input
            type="checkbox"
            checked={hideDuplicates}
            onChange={(e) => setHideDuplicates(e.target.checked)}
          />
          Exclude flagged duplicate reviews
        </label>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {FORMATS.map((item) => (
          <div
            key={item.format}
            className="p-4 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#12151B] flex flex-col justify-between gap-4"
          >
            <div>
              <div className="text-sm font-semibold text-slate-900 dark:text-white">{item.label}</div>
              <p className="text-xs text-slate-500 mt-1">{item.description}</p>
            </div>
            <button
              disabled={targetReviews.length === 0}
              onClick={() => handleExport(item.format)}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-md bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-medium disabled:opacity-50"
            >
              <Download className="w-3.5 h-3.5" />
              Export {item.label}
            </button>
          </div>
        ))}
      </div>

      <section className="rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#12151B] overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200 dark:border-white/10">
          <h2 className="text-xs font-semibold text-slate-900 dark:text-white">Export History</h2>
        </div>
        {activeExports.length === 0 ? (
          <div className="p-6 text-center text-xs text-slate-500">No exports generated yet.</div>
        ) : (
          <table className="w-full text-xs">
            <thead className="bg-slate-50 dark:bg-white/5 border-b border-slate-200 dark:border-white/10 text-left text-slate-500">
              <tr>
                <th className="px-4 py-2 font-medium">File</th>
                <th className="px-4 py-2 font-medium">Format</th>
                <th className="px-4 py-2 font-medium">Scope</th>
                <th className="px-4 py-2 font-medium">Records</th>
                <th className="px-4 py-2 font-medium">Created</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-white/5">
              {activeExports.map((exp) => (
                <tr key={exp.id}>
                  <td className="px-4 py-2.5 font-medium">{exp.fileName}</td>
                  <td className="px-4 py-2.5 uppercase font-mono text-[10px]">{exp.format}</td>
                  <td className="px-4 py-2.5 text-slate-500">{exp.scope}</td>
                  <td className="px-4 py-2.5 font-mono">{exp.recordCount}</td>
                  <td className="px-4 py-2.5 font-mono text-slate-500">{exp.createdAt.slice(0, 10)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}
