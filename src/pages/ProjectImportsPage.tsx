import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Upload, CheckCircle2, AlertTriangle, ArrowRight, ArrowLeft } from 'lucide-react';
import { useReviewLens } from '@/lib/reviewlens-store';
import { CsvAdapter } from '@/evidence/adapters/csv-adapter';
import { JsonAdapter } from '@/evidence/adapters/json-adapter';
import { XlsxAdapter } from '@/evidence/adapters/xlsx-adapter';
import {
  autoMapHeaders,
  createEmptyMapping,
  IMPORT_FIELD_LABELS,
} from '@/modules/reviewlens/imports/field-mapper';
import { CanonicalImportField, ImportFieldMapping, ImportRecord } from '@/modules/reviewlens/types';

type WizardStep = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;

export function ProjectImportsPage() {
  const { activeProject, activeImports, importReviewsFromRows } = useReviewLens();
  const [step, setStep] = useState<WizardStep>(1);
  const [file, setFile] = useState<File | null>(null);
  const [fileType, setFileType] = useState<'csv' | 'xlsx' | 'json'>('csv');
  const [headers, setHeaders] = useState<string[]>([]);
  const [rows, setRows] = useState<Record<string, unknown>[]>([]);
  const [mapping, setMapping] = useState<ImportFieldMapping>(createEmptyMapping());
  const [validationError, setValidationError] = useState<string | null>(null);
  const [summary, setSummary] = useState<ImportRecord | null>(null);
  const [importing, setImporting] = useState(false);

  if (!activeProject) {
    return (
      <div className="p-8 text-center text-xs text-slate-500">
        Select or create a <Link to="/projects" className="underline">research project</Link> first.
      </div>
    );
  }

  const resetWizard = () => {
    setStep(1);
    setFile(null);
    setHeaders([]);
    setRows([]);
    setMapping(createEmptyMapping());
    setValidationError(null);
    setSummary(null);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0];
    if (!selected) return;
    setValidationError(null);
    setFile(selected);

    try {
      const lower = selected.name.toLowerCase();
      let parsed;
      if (lower.endsWith('.json')) {
        setFileType('json');
        parsed = await JsonAdapter.parse(selected);
      } else if (lower.endsWith('.xlsx') || lower.endsWith('.xls')) {
        setFileType('xlsx');
        parsed = await XlsxAdapter.parse(selected);
      } else {
        setFileType('csv');
        parsed = await CsvAdapter.parse(selected);
      }
      const dataRows = parsed.rows.map((r) => r.data);
      setHeaders(parsed.headers);
      setRows(dataRows);
      setMapping(autoMapHeaders(parsed.headers, dataRows));
      setStep(2);
    } catch (err: unknown) {
      const error = err as Error;
      setValidationError(error.message || 'Failed to parse file.');
    }
  };

  const validRowsCount = mapping.reviewText
    ? rows.filter((r) => String(r[mapping.reviewText!] ?? '').trim().length > 0).length
    : 0;
  const errorRowsCount = rows.length - validRowsCount;

  const handleConfirmImport = async () => {
    if (!file || !mapping.reviewText) return;
    setImporting(true);
    const record = await importReviewsFromRows({
      projectId: activeProject.id,
      fileName: file.name,
      fileType,
      fileSize: file.size,
      rows,
      mapping,
    });
    setSummary(record);
    setImporting(false);
    setStep(8);
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-slate-200 dark:border-white/10 pb-4 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-white">
            Import Center
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Import CSV, XLSX, or JSON review files with automatic header detection, manual field mapping, and duplicate checks.
          </p>
        </div>
        {step > 1 && (
          <button
            onClick={resetWizard}
            className="px-3 py-1.5 rounded-md border border-slate-300 dark:border-white/15 text-xs font-medium"
          >
            Start New Import
          </button>
        )}
      </div>

      {/* Stepper indicator */}
      <div className="flex flex-wrap gap-1.5 text-[10px] font-medium">
        {[
          '1. Upload',
          '2. Preview',
          '3. Columns',
          '4. Map Fields',
          '5. Validate',
          '6. Duplicates/Errors',
          '7. Confirm',
          '8. Summary',
        ].map((label, idx) => {
          const num = (idx + 1) as WizardStep;
          return (
            <span
              key={label}
              className={`px-2 py-1 rounded ${
                step === num
                  ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                  : step > num
                  ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400'
                  : 'bg-slate-100 text-slate-500 dark:bg-white/5 dark:text-slate-400'
              }`}
            >
              {label}
            </span>
          );
        })}
      </div>

      <div className="p-6 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#12151B] space-y-4">
        {validationError && (
          <div className="p-3 rounded-md border border-rose-200 bg-rose-50 text-rose-700 text-xs flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            {validationError}
          </div>
        )}

        {step === 1 && (
          <label className="block border-2 border-dashed border-slate-300 dark:border-white/20 rounded-lg p-10 text-center cursor-pointer hover:border-slate-500 transition-colors">
            <Upload className="w-6 h-6 mx-auto text-slate-400 mb-2" />
            <div className="text-sm font-medium text-slate-800 dark:text-slate-200">
              Choose a CSV, XLSX, or JSON file
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Files are parsed locally and mapped to the canonical ReviewLens schema.
            </p>
            <input
              type="file"
              accept=".csv,.json,.xlsx,.xls"
              onChange={handleFileChange}
              className="hidden"
            />
          </label>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <div className="text-xs text-slate-600 dark:text-slate-300">
              Loaded <strong>{file?.name}</strong> — <strong>{rows.length}</strong> rows detected. Showing first 5 rows:
            </div>
            <div className="overflow-x-auto border border-slate-200 dark:border-white/10 rounded-md">
              <table className="w-full text-[11px]">
                <thead className="bg-slate-50 dark:bg-white/5 border-b border-slate-200 dark:border-white/10">
                  <tr>
                    {headers.map((h) => (
                      <th key={h} className="px-3 py-2 text-left font-medium text-slate-600 dark:text-slate-300 whitespace-nowrap">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                  {rows.slice(0, 5).map((row, idx) => (
                    <tr key={idx}>
                      {headers.map((h) => (
                        <td key={h} className="px-3 py-2 max-w-[200px] truncate text-slate-700 dark:text-slate-300">
                          {String(row[h] ?? '')}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-3">
            <p className="text-xs text-slate-600 dark:text-slate-300">
              Detected <strong>{headers.length}</strong> column(s) in {file?.name}:
            </p>
            <div className="flex flex-wrap gap-2">
              {headers.map((h) => (
                <span key={h} className="px-2.5 py-1 rounded-md border border-slate-200 dark:border-white/15 text-xs font-mono">
                  {h}
                </span>
              ))}
            </div>
          </div>
        )}

        {step === 4 && (
          <div className="space-y-3">
            <p className="text-xs text-slate-600 dark:text-slate-300">
              Map your file columns to the canonical ReviewLens schema. <strong>Review Text</strong> is required.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {(Object.keys(IMPORT_FIELD_LABELS) as CanonicalImportField[]).map((field) => (
                <label key={field} className="flex items-center justify-between gap-3 text-xs border border-slate-200 dark:border-white/10 rounded-md px-3 py-2">
                  <span className="font-medium text-slate-700 dark:text-slate-300">
                    {IMPORT_FIELD_LABELS[field].label}
                    {IMPORT_FIELD_LABELS[field].required && <span className="text-rose-500"> *</span>}
                  </span>
                  <select
                    value={mapping[field] || ''}
                    onChange={(e) =>
                      setMapping((prev) => ({ ...prev, [field]: e.target.value || null }))
                    }
                    className="px-2 py-1 rounded border border-slate-300 dark:border-white/15 bg-white dark:bg-[#0B0C0E] text-xs"
                  >
                    <option value="">— Ignore —</option>
                    {headers.map((h) => (
                      <option key={h} value={h}>
                        {h}
                      </option>
                    ))}
                  </select>
                </label>
              ))}
            </div>
          </div>
        )}

        {step === 5 && (
          <div className="grid grid-cols-3 gap-4 text-xs">
            <div className="p-4 rounded-md border border-slate-200 dark:border-white/10">
              <div className="text-slate-500">Total Rows</div>
              <div className="text-xl font-mono font-semibold mt-1">{rows.length}</div>
            </div>
            <div className="p-4 rounded-md border border-emerald-200 dark:border-emerald-900/50 bg-emerald-50/40 dark:bg-emerald-950/20">
              <div className="text-emerald-700 dark:text-emerald-400">Valid Rows</div>
              <div className="text-xl font-mono font-semibold mt-1">{validRowsCount}</div>
            </div>
            <div className="p-4 rounded-md border border-amber-200 dark:border-amber-900/50 bg-amber-50/40 dark:bg-amber-950/20">
              <div className="text-amber-700 dark:text-amber-400">Missing Review Text</div>
              <div className="text-xl font-mono font-semibold mt-1">{errorRowsCount}</div>
            </div>
          </div>
        )}

        {step === 6 && (
          <div className="text-xs space-y-2 text-slate-600 dark:text-slate-300">
            <p>
              <strong>{errorRowsCount}</strong> row(s) will be skipped due to missing review text.
            </p>
            <p>
              SHA-256 deduplication fingerprints will be computed across all existing reviews in{' '}
              <strong>{activeProject.name}</strong> during import. Duplicate records are preserved and flagged rather than silently deleted.
            </p>
          </div>
        )}

        {step === 7 && (
          <div className="space-y-3 text-xs">
            <p>
              Ready to import <strong>{validRowsCount}</strong> valid review(s) from <strong>{file?.name}</strong> into{' '}
              <strong>{activeProject.name}</strong>.
            </p>
            <button
              disabled={importing || !mapping.reviewText || validRowsCount === 0}
              onClick={handleConfirmImport}
              className="px-4 py-2 rounded-md bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-medium disabled:opacity-50"
            >
              {importing ? 'Importing...' : 'Confirm & Import Reviews'}
            </button>
          </div>
        )}

        {step === 8 && summary && (
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400 text-sm font-semibold">
              <CheckCircle2 className="w-5 h-5" />
              Import Complete — {summary.fileName}
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="p-3 rounded border border-slate-200 dark:border-white/10">
                <div className="text-slate-500">Total Rows</div>
                <div className="text-lg font-mono font-semibold">{summary.totalRows}</div>
              </div>
              <div className="p-3 rounded border border-slate-200 dark:border-white/10">
                <div className="text-slate-500">Accepted</div>
                <div className="text-lg font-mono font-semibold">{summary.acceptedRows}</div>
              </div>
              <div className="p-3 rounded border border-slate-200 dark:border-white/10">
                <div className="text-slate-500">Duplicates Flagged</div>
                <div className="text-lg font-mono font-semibold">{summary.duplicateRows}</div>
              </div>
              <div className="p-3 rounded border border-slate-200 dark:border-white/10">
                <div className="text-slate-500">Skipped / Errors</div>
                <div className="text-lg font-mono font-semibold">{summary.errorRows}</div>
              </div>
            </div>
            <Link
              to="/project/reviews"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-medium"
            >
              Open Review Explorer <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        )}

        {step > 1 && step < 8 && (
          <div className="pt-3 border-t border-slate-200 dark:border-white/10 flex items-center justify-between">
            <button
              onClick={() => setStep((s) => Math.max(1, s - 1) as WizardStep)}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md border border-slate-300 dark:border-white/15 text-xs"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back
            </button>
            {step < 7 && (
              <button
                disabled={step === 4 && !mapping.reviewText}
                onClick={() => setStep((s) => Math.min(7, s + 1) as WizardStep)}
                className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-md bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-medium disabled:opacity-50"
              >
                Next <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        )}
      </div>

      {/* Import history */}
      <section className="rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#12151B] overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200 dark:border-white/10">
          <h2 className="text-xs font-semibold text-slate-900 dark:text-white">Import History</h2>
        </div>
        {activeImports.length === 0 ? (
          <div className="p-6 text-center text-xs text-slate-500">No imports yet for this project.</div>
        ) : (
          <table className="w-full text-xs">
            <thead className="bg-slate-50 dark:bg-white/5 border-b border-slate-200 dark:border-white/10 text-left text-slate-500">
              <tr>
                <th className="px-4 py-2 font-medium">File</th>
                <th className="px-4 py-2 font-medium">Type</th>
                <th className="px-4 py-2 font-medium">Status</th>
                <th className="px-4 py-2 font-medium">Accepted</th>
                <th className="px-4 py-2 font-medium">Duplicates</th>
                <th className="px-4 py-2 font-medium">Errors</th>
                <th className="px-4 py-2 font-medium">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-white/5">
              {activeImports.map((imp) => (
                <tr key={imp.id}>
                  <td className="px-4 py-2.5 font-medium">{imp.fileName}</td>
                  <td className="px-4 py-2.5 uppercase font-mono text-[10px]">{imp.fileType}</td>
                  <td className="px-4 py-2.5">{imp.status}</td>
                  <td className="px-4 py-2.5 font-mono">{imp.acceptedRows}</td>
                  <td className="px-4 py-2.5 font-mono">{imp.duplicateRows}</td>
                  <td className="px-4 py-2.5 font-mono">{imp.errorRows}</td>
                  <td className="px-4 py-2.5 font-mono text-slate-500">{imp.createdAt.slice(0, 10)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}
