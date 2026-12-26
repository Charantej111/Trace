import * as XLSX from 'xlsx';
import { AdapterParseResult, RawFeedbackRow } from '../types';

export class XlsxAdapter {
  public static async parse(file: File, sheetName?: string): Promise<AdapterParseResult> {
    const buffer = await file.arrayBuffer();
    const workbook = XLSX.read(buffer, { type: 'array' });
    const sheets = workbook.SheetNames || [];

    if (sheets.length === 0) {
      return {
        headers: [],
        rows: [],
        totalRows: 0,
        sheets: [],
        sourceMetadata: {
          name: file.name.replace(/\.[^/.]+$/, ''),
          type: 'xlsx',
          fileName: file.name,
          fileSize: file.size,
        },
      };
    }

    const activeSheetName = sheetName && sheets.includes(sheetName) ? sheetName : sheets[0];
    const worksheet = workbook.Sheets[activeSheetName];
    const jsonRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(worksheet, {
      defval: '',
      raw: false,
    });

    const headerSet = new Set<string>();
    jsonRows.slice(0, 50).forEach((row) => {
      Object.keys(row).forEach((key) => headerSet.add(key.trim()));
    });
    const headers = Array.from(headerSet);

    const rows: RawFeedbackRow[] = jsonRows.map((data, idx) => ({
      rowIndex: idx + 1,
      data,
      sourceLocation: {
        fileName: file.name,
        sheetName: activeSheetName,
        rowIndex: idx + 1,
      },
    }));

    return {
      headers,
      rows,
      totalRows: rows.length,
      sheets,
      sourceMetadata: {
        name: file.name.replace(/\.[^/.]+$/, ''),
        type: 'xlsx',
        fileName: file.name,
        fileSize: file.size,
      },
    };
  }
}
