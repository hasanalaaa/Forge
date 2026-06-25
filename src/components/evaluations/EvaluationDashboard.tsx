/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-unused-vars */
'use client';

import * as React from 'react';
import { 
  CheckSquare, 
  Plus, 
  ChevronRight, 
  FolderGit2, 
  SlidersHorizontal,
  X
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { DatasetUpload } from './DatasetUpload';
import { toast } from 'sonner';
import { useRouter } from 'next/navigation';
import { JudgeType } from '@prisma/client';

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

interface Suite {
  id: string;
  name: string;
  description: string | null;
  datasetRows: any;
  judges: any;
  runs: any[];
}

interface EvaluationDashboardProps {
  initialSuites: Suite[];
  prompts: Prompt[];
  workspaceId: string;
  onSelectSuite: (suite: Suite) => void;
}

export function EvaluationDashboard({ initialSuites, prompts, workspaceId, onSelectSuite }: EvaluationDashboardProps) {
  const router = useRouter();
  const [suites, setSuites] = React.useState<Suite[]>(initialSuites);
  
  // Dialog Open state
  const [open, setOpen] = React.useState(false);
  const [loading, setLoading] = React.useState(false);

  // New Suite Form State
  const [name, setName] = React.useState('');
  const [description, setDescription] = React.useState('');
  const [datasetRows, setDatasetRows] = React.useState<any[]>([]);
  
  // Active Judges configuration state
  const [activeJudges, setActiveJudges] = React.useState<Array<{ type: JudgeType; config: any }>>([]);

  const handleAddJudge = (typeStr: string) => {
    const type = typeStr as JudgeType;
    if (activeJudges.some((j) => j.type === type)) {
      toast.warning('Judge type is already added to this suite.');
      return;
    }

    let defaultConfig = {};
    switch (type) {
      case JudgeType.EXACT_MATCH:
      case JudgeType.CONTAINS:
        defaultConfig = { caseSensitive: true };
        break;
      case JudgeType.REGEX:
        defaultConfig = { pattern: '', flags: 'i' };
        break;
      case JudgeType.JSON_SCHEMA:
        defaultConfig = { schema: '' };
        break;
      case JudgeType.BLEU:
      case JudgeType.ROUGE:
      case JudgeType.SEMANTIC_SIMILARITY:
        defaultConfig = { threshold: 0.5 };
        break;
      case JudgeType.LATENCY_THRESHOLD:
        defaultConfig = { maxLatencyMs: 2000 };
        break;
      case JudgeType.COST_THRESHOLD:
        defaultConfig = { maxCost: 0.05 };
        break;
      case JudgeType.LLM_JUDGE:
        defaultConfig = { rubric: '', model: 'gpt-4o-mini', provider: 'OPENAI' };
        break;
    }

    setActiveJudges((prev) => [...prev, { type, config: defaultConfig }]);
  };

  const handleRemoveJudge = (idx: number) => {
    setActiveJudges((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleJudgeConfigChange = (idx: number, key: string, value: any) => {
    setActiveJudges((prev) => {
      const copy = [...prev];
      copy[idx] = {
        ...copy[idx]!,
        config: {
          ...copy[idx]!.config,
          [key]: value,
        },
      };
      return copy;
    });
  };

  const handleCreateSuite = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!name.trim()) {
      toast.error('Please enter a suite name.');
      return;
    }

    if (datasetRows.length === 0) {
      toast.error('Please upload a valid CSV or JSONL test dataset.');
      return;
    }

    if (activeJudges.length === 0) {
      toast.error('Please configure at least one evaluation judge.');
      return;
    }

    // Check configuration parameters
    for (const judge of activeJudges) {
      if (judge.type === JudgeType.REGEX && !judge.config.pattern) {
        toast.error('Please configure regex pattern.');
        return;
      }
      if (judge.type === JudgeType.LLM_JUDGE && !judge.config.rubric) {
        toast.error('Please enter evaluation rubric for LLM Judge.');
        return;
      }
    }

    setLoading(true);
    try {
      const res = await fetch('/api/evaluations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          description,
          datasetRows,
          judges: activeJudges,
          workspaceId,
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to create evaluation suite.');
      }

      const newSuite = await res.json();
      setSuites((prev) => [newSuite, ...prev]);
      
      toast.success('Evaluation suite successfully created!');
      setOpen(false);
      
      // Reset State
      setName('');
      setDescription('');
      setDatasetRows([]);
      setActiveJudges([]);
      
      router.refresh();
    } catch (err: any) {
      toast.error(err.message || 'Failed to create suite.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Title & Action */}
      <div className="flex items-center justify-between select-none">
        <div className="flex flex-col gap-1">
          <h1 className="text-3xl font-bold tracking-tight text-[var(--text-primary)] flex items-center gap-2">
            Evaluations Dashboard
          </h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Run programmatic testing suites with mathematical constraints and LLM judges.
          </p>
        </div>

        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger render={<Button className="bg-[var(--accent-primary)] hover:bg-[var(--accent-hover)] text-white font-medium shadow-glow-accent select-none" />}>
            <Plus className="mr-1.5 h-4 w-4" />
            Create Suite
          </DialogTrigger>

          <DialogContent className="max-w-3xl max-h-[85vh] overflow-y-auto bg-[var(--bg-surface)] border-[var(--border-default)] rounded-xl shadow-modal p-6">
            <form onSubmit={handleCreateSuite} className="space-y-6">
              <DialogHeader>
                <DialogTitle className="text-lg font-bold text-[var(--text-primary)]">
                  Create Evaluation Suite
                </DialogTitle>
                <DialogDescription className="text-xs text-[var(--text-secondary)]">
                  Configure evaluation constraints and upload a ground-truth dataset to run offline workers.
                </DialogDescription>
              </DialogHeader>

              {/* Basic Fields */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="suite-name" className="text-xs font-semibold">Suite Name</Label>
                  <Input
                    id="suite-name"
                    placeholder="e.g. SQL Agent Accuracy Evaluation"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="bg-[var(--bg-overlay)] border-[var(--border-default)] focus:border-[var(--border-strong)]"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="suite-description" className="text-xs font-semibold">Description</Label>
                  <Input
                    id="suite-description"
                    placeholder="Brief description of the test objectives"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="bg-[var(--bg-overlay)] border-[var(--border-default)]"
                  />
                </div>
              </div>

              {/* Dataset Upload Component */}
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Test Dataset Upload</Label>
                <DatasetUpload onDatasetParsed={setDatasetRows} />
              </div>

              {/* Judges Configuration */}
              <div className="space-y-4">
                <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-2 select-none">
                  <Label className="text-xs font-semibold flex items-center gap-1.5">
                    <SlidersHorizontal className="h-4 w-4 text-[var(--accent-secondary)]" />
                    Configure Judges ({activeJudges.length})
                  </Label>
                  <Select onValueChange={(val: any) => { if (val) handleAddJudge(val); }}>
                    <SelectTrigger className="w-48 bg-[var(--bg-overlay)] border-[var(--border-default)] text-xs h-8">
                      <SelectValue placeholder="Add Judge" />
                    </SelectTrigger>
                    <SelectContent className="bg-[var(--bg-surface)] border-[var(--border-default)]">
                      {Object.keys(JudgeType).map((type) => (
                        <SelectItem key={type} value={type} className="hover:bg-[var(--bg-overlay)] text-xs">
                          {type}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {activeJudges.length === 0 ? (
                  <div className="text-center py-6 border border-dashed border-[var(--border-default)] rounded-xl bg-[var(--bg-overlay)] text-xs text-[var(--text-tertiary)] italic select-none">
                    No judges added. Choose a judge metric from the dropdown.
                  </div>
                ) : (
                  <div className="space-y-4">
                    {activeJudges.map((judge, idx) => (
                      <div key={idx} className="relative rounded-xl border border-[var(--border-default)] bg-[var(--bg-overlay)] p-4 space-y-3">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleRemoveJudge(idx)}
                          className="absolute top-2.5 right-3 text-[var(--text-secondary)] hover:text-[var(--destructive)] hover:bg-[var(--destructive-subtle)]/10 h-7 w-7 rounded-lg"
                        >
                          <X className="h-4 w-4" />
                        </Button>

                        <div className="flex items-center gap-2 select-none">
                          <span className="text-xs font-bold uppercase tracking-wider text-[var(--accent-secondary)]">
                            {judge.type}
                          </span>
                        </div>

                        {/* Parameter Form Fields based on type */}
                        <div className="grid gap-3 text-xs sm:grid-cols-2">
                          {(judge.type === JudgeType.EXACT_MATCH || judge.type === JudgeType.CONTAINS) && (
                            <div className="flex items-center gap-2 mt-2">
                              <input
                                type="checkbox"
                                id={`judge-case-${idx}`}
                                checked={judge.config.caseSensitive}
                                onChange={(e) => handleJudgeConfigChange(idx, 'caseSensitive', e.target.checked)}
                                className="h-4 w-4 rounded border-[var(--border-default)]"
                              />
                              <Label htmlFor={`judge-case-${idx}`} className="text-xs">Case Sensitive</Label>
                            </div>
                          )}

                          {judge.type === JudgeType.REGEX && (
                            <>
                              <div className="space-y-1">
                                <Label className="text-3xs font-bold">Regex Pattern</Label>
                                <Input
                                  placeholder="e.g. ^SUCCESS$"
                                  value={judge.config.pattern}
                                  onChange={(e) => handleJudgeConfigChange(idx, 'pattern', e.target.value)}
                                  className="h-8 bg-[var(--bg-surface)] text-xs"
                                />
                              </div>
                              <div className="space-y-1">
                                <Label className="text-3xs font-bold">Regex Flags</Label>
                                <Input
                                  placeholder="e.g. i, g, m"
                                  value={judge.config.flags}
                                  onChange={(e) => handleJudgeConfigChange(idx, 'flags', e.target.value)}
                                  className="h-8 bg-[var(--bg-surface)] text-xs"
                                />
                              </div>
                            </>
                          )}

                          {judge.type === JudgeType.JSON_SCHEMA && (
                            <div className="space-y-1 sm:col-span-2">
                              <Label className="text-3xs font-bold">Target Keys Schema (Optional JSON structure)</Label>
                              <Textarea
                                placeholder='e.g. { "required": ["status", "data"] }'
                                value={judge.config.schema}
                                onChange={(e) => handleJudgeConfigChange(idx, 'schema', e.target.value)}
                                className="min-h-16 bg-[var(--bg-surface)] text-xs font-mono"
                              />
                            </div>
                          )}

                          {(judge.type === JudgeType.BLEU || 
                            judge.type === JudgeType.ROUGE || 
                            judge.type === JudgeType.SEMANTIC_SIMILARITY) && (
                            <div className="space-y-1">
                              <Label className="text-3xs font-bold">Evaluation Score Threshold (0.0 to 1.0)</Label>
                              <Input
                                type="number"
                                step="0.1"
                                min="0"
                                max="1"
                                value={judge.config.threshold}
                                onChange={(e) => handleJudgeConfigChange(idx, 'threshold', parseFloat(e.target.value) || 0)}
                                className="h-8 bg-[var(--bg-surface)] text-xs"
                              />
                            </div>
                          )}

                          {judge.type === JudgeType.LATENCY_THRESHOLD && (
                            <div className="space-y-1">
                              <Label className="text-3xs font-bold">Max Allowed Latency (ms)</Label>
                              <Input
                                type="number"
                                value={judge.config.maxLatencyMs}
                                onChange={(e) => handleJudgeConfigChange(idx, 'maxLatencyMs', parseInt(e.target.value) || 2000)}
                                className="h-8 bg-[var(--bg-surface)] text-xs"
                              />
                            </div>
                          )}

                          {judge.type === JudgeType.COST_THRESHOLD && (
                            <div className="space-y-1">
                              <Label className="text-3xs font-bold">Max Allowed Cost (USD)</Label>
                              <Input
                                type="number"
                                step="0.001"
                                value={judge.config.maxCost}
                                onChange={(e) => handleJudgeConfigChange(idx, 'maxCost', parseFloat(e.target.value) || 0.05)}
                                className="h-8 bg-[var(--bg-surface)] text-xs"
                              />
                            </div>
                          )}

                          {judge.type === JudgeType.LLM_JUDGE && (
                            <>
                              <div className="space-y-1 sm:col-span-2">
                                <Label className="text-3xs font-bold">Evaluation Rubric & Guidelines</Label>
                                <Textarea
                                  placeholder="Assess formatting accuracy and completeness..."
                                  value={judge.config.rubric}
                                  onChange={(e) => handleJudgeConfigChange(idx, 'rubric', e.target.value)}
                                  className="min-h-16 bg-[var(--bg-surface)] text-xs"
                                />
                              </div>
                              <div className="space-y-1">
                                <Label className="text-3xs font-bold">Judge Model</Label>
                                <Input
                                  value={judge.config.model}
                                  onChange={(e) => handleJudgeConfigChange(idx, 'model', e.target.value)}
                                  className="h-8 bg-[var(--bg-surface)] text-xs"
                                />
                              </div>
                              <div className="space-y-1">
                                <Label className="text-3xs font-bold">Judge Provider</Label>
                                <Input
                                  value={judge.config.provider}
                                  onChange={(e) => handleJudgeConfigChange(idx, 'provider', e.target.value)}
                                  className="h-8 bg-[var(--bg-surface)] text-xs"
                                />
                              </div>
                            </>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <DialogFooter className="border-t border-[var(--border-subtle)] pt-4">
                <Button
                  type="submit"
                  disabled={loading}
                  className="bg-[var(--accent-primary)] hover:bg-[var(--accent-hover)] text-white font-semibold"
                >
                  {loading ? 'Creating Suite...' : 'Save Evaluation Suite'}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Grid of Suites */}
      {suites.length === 0 ? (
        <Card className="bg-[var(--bg-surface)] border-[var(--border-default)] select-none">
          <CardContent className="h-80 flex flex-col items-center justify-center border border-dashed border-[var(--border-default)] rounded-xl m-6 bg-[var(--bg-base)] text-center p-8">
            <CheckSquare className="h-10 w-10 text-[var(--text-tertiary)] mb-3 animate-pulse" />
            <h3 className="text-base font-semibold text-[var(--text-secondary)]">No Evaluation Suites Yet</h3>
            <p className="text-xs text-[var(--text-tertiary)] mt-1.5 max-w-sm mx-auto">
              Create an evaluation suite, upload test variables in CSV/JSONL formats, and hook mathematical/AI judges to run benchmarks.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {suites.map((suite) => {
            const suiteDataset = (suite.datasetRows || []) as any[];
            const suiteJudges = (suite.judges || []) as any[];
            return (
              <button
                key={suite.id}
                onClick={() => onSelectSuite(suite)}
                className="group block text-left outline-none rounded-xl focus-ring"
              >
                <Card className="h-full bg-[var(--bg-surface)] border-[var(--border-default)] hover:border-[var(--border-strong)] transition-all duration-150 relative overflow-hidden">
                  <div className="absolute top-0 left-0 right-0 h-0.5 bg-gradient-to-r from-[var(--accent-primary)] to-[var(--accent-secondary)] opacity-0 group-hover:opacity-100 transition-opacity" />
                  
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-semibold text-[var(--text-primary)] group-hover:text-[var(--accent-electric)] transition-colors line-clamp-1">
                      {suite.name}
                    </CardTitle>
                    <CardDescription className="text-xs text-[var(--text-secondary)] line-clamp-2 h-8 mt-1">
                      {suite.description || 'No description provided.'}
                    </CardDescription>
                  </CardHeader>
                  
                  <CardContent className="pt-2 flex flex-col gap-3 justify-end h-fit border-t border-[var(--border-subtle)] mt-2 select-none">
                    <div className="flex flex-wrap gap-1.5 text-3xs font-semibold text-[var(--text-secondary)]">
                      <span className="bg-[var(--bg-overlay)] border border-[var(--border-subtle)] px-2 py-0.5 rounded">
                        {suiteDataset.length} Test cases
                      </span>
                      <span className="bg-[var(--bg-overlay)] border border-[var(--border-subtle)] px-2 py-0.5 rounded">
                        {suiteJudges.length} Judges
                      </span>
                      {suite.runs.length > 0 && (
                        <span className="bg-[var(--success-subtle)] border border-[var(--accent-tertiary)]/20 px-2 py-0.5 rounded text-[var(--accent-tertiary)]">
                          {suite.runs.length} Evaluated runs
                        </span>
                      )}
                    </div>

                    <div className="flex items-center justify-between text-3xs text-[var(--text-tertiary)] font-bold">
                      <span className="flex items-center gap-1">
                        <FolderGit2 className="h-3.5 w-3.5" />
                        ID: {suite.id.substring(0, 8)}
                      </span>
                      <span className="flex items-center gap-0.5 text-[var(--accent-electric)] opacity-0 group-hover:opacity-100 transition-opacity">
                        Inspect <ChevronRight className="h-3.5 w-3.5" />
                      </span>
                    </div>
                  </CardContent>
                </Card>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
