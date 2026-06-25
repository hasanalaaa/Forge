/* eslint-disable @typescript-eslint/no-explicit-any */
'use client';

import * as React from 'react';
import { Upload, FileText, CheckCircle, AlertTriangle, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface DatasetUploadProps {
  onDatasetParsed: (rows: Array<{ input: Record<string, string>; expected?: string }>) => void;
}

export function DatasetUpload({ onDatasetParsed }: DatasetUploadProps) {
  const [dragActive, setDragActive] = React.useState(false);
  const [fileName, setFileName] = React.useState<string | null>(null);
  const [rowCount, setRowCount] = React.useState<number | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [preview, setPreview] = React.useState<Array<Record<string, string>>>([]);

  const handleFiles = (files: FileList) => {
    if (files.length === 0) return;
    const file = files[0]!;
    
    // Check file extension
    const extension = file.name.split('.').pop()?.toLowerCase();
    if (extension !== 'csv' && extension !== 'jsonl') {
      setError('Unsupported file type. Please upload a .csv or .jsonl file.');
      return;
    }

    setFileName(file.name);
    setError(null);

    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target?.result as string;
      try {
        let rows: Array<{ input: Record<string, string>; expected?: string }> = [];
        
        if (extension === 'csv') {
          rows = parseCSV(text);
        } else if (extension === 'jsonl') {
          rows = parseJSONL(text);
        }

        if (rows.length === 0) {
          throw new Error('No valid rows found in file.');
        }

        setRowCount(rows.length);
        onDatasetParsed(rows);
        
        // Generate small preview
        const previewRows = rows.slice(0, 5).map((row) => ({
          ...row.input,
          expected: row.expected || '—',
        }));
        setPreview(previewRows);
      } catch (err: any) {
        setError(err.message || 'Failed to parse file.');
        setFileName(null);
        setRowCount(null);
        setPreview([]);
      }
    };
    reader.readAsText(file);
  };

  const parseCSV = (text: string): Array<{ input: Record<string, string>; expected?: string }> => {
    // Simple robust CSV parser handling potential line breaks inside quotes
    const lines: string[] = [];
    let currentLine = '';
    let inQuotes = false;
    
    for (let i = 0; i < text.length; i++) {
      const char = text[i];
      if (char === '"') {
        inQuotes = !inQuotes;
      }
      if ((char === '\n' || char === '\r') && !inQuotes) {
        if (currentLine.trim()) {
          lines.push(currentLine);
        }
        currentLine = '';
        if (char === '\r' && text[i + 1] === '\n') {
          i++; // skip LF after CR
        }
      } else {
        currentLine += char;
      }
    }
    if (currentLine.trim()) {
      lines.push(currentLine);
    }

    if (lines.length < 2) {
      throw new Error('CSV file must contain a header row and at least one data row.');
    }

    // Parse header
    const headers = splitCSVRow(lines[0]!).map((h) => h.toLowerCase());
    if (headers.length === 0) {
      throw new Error('CSV headers not found.');
    }

    const results: Array<{ input: Record<string, string>; expected?: string }> = [];

    for (let i = 1; i < lines.length; i++) {
      const row = splitCSVRow(lines[i]!);
      if (row.length === 0) continue;

      const input: Record<string, string> = {};
      let expected: string | undefined = undefined;

      headers.forEach((header, idx) => {
        const val = row[idx] !== undefined ? row[idx] : '';
        if (header === 'expected') {
          expected = val;
        } else {
          input[header] = val;
        }
      });

      results.push({ input, expected });
    }

    return results;
  };

  const splitCSVRow = (line: string): string[] => {
    const result: string[] = [];
    let current = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const char = line[i];
      if (char === '"') {
        inQuotes = !inQuotes;
      } else if (char === ',' && !inQuotes) {
        result.push(current.trim());
        current = '';
      } else {
        current += char;
      }
    }
    result.push(current.trim());
    return result.map(v => v.replace(/^["']|["']$/g, ''));
  };

  const parseJSONL = (text: string): Array<{ input: Record<string, string>; expected?: string }> => {
    const lines = text.split(/\r?\n/).filter((l) => l.trim() !== '');
    if (lines.length === 0) {
      throw new Error('JSONL file is empty.');
    }

    const results: Array<{ input: Record<string, string>; expected?: string }> = [];

    for (let i = 0; i < lines.length; i++) {
      try {
        const obj = JSON.parse(lines[i]!);
        const input: Record<string, string> = {};
        let expected: string | undefined = undefined;

        for (const [key, value] of Object.entries(obj)) {
          const cleanKey = key.toLowerCase();
          const cleanValue = typeof value === 'object' ? JSON.stringify(value) : String(value);
          if (cleanKey === 'expected') {
            expected = cleanValue;
          } else {
            input[key] = cleanValue;
          }
        }
        results.push({ input, expected });
      } catch {
        throw new Error(`Syntax error on line ${i + 1}: Not a valid JSON object.`);
      }
    }

    return results;
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files) {
      handleFiles(e.dataTransfer.files);
    }
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      handleFiles(e.target.files);
    }
  };

  const handleReset = () => {
    setFileName(null);
    setRowCount(null);
    setError(null);
    setPreview([]);
    onDatasetParsed([]);
  };

  return (
    <div className="space-y-4">
      {!fileName ? (
        <div
          onDragEnter={handleDrag}
          onDragOver={handleDrag}
          onDragLeave={handleDrag}
          onDrop={handleDrop}
          className={cn(
            'flex flex-col items-center justify-center border-2 border-dashed rounded-xl p-8 text-center transition-all cursor-pointer',
            dragActive 
              ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)]/5' 
              : 'border-[var(--border-default)] hover:border-[var(--border-strong)] bg-[var(--bg-surface)]'
          )}
          onClick={() => document.getElementById('dataset-file-input')?.click()}
        >
          <input
            id="dataset-file-input"
            type="file"
            accept=".csv,.jsonl"
            onChange={handleFileInput}
            className="hidden"
          />
          <div className="p-3 bg-[var(--bg-overlay)] border border-[var(--border-subtle)] rounded-full mb-3 text-[var(--text-tertiary)]">
            <Upload className="h-6 w-6" />
          </div>
          <p className="text-sm font-semibold text-[var(--text-primary)]">
            Drag & drop dataset file here, or click to browse
          </p>
          <p className="text-xs text-[var(--text-tertiary)] mt-1.5 max-w-xs">
            Supports CSV (requires headers, optional &quot;expected&quot; column) or JSONL formats.
          </p>
        </div>
      ) : (
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-[var(--success-subtle)] border border-[var(--accent-tertiary)]/20 rounded-lg text-[var(--accent-tertiary)]">
                <FileText className="h-5 w-5" />
              </div>
              <div>
                <h4 className="text-sm font-semibold text-[var(--text-primary)] line-clamp-1">{fileName}</h4>
                <p className="text-xs text-[var(--text-secondary)] flex items-center gap-1.5 mt-0.5">
                  <CheckCircle className="h-3.5 w-3.5 text-[var(--accent-tertiary)]" />
                  Successfully parsed {rowCount} test cases.
                </p>
              </div>
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={handleReset}
              className="text-[var(--text-secondary)] hover:text-[var(--destructive)] hover:bg-[var(--destructive-subtle)]/10 h-8 w-8 rounded-lg"
            >
              <Trash2 className="h-4.5 w-4.5" />
            </Button>
          </div>

          {/* Preview grid */}
          {preview.length > 0 && (
            <div className="border border-[var(--border-subtle)] rounded-lg overflow-hidden bg-[var(--bg-overlay)]">
              <div className="bg-[var(--bg-elevated)] border-b border-[var(--border-subtle)] px-3 py-1.5 text-2xs font-bold uppercase tracking-wider text-[var(--text-tertiary)]">
                Dataset Preview (First {preview.length} Rows)
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-3xs font-mono">
                  <thead>
                    <tr className="border-b border-[var(--border-subtle)]">
                      {Object.keys(preview[0]!).map((header) => (
                        <th key={header} className="px-3 py-2 text-[var(--text-secondary)] uppercase font-semibold">
                          {header}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {preview.map((row, idx) => (
                      <tr key={idx} className="border-b border-[var(--border-subtle)] last:border-0 hover:bg-[var(--bg-surface)]">
                        {Object.values(row).map((val, vidx) => (
                          <td key={vidx} className="px-3 py-2 text-[var(--text-primary)] line-clamp-1 max-w-[200px] truncate">
                            {val}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {error && (
        <div className="flex items-start gap-2.5 p-3 rounded-lg border border-[var(--destructive)] bg-[var(--destructive-subtle)]/15 text-[var(--destructive)] text-xs font-semibold">
          <AlertTriangle className="h-4.5 w-4.5 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}
    </div>
  );
}
