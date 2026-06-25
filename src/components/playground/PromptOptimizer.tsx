'use client';

import { useState, useEffect } from 'react';
import { usePlaygroundStore } from '@/stores/playgroundStore';
import { useWorkspaceStore } from '@/stores/workspaceStore';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
  SheetTrigger,
} from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { Sparkles, Wand2, AlertCircle, Loader2 } from 'lucide-react';

interface PromptVersion {
  id: string;
  version: number;
  systemPrompt: string | null;
  userPrompt: string;
}

interface Prompt {
  id: string;
  name: string;
  description: string | null;
  versions: PromptVersion[];
}

function parseOptimizedPrompts(text: string) {
  let systemPrompt: string | null = null;
  let userPrompt: string | null = null;

  const systemHeaderIndex = text.search(/###\s*OPTIMIZED\s*SYSTEM\s*PROMPT:/i);
  const userHeaderIndex = text.search(/###\s*OPTIMIZED\s*USER\s*PROMPT:/i);

  if (systemHeaderIndex !== -1) {
    const endIndex = userHeaderIndex > systemHeaderIndex ? userHeaderIndex : text.length;
    const systemSegment = text.substring(systemHeaderIndex, endIndex);
    const firstTick = systemSegment.indexOf('```');
    if (firstTick !== -1) {
      const afterFirstTick = systemSegment.substring(firstTick + 3);
      const firstNewLine = afterFirstTick.indexOf('\n');
      const startOfContent = afterFirstTick.substring(firstNewLine !== -1 ? firstNewLine + 1 : 0);
      const secondTick = startOfContent.indexOf('```');
      systemPrompt = secondTick !== -1 ? startOfContent.substring(0, secondTick) : startOfContent;
    }
  }

  if (userHeaderIndex !== -1) {
    const userSegment = text.substring(userHeaderIndex);
    const firstTick = userSegment.indexOf('```');
    if (firstTick !== -1) {
      const afterFirstTick = userSegment.substring(firstTick + 3);
      const firstNewLine = afterFirstTick.indexOf('\n');
      const startOfContent = afterFirstTick.substring(firstNewLine !== -1 ? firstNewLine + 1 : 0);
      const secondTick = startOfContent.indexOf('```');
      userPrompt = secondTick !== -1 ? startOfContent.substring(0, secondTick) : startOfContent;
    }
  }

  return {
    systemPrompt: systemPrompt ? systemPrompt.trim() : null,
    userPrompt: userPrompt ? userPrompt.trim() : null,
  };
}

export function PromptOptimizer() {
  const {
    promptId,
    promptName,
    setPromptId,
    setPromptName,
    setPrompt,
    setParams,
  } = usePlaygroundStore();

  const { activeWorkspace } = useWorkspaceStore();

  const [isOpen, setIsOpen] = useState(false);
  const [prompts, setPrompts] = useState<Prompt[]>([]);
  const [loadingPrompts, setLoadingPrompts] = useState(false);
  const [isOptimizing, setIsOptimizing] = useState(false);
  const [suggestionText, setSuggestionText] = useState('');
  const [selectedPromptId, setSelectedPromptId] = useState<string>('');

  // Fetch prompts on mount or open if workspace changes
  useEffect(() => {
    if (!activeWorkspace || !isOpen) return;

    const fetchPrompts = async () => {
      setLoadingPrompts(true);
      try {
        const response = await fetch(`/api/prompts?workspaceId=${activeWorkspace.id}`);
        if (response.ok) {
          const data = await response.json();
          setPrompts(data);
          // Auto select active prompt if available
          if (promptId) {
            setSelectedPromptId(promptId);
          } else if (data.length > 0) {
            setSelectedPromptId(data[0].id);
          }
        }
      } catch (err) {
        console.error('Failed to load prompts:', err);
      } finally {
        setLoadingPrompts(false);
      }
    };

    fetchPrompts();
  }, [activeWorkspace, promptId, isOpen]);

  // Handle select prompt manually
  const handleSelectPromptChange = (id: string) => {
    setSelectedPromptId(id);
    const target = prompts.find((p) => p.id === id);
    if (target) {
      setPromptId(target.id);
      setPromptName(target.name);
      // Load current version
      const latestVer = target.versions[0];
      if (latestVer) {
        setPrompt(latestVer.userPrompt);
        setParams({ systemPrompt: latestVer.systemPrompt || '' });
        toast.info(`Loaded prompt "${target.name}" into playground.`);
      }
    }
  };

  const handleOptimize = async () => {
    const targetId = promptId || selectedPromptId;
    if (!targetId) {
      toast.warning('Please select a prompt template to optimize.');
      return;
    }

    setIsOptimizing(true);
    setSuggestionText('');

    try {
      const response = await fetch(`/api/prompts/${targetId}/optimize`, {
        method: 'POST',
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.error || `HTTP ${response.status}`);
      }

      const reader = response.body?.getReader();
      const decoder = new TextDecoder();
      let accumulated = '';

      if (!reader) {
        throw new Error('Streaming response is unavailable.');
      }

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value, { stream: true });
        accumulated += chunk;
        setSuggestionText(accumulated);
      }
    } catch (err: unknown) {
      const error = err as Error;
      toast.error(error.message || 'Failed to stream prompt optimization suggestions.');
    } finally {
      setIsOptimizing(false);
    }
  };

  const { systemPrompt: optimizedSystem, userPrompt: optimizedUser } = parseOptimizedPrompts(suggestionText);

  const applySystem = () => {
    if (optimizedSystem) {
      setParams({ systemPrompt: optimizedSystem });
      toast.success('Applied optimized system instructions to playground.');
    }
  };

  const applyUser = () => {
    if (optimizedUser) {
      setPrompt(optimizedUser);
      toast.success('Applied optimized user template to playground.');
    }
  };

  const applyAll = () => {
    let appliedCount = 0;
    if (optimizedSystem) {
      setParams({ systemPrompt: optimizedSystem });
      appliedCount++;
    }
    if (optimizedUser) {
      setPrompt(optimizedUser);
      appliedCount++;
    }
    if (appliedCount > 0) {
      toast.success('Applied all prompt updates to playground.');
    }
  };

  return (
    <Sheet open={isOpen} onOpenChange={setIsOpen}>
      <SheetTrigger
        render={
          <Button
            variant="outline"
            size="sm"
            className="border-[var(--accent-primary)] hover:bg-[var(--accent-subtle)] text-[var(--accent-electric)] flex items-center gap-1.5 focus-ring transition-all"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Optimize
          </Button>
        }
      />

      <SheetContent
        side="right"
        className="w-full sm:max-w-lg bg-[var(--bg-surface)] border-l border-[var(--border-default)] flex flex-col h-full text-[var(--text-primary)] p-0"
      >
        <SheetHeader className="p-6 pb-4 border-b border-[var(--border-subtle)] select-none">
          <SheetTitle className="text-sm font-bold uppercase tracking-wider text-[var(--text-primary)] flex items-center gap-2">
            <Wand2 className="h-4 w-4 text-[var(--accent-primary)]" />
            AI Prompt Optimizer
          </SheetTitle>
          <SheetDescription className="text-xs text-[var(--text-secondary)] mt-1">
            Analyze historical failures and let Claude recommend optimized instructions and format definitions.
          </SheetDescription>
        </SheetHeader>

        <div className="flex-grow overflow-y-auto p-6 space-y-6 scrollbar-thin">
          {/* Prompt Selection context */}
          <div className="space-y-3 bg-[var(--bg-overlay)] p-4 rounded-xl border border-[var(--border-subtle)] select-none">
            <h4 className="text-2xs font-black uppercase tracking-wider text-[var(--text-secondary)]">
              Target Prompt
            </h4>

            {promptId ? (
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-xs font-bold text-[var(--text-primary)]">
                    {promptName}
                  </span>
                  <span className="block text-3xs text-[var(--text-tertiary)] mt-0.5">
                    Linked to prompt library (ID: {promptId.substring(0, 8)}...)
                  </span>
                </div>
                <Button
                  onClick={() => {
                    setPromptId(null);
                    setPromptName(null);
                  }}
                  variant="ghost"
                  size="xs"
                  className="text-3xs text-destructive hover:bg-destructive/10"
                >
                  Unlink
                </Button>
              </div>
            ) : (
              <div className="space-y-2">
                <span className="text-3xs text-[var(--text-tertiary)] block">
                  Select a prompt from your library to link historical failed traces for analysis:
                </span>
                {loadingPrompts ? (
                  <div className="flex items-center gap-1.5 text-3xs text-[var(--text-tertiary)]">
                    <Loader2 className="h-3 w-3 animate-spin text-[var(--accent-primary)]" />
                    Loading prompts...
                  </div>
                ) : prompts.length === 0 ? (
                  <div className="text-3xs italic text-[var(--text-tertiary)]">
                    No prompts found. Go to Prompts Library to create one first.
                  </div>
                ) : (
                  <select
                    value={selectedPromptId}
                    onChange={(e) => handleSelectPromptChange(e.target.value)}
                    className="w-full text-xs bg-[var(--bg-base)] border border-[var(--border-default)] rounded px-2 py-1.5 focus-ring text-[var(--text-primary)]"
                  >
                    <option value="" disabled>-- Select Prompt Template --</option>
                    {prompts.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            )}
          </div>

          {/* Trigger button */}
          <Button
            onClick={handleOptimize}
            disabled={isOptimizing || (!promptId && !selectedPromptId)}
            className="w-full bg-[var(--accent-primary)] hover:bg-[var(--accent-hover)] text-white text-xs font-bold flex items-center justify-center gap-2 shadow-glow-accent py-2"
          >
            {isOptimizing ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Analyzing Failed Traces...
              </>
            ) : (
              <>
                <Wand2 className="h-3.5 w-3.5" />
                Generate Optimization Suggestions
              </>
            )}
          </Button>

          {/* Streaming display area */}
          {suggestionText && (
            <div className="space-y-4">
              <div className="flex items-center justify-between select-none">
                <h4 className="text-2xs font-bold uppercase tracking-wider text-[var(--text-tertiary)]">
                  Claude Suggestions Output
                </h4>
                {isOptimizing && (
                  <span className="flex items-center gap-1 text-3xs text-[var(--accent-electric)] font-bold animate-pulse">
                    Streaming recommendations...
                  </span>
                )}
              </div>

              {/* Streaming box */}
              <div className="bg-[var(--bg-overlay)] border border-[var(--border-subtle)] rounded-xl p-4 h-72 overflow-y-auto text-xs font-mono whitespace-pre-wrap leading-relaxed select-text scrollbar-thin text-[var(--text-secondary)]">
                {suggestionText}
              </div>

              {/* Action Apply Box */}
              {(optimizedSystem || optimizedUser) && (
                <div className="space-y-3 pt-2 select-none">
                  <h4 className="text-2xs font-bold uppercase tracking-wider text-[var(--text-primary)]">
                    Apply Recommended Changes
                  </h4>

                  <div className="grid gap-3">
                    {optimizedSystem && (
                      <div className="flex items-center justify-between p-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-base)]">
                        <div>
                          <span className="text-2xs font-black uppercase text-[var(--text-secondary)]">System Instructions</span>
                          <span className="block text-3xs text-[var(--text-tertiary)] mt-0.5 line-clamp-1">
                            {optimizedSystem}
                          </span>
                        </div>
                        <Button
                          onClick={applySystem}
                          size="xs"
                          variant="outline"
                          className="border-[var(--border-default)] hover:bg-[var(--bg-overlay)]"
                        >
                          Apply
                        </Button>
                      </div>
                    )}

                    {optimizedUser && (
                      <div className="flex items-center justify-between p-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-base)]">
                        <div>
                          <span className="text-2xs font-black uppercase text-[var(--text-secondary)]">User Template</span>
                          <span className="block text-3xs text-[var(--text-tertiary)] mt-0.5 line-clamp-1">
                            {optimizedUser}
                          </span>
                        </div>
                        <Button
                          onClick={applyUser}
                          size="xs"
                          variant="outline"
                          className="border-[var(--border-default)] hover:bg-[var(--bg-overlay)]"
                        >
                          Apply
                        </Button>
                      </div>
                    )}

                    <Button
                      onClick={applyAll}
                      size="sm"
                      className="bg-[var(--accent-secondary)] hover:bg-[var(--accent-secondary)]/90 text-white font-bold"
                    >
                      Apply All Recommended Overrides
                    </Button>
                  </div>
                </div>
              )}
            </div>
          )}

          {!suggestionText && !isOptimizing && (
            <div className="flex flex-col items-center justify-center py-16 text-center border border-dashed border-[var(--border-default)] rounded-xl bg-[var(--bg-overlay)] select-none">
              <AlertCircle className="h-8 w-8 text-[var(--text-tertiary)] mb-2" />
              <h5 className="text-xs font-bold text-[var(--text-secondary)]">No Optimization Loaded</h5>
              <p className="text-3xs text-[var(--text-tertiary)] max-w-[240px] mt-1">
                Select a target prompt and run the optimizer to see diagnostic suggestions based on recent failures.
              </p>
            </div>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
