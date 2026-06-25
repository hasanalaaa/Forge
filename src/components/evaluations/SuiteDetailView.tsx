/* eslint-disable @typescript-eslint/no-explicit-any */
'use client';

import * as React from 'react';
import { 
  Play, 
  ArrowLeft, 
  Database, 
  Activity, 
  CheckCircle, 
  XCircle, 
  Clock, 
  Coins, 
  ChevronRight, 
  Award,
  Terminal,
  ExternalLink
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { RunProgressBar } from './RunProgressBar';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { formatDateTime, formatLatency } from '@/lib/utils';
import Link from 'next/link';

interface PromptVersion {
  id: string;
  promptId: string;
  version: number;
  systemPrompt: string | null;
  userPrompt: string;
}

interface Prompt {
  id: string;
  name: string;
  versions: PromptVersion[];
}

interface EvalResult {
  id: string;
  runId: string;
  traceId: string | null;
  input: any;
  expected: string | null;
  actual: string | null;
  passed: boolean;
  scores: any;
  judgeType: string;
  judgeOutput: any;
  latencyMs: number | null;
}

interface EvalRun {
  id: string;
  suiteId: string;
  promptVersionId: string | null;
  status: 'PENDING' | 'RUNNING' | 'COMPLETED' | 'FAILED' | 'CANCELLED';
  totalCases: number;
  passedCases: number;
  failedCases: number;
  progress: number;
  startedAt: Date | string | null;
  completedAt: Date | string | null;
  createdAt: Date | string;
  promptVersion?: {
    prompt: { name: string };
    version: number;
  } | null;
  results?: (EvalResult & {
    trace?: {
      id: string;
      latencyMs: number | null;
      estimatedCost: number | null;
      totalTokens: number | null;
    } | null;
  })[];
}

interface Suite {
  id: string;
  name: string;
  description: string | null;
  datasetRows: any;
  judges: any;
  runs: EvalRun[];
}

interface SuiteDetailViewProps {
  suite: Suite;
  prompts: Prompt[];
  onBack: () => void;
}

const defaultModels = [
  { provider: 'OPENAI', model: 'gpt-4o', label: 'OpenAI GPT-4o' },
  { provider: 'OPENAI', model: 'gpt-4o-mini', label: 'OpenAI GPT-4o Mini' },
  { provider: 'ANTHROPIC', model: 'claude-3-5-sonnet-20241022', label: 'Anthropic Claude 3.5 Sonnet' },
  { provider: 'ANTHROPIC', model: 'claude-3-5-haiku-20241022', label: 'Anthropic Claude 3.5 Haiku' },
  { provider: 'GOOGLE', model: 'gemini-1.5-pro', label: 'Google Gemini 1.5 Pro' },
  { provider: 'GOOGLE', model: 'gemini-1.5-flash', label: 'Google Gemini 1.5 Flash' },
  { provider: 'GROQ', model: 'llama3-70b-8192', label: 'Groq Llama 3 70B' },
  { provider: 'TOGETHER', model: 'meta-llama/Llama-3-70b-chat-hf', label: 'Together Llama 3 70B' },
  { provider: 'OLLAMA', model: 'llama3', label: 'Ollama Llama 3 (Local)' },
];

export function SuiteDetailView({ suite, prompts, onBack }: SuiteDetailViewProps) {
  const [selectedPromptId, setSelectedPromptId] = React.useState<string>('');
  const [selectedVersionId, setSelectedVersionId] = React.useState<string>('');
  const [selectedModelIdx, setSelectedModelIdx] = React.useState<string>('0');
  
  const [activeRunId, setActiveRunId] = React.useState<string | null>(null);
  const [isRunning, setIsRunning] = React.useState(false);
  const [runsList, setRunsList] = React.useState<EvalRun[]>(suite.runs);
  const [selectedRun, setSelectedRun] = React.useState<EvalRun | null>(null);
  const [runDetailsLoading, setRunDetailsLoading] = React.useState(false);

  // Auto-select first prompt and version if available
  React.useEffect(() => {
    if (prompts.length > 0) {
      const firstPrompt = prompts[0]!;
      setSelectedPromptId(firstPrompt.id);
      if (firstPrompt.versions.length > 0) {
        setSelectedVersionId(firstPrompt.versions[0]!.id);
      }
    }
  }, [prompts]);

  // Update versions list when prompt changes
  const activePrompt = prompts.find((p) => p.id === selectedPromptId);
  const handlePromptChange = (id: string) => {
    setSelectedPromptId(id);
    const p = prompts.find((x) => x.id === id);
    if (p && p.versions.length > 0) {
      setSelectedVersionId(p.versions[0]!.id);
    } else {
      setSelectedVersionId('');
    }
  };

  const handleStartRun = async () => {
    if (!selectedVersionId) return;
    
    setIsRunning(true);
    const modelConfig = defaultModels[Number(selectedModelIdx)]!;
    
    try {
      const res = await fetch(`/api/evaluations/${suite.id}/run`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          promptVersionId: selectedVersionId,
          model: modelConfig.model,
          provider: modelConfig.provider,
        }),
      });

      if (!res.ok) throw new Error('Failed to start run');
      const newRun = await res.json();
      
      setActiveRunId(newRun.id);
    } catch (err) {
      console.error('[eval:run] Failed to trigger run:', err);
      setIsRunning(false);
    }
  };

  const handleRunComplete = async () => {
    if (!activeRunId) return;
    
    // Refresh the runs list
    try {
      const res = await fetch(`/api/evaluations/runs/${activeRunId}`);
      if (res.ok) {
        const completedRun = await res.json();
        setRunsList((prev) => [completedRun, ...prev]);
        setSelectedRun(completedRun);
      }
    } catch (err) {
      console.error('[eval:run:complete] Failed to load completed run:', err);
    }

    setIsRunning(false);
    setActiveRunId(null);
  };

  const handleSelectRun = async (runId: string) => {
    setRunDetailsLoading(true);
    try {
      const res = await fetch(`/api/evaluations/runs/${runId}`);
      if (res.ok) {
        const data = await res.json();
        setSelectedRun(data);
      }
    } catch (err) {
      console.error('[eval:run:select] Failed to fetch run details:', err);
    } finally {
      setRunDetailsLoading(false);
    }
  };

  const dataset = (suite.datasetRows || []) as Array<{
    input: Record<string, string>;
    expected?: string;
  }>;
  const judges = (suite.judges || []) as Array<{
    type: string;
    config?: any;
  }>;

  // Format precision cost helper
  const formatPrecisionCost = (cost: number | null): string => {
    if (cost === null || cost === undefined || cost === 0) return '$0.000000';
    if (cost < 0.01) return `$${cost.toFixed(6)}`;
    return `$${cost.toFixed(4)}`;
  };

  return (
    <div className="space-y-6">
      {/* Header back button */}
      <div>
        <Button 
          variant="ghost" 
          size="sm" 
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-overlay)] mb-3"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Dashboard
        </Button>
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">{suite.name}</h1>
          <p className="text-sm text-[var(--text-secondary)]">
            {suite.description || 'No description provided.'}
          </p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left Side: Setup Launcher & Run History */}
        <div className="space-y-6 lg:col-span-4">
          {/* Run Launcher Card */}
          <Card className="bg-[var(--bg-surface)] border-[var(--border-default)]">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-bold text-[var(--text-primary)] flex items-center gap-1.5 select-none">
                <Play className="h-4 w-4 text-[var(--accent-primary)]" />
                Run Suite Evaluation
              </CardTitle>
              <CardDescription className="text-3xs">
                Launch an offline worker evaluation on the parsed dataset.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {isRunning && activeRunId ? (
                <RunProgressBar runId={activeRunId} onComplete={handleRunComplete} />
              ) : (
                <>
                  <div className="space-y-1.5">
                    <Label className="text-3xs uppercase tracking-wider font-bold text-[var(--text-secondary)]">
                      Select Prompt Template
                    </Label>
                    <Select value={selectedPromptId} onValueChange={(val) => { if (val !== null) handlePromptChange(val); }}>
                      <SelectTrigger className="bg-[var(--bg-overlay)] border-[var(--border-default)]">
                        <SelectValue placeholder="Choose template" />
                      </SelectTrigger>
                      <SelectContent className="bg-[var(--bg-surface)] border-[var(--border-default)]">
                        {prompts.map((p) => (
                          <SelectItem key={p.id} value={p.id} className="hover:bg-[var(--bg-overlay)]">
                            {p.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-3xs uppercase tracking-wider font-bold text-[var(--text-secondary)]">
                      Select Version
                    </Label>
                    <Select value={selectedVersionId} onValueChange={(val) => { if (val !== null) setSelectedVersionId(val); }}>
                      <SelectTrigger className="bg-[var(--bg-overlay)] border-[var(--border-default)]">
                        <SelectValue placeholder="Choose version" />
                      </SelectTrigger>
                      <SelectContent className="bg-[var(--bg-surface)] border-[var(--border-default)]">
                        {activePrompt?.versions.map((v) => (
                          <SelectItem key={v.id} value={v.id} className="hover:bg-[var(--bg-overlay)]">
                            Version {v.version}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-3xs uppercase tracking-wider font-bold text-[var(--text-secondary)]">
                      Select Model & Provider
                    </Label>
                    <Select value={selectedModelIdx} onValueChange={(val) => { if (val !== null) setSelectedModelIdx(val); }}>
                      <SelectTrigger className="bg-[var(--bg-overlay)] border-[var(--border-default)]">
                        <SelectValue placeholder="Choose model" />
                      </SelectTrigger>
                      <SelectContent className="bg-[var(--bg-surface)] border-[var(--border-default)]">
                        {defaultModels.map((m, idx) => (
                          <SelectItem key={idx} value={String(idx)} className="hover:bg-[var(--bg-overlay)]">
                            {m.label} ({m.provider})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <Button
                    onClick={handleStartRun}
                    disabled={!selectedVersionId || prompts.length === 0}
                    className="w-full bg-[var(--accent-primary)] hover:bg-[var(--accent-hover)] text-white font-semibold"
                  >
                    Start Evaluation Job
                  </Button>
                </>
              )}
            </CardContent>
          </Card>

          {/* Test Dataset overview card */}
          <Card className="bg-[var(--bg-surface)] border-[var(--border-default)] select-none">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-bold text-[var(--text-primary)] flex items-center gap-1.5">
                <Database className="h-4 w-4 text-[var(--accent-secondary)]" />
                Suite Dataset ({dataset.length} Cases)
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center justify-between text-xs border-b border-[var(--border-subtle)] pb-2">
                <span className="text-[var(--text-secondary)]">Target Judges</span>
                <span className="font-semibold text-[var(--text-primary)]">
                  {judges.length} Evaluators
                </span>
              </div>
              <div className="text-3xs text-[var(--text-tertiary)] font-bold uppercase tracking-wider space-y-1 bg-[var(--bg-overlay)] border border-[var(--border-subtle)] p-2.5 rounded-lg">
                {judges.map((j, i) => (
                  <div key={i} className="flex items-center gap-1">
                    <ChevronRight className="h-3 w-3 text-[var(--accent-secondary)] shrink-0" />
                    {j.type}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Run History List */}
          <Card className="bg-[var(--bg-surface)] border-[var(--border-default)]">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-bold text-[var(--text-primary)] flex items-center gap-1.5 select-none">
                <Activity className="h-4 w-4 text-[var(--accent-tertiary)]" />
                Evaluation Run History
              </CardTitle>
            </CardHeader>
            <CardContent className="px-2 pb-2">
              {runsList.length === 0 ? (
                <div className="py-8 text-center text-xs text-[var(--text-tertiary)] italic select-none">
                  No evaluation jobs run yet.
                </div>
              ) : (
                <div className="space-y-1.5 max-h-[300px] overflow-y-auto pr-1">
                  {runsList.map((r) => {
                    const active = selectedRun?.id === r.id;
                    const successCount = r.passedCases;
                    const total = r.totalCases;
                    return (
                      <button
                        key={r.id}
                        onClick={() => handleSelectRun(r.id)}
                        className={`w-full text-left p-2.5 rounded-lg border transition-all ${
                          active
                            ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)]/5'
                            : 'border-[var(--border-subtle)] bg-[var(--bg-overlay)] hover:border-[var(--border-strong)]'
                        }`}
                      >
                        <div className="flex items-center justify-between text-3xs font-bold text-[var(--text-tertiary)]">
                          <span>{formatDateTime(r.createdAt)}</span>
                          <span className="font-semibold lowercase">
                            {r.status === 'COMPLETED' ? `${successCount}/${total} passed` : r.status.toLowerCase()}
                          </span>
                        </div>
                        <div className="text-xs font-semibold text-[var(--text-primary)] mt-1 truncate">
                          {r.promptVersion?.prompt?.name || 'Template'} V{r.promptVersion?.version || '?'}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right Side: Execution Results Details & Matrix */}
        <div className="space-y-6 lg:col-span-8">
          {selectedRun ? (
            <Card className="bg-[var(--bg-surface)] border-[var(--border-default)]">
              {runDetailsLoading ? (
                <div className="py-24 flex items-center justify-center text-xs text-[var(--text-tertiary)]">
                  <div className="h-6 w-6 rounded-full border-2 border-[var(--accent-primary)] border-t-transparent animate-spin mr-2" />
                  Loading run logs...
                </div>
              ) : (
                <>
                  <CardHeader className="pb-4 border-b border-[var(--border-subtle)] flex flex-row items-center justify-between flex-wrap gap-4 select-none">
                    <div>
                      <div className="flex items-center gap-2">
                        <Award className="h-5 w-5 text-[var(--accent-primary)]" />
                        <CardTitle className="text-base font-bold text-[var(--text-primary)]">
                          Run: {selectedRun.promptVersion?.prompt?.name || 'Template'} V{selectedRun.promptVersion?.version || '?'}
                        </CardTitle>
                      </div>
                      <CardDescription className="text-3xs mt-1">
                        Completed at {selectedRun.completedAt ? formatDateTime(selectedRun.completedAt) : 'N/A'} • Run ID: {selectedRun.id}
                      </CardDescription>
                    </div>
                    <div>
                      {selectedRun.status === 'COMPLETED' ? (
                        <span className="inline-flex items-center gap-1 bg-[var(--success-subtle)] border border-[var(--accent-tertiary)]/20 px-2.5 py-0.5 rounded-full text-xs font-bold text-[var(--accent-tertiary)]">
                          Score: {selectedRun.passedCases} / {selectedRun.totalCases} Passed
                        </span>
                      ) : (
                        <StatusBadge status="warning" label={selectedRun.status} />
                      )}
                    </div>
                  </CardHeader>

                  <CardContent className="pt-6 space-y-6">
                    {/* Performance metrics strips */}
                    <div className="grid grid-cols-3 gap-4 select-none">
                      <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-overlay)] p-3">
                        <span className="text-3xs font-bold uppercase tracking-wider text-[var(--text-tertiary)] flex items-center gap-1">
                          <CheckCircle className="h-3 w-3 text-[var(--accent-tertiary)]" />
                          Success Ratio
                        </span>
                        <div className="text-xl font-bold text-[var(--text-primary)] mt-1.5">
                          {selectedRun.totalCases > 0 
                            ? `${Math.round((selectedRun.passedCases / selectedRun.totalCases) * 100)}%` 
                            : '0%'}
                        </div>
                      </div>

                      <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-overlay)] p-3">
                        <span className="text-3xs font-bold uppercase tracking-wider text-[var(--text-tertiary)] flex items-center gap-1">
                          <Clock className="h-3 w-3 text-[var(--accent-secondary)]" />
                          Avg Latency
                        </span>
                        <div className="text-xl font-bold text-[var(--text-primary)] mt-1.5">
                          {selectedRun.results && selectedRun.results.length > 0
                            ? formatLatency(Math.round(selectedRun.results.reduce((sum, r) => sum + (r.latencyMs || 0), 0) / selectedRun.results.length))
                            : '—'}
                        </div>
                      </div>

                      <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-overlay)] p-3">
                        <span className="text-3xs font-bold uppercase tracking-wider text-[var(--text-tertiary)] flex items-center gap-1">
                          <Coins className="h-3 w-3 text-[var(--accent-tertiary)]" />
                          Estimated Cost
                        </span>
                        <div className="text-xl font-bold text-[var(--text-primary)] mt-1.5 font-mono">
                          {selectedRun.results
                            ? formatPrecisionCost(selectedRun.results.reduce((sum, r) => sum + (r.trace?.estimatedCost || 0), 0))
                            : '—'}
                        </div>
                      </div>
                    </div>

                    {/* Results Details Matrix */}
                    <div className="space-y-3">
                      <h4 className="text-sm font-bold text-[var(--text-primary)] flex items-center gap-1 select-none">
                        <Terminal className="h-4 w-4 text-[var(--accent-secondary)]" />
                        Test Case Run Matrix
                      </h4>

                      <div className="border border-[var(--border-subtle)] rounded-xl overflow-hidden bg-[var(--bg-overlay)]">
                        <div className="overflow-x-auto">
                          <table className="w-full text-left border-collapse text-xs select-text">
                            <thead>
                              <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)] font-semibold text-[var(--text-secondary)] select-none">
                                <th className="px-4 py-2.5">Input variables</th>
                                <th className="px-4 py-2.5">Expected Target</th>
                                <th className="px-4 py-2.5">Actual Response</th>
                                <th className="px-4 py-2.5">Evaluation Status</th>
                                <th className="px-4 py-2.5 text-right">Trace link</th>
                              </tr>
                            </thead>
                            <tbody>
                              {selectedRun.results && selectedRun.results.map((result) => (
                                <tr key={result.id} className="border-b border-[var(--border-subtle)] last:border-0 hover:bg-[var(--bg-surface)] transition-all">
                                  {/* Inputs */}
                                  <td className="px-4 py-3 font-mono text-3xs text-[var(--text-secondary)] max-w-[150px] truncate">
                                    {JSON.stringify(result.input)}
                                  </td>
                                  
                                  {/* Expected */}
                                  <td className="px-4 py-3 text-[var(--text-secondary)] max-w-[150px] truncate">
                                    {result.expected || <span className="italic opacity-50">None</span>}
                                  </td>

                                  {/* Actual */}
                                  <td className="px-4 py-3 text-[var(--text-primary)] max-w-[200px] truncate">
                                    {result.actual || <span className="text-[var(--destructive)] italic font-bold">ERROR</span>}
                                  </td>

                                  {/* Status */}
                                  <td className="px-4 py-3">
                                    <div className="flex items-center gap-1.5">
                                      {result.passed ? (
                                        <span className="inline-flex items-center gap-1 text-2xs font-semibold text-[var(--accent-tertiary)]">
                                          <CheckCircle className="h-3.5 w-3.5 shrink-0" />
                                          Passed
                                        </span>
                                      ) : (
                                        <span className="inline-flex items-center gap-1 text-2xs font-semibold text-[var(--destructive)]">
                                          <XCircle className="h-3.5 w-3.5 shrink-0" />
                                          Failed
                                        </span>
                                      )}
                                      
                                      {/* Mini score badge */}
                                      {result.scores && Object.entries(result.scores).map(([type, score]) => (
                                        <span key={type} className="text-3xs bg-[var(--bg-elevated)] border border-[var(--border-subtle)] rounded px-1 text-[var(--text-tertiary)] select-none">
                                          {type.substring(0, 5)}: {Number(score).toFixed(2)}
                                        </span>
                                      ))}
                                    </div>
                                  </td>

                                  {/* Trace Link */}
                                  <td className="px-4 py-3 text-right">
                                    {result.traceId ? (
                                      <Link 
                                        href={`/traces/${result.traceId}`}
                                        className="text-[var(--accent-electric)] hover:underline inline-flex items-center gap-0.5 text-2xs font-bold select-none"
                                      >
                                        Inspect
                                        <ExternalLink className="h-2.5 w-2.5" />
                                      </Link>
                                    ) : (
                                      <span className="text-[var(--text-tertiary)] text-2xs select-none">—</span>
                                    )}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </>
              )}
            </Card>
          ) : (
            <Card className="bg-[var(--bg-surface)] border-[var(--border-default)] select-none">
              <CardContent className="h-96 flex flex-col items-center justify-center text-center p-8 border border-dashed border-[var(--border-default)] rounded-xl m-6 bg-[var(--bg-base)]">
                <Award className="h-10 w-10 text-[var(--text-tertiary)] mb-3 animate-pulse" />
                <h3 className="text-base font-semibold text-[var(--text-secondary)]">No Evaluation Selected</h3>
                <p className="text-xs text-[var(--text-tertiary)] mt-1.5 max-w-sm">
                  Select a past run from the history sidebar, or trigger a new worker job to generate metrics comparisons.
                </p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
