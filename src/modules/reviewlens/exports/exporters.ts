import * as XLSX from 'xlsx';
import { ExportFormat, ExportScope, ReviewAnalysis, ReviewRecord, ReviewSource } from '../types';

function escapeCsvCell(value: unknown): string {
  const str = value === null || value === undefined ? '' : String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildCsvExport(
  reviews: ReviewRecord[],
  analysesByReviewId: Map<string, ReviewAnalysis>
): string {
  const headers = [
    'id',
    'platform',
    'business_name',
    'location',
    'rating',
    'review_title',
    'review_text',
    'author_name',
    'language',
    'review_date',
    'collected_at',
    'original_url',
    'is_duplicate',
    'ai_sentiment',
    'ai_topics',
  ];

  const rows = reviews.map((r) => {
    const analysis = analysesByReviewId.get(r.id);
    return [
      r.id,
      r.platform,
      r.businessName || '',
      r.location || '',
      r.rating ?? '',
      r.reviewTitle || '',
      r.reviewText,
      r.authorName || '',
      r.language || '',
      r.reviewDate || '',
      r.collectedAt,
      r.originalUrl || '',
      r.isDuplicate ? 'true' : 'false',
      analysis?.sentiment || '',
      analysis?.topics?.join('; ') || '',
    ]
      .map(escapeCsvCell)
      .join(',');
  });

  return [headers.join(','), ...rows].join('\n');
}

export function buildJsonExport(payload: {
  projectName: string;
  businessName: string;
  scope: ExportScope;
  exportedAt: string;
  sources: ReviewSource[];
  reviews: ReviewRecord[];
  analyses: ReviewAnalysis[];
  coverageLimitations: string[];
}): string {
  return JSON.stringify(
    {
      meta: {
        generator: 'ReviewLens',
        projectName: payload.projectName,
        businessName: payload.businessName,
        scope: payload.scope,
        exportedAt: payload.exportedAt,
        totalReviews: payload.reviews.length,
        totalSources: payload.sources.length,
        coverageLimitations: payload.coverageLimitations,
      },
      sources: payload.sources.map((s) => ({
        id: s.id,
        platform: s.platform,
        businessName: s.businessName,
        url: s.url,
        location: s.location,
        collectionMethod: s.collectionMethod,
        status: s.status,
        lastCollectedAt: s.lastCollectedAt,
      })),
      reviews: payload.reviews,
      analyses: payload.analyses,
    },
    null,
    2
  );
}

export function buildMarkdownExport(payload: {
  projectName: string;
  businessName: string;
  scope: ExportScope;
  sources: ReviewSource[];
  reviews: ReviewRecord[];
  analyses: ReviewAnalysis[];
  coverageLimitations: string[];
}): string {
  const lines: string[] = [
    `# ReviewLens Research Dataset — ${payload.projectName}`,
    '',
    `- **Business / Product:** ${payload.businessName}`,
    `- **Export Scope:** ${payload.scope}`,
    `- **Exported At:** ${new Date().toISOString()}`,
    `- **Total Reviews:** ${payload.reviews.length}`,
    `- **Sources:** ${payload.sources.length}`,
    '',
    '## Coverage Limitations & Attribution',
    ...(payload.coverageLimitations.length > 0
      ? payload.coverageLimitations.map((l) => `- ${l}`)
      : ['- Dataset reflects only collected and user-imported records.']),
    '',
    '## Sources',
    '| Platform | Business | URL | Method | Status |',
    '|---|---|---|---|---|',
    ...payload.sources.map(
      (s) => `| ${s.platform} | ${s.businessName || '-'} | ${s.url || '-'} | ${s.collectionMethod} | ${s.status} |`
    ),
    '',
    '## Reviews',
    '',
  ];

  payload.reviews.forEach((r, idx) => {
    lines.push(`### ${idx + 1}. ${r.reviewTitle || 'Review'} (${r.platform}${r.rating !== undefined ? ` — ${r.rating}/5` : ''})`);
    if (r.reviewDate) lines.push(`- **Date:** ${r.reviewDate.slice(0, 10)}`);
    if (r.authorName) lines.push(`- **Author:** ${r.authorName}`);
    if (r.location) lines.push(`- **Location:** ${r.location}`);
    if (r.originalUrl) lines.push(`- **Source URL:** ${r.originalUrl}`);
    if (r.isDuplicate) lines.push(`- **Flag:** Possible duplicate`);
    lines.push('', `> ${r.reviewText.replace(/\n/g, '\n> ')}`, '');
  });

  return lines.join('\n');
}

/**
 * Generates a real binary .xlsx Excel workbook using SheetJS.
 */
export function buildXlsxBlobExport(
  reviews: ReviewRecord[],
  analysesByReviewId: Map<string, ReviewAnalysis>
): Blob {
  const rows = reviews.map((r) => {
    const a = analysesByReviewId.get(r.id);
    return {
      ID: r.id,
      Platform: r.platform,
      'Business Name': r.businessName || '',
      Location: r.location || '',
      Rating: r.rating ?? '',
      Title: r.reviewTitle || '',
      'Review Text': r.reviewText,
      Author: r.authorName || '',
      Language: r.language || '',
      'Review Date': r.reviewDate || '',
      'Collected At': r.collectedAt,
      'Original URL': r.originalUrl || '',
      Duplicate: r.isDuplicate ? 'Yes' : 'No',
      'AI Sentiment': a?.sentiment || '',
      'AI Topics': a?.topics?.join('; ') || '',
    };
  });

  const worksheet = XLSX.utils.json_to_sheet(rows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Reviews');
  const out = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
  return new Blob([out], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
}

export function triggerFileDownload(content: string | Blob, fileName: string, mimeType: string) {
  const blob = content instanceof Blob ? content : new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * Printable PDF export view via browser print dialog (zero external dependency, crisp typography).
 */
export function openPrintablePdfExport(payload: {
  projectName: string;
  businessName: string;
  reviews: ReviewRecord[];
  sources: ReviewSource[];
  coverageLimitations: string[];
}) {
  const escapeHtml = (s: unknown) =>
    String(s ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');

  const win = window.open('', '_blank', 'width=960,height=720');
  if (!win) return false;

  const html = `<!DOCTYPE html>
<html>
<head>
  <title>ReviewLens Report — ${escapeHtml(payload.projectName)}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; color: #0f172a; margin: 36px; line-height: 1.45; }
    h1 { font-size: 22px; margin: 0 0 4px; }
    .meta { font-size: 12px; color: #475569; margin-bottom: 20px; }
    h2 { font-size: 14px; text-transform: uppercase; letter-spacing: 0.05em; color: #334155; border-bottom: 1px solid #cbd5e1; padding-bottom: 4px; margin-top: 24px; }
    table { width: 100%; border-collapse: collapse; font-size: 11px; margin-top: 8px; }
    th, td { border: 1px solid #e2e8f0; padding: 6px 8px; text-align: left; vertical-align: top; }
    th { background: #f8fafc; font-weight: 600; }
    @media print { body { margin: 16px; } }
  </style>
</head>
<body>
  <h1>ReviewLens Research Dataset: ${escapeHtml(payload.projectName)}</h1>
  <div class="meta">
    Business/Product: ${escapeHtml(payload.businessName)} &middot;
    Reviews: ${payload.reviews.length} &middot;
    Sources: ${payload.sources.length} &middot;
    Generated: ${new Date().toISOString().slice(0, 19).replace('T', ' ')} UTC
  </div>
  ${payload.coverageLimitations.length > 0 ? `<h2>Coverage Limitations</h2><ul>${payload.coverageLimitations.map((l) => `<li>${escapeHtml(l)}</li>`).join('')}</ul>` : ''}
  <h2>Reviews (${payload.reviews.length})</h2>
  <table>
    <thead>
      <tr>
        <th style="width:90px">Platform</th>
        <th style="width:55px">Rating</th>
        <th style="width:85px">Date</th>
        <th>Review</th>
        <th style="width:110px">Author / Location</th>
      </tr>
    </thead>
    <tbody>
      ${payload.reviews
        .slice(0, 500)
        .map(
          (r) => `<tr>
            <td>${escapeHtml(r.platform)}</td>
            <td>${r.rating !== undefined ? escapeHtml(r.rating) : '—'}</td>
            <td>${r.reviewDate ? escapeHtml(r.reviewDate.slice(0, 10)) : '—'}</td>
            <td>${r.reviewTitle ? `<strong>${escapeHtml(r.reviewTitle)}</strong><br/>` : ''}${escapeHtml(r.reviewText)}</td>
            <td>${escapeHtml(r.authorName || '—')}${r.location ? `<br/><small>${escapeHtml(r.location)}</small>` : ''}</td>
          </tr>`
        )
        .join('')}
    </tbody>
  </table>
  <script>window.onload = function() { window.print(); };</script>
</body>
</html>`;

  win.document.open();
  win.document.write(html);
  win.document.close();
  return true;
}

export function getExportFileExtension(format: ExportFormat): string {
  switch (format) {
    case 'csv': return 'csv';
    case 'xlsx': return 'xlsx';
    case 'json': return 'json';
    case 'markdown': return 'md';
    case 'pdf': return 'pdf';
  }
}
