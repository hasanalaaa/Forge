/* eslint-disable @typescript-eslint/no-explicit-any */
'use client';

import * as React from 'react';
import { 
  GitCompare, 
  Activity, 
  Award, 
  Clock, 
  Coins, 
  Sparkles,
  Database,
  Info,
  TrendingUp
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { DatasetUpload } from '../evaluations/DatasetUpload';
import { toast } from 'sonner';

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

interface ABTestResultRow {
  input: Record<string, string>;
  actual: string;
  error: string | null;
  latencyMs: number;
  cost: number;
  bleu: number;
  rouge: number;
  semantic: number;
}

interface ABTest {
  id: string;
  name: string;
  description: string | null;
  status: 'PENDING' | 'RUNNING' | 'COMPLETED' | 'CANCELLED';
  versionA: { version: number; prompt: { name: string } };
  versionB: { version: number; prompt: { name: string } };
  resultsA: ABTestResultRow[] | null;
  resultsB: ABTestResultRow[] | null;
  datasetRows?: any[] | null;
  createdAt: string;
  completedAt: string | null;
}

interface ABTestingViewProps {
  prompts: Prompt[];
  workspaceId: string;
  initialTests: ABTest[];
}

const defaultModels = [
  { provider: 'OPENAI', model: 'gpt-4o', label: 'OpenAI GPT-4o' },
  { provider: 'OPENAI', model: 'gpt-4o-mini', label: 'OpenAI GPT-4o Mini' },
  { provider: 'ANTHROPIC', model: 'claude-3-5-sonnet-20241022', label: 'Anthropic Claude 3.5 Sonnet' },
  { provider: 'GOOGLE', model: 'gemini-1.5-pro', label: 'Google Gemini 1.5 Pro' },
  { provider: 'GROQ', model: 'llama3-70b-8192', label: 'Groq Llama 3 70B' },
  { provider: 'OLLAMA', model: 'llama3', label: 'Ollama Llama 3 (Local)' },
];

export function ABTestingView({ prompts, workspaceId, initialTests }: ABTestingViewProps) {
  const [testsList, setTestsList] = React.useState<ABTest[]>(initialTests);
  const [selectedTest, setSelectedTest] = React.useState<ABTest | null>(null);
  
  // Launcher Form State
  const [name, setName] = React.useState('');
  const [description, setDescription] = React.useState('');
  const [selectedPromptId, setSelectedPromptId] = React.useState('');
  const [versionAId, setVersionAId] = React.useState('');
  const [versionBId, setVersionBId] = React.useState('');
  const [datasetRows, setDatasetRows] = React.useState<any[]>([]);
  const [selectedModelIdx, setSelectedModelIdx] = React.useState('0');
  
  const [loading, setLoading] = React.useState(false);
  const [activeTestId, setActiveTestId] = React.useState<string | null>(null);

  // Auto-select first prompt and versions
  React.useEffect(() => {
    if (prompts.length > 0) {
      const firstPrompt = prompts[0]!;
      setSelectedPromptId(firstPrompt.id);
      if (firstPrompt.versions.length > 0) {
        setVersionAId(firstPrompt.versions[0]!.id);
        if (firstPrompt.versions.length > 1) {
          setVersionBId(firstPrompt.versions[1]!.id);
        } else {
          setVersionBId(firstPrompt.versions[0]!.id);
        }
      }
    }
  }, [prompts]);

  const handlePromptChange = (id: string) => {
    setSelectedPromptId(id);
    const p = prompts.find((x) => x.id === id);
    if (p && p.versions.length > 0) {
      setVersionAId(p.versions[0]!.id);
      setVersionBId(p.versions[1]?.id || p.versions[0]!.id);
    } else {
      setVersionAId('');
      setVersionBId('');
    }
  };

  const activePrompt = prompts.find((p) => p.id === selectedPromptId);

  const handleLaunchTest = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!name.trim()) {
      toast.error('Please enter a name for the comparison test.');
      return;
    }
    if (datasetRows.length === 0) {
      toast.error('Please upload a test dataset.');
      return;
    }
    if (versionAId === versionBId) {
      toast.warning('Variant A and Variant B must be different versions to run comparisons.');
      return;
    }

    setLoading(true);
    const modelConfig = defaultModels[Number(selectedModelIdx)]!;

    try {
      const res = await fetch('/api/ab-testing', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          description,
          versionAId,
          versionBId,
          datasetRows,
          model: modelConfig.model,
          provider: modelConfig.provider,
          workspaceId,
        }),
      });

      if (!res.ok) throw new Error('Failed to create A/B test run');
      const test = await res.json();
      
      setActiveTestId(test.id);
      toast.success('A/B Test job enqueued successfully!');
      
      // Reset form
      setName('');
      setDescription('');
    } catch (err: any) {
      toast.error(err.message || 'Failed to start A/B test.');
    } finally {
      setLoading(false);
    }
  };

  // Poll active test status
  React.useEffect(() => {
    if (!activeTestId) return;

    let active = true;
    const interval = setInterval(async () => {
      try {
        const res = await fetch(`/api/ab-testing/status/${activeTestId}`);
        if (!res.ok) throw new Error('Status check failed');
        const data = await res.json();

        if (!active) return;

        if (data.status === 'COMPLETED') {
          clearInterval(interval);
          setActiveTestId(null);
          setTestsList((prev) => [data, ...prev]);
          setSelectedTest(data);
          toast.success('A/B test run successfully completed!');
        } else if (data.status === 'CANCELLED') {
          clearInterval(interval);
          setActiveTestId(null);
          toast.error('A/B test run was cancelled.');
        }
      } catch (err) {
        console.error('[ab:poll] Polling error:', err);
      }
    }, 2000);

    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [activeTestId]);

  const handleSelectTest = async (testId: string) => {
    try {
      const res = await fetch(`/api/ab-testing/status/${testId}`);
      if (res.ok) {
        const data = await res.json();
        setSelectedTest(data);
      }
    } catch (err) {
      console.error('[ab:select] Failed to fetch test detail:', err);
    }
  };

  const formatPrecisionCost = (cost: number | null): string => {
    if (cost === null || cost === undefined || cost === 0) return '$0.000000';
    if (cost < 0.01) return `$${cost.toFixed(6)}`;
    return `$${cost.toFixed(4)}`;
  };

  // Compute comparisons stats if results are available
  const stats = React.useMemo(() => {
    if (!selectedTest || !selectedTest.resultsA || !selectedTest.resultsB) return null;
    const a = selectedTest.resultsA;
    const b = selectedTest.resultsB;
    const len = a.length;

    if (len === 0) return null;

    const avgLatA = a.reduce((sum, r) => sum + r.latencyMs, 0) / len;
    const avgLatB = b.reduce((sum, r) => sum + r.latencyMs, 0) / len;

    const totalCostA = a.reduce((sum, r) => sum + r.cost, 0);
    const totalCostB = b.reduce((sum, r) => sum + r.cost, 0);

    const avgSemA = a.reduce((sum, r) => sum + r.semantic, 0) / len;
    const avgSemB = b.reduce((sum, r) => sum + r.semantic, 0) / len;

    // Win rates count based on higher semantic similarity per row
    let winsA = 0;
    let winsB = 0;
    let ties = 0;

    for (let i = 0; i < len; i++) {
      const semA = a[i]?.semantic ?? 0;
      const semB = b[i]?.semantic ?? 0;
      if (semA > semB) winsA++;
      else if (semB > semA) winsB++;
      else ties++;
    }

    const winRateA = Math.round((winsA / len) * 100);
    const winRateB = Math.round((winsB / len) * 100);

    return {
      avgLatencyA: Math.round(avgLatA),
      avgLatencyB: Math.round(avgLatB),
      totalCostA,
      totalCostB,
      avgSemanticA: Number(avgSemA.toFixed(4)),
      avgSemanticB: Number(avgSemB.toFixed(4)),
      winRateA,
      winRateB,
      winsA,
      winsB,
      ties,
    };
  }, [selectedTest]);

  return (
    <div className="space-y-6">
      {/* Title block */}
      <div className="flex flex-col gap-1 select-none">
        <h1 className="text-3xl font-bold tracking-tight text-[var(--text-primary)]">
          A/B Variant Testing
        </h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Launch side-by-side prompt engineering tests and measure latency, cost, and semantic score differentials.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left Side: Setup Launcher & Past Comparison List */}
        <div className="space-y-6 lg:col-span-4">
          <Card className="bg-[var(--bg-surface)] border-[var(--border-default)]">
            <CardHeader className="pb-3 select-none">
              <CardTitle className="text-sm font-bold text-[var(--text-primary)] flex items-center gap-2">
                <GitCompare className="h-4 w-4 text-[var(--accent-primary)]" />
                Configure Comparison Test
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {activeTestId ? (
                <div className="flex flex-col items-center justify-center py-10 border border-dashed border-[var(--border-default)] rounded-xl bg-[var(--bg-overlay)] text-center p-6 select-none">
                  <div className="h-8 w-8 rounded-full border-2 border-[var(--accent-primary)] border-t-transparent animate-spin mb-3.5" />
                  <h4 className="text-xs font-semibold text-[var(--text-primary)]">A/B Testing Runner Running...</h4>
                  <p className="text-3xs text-[var(--text-tertiary)] mt-1.5 max-w-xs">
                    Evaluating prompt Variant A and Variant B side-by-side against dataset rows.
                  </p>
                </div>
              ) : (
                <form onSubmit={handleLaunchTest} className="space-y-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="test-name" className="text-3xs uppercase tracking-wider font-bold text-[var(--text-secondary)]">
                      Test Comparison Name
                    </Label>
                    <Input
                      id="test-name"
                      placeholder="e.g. V1 vs V2 Summarizer Comparison"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="bg-[var(--bg-overlay)] border-[var(--border-default)]"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-3xs uppercase tracking-wider font-bold text-[var(--text-secondary)]">
                      Choose Prompt Template
                    </Label>
                    <Select value={selectedPromptId} onValueChange={(val) => { if (val !== null) handlePromptChange(val); }}>
                      <SelectTrigger className="bg-[var(--bg-overlay)] border-[var(--border-default)]">
                        <SelectValue placeholder="Select template" />
                      </SelectTrigger>
                      <SelectContent className="bg-[var(--bg-surface)] border-[var(--border-default)] text-xs">
                        {prompts.map((p) => (
                          <SelectItem key={p.id} value={p.id} className="hover:bg-[var(--bg-overlay)]">
                            {p.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label className="text-3xs uppercase tracking-wider font-bold text-[var(--text-secondary)]">
                        Variant A
                      </Label>
                      <Select value={versionAId} onValueChange={(val) => { if (val !== null) setVersionAId(val); }}>
                        <SelectTrigger className="bg-[var(--bg-overlay)] border-[var(--border-default)]">
                          <SelectValue placeholder="Choose V(A)" />
                        </SelectTrigger>
                        <SelectContent className="bg-[var(--bg-surface)] border-[var(--border-default)] text-xs">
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
                        Variant B
                      </Label>
                      <Select value={versionBId} onValueChange={(val) => { if (val !== null) setVersionBId(val); }}>
                        <SelectTrigger className="bg-[var(--bg-overlay)] border-[var(--border-default)]">
                          <SelectValue placeholder="Choose V(B)" />
                        </SelectTrigger>
                        <SelectContent className="bg-[var(--bg-surface)] border-[var(--border-default)] text-xs">
                          {activePrompt?.versions.map((v) => (
                            <SelectItem key={v.id} value={v.id} className="hover:bg-[var(--bg-overlay)]">
                              Version {v.version}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-3xs uppercase tracking-wider font-bold text-[var(--text-secondary)]">
                      Target Model
                    </Label>
                    <Select value={selectedModelIdx} onValueChange={(val) => { if (val !== null) setSelectedModelIdx(val); }}>
                      <SelectTrigger className="bg-[var(--bg-overlay)] border-[var(--border-default)]">
                        <SelectValue placeholder="Choose model" />
                      </SelectTrigger>
                      <SelectContent className="bg-[var(--bg-surface)] border-[var(--border-default)] text-xs">
                        {defaultModels.map((m, idx) => (
                          <SelectItem key={idx} value={String(idx)} className="hover:bg-[var(--bg-overlay)]">
                            {m.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Dataset upload */}
                  <div className="space-y-1.5">
                    <Label className="text-3xs uppercase tracking-wider font-bold text-[var(--text-secondary)]">
                      Test Dataset
                    </Label>
                    <DatasetUpload onDatasetParsed={setDatasetRows} />
                  </div>

                  <Button
                    type="submit"
                    disabled={loading || prompts.length === 0 || datasetRows.length === 0}
                    className="w-full bg-[var(--accent-primary)] hover:bg-[var(--accent-hover)] text-white font-semibold shadow-glow-accent"
                  >
                    Launch Comparison Run
                  </Button>
                </form>
              )}
            </CardContent>
          </Card>

          {/* Past Comparisons List */}
          <Card className="bg-[var(--bg-surface)] border-[var(--border-default)]">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-bold text-[var(--text-primary)] flex items-center gap-1.5 select-none">
                <Activity className="h-4 w-4 text-[var(--accent-tertiary)]" />
                Comparison Runs History
              </CardTitle>
            </CardHeader>
            <CardContent className="px-2 pb-2">
              {testsList.length === 0 ? (
                <div className="py-8 text-center text-xs text-[var(--text-tertiary)] italic select-none">
                  No A/B variant runs recorded yet.
                </div>
              ) : (
                <div className="space-y-1.5 max-h-[260px] overflow-y-auto pr-1">
                  {testsList.map((t) => {
                    const active = selectedTest?.id === t.id;
                    const date = new Date(t.createdAt).toLocaleDateString();
                    return (
                      <button
                        key={t.id}
                        onClick={() => handleSelectTest(t.id)}
                        className={`w-full text-left p-2.5 rounded-lg border transition-all ${
                          active
                            ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)]/5'
                            : 'border-[var(--border-subtle)] bg-[var(--bg-overlay)] hover:border-[var(--border-strong)]'
                        }`}
                      >
                        <div className="flex items-center justify-between text-3xs font-bold text-[var(--text-tertiary)]">
                          <span>{date}</span>
                          <span className="font-semibold uppercase text-3xs tracking-wider">
                            {t.status}
                          </span>
                        </div>
                        <div className="text-xs font-semibold text-[var(--text-primary)] mt-1 truncate">
                          {t.name}
                        </div>
                        <div className="text-3xs text-[var(--text-secondary)] mt-0.5 font-medium truncate">
                          Comparing V{t.versionA.version} vs V{t.versionB.version}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right Side: Side-by-side comparison matrices */}
        <div className="space-y-6 lg:col-span-8">
          {selectedTest && stats ? (
            <Card className="bg-[var(--bg-surface)] border-[var(--border-default)]">
              <CardHeader className="pb-4 border-b border-[var(--border-subtle)] flex flex-row items-center justify-between flex-wrap gap-4 select-none">
                <div>
                  <div className="flex items-center gap-2">
                    <Award className="h-5 w-5 text-[var(--accent-primary)]" />
                    <CardTitle className="text-base font-bold text-[var(--text-primary)]">
                      {selectedTest.name}
                    </CardTitle>
                  </div>
                  <CardDescription className="text-3xs mt-1">
                    Template: {selectedTest.versionA.prompt.name} • Comparing Version {selectedTest.versionA.version} (A) vs Version {selectedTest.versionB.version} (B)
                  </CardDescription>
                </div>
              </CardHeader>

              <CardContent className="pt-6 space-y-6">
                {/* Statistical Win Rates Grid */}
                <div className="grid grid-cols-3 gap-4 text-center select-none">
                  {/* Semantic similarity */}
                  <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-overlay)] p-3.5 space-y-2 relative overflow-hidden">
                    <div className="absolute top-0 left-0 right-0 h-1 bg-[var(--accent-primary)]" />
                    <span className="text-3xs font-bold uppercase tracking-wider text-[var(--text-tertiary)] flex items-center justify-center gap-1">
                      <Sparkles className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                      Semantic Score
                    </span>
                    <div className="flex items-baseline justify-center gap-2 mt-1">
                      <div className="flex flex-col">
                        <span className="text-lg font-bold text-[var(--text-primary)]">{stats.avgSemanticA}</span>
                        <span className="text-3xs text-[var(--text-tertiary)] font-semibold">Variant A</span>
                      </div>
                      <span className="text-[var(--text-tertiary)] text-xs font-semibold">vs</span>
                      <div className="flex flex-col">
                        <span className="text-lg font-bold text-[var(--text-primary)]">{stats.avgSemanticB}</span>
                        <span className="text-3xs text-[var(--text-tertiary)] font-semibold">Variant B</span>
                      </div>
                    </div>
                    {stats.avgSemanticA !== stats.avgSemanticB && (
                      <div className="text-3xs text-[var(--accent-tertiary)] font-bold uppercase tracking-wider flex items-center justify-center gap-0.5 mt-2 select-none">
                        <TrendingUp className="h-3 w-3" />
                        Variant {stats.avgSemanticA > stats.avgSemanticB ? 'A' : 'B'} is stronger
                      </div>
                    )}
                  </div>

                  {/* Latency Comparison */}
                  <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-overlay)] p-3.5 space-y-2 relative overflow-hidden">
                    <div className="absolute top-0 left-0 right-0 h-1 bg-[var(--accent-secondary)]" />
                    <span className="text-3xs font-bold uppercase tracking-wider text-[var(--text-tertiary)] flex items-center justify-center gap-1">
                      <Clock className="h-3.5 w-3.5 text-[var(--accent-secondary)]" />
                      Average Latency
                    </span>
                    <div className="flex items-baseline justify-center gap-2 mt-1">
                      <div className="flex flex-col">
                        <span className="text-lg font-bold text-[var(--text-primary)]">{stats.avgLatencyA}ms</span>
                        <span className="text-3xs text-[var(--text-tertiary)] font-semibold">Variant A</span>
                      </div>
                      <span className="text-[var(--text-tertiary)] text-xs font-semibold">vs</span>
                      <div className="flex flex-col">
                        <span className="text-lg font-bold text-[var(--text-primary)]">{stats.avgLatencyB}ms</span>
                        <span className="text-3xs text-[var(--text-tertiary)] font-semibold">Variant B</span>
                      </div>
                    </div>
                    {stats.avgLatencyA !== stats.avgLatencyB && (
                      <div className="text-3xs text-[var(--accent-secondary)] font-bold uppercase tracking-wider flex items-center justify-center gap-0.5 mt-2 select-none">
                        Variant {stats.avgLatencyA < stats.avgLatencyB ? 'A' : 'B'} is {Math.round(Math.abs(stats.avgLatencyA - stats.avgLatencyB) / Math.max(stats.avgLatencyA, stats.avgLatencyB) * 100)}% faster
                      </div>
                    )}
                  </div>

                  {/* Cost Comparison */}
                  <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-overlay)] p-3.5 space-y-2 relative overflow-hidden">
                    <div className="absolute top-0 left-0 right-0 h-1 bg-[var(--accent-tertiary)]" />
                    <span className="text-3xs font-bold uppercase tracking-wider text-[var(--text-tertiary)] flex items-center justify-center gap-1">
                      <Coins className="h-3.5 w-3.5 text-[var(--accent-tertiary)]" />
                      Total Run Cost
                    </span>
                    <div className="flex flex-col items-center mt-1">
                      <div className="text-xs font-semibold text-[var(--text-primary)] font-mono">
                        A: {formatPrecisionCost(stats.totalCostA)}
                      </div>
                      <div className="text-xs font-semibold text-[var(--text-primary)] font-mono mt-0.5">
                        B: {formatPrecisionCost(stats.totalCostB)}
                      </div>
                    </div>
                    {stats.totalCostA !== stats.totalCostB && (
                      <div className="text-3xs text-[var(--accent-tertiary)] font-bold uppercase tracking-wider flex items-center justify-center gap-0.5 mt-1.5 select-none">
                        Variant {stats.totalCostA < stats.totalCostB ? 'A' : 'B'} is cheaper
                      </div>
                    )}
                  </div>
                </div>

                {/* Win Rates summary card */}
                <Card className="bg-[var(--bg-overlay)] border-[var(--border-subtle)] p-4 select-none">
                  <div className="flex items-center gap-2">
                    <Info className="h-4.5 w-4.5 text-[var(--accent-electric)]" />
                    <h5 className="text-xs font-bold text-[var(--text-primary)] uppercase tracking-wide">
                      Variant Win-Rate Summary
                    </h5>
                  </div>
                  <div className="mt-3 flex items-center justify-between text-xs font-semibold text-[var(--text-secondary)]">
                    <span>Variant A Wins: {stats.winsA} cases ({stats.winRateA}%)</span>
                    <span>Variant B Wins: {stats.winsB} cases ({stats.winRateB}%)</span>
                  </div>
                  {/* Progress bar representing splits */}
                  <div className="w-full bg-[var(--border-subtle)] h-2 rounded-full overflow-hidden mt-2 flex border border-[var(--border-default)]">
                    <div className="bg-[var(--accent-primary)] h-full" style={{ width: `${stats.winRateA}%` }} />
                    <div className="bg-[var(--border-subtle)] h-full" style={{ width: `${100 - stats.winRateA - stats.winRateB}%` }} />
                    <div className="bg-[var(--accent-tertiary)] h-full" style={{ width: `${stats.winRateB}%` }} />
                  </div>
                </Card>

                {/* Side-by-Side outputs matrix list */}
                <div className="space-y-4">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--text-tertiary)] flex items-center gap-1 select-none">
                    <Database className="h-4 w-4" />
                    Comparative Test Cases Matrix
                  </h4>

                  <div className="space-y-4 max-h-[600px] overflow-y-auto pr-1">
                    {selectedTest.resultsA && selectedTest.resultsA.map((rowA, idx) => {
                      const rowB = selectedTest.resultsB![idx]!;
                      return (
                        <div key={idx} className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-overlay)] overflow-hidden">
                          {/* Case Header */}
                          <div className="bg-[var(--bg-elevated)] border-b border-[var(--border-subtle)] p-3 text-3xs font-mono font-bold text-[var(--text-secondary)] flex items-center justify-between flex-wrap gap-2 select-text">
                            <span>Input: {JSON.stringify(rowA.input)}</span>
                            {selectedTest.datasetRows && (
                              <span className="text-[var(--text-tertiary)]">
                                Expected: {selectedTest.datasetRows[idx]?.expected || '—'}
                              </span>
                            )}
                          </div>

                          {/* Split output response box */}
                          <div className="grid md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-[var(--border-subtle)] text-xs">
                            {/* Variant A output */}
                            <div className="p-4 space-y-2">
                              <div className="flex items-center justify-between select-none">
                                <span className="font-bold text-[var(--accent-primary)] text-3xs uppercase tracking-wider">
                                  Variant A (V{selectedTest.versionA.version}) Output
                                </span>
                                <div className="flex items-center gap-2 font-mono text-3xs text-[var(--text-tertiary)]">
                                  <span>{rowA.latencyMs}ms</span>
                                  <span>•</span>
                                  <span>Sem: {rowA.semantic}</span>
                                </div>
                              </div>
                              <div className="font-mono text-xs leading-relaxed text-[var(--text-primary)] select-text max-h-40 overflow-y-auto whitespace-pre-wrap">
                                {rowA.actual || <span className="text-[var(--destructive)] font-bold italic">ERROR: {rowA.error}</span>}
                              </div>
                            </div>

                            {/* Variant B output */}
                            <div className="p-4 space-y-2">
                              <div className="flex items-center justify-between select-none">
                                <span className="font-bold text-[var(--accent-tertiary)] text-3xs uppercase tracking-wider">
                                  Variant B (V{selectedTest.versionB.version}) Output
                                </span>
                                <div className="flex items-center gap-2 font-mono text-3xs text-[var(--text-tertiary)]">
                                  <span>{rowB.latencyMs}ms</span>
                                  <span>•</span>
                                  <span>Sem: {rowB.semantic}</span>
                                </div>
                              </div>
                              <div className="font-mono text-xs leading-relaxed text-[var(--text-primary)] select-text max-h-40 overflow-y-auto whitespace-pre-wrap">
                                {rowB.actual || <span className="text-[var(--destructive)] font-bold italic">ERROR: {rowB.error}</span>}
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </CardContent>
            </Card>
          ) : (
            <Card className="bg-[var(--bg-surface)] border-[var(--border-default)] select-none">
              <CardContent className="h-96 flex flex-col items-center justify-center text-center p-8 border border-dashed border-[var(--border-default)] rounded-xl m-6 bg-[var(--bg-base)]">
                <GitCompare className="h-10 w-10 text-[var(--text-tertiary)] mb-3 animate-pulse" />
                <h3 className="text-base font-semibold text-[var(--text-secondary)]">No Comparison Selected</h3>
                <p className="text-xs text-[var(--text-tertiary)] mt-1.5 max-w-sm">
                  Configure and launch a new side-by-side variant run, or select a completed test run from the history sidebar.
                </p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
