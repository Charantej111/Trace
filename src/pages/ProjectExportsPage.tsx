import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Download } from 'lucide-react';
import { useReviewLens } from '@/lib/reviewlens-store';
import { ExportFormat, ExportScope } from '@/modules/reviewlens/types';
import { CustomSelect } from '@/components/ui/CustomSelect';

const FORMATS: { format: ExportFormat; label: string; description: string }[] = [
  { format: 'csv', label: 'CSV', description: 'Spreadsheet-ready comma-separated file.' },
  { format: 'xlsx', label: 'Excel (.xlsx)', description: 'Native binary Excel workbook.' },
  { format: 'json', label: 'JSON', description: 'Structured dataset with full metadata.' },
  { format: 'markdown', label: 'Markdown', description: 'Clean report for Notion or docs.' },
  { format: 'pdf', label: 'PDF Report', description: 'Printable research report with attribution.' },
];

export function ProjectExportsPage() {
  const { activeProject, activeReviews, activeAnalysisReport, activeExports, exportDataset } = useReviewLens();
  const [scope, setScope] = useState<ExportScope>('all_reviews');
  const [hideDuplicates, setHideDuplicates] = useState(false);

  if (!activeProject) {
    return (
      <div className="trace-card p-8 text-center text-xs text-slate-500">
        Select or create a <Link to="/projects" className="underline">project</Link> first.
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
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-white">
          Export Center
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
          Download your clean, traceable dataset with source attribution.
        </p>
      </div>

      <div className="trace-card p-5 flex flex-wrap items-center gap-6 text-xs">
        <div className="space-y-1 min-w-[220px]">
          <span className="text-slate-500 block font-medium">Export Scope</span>
          <CustomSelect
            value={scope}
            onChange={(val) => setScope(val as ExportScope)}
            options={[
              { value: 'all_reviews', label: `All Reviews (${targetReviews.length})` },
              ...(activeAnalysisReport
                ? [{ value: 'ai_enriched', label: `AI-Enriched (${targetReviews.length})` }]
                : []),
              { value: 'source_summary', label: 'Source Summary' },
              { value: 'collection_report', label: 'Collection Report' },
            ]}
            className="w-full"
          />
        </div>
        <label className="inline-flex items-center gap-2 cursor-pointer mt-4 text-slate-700 dark:text-slate-300">
          <input
            type="checkbox"
            checked={hideDuplicates}
            onChange={(e) => setHideDuplicates(e.target.checked)}
            className="accent-[#0071E3]"
          />
          Exclude flagged duplicates
        </label>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {FORMATS.map((item) => (
          <div key={item.format} className="trace-card p-6 flex flex-col justify-between gap-4">
            <div>
              <div className="text-sm font-semibold text-slate-900 dark:text-white">{item.label}</div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{item.description}</p>
            </div>
            <button
              disabled={targetReviews.length === 0}
              onClick={() => handleExport(item.format)}
              className="apple-btn-blue inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs disabled:opacity-45"
            >
              <Download className="w-3.5 h-3.5" />
              Export {item.label}
            </button>
          </div>
        ))}
      </div>

      <section className="trace-card overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200/60 dark:border-white/10">
          <h2 className="text-xs font-semibold text-slate-900 dark:text-white">Export History</h2>
        </div>
        {activeExports.length === 0 ? (
          <div className="p-6 text-center text-xs text-slate-500">No exports generated yet.</div>
        ) : (
          <table className="w-full text-xs">
            <thead className="border-b border-slate-200/60 dark:border-white/10 text-left text-slate-500">
              <tr>
                <th className="px-5 py-2.5 font-medium">File</th>
                <th className="px-4 py-2.5 font-medium">Format</th>
                <th className="px-4 py-2.5 font-medium">Records</th>
                <th className="px-5 py-2.5 font-medium">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/50 dark:divide-white/8">
              {activeExports.map((exp) => (
                <tr key={exp.id}>
                  <td className="px-5 py-3 font-medium text-slate-900 dark:text-white">{exp.fileName}</td>
                  <td className="px-4 py-3 uppercase font-mono text-[10px]">{exp.format}</td>
                  <td className="px-4 py-3 font-mono">{exp.recordCount}</td>
                  <td className="px-5 py-3 font-mono text-slate-500">{exp.createdAt.slice(0, 10)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}
